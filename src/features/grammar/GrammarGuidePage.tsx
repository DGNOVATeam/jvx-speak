import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Headphones,
  Lightbulb,
  Table2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { prefetchAudio, speakEnglish } from '@/lib/speech';
import {
  ContentCard,
  PageContainer,
  PageHeader,
  PrimaryButton,
  ProgressIndicator,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { splitHighlight } from '@/features/vocabulary/verbMatrixUtils';
import { GRAMMAR_PILLARS, type GrammarFormulaPart, type GrammarPillar } from './grammarData';

const STORAGE_KEY = 'jvx-grammar-done-v1';

const TONE_CLASSES: Record<GrammarFormulaPart['tone'], string> = {
  gold: 'bg-[#D4AF37]/20 border-[#D4AF37]/50 text-[#B68D1F] dark:text-[#D4AF37]',
  teal: 'bg-[#22C9A4]/15 border-[#22C9A4]/50 text-[#0F8A70] dark:text-[#22C9A4]',
  rose: 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300',
  sky: 'bg-sky-500/15 border-sky-500/40 text-sky-600 dark:text-sky-300',
  neutral: 'bg-slate-100 dark:bg-[#06152B] border-slate-200 dark:border-[#1F4E79]/50 text-slate-500 dark:text-slate-300',
};

function readDoneIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function GrammarGuidePage() {
  const navigate = useNavigate();
  const [cefrFilter, setCefrFilter] = useState<'ALL' | 'A1' | 'A2' | 'B1' | 'B2'>('ALL');
  const [doneIds, setDoneIds] = useState<string[]>(readDoneIds);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const filteredPillars = useMemo(
    () =>
      cefrFilter === 'ALL'
        ? GRAMMAR_PILLARS
        : GRAMMAR_PILLARS.filter((p) => p.cefr === cefrFilter),
    [cefrFilter]
  );

  const activePillar: GrammarPillar | null = useMemo(
    () => GRAMMAR_PILLARS.find((p) => p.id === activeId) ?? null,
    [activeId]
  );

  const activeIndex = activePillar
    ? GRAMMAR_PILLARS.findIndex((p) => p.id === activePillar.id)
    : -1;

  // Pré-carrega áudios dos exemplos ao abrir um pilar
  useEffect(() => {
    if (!activePillar) return;
    prefetchAudio(activePillar.examples.map((ex) => ({ text: ex.en, speed: 1.0 })));
  }, [activePillar]);

  const markDone = (pillarId: string) => {
    setDoneIds((prev) => {
      if (prev.includes(pillarId)) return prev;
      const next = [...prev, pillarId];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // noop
      }
      return next;
    });
  };

  const openPillar = (pillarId: string) => {
    setActiveId(pillarId);
    setQuizAnswers({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playAudio = async (text: string, key: string, speed?: number) => {
    setPlayingKey(key);
    try {
      await speakEnglish(text, speed);
    } finally {
      window.setTimeout(() => setPlayingKey((k) => (k === key ? null : k)), 450);
    }
  };

  const pct = Math.round((doneIds.length / GRAMMAR_PILLARS.length) * 100);

  return (
    <PageContainer className="space-y-5">
      {!activePillar ? (
        <>
          <PageHeader
            eyebrow="Gramática por Contraste · Sem Textão"
            title="Guia Visual de Gramática (12 Pilares)"
            subtitle="As 12 estruturas que destravam a fala real do A1 ao B2: fórmula visual, armadilhas de brasileiro, áudio e mini-quiz de 30s."
            icon={<Lightbulb className="h-6 w-6 text-[#D4AF37]" />}
          />

          {/* Progresso + Atalho Matriz dos 13 Tempos */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <ContentCard variant="highlight" className="md:col-span-7 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                  Seu progresso nos pilares
                </span>
                <span className="text-xs font-bold text-[#22C9A4]">
                  {doneIds.length} / {GRAMMAR_PILLARS.length} concluídos
                </span>
              </div>
              <ProgressIndicator value={pct} label={`${pct}% do mapa dominado`} tone="gold" />
            </ContentCard>

            <Link
              to="/vocabulary?tab=verbs"
              className="md:col-span-5 group rounded-2xl border border-[#22C9A4]/50 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-[#22C9A4] transition"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-[#22C9A4]/15 text-[#22C9A4] flex items-center justify-center shrink-0">
                  <Table2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#22C9A4]">
                    Complemento Prático
                  </p>
                  <p className="text-sm font-bold text-[#0B1F3B] dark:text-white leading-tight">
                    Matriz dos 13 Tempos nos Verbos
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                    300+ verbos com mesma frase-base, +/-/? e áudio.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22C9A4]">
                Abrir Matriz de Verbos <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>

          {/* Filtros CEFR */}
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'A1', 'A2', 'B1', 'B2'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setCefrFilter(lv)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  cefrFilter === lv
                    ? 'bg-[#D4AF37] text-[#0B1F3B]'
                    : 'bg-white dark:bg-[#0B1F3B] border border-slate-200 dark:border-[#1F4E79]/50 text-slate-600 dark:text-slate-300 hover:border-[#D4AF37]'
                }`}
              >
                {lv === 'ALL' ? 'Todos (12)' : lv}
              </button>
            ))}
          </div>

          {/* Grid dos 12 pilares */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredPillars.map((pillar) => {
              const done = doneIds.includes(pillar.id);
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => openPillar(pillar.id)}
                  className={`text-left rounded-2xl border p-4 space-y-2.5 transition flex flex-col justify-between ${
                    done
                      ? 'border-[#22C9A4]/50 bg-[#22C9A4]/5 dark:bg-[#0B1F3B]'
                      : 'border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] hover:border-[#D4AF37]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#D4AF37]">
                          #{pillar.order}
                        </span>
                        <StatusBadge tone="info" label={pillar.cefr} />
                      </div>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#22C9A4]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Feito
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm text-[#0B1F3B] dark:text-white leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                      {pillar.subtitle}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] pt-1">
                    Estudar regra <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* VISÃO FOCADA DO PILAR */
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0B1F3B] border border-slate-200 dark:border-[#1F4E79]/50 px-3 py-2 text-xs font-bold text-[#0B1F3B] dark:text-slate-100 hover:border-[#D4AF37] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              Todos os 12 pilares
            </button>
            <div className="flex items-center gap-2">
              <StatusBadge tone="info" label={`Pilar #${activePillar.order} · ${activePillar.cefr}`} />
              {doneIds.includes(activePillar.id) && (
                <StatusBadge tone="success" label="Concluído" />
              )}
            </div>
          </div>

          <ContentCard variant="highlight" className="p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="jvx-heading text-xl sm:text-2xl font-extrabold text-[#0B1F3B] dark:text-white">
                {activePillar.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {activePillar.summaryPt}
              </p>
            </div>

            {/* Fórmula visual em blocos */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Fórmula visual
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {activePillar.formulaParts.map((part, i) => (
                  <span
                    key={i}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${TONE_CLASSES[part.tone]}`}
                  >
                    {part.label}
                  </span>
                ))}
              </div>
            </div>
          </ContentCard>

          {/* Armadilha de Brasileiro */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 uppercase tracking-wider">
                <XCircle className="h-3.5 w-3.5" /> Erro comum (BR)
              </span>
              <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white line-through decoration-rose-400">
                {activePillar.brTrap.wrong}
              </p>
            </div>
            <div className="rounded-2xl border border-[#22C9A4]/50 bg-[#22C9A4]/10 p-4 space-y-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#22C9A4] uppercase tracking-wider">
                <CheckCircle2 className="h-3.5 w-3.5" /> Jeito natural
              </span>
              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                {activePillar.brTrap.right}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-300">{activePillar.brTrap.whyPt}</p>
            </div>
          </div>

          {/* 3 Exemplos com áudio */}
          <ContentCard className="p-4 sm:p-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
              3 Exemplos com Áudio (ouça e repita)
            </p>
            <div className="space-y-2.5">
              {activePillar.examples.map((ex, i) => {
                const parts = splitHighlight(ex.en, ex.highlight);
                const k = `${activePillar.id}-ex-${i}`;
                return (
                  <div
                    key={k}
                    className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                        {parts.map((part, pi) =>
                          part.highlighted ? (
                            <span
                              key={pi}
                              className="rounded px-1 bg-rose-500/15 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 font-extrabold"
                            >
                              {part.text}
                            </span>
                          ) : (
                            <span key={pi}>{part.text}</span>
                          )
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-300">{ex.pt}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void playAudio(ex.en, k, 1.0)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/25 transition"
                      >
                        <Volume2 className={`h-3.5 w-3.5 ${playingKey === k ? 'animate-pulse' : ''}`} />
                        1.0x
                      </button>
                      <button
                        type="button"
                        onClick={() => void playAudio(ex.en, `${k}-s`, 0.75)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1F4E79]/50 px-2 py-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-300"
                      >
                        <Headphones className="h-3 w-3" /> 0.75x
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ContentCard>

          {/* Mini-Quiz 30s */}
          <ContentCard className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#22C9A4]">
                Mini-Quiz de 30s (complete para concluir o pilar)
              </p>
              {activePillar.linkToVerbs && (
                <Link
                  to="/vocabulary?tab=verbs"
                  className="text-xs font-bold text-[#D4AF37] hover:underline"
                >
                  Abrir 13 Tempos →
                </Link>
              )}
            </div>

            {activePillar.quiz.map((q, qi) => {
              const picked = quizAnswers[qi];
              const answered = picked !== undefined;
              return (
                <div key={qi} className="space-y-2">
                  <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {q.options.map((opt, oi) => {
                      const isRight = oi === q.correctIndex;
                      const isPicked = picked === oi;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => {
                            const next = { ...quizAnswers, [qi]: oi };
                            setQuizAnswers(next);
                            if (Object.keys(next).length === activePillar.quiz.length) {
                              markDone(activePillar.id);
                            }
                          }}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition ${
                            answered
                              ? isRight
                                ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                                : isPicked
                                  ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                                  : 'border-slate-200 dark:border-[#1F4E79]/40 opacity-60'
                              : 'border-slate-300 dark:border-[#1F4E79]/60 hover:border-[#D4AF37] text-[#0B1F3B] dark:text-white'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && <p className="text-xs text-slate-400">{q.explanationPt}</p>}
                </div>
              );
            })}
          </ContentCard>

          {/* Ações finais + navegação */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PrimaryButton
              onClick={() =>
                navigate(`/tutor?topic=${encodeURIComponent(activePillar.tutorTopic)}`)
              }
            >
              <Bot className="h-4 w-4" />
              Praticar este tema no Tutor IA →
            </PrimaryButton>

            <div className="flex items-center gap-2">
              {activeIndex > 0 && (
                <SecondaryButton
                  size="sm"
                  onClick={() => openPillar(GRAMMAR_PILLARS[activeIndex - 1].id)}
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Anterior
                </SecondaryButton>
              )}
              {activeIndex < GRAMMAR_PILLARS.length - 1 && (
                <SecondaryButton
                  size="sm"
                  onClick={() => openPillar(GRAMMAR_PILLARS[activeIndex + 1].id)}
                >
                  Próximo <ArrowRight className="h-3.5 w-3.5" />
                </SecondaryButton>
              )}
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
