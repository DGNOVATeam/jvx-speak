import { z } from 'zod';
import { corsHeaders, requireAuthenticatedUser } from '../_shared/auth.ts';
import { GeminiProvider, runInBackground, wrapStudentInput } from '../_shared/ai/provider.ts';

const EnrichBatchSchema = z.object({
  items: z.array(
    z.object({
      word: z.string(),
      ipa: z.string().default(''),
      translation_pt: z.string().default(''),
      secondary_meanings_pt: z.string().default(''),
      example_en: z.string().default(''),
      example_pt: z.string().default(''),
      business_example_en: z.string().default(''),
      business_example_pt: z.string().default(''),
    })
  ),
});

const EvaluateSentenceSchema = z.object({
  score_0_100: z.number().min(0).max(100),
  used_words: z.array(z.string()).default([]),
  missing_words: z.array(z.string()).default([]),
  feedback_pt: z.string(),
  corrected_sentence: z.string(),
  natural_upgrade_en: z.string().default(''),
});

const QuickTranslateSchema = z.object({
  word: z.string(),
  translation_pt: z.string(),
  ipa: z.string().default(''),
  part_of_speech: z.string().default(''),
  example_en: z.string().default(''),
  example_pt: z.string().default(''),
});

const VerbTenseEntrySchema = z.object({
  order: z.number().int().min(1).max(13),
  key: z.string(),
  name: z.string(),
  group: z.enum(['present', 'past', 'future', 'conditional']),
  essential: z.boolean(),
  affirmative_en: z.string(),
  affirmative_highlight: z.string(),
  affirmative_pt: z.string(),
  negative_en: z.string(),
  negative_highlight: z.string(),
  negative_pt: z.string(),
  question_en: z.string(),
  question_highlight: z.string(),
  question_pt: z.string(),
  usage_tip_pt: z.string(),
});

const VerbMatrixSchema = z.object({
  base_form: z.string(),
  past_simple: z.string(),
  past_participle: z.string(),
  gerund: z.string(),
  is_irregular: z.boolean(),
  ipa: z.string().default(''),
  translation_pt: z.string(),
  anchor_phrase_pt: z.string(),
  tenses: z.array(VerbTenseEntrySchema).length(13),
});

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
    const action = String(body.action ?? '');
    const geminiKey = Deno.env.get('GEMINI_API_KEY') ?? '';
    const provider = new GeminiProvider(geminiKey, 'gemini-2.5-flash-lite');

    // ------------------------------------------------------------------------
    // 1. ensure_enriched — Enriquecimento permanente (1x por palavra no banco)
    // ------------------------------------------------------------------------
    if (action === 'ensure_enriched') {
      const categoryId = typeof body.categoryId === 'string' ? body.categoryId : null;
      const wordIds = Array.isArray(body.wordIds)
        ? body.wordIds.filter((x: unknown): x is string => typeof x === 'string').slice(0, 25)
        : [];

      let query = adminClient
        .schema('core_curriculum')
        .from('vocabulary_words')
        .select('id, word, normalized_word, part_of_speech, cefr_level, translation_pt, is_enriched')
        .eq('is_enriched', false)
        .limit(20);

      if (wordIds.length > 0) {
        query = query.in('id', wordIds);
      } else if (categoryId) {
        query = query.eq('category_id', categoryId);
      } else {
        return new Response(JSON.stringify({ enriched: [] }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: pending, error: pendErr } = await query;
      if (pendErr) throw pendErr;
      if (!pending || pending.length === 0) {
        return new Response(JSON.stringify({ enriched: [], count: 0 }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const listStr = pending
        .map((w) => `- "${w.word}" (${w.part_of_speech}, ${w.cefr_level}, PT atual: "${w.translation_pt}")`)
        .join('\n');

      const result = await provider.generateStructured(EnrichBatchSchema, {
        systemPrompt: `You are an expert bilingual English-Portuguese (Brazil) lexicographer for JVX SPEAK.
Enrich each English word/phrasal verb with concise, accurate, learner-friendly content.
For each word return:
- word (exact English word as given)
- ipa (US IPA between slashes, e.g. /ɡɪv ʌp/)
- translation_pt (best primary PT-BR translation, max 5 words)
- secondary_meanings_pt (up to 2 other common PT-BR meanings separated by commas, or "")
- example_en (natural everyday sentence using the word, 7-13 words)
- example_pt (accurate PT-BR translation of example_en)
- business_example_en (short professional/practical sentence using the word, 7-13 words)
- business_example_pt (accurate PT-BR translation of business_example_en)
Return ONLY JSON: { "items": [...] }.`,
        userPrompt: `Enrich these ${pending.length} items:\n${listStr}`,
        temperature: 0.2,
        maxOutputTokens: 2800,
        disableThinking: true,
      });

      const byNorm = new Map(pending.map((w) => [w.normalized_word, w]));
      const updatedRows: Array<Record<string, unknown>> = [];

      await Promise.all(
        result.data.items.map(async (item) => {
          const match = byNorm.get(item.word.trim().toLowerCase());
          if (!match) return;
          const patch = {
            ipa: item.ipa.trim(),
            translation_pt: item.translation_pt.trim() || match.translation_pt,
            secondary_meanings_pt: item.secondary_meanings_pt.trim(),
            example_en: item.example_en.trim(),
            example_pt: item.example_pt.trim(),
            business_example_en: item.business_example_en.trim(),
            business_example_pt: item.business_example_pt.trim(),
            is_enriched: Boolean(item.example_en.trim()),
          };
          const { error: updErr } = await adminClient
            .schema('core_curriculum')
            .from('vocabulary_words')
            .update(patch)
            .eq('id', match.id);
          if (!updErr) {
            updatedRows.push({ id: match.id, word: match.word, ...patch });
          }
        })
      );

      runInBackground(
        (async () => {
          const { data: inter } = await adminClient
            .schema('core_ai')
            .from('ai_interactions')
            .insert({
              student_id: user.id,
              agent_name: 'VocabEnricher',
              status: 'success',
              sanitized_summary: `Enriched ${updatedRows.length} words`,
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

      return new Response(JSON.stringify({ enriched: updatedRows, count: updatedRows.length }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ------------------------------------------------------------------------
    // 2. evaluate_sentence — Desafio "1 Frase, 3 Palavras" (Regra ④ do PDF)
    // ------------------------------------------------------------------------
    if (action === 'evaluate_sentence') {
      const targetWords = Array.isArray(body.targetWords)
        ? body.targetWords.filter((w: unknown): w is string => typeof w === 'string').slice(0, 5)
        : [];
      const studentSentence = String(body.studentSentence ?? '').trim();
      const cefrLevel = String(body.cefrLevel ?? 'A2').slice(0, 4);

      if (targetWords.length === 0 || !studentSentence) {
        return new Response(JSON.stringify({ error: 'targetWords and studentSentence are required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const result = await provider.generateStructured(EvaluateSentenceSchema, {
        systemPrompt: `You are an encouraging English teacher at JVX SPEAK evaluating a student's own sentence (CEFR target: ${cefrLevel}).
The student must write/speak 1 natural English sentence incorporating these target words: ${JSON.stringify(targetWords)}.
Note: conjugated/inflected forms of target words count as used!
Return ONLY JSON:
{
  "score_0_100": number (0-100),
  "used_words": string[] (target words properly used),
  "missing_words": string[] (target words omitted or misused),
  "feedback_pt": string (encouraging concise feedback in Brazilian Portuguese),
  "corrected_sentence": string (grammatically correct version preserving the student's idea),
  "natural_upgrade_en": string (more natural native-sounding phrasing)
}`,
        userPrompt: `Target words: ${targetWords.join(', ')}\nStudent sentence:\n${wrapStudentInput(studentSentence)}`,
        temperature: 0.3,
        maxOutputTokens: 600,
        disableThinking: true,
      });

      const evalData = result.data;

      // Persistir frase e promover palavras usadas para 'active' em background/paralelo
      const nowIso = new Date().toISOString();
      const usedNorms = evalData.used_words.map((w) => w.trim().toLowerCase()).filter(Boolean);

      await adminClient.schema('core_learning').from('vocabulary_daily_sentences').insert({
        student_id: user.id,
        target_words: targetWords,
        student_sentence: studentSentence,
        ai_score: Math.round(evalData.score_0_100),
        ai_feedback_pt: evalData.feedback_pt,
        corrected_sentence: evalData.corrected_sentence,
      });

      if (usedNorms.length > 0 && evalData.score_0_100 >= 60) {
        const { data: matchedWords } = await adminClient
          .schema('core_curriculum')
          .from('vocabulary_words')
          .select('id, normalized_word')
          .in('normalized_word', usedNorms);

        if (matchedWords && matchedWords.length > 0) {
          const nextDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
          await adminClient
            .schema('core_learning')
            .from('vocabulary_progress')
            .upsert(
              matchedWords.map((mw) => ({
                student_id: user.id,
                word_id: mw.id,
                status: 'active',
                interval_days: 7,
                repetitions: 2,
                ease_factor: 2.5,
                due_at: nextDue,
                last_reviewed_at: nowIso,
                updated_at: nowIso,
              })),
              { onConflict: 'student_id,word_id' }
            );
        }
      }

      runInBackground(
        (async () => {
          const { data: inter } = await adminClient
            .schema('core_ai')
            .from('ai_interactions')
            .insert({
              student_id: user.id,
              agent_name: 'VocabSentenceEval',
              status: 'success',
              sanitized_summary: `1 frase, 3 palavras (score ${Math.round(evalData.score_0_100)})`,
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

      return new Response(JSON.stringify({ evaluation: evalData }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ------------------------------------------------------------------------
    // 3. quick_translate — Hierarquia instantânea: Vocab2000 -> DictCache -> IA
    // ------------------------------------------------------------------------
    if (action === 'quick_translate') {
      const rawWord = String(body.word ?? '').replace(/[.,!?;:"'()[\]{}]/g, '').trim();
      const contextSentence = String(body.contextSentence ?? '').trim().slice(0, 300);
      if (!rawWord || rawWord.length > 60) {
        return new Response(JSON.stringify({ error: 'Valid word is required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const norm = rawWord.toLowerCase();

      // Camada 1: 2.000 palavras
      const { data: vocabHit } = await adminClient
        .schema('core_curriculum')
        .from('vocabulary_words')
        .select('id, word, translation_pt, ipa, part_of_speech, example_en, example_pt')
        .eq('normalized_word', norm)
        .maybeSingle();

      if (vocabHit) {
        return new Response(
          JSON.stringify({
            word: vocabHit.word,
            translation_pt: vocabHit.translation_pt,
            ipa: vocabHit.ipa,
            part_of_speech: vocabHit.part_of_speech,
            example_en: vocabHit.example_en,
            example_pt: vocabHit.example_pt,
            vocabWordId: vocabHit.id,
            source: 'vocabulary_2000',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Camada 2: dictionary_cache global
      const { data: cacheHit } = await adminClient
        .schema('core_curriculum')
        .from('dictionary_cache')
        .select('word, translation_pt, ipa, part_of_speech, example_en, example_pt')
        .eq('normalized_word', norm)
        .maybeSingle();

      if (cacheHit) {
        return new Response(
          JSON.stringify({ ...cacheHit, vocabWordId: null, source: 'dictionary_cache' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Camada 3: Gemini Flash Lite (thinkingBudget=0) + salva no cache global
      const result = await provider.generateStructured(QuickTranslateSchema, {
        systemPrompt: `Translate the English word/expression to Brazilian Portuguese accurately.
Return ONLY JSON: { "word": string, "translation_pt": string, "ipa": string, "part_of_speech": string, "example_en": string, "example_pt": string }.`,
        userPrompt: contextSentence
          ? `Word: "${rawWord}"\nContext: "${contextSentence}"`
          : `Word: "${rawWord}"`,
        temperature: 0.1,
        maxOutputTokens: 250,
        disableThinking: true,
      });

      const entry = {
        normalized_word: norm,
        word: result.data.word || rawWord,
        translation_pt: result.data.translation_pt,
        ipa: result.data.ipa,
        part_of_speech: result.data.part_of_speech,
        example_en: result.data.example_en,
        example_pt: result.data.example_pt,
      };

      runInBackground(
        adminClient.schema('core_curriculum').from('dictionary_cache').upsert(entry, {
          onConflict: 'normalized_word',
        })
      );

      return new Response(
        JSON.stringify({ ...entry, vocabWordId: null, source: 'gemini_live' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ------------------------------------------------------------------------
    // 4. verb_matrix — Matriz permanente dos 13 Tempos Verbais (1x por verbo)
    // ------------------------------------------------------------------------
    if (action === 'verb_matrix') {
      const wordId = typeof body.wordId === 'string' ? body.wordId.trim() : '';
      const rawWord = typeof body.word === 'string' ? body.word.trim().toLowerCase() : '';

      if (!wordId && !rawWord) {
        return new Response(JSON.stringify({ error: 'wordId or word is required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let wordQuery = adminClient
        .schema('core_curriculum')
        .from('vocabulary_words')
        .select('id, word, normalized_word, part_of_speech, cefr_level, ipa, translation_pt');

      if (wordId) {
        wordQuery = wordQuery.eq('id', wordId);
      } else {
        wordQuery = wordQuery.eq('normalized_word', rawWord);
      }

      const { data: vocabRow, error: vocabErr } = await wordQuery.maybeSingle();
      if (vocabErr || !vocabRow) {
        return new Response(JSON.stringify({ error: 'Verbo não encontrado no vocabulário.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: cachedMatrix } = await adminClient
        .schema('core_curriculum')
        .from('vocabulary_verb_matrices')
        .select('*')
        .eq('word_id', vocabRow.id)
        .maybeSingle();

      if (cachedMatrix && Array.isArray(cachedMatrix.tenses) && cachedMatrix.tenses.length > 0) {
        return new Response(JSON.stringify({ matrix: cachedMatrix, cached: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const result = await provider.generateStructured(VerbMatrixSchema, {
        systemPrompt: `You are an expert English grammar teacher for Brazilian learners at JVX SPEAK.
Build a visual "13-Tense Contrast Matrix" for the given English verb/phrasal verb, using ONE single relatable everyday or work anchor phrase (subject "I") repeated across ALL 13 tenses so the learner sees the exact structural contrast.

Exact 13 tenses in order:
1. key: "simple_present", name: "Simple Present", group: "present", essential: true
2. key: "present_continuous", name: "Present Continuous", group: "present", essential: true
3. key: "simple_past", name: "Simple Past", group: "past", essential: true
4. key: "past_continuous", name: "Past Continuous", group: "past", essential: false
5. key: "present_perfect", name: "Present Perfect", group: "present", essential: false
6. key: "present_perfect_continuous", name: "Present Perfect Continuous", group: "present", essential: false
7. key: "past_perfect", name: "Past Perfect", group: "past", essential: false
8. key: "past_perfect_continuous", name: "Past Perfect Continuous", group: "past", essential: false
9. key: "future_will", name: "Will (Future)", group: "future", essential: true
10. key: "future_going_to", name: "Going to", group: "future", essential: true
11. key: "future_continuous", name: "Future Continuous", group: "future", essential: false
12. key: "future_perfect", name: "Future Perfect", group: "future", essential: false
13. key: "conditional_would", name: "Would (Conditional)", group: "conditional", essential: true

Rules:
- Keep every English sentence natural, short (6-11 words), and centered on the SAME anchor phrase.
- For each polarity (affirmative, negative, question), set *_highlight to the EXACT substring inside *_en representing the verb/auxiliary phrase (e.g. "I'm arriving" -> highlight "'m arriving" or "am arriving"; "Do I arrive" -> highlight "Do ... arrive" NO, highlight a single contiguous substring that exists verbatim inside *_en, e.g. "arrive", "was arriving", "have arrived", "don't arrive", "didn't arrive", "Do I arrive").
- Provide natural Brazilian Portuguese translations in *_pt.
- Provide a super concise 1-line usage_tip_pt (max 10 words, e.g. "Rotina, hábitos e fatos.").
- Use US IPA between slashes in "ipa".
- For phrasal verbs like "give up", keep the particle consistent in principal parts (give up / gave up / given up / giving up).
- Return ONLY valid JSON matching the requested schema.`,
        userPrompt: `Verb: "${vocabRow.word}" (${vocabRow.part_of_speech}, CEFR ${vocabRow.cefr_level}, PT: "${vocabRow.translation_pt}")`,
        temperature: 0.25,
        maxOutputTokens: 3600,
        timeoutMs: 35000,
        disableThinking: true,
      });

      const m = result.data;
      const nowIso = new Date().toISOString();
      const row = {
        word_id: vocabRow.id,
        base_form: m.base_form.trim(),
        past_simple: m.past_simple.trim(),
        past_participle: m.past_participle.trim(),
        gerund: m.gerund.trim(),
        is_irregular: Boolean(m.is_irregular),
        ipa: m.ipa.trim() || vocabRow.ipa || '',
        translation_pt: m.translation_pt.trim() || vocabRow.translation_pt,
        anchor_phrase_pt: m.anchor_phrase_pt.trim(),
        tenses: [...m.tenses].sort((a, b) => a.order - b.order),
        updated_at: nowIso,
      };

      const { error: upErr } = await adminClient
        .schema('core_curriculum')
        .from('vocabulary_verb_matrices')
        .upsert(row, { onConflict: 'word_id' });
      if (upErr) {
        console.error('[ai-vocab-tools] verb_matrix upsert failed:', upErr.message);
      }

      runInBackground(
        (async () => {
          const { data: inter } = await adminClient
            .schema('core_ai')
            .from('ai_interactions')
            .insert({
              student_id: user.id,
              agent_name: 'VerbMatrixBuilder',
              status: 'success',
              sanitized_summary: `13 tenses: ${vocabRow.word}`,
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

      return new Response(JSON.stringify({ matrix: row, cached: false }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[ai-vocab-tools]', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Vocab tools error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
