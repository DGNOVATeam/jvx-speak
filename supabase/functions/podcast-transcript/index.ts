import { corsHeaders, requireAuthenticatedUser } from '../_shared/auth.ts';
import { runInBackground } from '../_shared/ai/provider.ts';

const MAX_AUDIO_BYTES = 4.5 * 1024 * 1024; // 4,5 MB (~4-6 min MP3 — rápido e confiável)

const GEMINI_COST_PER_1M: Record<string, { in: number; out: number }> = {
  'gemini-3.5-flash-lite': { in: 0.075, out: 0.30 },
  'gemini-flash-lite-latest': { in: 0.075, out: 0.30 },
  'gemini-flash-latest': { in: 0.15, out: 0.60 },
};

interface TranscriptSegment {
  start_sec: number;
  end_sec: number;
  speaker?: string;
  text_en: string;
  text_pt: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

function normalizeAudioUrl(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/proto\/http\//i, '/proto/https/');
}

function detectAudioMimeType(headerCt: string | null, audioUrl: string): string {
  const ct = (headerCt ?? '').split(';')[0].trim().toLowerCase();
  if (ct.startsWith('audio/')) {
    if (ct === 'audio/mp3') return 'audio/mpeg';
    return ct;
  }
  if (/\.m4a(?:$|\?)/i.test(audioUrl)) return 'audio/mp4';
  if (/\.ogg(?:$|\?)/i.test(audioUrl)) return 'audio/ogg';
  if (/\.wav(?:$|\?)/i.test(audioUrl)) return 'audio/wav';
  return 'audio/mpeg';
}

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const first = cleaned.indexOf('{');
  const last = cleaned.lastIndexOf('}');
  if (first !== -1 && last > first) {
    return cleaned.slice(first, last + 1);
  }
  return cleaned;
}

function sanitizeSegments(raw: unknown): TranscriptSegment[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: TranscriptSegment[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const textEn = String(obj.text_en ?? '').replace(/\s+/g, ' ').trim();
    const textPt = String(obj.text_pt ?? '').replace(/\s+/g, ' ').trim();
    const startRaw = Number(obj.start_sec);
    const endRaw = Number(obj.end_sec);
    if (!textEn || !Number.isFinite(startRaw)) continue;
    const startSec = Math.max(0, Number(startRaw.toFixed(2)));
    const endSec =
      Number.isFinite(endRaw) && endRaw > startSec
        ? Number(endRaw.toFixed(2))
        : Number((startSec + 6).toFixed(2));
    const speaker = typeof obj.speaker === 'string' ? obj.speaker.trim().slice(0, 40) : '';

    cleaned.push({
      start_sec: startSec,
      end_sec: endSec,
      ...(speaker ? { speaker } : {}),
      text_en: textEn,
      text_pt: textPt,
    });
  }

  cleaned.sort((a, b) => a.start_sec - b.start_sec);
  return cleaned;
}

async function downloadAudioCapped(
  url: string
): Promise<{ bytes: Uint8Array; mimeType: string; partial: boolean }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; JVXSpeakPodcasts/1.0)',
      },
    });
    if (!res.ok) {
      throw new Error(`Falha ao baixar áudio (HTTP ${res.status}).`);
    }

    const mimeType = detectAudioMimeType(res.headers.get('content-type'), url);
    const contentLen = Number(res.headers.get('content-length') ?? 0);
    let partial = contentLen > MAX_AUDIO_BYTES;

    if (!res.body) {
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength > MAX_AUDIO_BYTES) {
        return { bytes: buf.subarray(0, MAX_AUDIO_BYTES), mimeType, partial: true };
      }
      return { bytes: buf, mimeType, partial: false };
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      if (total + value.byteLength >= MAX_AUDIO_BYTES) {
        const remaining = MAX_AUDIO_BYTES - total;
        if (remaining > 0) {
          chunks.push(value.subarray(0, remaining));
          total += remaining;
        }
        partial = true;
        await reader.cancel().catch(() => undefined);
        break;
      }

      chunks.push(value);
      total += value.byteLength;
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return { bytes: merged, mimeType, partial };
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = await requireAuthenticatedUser(req);
    if (auth.error || !auth.user || !auth.adminClient) {
      return new Response(JSON.stringify({ error: auth.error }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { adminClient, user } = auth;
    const body = await req.json();
    const episodeId = typeof body.episodeId === 'string' ? body.episodeId.trim() : '';
    const force = Boolean(body.force);

    if (!episodeId) {
      return new Response(JSON.stringify({ error: 'episodeId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: ep, error: epErr } = await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .select('id, title, audio_url, duration_seconds, transcript_url, transcript_segments, transcript_text, podcast:podcasts(title, cefr_level)')
      .eq('id', episodeId)
      .single();

    if (epErr || !ep) {
      return new Response(JSON.stringify({ error: 'Episódio não encontrado.' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Cache permanente: retorna imediatamente sem custo extra!
    if (!force && Array.isArray(ep.transcript_segments) && ep.transcript_segments.length > 0) {
      return new Response(
        JSON.stringify({
          segments: ep.transcript_segments,
          transcriptText: ep.transcript_text,
          cached: true,
          partial: false,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const audioUrl = normalizeAudioUrl(ep.audio_url || '');
    if (!audioUrl) {
      return new Response(JSON.stringify({ error: 'Episódio sem URL de áudio.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
    if (!geminiKey) {
      throw new Error('GEMINI_API_KEY não está configurada no servidor.');
    }

    const start = Date.now();
    const { bytes, mimeType, partial } = await downloadAudioCapped(audioUrl);
    if (bytes.byteLength < 1000) {
      throw new Error('Áudio recebido está vazio ou corrompido.');
    }

    const audioBase64 = bytesToBase64(bytes);
    const podcastObj = ep.podcast as { title?: string; cefr_level?: string } | null;

    const systemPrompt = `You are a precise English podcast transcription and subtitle sync engine for JVX SPEAK.
Listen carefully to the audio and produce Spotify-style synced bilingual subtitles (English + natural Brazilian Portuguese translation).
Return ONLY valid JSON with this exact shape:
{
  "segments": [
    {
      "start_sec": number,
      "end_sec": number,
      "speaker": "Host" (optional short speaker label),
      "text_en": "Exact spoken English sentence(s)",
      "text_pt": "Natural Brazilian Portuguese translation"
    }
  ]
}
Rules:
- Split into natural readable subtitle chunks of roughly 4 to 12 seconds each.
- Keep timestamps monotonic, accurate, and grounded in the actual audio timing (in seconds, decimals allowed).
- Transcribe faithfully what is ACTUALLY spoken; never invent dialogue that is not in the audio.
- Skip long musical intros or note brief intro silence cleanly by starting the first segment when speech begins.
- Translate text_pt naturally into Brazilian Portuguese (PT-BR).`;

    const candidates = Array.from(
      new Set([
        'gemini-flash-lite-latest',
        Deno.env.get('GEMINI_FAST_MODEL') ?? 'gemini-3.5-flash-lite',
        'gemini-3.5-flash-lite',
        'gemini-flash-latest',
      ])
    ).filter(Boolean);

    let segments: TranscriptSegment[] = [];
    let modelUsed = '';
    let inputTokens = 0;
    let outputTokens = 0;
    let lastError = 'A IA não conseguiu gerar a legenda deste episódio agora.';

    for (const candidateModel of candidates) {
      const attemptCtrl = new AbortController();
      const attemptTimer = setTimeout(() => attemptCtrl.abort(), 28000);
      try {
        const callGemini = async (withMinimalThinking: boolean) => {
          const generationConfig: Record<string, unknown> = {
            temperature: 0.2,
            maxOutputTokens: 4096,
            responseMimeType: 'application/json',
          };
          if (withMinimalThinking) {
            generationConfig.thinkingConfig = { thinkingLevel: 'minimal' };
          }
          return fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiKey,
              },
              signal: attemptCtrl.signal,
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        text: `Podcast: ${podcastObj?.title ?? 'English Podcast'} (${podcastObj?.cefr_level ?? 'A2'})\nEpisode: ${ep.title}${partial ? '\nNote: Audio file was truncated to the opening minutes; transcribe all audible speech accurately.' : ''}\nGenerate synced segments JSON.`,
                      },
                      {
                        inlineData: {
                          mimeType,
                          data: audioBase64,
                        },
                      },
                    ],
                  },
                ],
                generationConfig,
              }),
            }
          );
        };

        let res = await callGemini(true);
        if (!res.ok && res.status === 400) {
          res = await callGemini(false);
        }

        if (!res.ok) {
          const errText = await res.text();
          lastError = `${candidateModel} (${res.status}): ${errText.slice(0, 220)}`;
          console.warn('[podcast-transcript] model failed:', candidateModel, res.status, errText.slice(0, 180));
          continue;
        }

        const payload = await res.json();
        const rawText = payload?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? '')
          .join('')
          .trim();

        if (!rawText) {
          lastError = `${candidateModel} retornou legenda vazia.`;
          continue;
        }

        try {
          const parsed = JSON.parse(extractJsonObject(rawText));
          const cleaned = sanitizeSegments(parsed?.segments);
          if (cleaned.length === 0) {
            lastError = `${candidateModel} retornou 0 segmentos válidos.`;
            continue;
          }
          segments = cleaned;
          modelUsed = candidateModel;
          inputTokens = payload?.usageMetadata?.promptTokenCount ?? 0;
          outputTokens = payload?.usageMetadata?.candidatesTokenCount ?? 0;
          break;
        } catch (parseErr) {
          lastError = `${candidateModel} JSON inválido: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`;
          console.warn('[podcast-transcript] invalid JSON:', lastError);
          continue;
        }
      } catch (attemptErr) {
        const msg =
          attemptErr instanceof Error && attemptErr.name === 'AbortError'
            ? `Tempo esgotado em ${candidateModel}.`
            : attemptErr instanceof Error
              ? attemptErr.message
              : String(attemptErr);
        lastError = msg;
        console.warn('[podcast-transcript] attempt error:', candidateModel, msg);
        continue;
      } finally {
        clearTimeout(attemptTimer);
      }
    }

    if (segments.length === 0) {
      throw new Error(lastError);
    }

    const transcriptText = segments.map((s) => s.text_en).join(' ');
    const { error: saveErr } = await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .update({
        transcript_segments: segments,
        transcript_text: transcriptText,
      })
      .eq('id', episodeId);

    if (saveErr) {
      console.error('[podcast-transcript] save error:', saveErr);
    }

    const latencyMs = Date.now() - start;
    const pricing = GEMINI_COST_PER_1M[modelUsed] ?? { in: 0.15, out: 0.60 };
    const estimatedCostUsd = Number(
      ((inputTokens / 1_000_000) * pricing.in + (outputTokens / 1_000_000) * pricing.out).toFixed(6)
    );

    runInBackground(
      (async () => {
        const { data: inter } = await adminClient
          .schema('core_ai')
          .from('ai_interactions')
          .insert({
            student_id: user.id,
            agent_name: 'PodcastTranscriptSync',
            status: 'success',
            sanitized_summary: `Sync: ${ep.title.slice(0, 35)} (${segments.length} segs)`,
          })
          .select('id')
          .single();

        if (inter) {
          await adminClient.schema('core_ai').from('model_usage').insert({
            interaction_id: inter.id,
            provider: 'google_gemini',
            model_name: modelUsed,
            input_tokens: inputTokens,
            output_tokens: outputTokens,
            estimated_cost_usd: estimatedCostUsd,
            latency_ms: latencyMs,
          });
        }
      })()
    );

    return new Response(
      JSON.stringify({
        segments,
        transcriptText,
        cached: false,
        partial,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[podcast-transcript]', err);
    const message =
      err instanceof Error && (err.name === 'AbortError' || /abort/i.test(err.message))
        ? 'O servidor do podcast demorou demais para responder. Tente novamente ou ouça os Diálogos Reais JVX (sem anúncios e com legenda instantânea).'
        : err instanceof Error
          ? err.message
          : 'Erro ao gerar legenda.';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
