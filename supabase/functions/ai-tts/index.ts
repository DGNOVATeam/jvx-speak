import { corsHeaders, requireAuthenticatedUser } from '../_shared/auth.ts';
import { runInBackground } from '../_shared/ai/provider.ts';

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function isWavBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length > 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45 // E
  );
}

function wrapPcm16AsWav(pcmBytes: Uint8Array, sampleRate = 24000): Uint8Array {
  const wav = new Uint8Array(44 + pcmBytes.length);
  const view = new DataView(wav.buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.length, true);
  wav.set(pcmBytes, 44);
  return wav;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function synthesizeWithChirp3(params: {
  apiKey: string;
  text: string;
  lang: string;
  voice: string;
  speed: number;
}): Promise<{ bytes: Uint8Array; contentType: string; ext: string; modelUsed: string }> {
  const languageCode = params.lang === 'es-ES' ? 'es-ES' : 'en-US';
  const voiceName = `${languageCode}-Chirp3-HD-${params.voice}`;
  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(params.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text: params.text },
        voice: { languageCode, name: voiceName },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: params.speed,
        },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Chirp3 HD error (${res.status}): ${errText}`);
  }
  const payload = await res.json();
  if (!payload?.audioContent) {
    throw new Error('Chirp3 HD returned no audioContent');
  }
  return {
    bytes: base64ToBytes(payload.audioContent),
    contentType: 'audio/mpeg',
    ext: 'mp3',
    modelUsed: voiceName,
  };
}

async function synthesizeWithGemini(params: {
  apiKey: string;
  text: string;
  voice: string;
  speed: number;
}): Promise<{
  bytes: Uint8Array;
  contentType: string;
  ext: string;
  modelUsed: string;
  inTokens: number;
  outTokens: number;
}> {
  const candidates = [
    Deno.env.get('GEMINI_TTS_MODEL'),
    'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
    'gemini-2.5-flash-preview-tts',
  ].filter((m): m is string => Boolean(m && m.trim()));

  const uniqueModels = Array.from(new Set(candidates));
  const promptText =
    params.speed <= 0.82
      ? `Speak clearly and slightly slowly for a language learner: ${params.text}`
      : params.text;

  let lastErr = '';
  for (const model of uniqueModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': params.apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: params.voice },
                },
              },
            },
          }),
        }
      );

      if (!response.ok) {
        lastErr = `${model} (${response.status}): ${await response.text()}`;
        console.warn('[ai-tts] model failed:', model, response.status);
        continue;
      }

      const payload = await response.json();
      const inlineData = payload?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        lastErr = `${model}: empty audio data`;
        console.warn('[ai-tts] model failed:', model, 'empty audio data');
        continue;
      }

      const rawBytes = base64ToBytes(inlineData.data);
      const mimeType: string = inlineData.mimeType ?? 'audio/L16;codec=pcm;rate=24000';
      const isAlreadyWav = isWavBytes(rawBytes) || mimeType.includes('wav');
      const finalBytes = isAlreadyWav ? rawBytes : wrapPcm16AsWav(rawBytes, 24000);

      return {
        bytes: finalBytes,
        contentType: 'audio/wav',
        ext: 'wav',
        modelUsed: model,
        inTokens: payload?.usageMetadata?.promptTokenCount ?? 0,
        outTokens: payload?.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      lastErr = `${model}: ${msg}`;
      console.warn('[ai-tts] model failed:', model, msg);
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error(`All Gemini TTS models failed. Last error: ${lastErr}`);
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

    const body = await req.json();
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText || rawText.length > 600) {
      return new Response(JSON.stringify({ error: 'Valid text (1-600 chars) is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const lang = body.lang === 'es-ES' ? 'es-ES' : 'en-US';
    const rawSpeed = Number(body.speed ?? 1.0);
    const speed = Number.isFinite(rawSpeed) ? Math.min(1.35, Math.max(0.65, rawSpeed)) : 1.0;
    const speedKey = speed <= 0.82 ? 'slow' : speed >= 1.15 ? 'fast' : 'normal';
    const voice = typeof body.voice === 'string' && /^[A-Za-z]{2,24}$/.test(body.voice)
      ? body.voice
      : 'Kore';

    const cloudTtsKey = Deno.env.get('GOOGLE_CLOUD_TTS_API_KEY') ?? '';
    const forceGemini = (Deno.env.get('TTS_PROVIDER') ?? '').toLowerCase() === 'gemini';
    const useChirp3 = Boolean(cloudTtsKey) && !forceGemini;
    const providerTag = useChirp3 ? 'chirp3' : 'gemini';
    const ext = useChirp3 ? 'mp3' : 'wav';
    const contentType = useChirp3 ? 'audio/mpeg' : 'audio/wav';

    const hash = await sha256Hex(`${providerTag}|${lang}|${voice}|${speedKey}|${rawText.toLowerCase()}`);
    const storagePath = `v1/${providerTag}/${lang}/${speedKey}/${hash}.${ext}`;

    const { data: pubData } = auth.adminClient.storage
      .from('tts-cache')
      .getPublicUrl(storagePath);
    const publicUrl = pubData.publicUrl;

    // Verificação ultra-rápida de cache CDN no Supabase Storage (timeout 2.5s)
    const headController = new AbortController();
    const headTimer = setTimeout(() => headController.abort(), 2500);
    try {
      const headRes = await fetch(publicUrl, { method: 'HEAD', signal: headController.signal });
      if (headRes.ok) {
        return new Response(
          JSON.stringify({ audioUrl: publicUrl, cached: true, provider: providerTag, mimeType: contentType }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } catch {
      // Segue para geração
    } finally {
      clearTimeout(headTimer);
    }

    const start = Date.now();
    let audioBytes: Uint8Array;
    let finalContentType = contentType;
    let modelUsed = '';
    let inTokens = 0;
    let outTokens = 0;
    let estimatedCostUsd = 0;

    if (useChirp3) {
      const out = await synthesizeWithChirp3({
        apiKey: cloudTtsKey,
        text: rawText,
        lang,
        voice,
        speed: speedKey === 'slow' ? 0.78 : speedKey === 'fast' ? 1.15 : 1.0,
      });
      audioBytes = out.bytes;
      finalContentType = out.contentType;
      modelUsed = out.modelUsed;
      estimatedCostUsd = Number(((rawText.length / 1_000_000) * 30).toFixed(6));
    } else {
      const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
      const out = await synthesizeWithGemini({
        apiKey: geminiKey,
        text: rawText,
        voice,
        speed: speedKey === 'slow' ? 0.78 : 1.0,
      });
      audioBytes = out.bytes;
      finalContentType = out.contentType;
      modelUsed = out.modelUsed;
      inTokens = out.inTokens;
      outTokens = out.outTokens;
      estimatedCostUsd = Number(
        ((inTokens / 1_000_000) * 0.50 + (outTokens / 1_000_000) * 10.0).toFixed(6)
      );
    }

    const latencyMs = Date.now() - start;

    // Upload para cache persistente CDN + telemetria em background (0ms de bloqueio)
    const adminClient = auth.adminClient;
    const studentId = auth.user.id;
    runInBackground(
      (async () => {
        const { error: uploadErr } = await adminClient.storage
          .from('tts-cache')
          .upload(storagePath, audioBytes, {
            contentType: finalContentType,
            cacheControl: '31536000',
            upsert: true,
          });
        if (uploadErr) {
          console.error('[ai-tts] storage upload failed:', uploadErr.message);
        }

        const { data: interaction } = await adminClient
          .schema('core_ai')
          .from('ai_interactions')
          .insert({
            student_id: studentId,
            agent_name: useChirp3 ? 'Chirp3TTS' : 'NeuralTTS',
            status: 'success',
            sanitized_summary: `TTS ${speedKey} (${rawText.slice(0, 35)})`,
          })
          .select('id')
          .single();

        if (interaction) {
          await adminClient.schema('core_ai').from('model_usage').insert({
            interaction_id: interaction.id,
            provider: useChirp3 ? 'google_cloud_tts' : 'google_gemini',
            model_name: modelUsed,
            input_tokens: inTokens || rawText.length,
            output_tokens: outTokens,
            estimated_cost_usd: estimatedCostUsd,
            latency_ms: latencyMs,
          });
        }
      })()
    );

    // Retorna áudio imediatamente para reprodução sem esperar upload + download
    return new Response(
      JSON.stringify({
        audioBase64: bytesToBase64(audioBytes),
        cached: false,
        provider: providerTag,
        model: modelUsed,
        mimeType: finalContentType,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[ai-tts]', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
