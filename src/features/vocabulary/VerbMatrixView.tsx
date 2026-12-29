import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bot,
  CheckCircle2,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  prefetchAudio,
  speakEnglish,
  startSpeechRecognition,
  type SpeechRecognitionHandle,
} from '@/lib/speech';
import { ContentCard, PrimaryButton, SecondaryButton, StatusBadge } from '@/components/ui';
import { checkSpokenMatch } from './srs';
import {
  isIrregularVerb,
  splitHighlight,
  type TenseGroup,
  type VerbMatrixData,
  type VerbTenseEntry,
} from './verbMatrixUtils';
import type { VocabWord } from './types';

interface VerbMatrixViewProps {
  word: Pick<VocabWord, 'id' | 'word' | 'translation_pt' | 'part_of_speech' | 'cefr_level' | 'ipa'>;
  defaultEssentialOnly?: boolean;
  onClose?: () => void;
}

type Polarity = 'affirmative' | 'negative' | 'question';

const GROUP_STYLES: Record<TenseGroup, { label: string; className: string }> = {
  present: {
    label: 'Presente',
    className: 'bg-[#22C9A4]/15 text-[#22C9A4] border-[#22C9A4]/40',
  },
  past: {
    label: 'Passado',
    className: 'bg-sky-500/15 text-sky-400 border-sky-500/40',
  },
  future: {
    label: 'Futuro',
    className: 'bg-amber-500/15 text-amber-400 border-amber-500/40',
  },
  conditional: {
    label: 'Condicional',
    className: 'bg-purple-500/15 text-purple-400 border-purple-500/40',
  },
};

function getPolarityFields(entry: VerbTenseEntry, polarity: Polarity) {
  if (polarity === 'negative') {
    return {
      en: entry.negative_en,
      highlight: entry.negative_highlight,
      pt: entry.negative_pt,
    };
  }
  if (polarity === 'question') {
    return {
      en: entry.question_en,
      highlight: entry.question_highlight,
      pt: entry.question_pt,
    };
  }
  return {
    en: entry.affirmative_en,
    highlight: entry.affirmative_highlight,
    pt: entry.affirmative_pt,
  };
}

async function extractInvokeError(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      try {
        const json = await ctx.json();
        if (json?.error && typeof json.error === 'string') return json.error;
      } catch {
        // ignore
      }
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function VerbMatrixView({
  word,
  defaultEssentialOnly = true,
}: VerbMatrixViewProps) {
  const navigate = useNavigate();
  const [essentialOnly, setEssentialOnly] = useState(defaultEssentialOnly);
  const [polarity, setPolarity] = useState<Polarity>('affirmative');
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  // Micro-treino "Troca de Tempo" (60s)
  const [drillMode, setDrillMode] = useState(false);
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillScore, setDrillScore] = useState(0);
  const [drillChoice, setDrillChoice] = useState<string | null>(null);
  const [drillFeedback, setDrillFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [drillDone, setDrillDone] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionHandle | null>(null);

  const {
    data: matrix,
    isLoading,
    error,
    refetch,
  } = useQuery<VerbMatrixData>({
    queryKey: ['verb-matrix', word.id],
    staleTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const { data, error: invokeErr } = await supabase.functions.invoke('ai-vocab-tools', {
        body: { action: 'verb_matrix', wordId: word.id },
      });
      if (invokeErr || !data?.matrix) {
        const msg = invokeErr
          ? await extractInvokeError(invokeErr, 'Não foi possível gerar a matriz deste verbo.')
          : 'Resposta vazia ao gerar a matriz deste verbo.';
        throw new Error(msg);
      }
      return data.matrix as VerbMatrixData;
    },
  });

  const visibleTenses = useMemo(() => {
    const list = matrix?.tenses ?? [];
    const sorted = [...list].sort((a, b) => a.order - b.order);
    return essentialOnly ? sorted.filter((t) => t.essential) : sorted;
  }, [matrix, essentialOnly]);

  // JVX Turbo Prefetch: pré-carrega as frases visíveis em background
  useEffect(() => {
    if (!visibleTenses.length) return;
    const items = visibleTenses.map((t) => ({
      text: getPolarityFields(t, polarity).en,
      speed: 1.0,
    }));
    prefetchAudio(items);
  }, [visibleTenses, polarity]);

  const drillQuestions = useMemo(() => {
    if (!matrix?.tenses?.length) return [];
    const pool = essentialOnly
      ? matrix.tenses.filter((t) => t.essential)
      : matrix.tenses;
    const source = pool.length >= 4 ? pool : matrix.tenses;
    const picked = [...source].sort(() => 0.5 - Math.random()).slice(0, 5);
    return picked.map((target) => {
      const distractors = matrix.tenses
        .filter((t) => t.key !== target.key)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
      const options = [target, ...distractors].sort(() => 0.5 - Math.random());
      return { target, options };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix?.word_id, drillMode, essentialOnly]);

  const playAudio = async (text: string, key: string, speed?: number) => {
    if (!text.trim()) return;
    setPlayingKey(key);
    try {
      await speakEnglish(text, speed);
    } finally {
      window.setTimeout(() => setPlayingKey((k) => (k === key ? null : k)), 450);
    }
  };

  const resetDrill = () => {
    setDrillIdx(0);
    setDrillScore(0);
    setDrillChoice(null);
    setDrillFeedback(null);
    setDrillDone(false);
    setSpokenText('');
    setMicError(null);
  };

  const handleToggleMic = (targetSentence: string) => {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    setMicError(null);
    setRecording(true);
    recRef.current = startSpeechRecognition({
      lang: 'en-US',
      mode: 'utterance',
      maxDurationMs: 25000,
      silenceAfterSpeechMs: 2500,
      onTranscribing: (busy) => setTranscribing(busy),
      onInterim: (liveTranscript) => {
        setSpokenText(liveTranscript);
      },
      onResult: (transcript) => {
        setSpokenText(transcript);
        const match = checkSpokenMatch(targetSentence, transcript);
        if (!drillFeedback) {
          setDrillFeedback(match.matched ? 'correct' : 'wrong');
          if (match.matched) setDrillScore((s) => s + 1);
        }
      },
      onError: (msg) => {
        setMicError(msg);
      },
      onEnd: () => {
        setRecording(false);
        recRef.current = null;
      },
    });
  };

  const irregularFlag = matrix?.is_irregular ?? isIrregularVerb(word.word);

  if (isLoading) {
    return (
      <ContentCard variant="elevated" className="p-8 text-center space-y-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#D4AF37] mx-auto" />
        <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
          Montando a matriz dos 13 tempos para &ldquo;{word.word}&rdquo;...
        </p>
        <p className="text-xs text-slate-400">
          Gerado uma única vez pela IA e salvo permanentemente para todos os alunos.
        </p>
      </ContentCard>
    );
  }

  if (error || !matrix) {
    return (
      <ContentCard className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-400">
          {error instanceof Error ? error.message : 'Erro ao carregar matriz verbal.'}
        </p>
        <SecondaryButton size="sm" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" /> Tentar novamente
        </SecondaryButton>
      </ContentCard>
    );
  }

  const activeDrill = drillQuestions[drillIdx];

  return (
    <div className="space-y-4">
      {/* Cabeçalho estilo ficha visual */}
      <ContentCard variant="highlight" className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="jvx-heading text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#0B1F3B] dark:text-white">
                {matrix.base_form}
              </h3>
              <span className="text-base sm:text-lg font-semibold text-slate-500 dark:text-slate-300">
                — {matrix.translation_pt}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <StatusBadge
                tone={irregularFlag ? 'gold' : 'success'}
                label={irregularFlag ? 'Irregular' : 'Regular'}
              />
              <StatusBadge tone="info" label={word.cefr_level} />
              {matrix.ipa && <span className="font-mono text-slate-400">{matrix.ipa}</span>}
              <button
                type="button"
                onClick={() => void playAudio(matrix.base_form, 'hdr-base', 1.0)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-2 py-0.5 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/25 transition"
              >
                <Volume2 className={`h-3.5 w-3.5 ${playingKey === 'hdr-base' ? 'animate-pulse' : ''}`} />
                Ouvir
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const topic = `English verb practice: "${matrix.base_form}" (${matrix.translation_pt}) using different verb tenses (${essentialOnly ? 'Simple Present, Past, Continuous, Will, Going to, Would' : 'Past, Present Perfect, Future, Would'})`;
              navigate(`/tutor?topic=${encodeURIComponent(topic)}`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3 py-2 text-xs font-bold text-[#0B1F3B] hover:brightness-105 transition shrink-0"
          >
            <Bot className="h-4 w-4" />
            Praticar no Tutor IA
          </button>
        </div>

        {/* As 4 formas principais */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {[
            ['Base', matrix.base_form],
            ['Passado', matrix.past_simple],
            ['Particípio', matrix.past_participle],
            ['-ING', matrix.gerund],
          ].map(([label, form]) => (
            <button
              key={label}
              type="button"
              onClick={() => void playAudio(form, `form-${label}`, 0.9)}
              className="rounded-xl border border-[#D4AF37]/30 bg-white/70 dark:bg-[#06152B] px-2.5 py-2 hover:border-[#D4AF37] transition"
            >
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {label}
              </span>
              <span className="block text-sm font-bold text-[#0B1F3B] dark:text-[#D4AF37] mt-0.5 truncate">
                {form}
              </span>
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          <strong className="text-[#22C9A4]">Frase-base (contraste):</strong>{' '}
          {matrix.anchor_phrase_pt}
        </p>
      </ContentCard>

      {/* Controles inteligentes */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] p-1 text-xs">
            <button
              type="button"
              onClick={() => setEssentialOnly(true)}
              className={`rounded-lg px-2.5 py-1.5 font-bold transition ${
                essentialOnly
                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Essenciais (6)
            </button>
            <button
              type="button"
              onClick={() => setEssentialOnly(false)}
              className={`rounded-lg px-2.5 py-1.5 font-bold transition ${
                !essentialOnly
                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                  : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Todos (13)
            </button>
          </div>

          {!drillMode && (
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] p-1 text-xs">
              {(
                [
                  ['affirmative', '+ Afirm.'],
                  ['negative', '− Neg.'],
                  ['question', '? Perg.'],
                ] as const
              ).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPolarity(p)}
                  className={`rounded-lg px-2.5 py-1.5 font-bold transition ${
                    polarity === p
                      ? 'bg-[#22C9A4] text-[#06152B]'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (drillMode) {
              setDrillMode(false);
            } else {
              resetDrill();
              setDrillMode(true);
            }
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition ${
            drillMode
              ? 'border-slate-300 dark:border-[#1F4E79] text-slate-600 dark:text-slate-200'
              : 'border-[#22C9A4]/50 bg-[#22C9A4]/15 text-[#22C9A4] hover:bg-[#22C9A4]/25'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          {drillMode ? 'Voltar à tabela' : 'Treinar este verbo (60s)'}
        </button>
      </div>

      {/* MODO MICRO-TREINO */}
      {drillMode ? (
        drillDone ? (
          <ContentCard variant="elevated" className="p-6 text-center space-y-4">
            <Trophy className="h-10 w-10 text-[#D4AF37] mx-auto" />
            <h4 className="jvx-heading text-xl font-bold text-[#0B1F3B] dark:text-white">
              Treino concluído! {drillScore}/{drillQuestions.length} (+{drillScore * 20} XP)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              Você treinou o contraste de tempos verbais com &ldquo;{matrix.base_form}&rdquo;.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <PrimaryButton size="sm" onClick={resetDrill}>
                <RotateCcw className="h-4 w-4" /> Treinar novamente
              </PrimaryButton>
              <SecondaryButton size="sm" onClick={() => setDrillMode(false)}>
                Ver matriz completa
              </SecondaryButton>
            </div>
          </ContentCard>
        ) : activeDrill ? (
          <ContentCard variant="elevated" className="p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>Desafio {drillIdx + 1} de {drillQuestions.length}</span>
              <span className="text-[#D4AF37]">{drillScore * 20} XP</span>
            </div>

            <div className="rounded-xl bg-slate-100 dark:bg-[#06152B] p-4 text-center space-y-1.5">
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                Como dizer em inglês no tempo:
              </p>
              <p className="text-lg font-extrabold text-[#D4AF37]">{activeDrill.target.name}</p>
              <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                &ldquo;{activeDrill.target.affirmative_pt}&rdquo;
              </p>
              <p className="text-[11px] text-slate-400">{activeDrill.target.usage_tip_pt}</p>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {activeDrill.options.map((opt) => {
                const isRight = opt.key === activeDrill.target.key;
                const picked = drillChoice === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={drillFeedback !== null}
                    onClick={() => {
                      setDrillChoice(opt.key);
                      const ok = isRight;
                      setDrillFeedback(ok ? 'correct' : 'wrong');
                      if (ok) setDrillScore((s) => s + 1);
                      void playAudio(activeDrill.target.affirmative_en, `dr-${opt.key}`);
                    }}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                      drillFeedback
                        ? isRight
                          ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                          : picked
                            ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                            : 'border-slate-200 dark:border-[#1F4E79]/40 opacity-60'
                        : 'border-slate-300 dark:border-[#1F4E79]/60 hover:border-[#D4AF37] text-[#0B1F3B] dark:text-white'
                    }`}
                  >
                    {opt.affirmative_en}
                  </button>
                );
              })}
            </div>

            {/* Opção de treinar falando */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-[#1F4E79]/40">
              <SecondaryButton
                size="sm"
                onClick={() => handleToggleMic(activeDrill.target.affirmative_en)}
              >
                {recording ? <MicOff className="h-4 w-4 text-rose-400" /> : <Mic className="h-4 w-4 text-[#D4AF37]" />}
                {recording ? 'Parar' : transcribing ? 'Analisando...' : 'Ou falar em voz alta'}
              </SecondaryButton>
              {spokenText && (
                <span className="text-xs text-slate-400">
                  Você disse: <strong>&ldquo;{spokenText}&rdquo;</strong>
                </span>
              )}
              {micError && <span className="text-xs text-rose-400">{micError}</span>}
            </div>

            {drillFeedback && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    drillFeedback === 'correct' ? 'text-[#22C9A4]' : 'text-rose-400'
                  }`}
                >
                  {drillFeedback === 'correct' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" /> Correto!
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" /> Certa: {activeDrill.target.affirmative_en}
                    </>
                  )}
                </span>
                <PrimaryButton
                  size="sm"
                  onClick={() => {
                    setDrillChoice(null);
                    setDrillFeedback(null);
                    setSpokenText('');
                    setMicError(null);
                    if (drillIdx + 1 >= drillQuestions.length) {
                      setDrillDone(true);
                    } else {
                      setDrillIdx((i) => i + 1);
                    }
                  }}
                >
                  {drillIdx + 1 >= drillQuestions.length ? 'Ver resultado →' : 'Próxima →'}
                </PrimaryButton>
              </div>
            )}
          </ContentCard>
        ) : null
      ) : (
        /* TABELA VISUAL DOS 6 / 13 TEMPOS */
        <div className="space-y-2.5">
          {visibleTenses.map((entry) => {
            const fields = getPolarityFields(entry, polarity);
            const parts = splitHighlight(fields.en, fields.highlight);
            const style = GROUP_STYLES[entry.group] ?? GROUP_STYLES.present;
            const playKey = `${entry.key}-${polarity}`;

            return (
              <div
                key={entry.key}
                className="rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3.5 sm:p-4 space-y-2 hover:border-[#D4AF37]/50 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[11px] font-extrabold text-[#D4AF37] shrink-0">
                      {entry.order}
                    </span>
                    <span className="text-xs font-extrabold text-[#0B1F3B] dark:text-white truncate">
                      {entry.name}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.className}`}>
                      {style.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void playAudio(fields.en, playKey, 1.0)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-2.5 py-1 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/25 transition"
                      aria-label={`Ouvir ${entry.name}`}
                    >
                      <Volume2 className={`h-3.5 w-3.5 ${playingKey === playKey ? 'animate-pulse' : ''}`} />
                      1.0x
                    </button>
                    <button
                      type="button"
                      onClick={() => void playAudio(fields.en, `${playKey}-s`, 0.75)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#06152B] px-2 py-1 text-[11px] font-bold text-slate-500 dark:text-slate-300 hover:text-[#D4AF37] transition"
                      aria-label={`Ouvir lento ${entry.name}`}
                    >
                      <Headphones className="h-3 w-3" />
                      0.75x
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-base font-semibold text-[#0B1F3B] dark:text-white leading-snug">
                  {parts.map((part, i) =>
                    part.highlighted ? (
                      <span
                        key={i}
                        className="rounded px-1 py-0.5 bg-rose-500/15 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-extrabold"
                      >
                        {part.text}
                      </span>
                    ) : (
                      <span key={i}>{part.text}</span>
                    )
                  )}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{fields.pt}</span>
                  <span className="text-[11px] text-slate-400 italic">{entry.usage_tip_pt}</span>
                </div>
              </div>
            );
          })}

          {essentialOnly && (
            <button
              type="button"
              onClick={() => setEssentialOnly(false)}
              className="w-full rounded-xl border border-dashed border-[#D4AF37]/50 py-2.5 text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37]/10 transition"
            >
              Ver todos os 13 tempos (incluindo Perfect e Future Continuous) ↓
            </button>
          )}
        </div>
      )}
    </div>
  );
}
