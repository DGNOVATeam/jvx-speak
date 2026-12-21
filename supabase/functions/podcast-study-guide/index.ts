import { z } from 'zod';
import { corsHeaders, requireAuthenticatedUser } from '../_shared/auth.ts';
import { GeminiProvider, runInBackground } from '../_shared/ai/provider.ts';

const StudyGuideSchema = z.object({
  summary_pt: z.string(),
  warmup_vocab: z.array(
    z.object({
      word: z.string(),
      translation_pt: z.string(),
      context_en: z.string(),
    })
  ),
  quiz: z.array(
    z.object({
      question_en: z.string(),
      options: z.array(z.string()).min(3).max(4),
      correct_index: z.number().int().min(0).max(3),
      explanation_pt: z.string(),
    })
  ),
  discussion_prompt: z.string(),
});

function cleanTranscript(raw: string): string {
  return raw
    .replace(/WEBVTT/gi, '')
    .replace(/\d{2}:\d{2}:\d{2}[.,]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[.,]\d{3}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\d+$/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 6000);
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
    const { episodeId } = await req.json();
    if (!episodeId || typeof episodeId !== 'string') {
      return new Response(JSON.stringify({ error: 'episodeId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: ep, error: epErr } = await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .select('id, title, description, transcript_url, transcript_text, study_guide, podcast:podcasts(title, cefr_level)')
      .eq('id', episodeId)
      .single();

    if (epErr || !ep) {
      return new Response(JSON.stringify({ error: 'Episode not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Cache permanente: se já foi gerado uma vez, serve instantaneamente para todos!
    if (ep.study_guide) {
      return new Response(
        JSON.stringify({
          studyGuide: ep.study_guide,
          transcriptText: ep.transcript_text,
          cached: true,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Se existir URL de transcrição (<podcast:transcript>), tenta baixar e limpar
    let transcriptText = ep.transcript_text ?? '';
    if (!transcriptText && ep.transcript_url) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 7000);
        const trRes = await fetch(ep.transcript_url, { signal: ctrl.signal });
        clearTimeout(t);
        if (trRes.ok) {
          const ct = trRes.headers.get('content-type') ?? '';
          if (ct.includes('text') || ct.includes('vtt') || ct.includes('srt') || ct.includes('json')) {
            const rawText = await trRes.text();
            if (!rawText.trim().startsWith('<')) {
              transcriptText = cleanTranscript(rawText);
            }
          }
        }
      } catch {
        // Segue sem transcrição
      }
    }

    const podcastObj = ep.podcast as { title?: string; cefr_level?: string } | null;
    const level = podcastObj?.cefr_level ?? 'B1';
    const podcastTitle = podcastObj?.title ?? 'English Podcast';

    const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
    const provider = new GeminiProvider(geminiKey, 'gemini-2.5-flash-lite');

    const sourceContext = [
      `Podcast: ${podcastTitle} (CEFR ${level})`,
      `Episode Title: ${ep.title}`,
      `Description: ${ep.description || '(none)'}`,
      transcriptText ? `Transcript excerpt: ${transcriptText.slice(0, 3000)}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const result = await provider.generateStructured(StudyGuideSchema, {
      systemPrompt: `You are an expert English listening coach at JVX SPEAK.
Create a concise, premium study guide for this podcast episode targeted at CEFR ${level} Brazilian learners.
Return ONLY valid JSON:
{
  "summary_pt": "2-3 sentences in Brazilian Portuguese summarizing what the episode is about and what the learner will practice.",
  "warmup_vocab": [5 useful English words or expressions relevant to this episode, each with "word", "translation_pt", and a short "context_en" sentence],
  "quiz": [3 multiple-choice comprehension questions in English about the episode topic, each with "question_en", "options" (4 choices), "correct_index" (0-3), and "explanation_pt" in PT-BR],
  "discussion_prompt": "One engaging English question the student can discuss with the AI Tutor after listening."
}`,
      userPrompt: sourceContext,
      temperature: 0.35,
      maxOutputTokens: 1600,
      disableThinking: true,
    });

    const patch: Record<string, unknown> = { study_guide: result.data };
    if (transcriptText) patch.transcript_text = transcriptText;

    await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .update(patch)
      .eq('id', episodeId);

    runInBackground(
      (async () => {
        const { data: inter } = await adminClient
          .schema('core_ai')
          .from('ai_interactions')
          .insert({
            student_id: user.id,
            agent_name: 'PodcastStudyGuide',
            status: 'success',
            sanitized_summary: `Guide: ${ep.title.slice(0, 35)}`,
          })
          .select('id')
          .single();
        if (inter) {
          await adminClient.schema('core_ai').from('model_usage').insert({
            interaction_id: inter.id,
            provider: result.usage.provider,
            model_name: result.usage.model,
            input_tokens: result.usage.inputTokens,
            output_tokens: result.usage.outputTokens,
            estimated_cost_usd: result.usage.estimatedCostUsd,
            latency_ms: result.usage.latencyMs,
          });
        }
      })()
    );

    return new Response(
      JSON.stringify({
        studyGuide: result.data,
        transcriptText: transcriptText || null,
        cached: false,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('[podcast-study-guide]', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Failed to build study guide' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
