import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookmarkPlus,
  Bot,
  CheckCircle2,
  Headphones,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import {
  playAudioLineAndWait,
  prefetchAudio,
  speakEnglish,
  stopCurrentAudio,
} from '@/lib/speech';
import {
  ContentCard,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import type { JvxDialogueEpisode, JvxDialogueSeries } from './jvxDialoguesData';

interface WordLookup {
  word: string;
  translation_pt: string;
  ipa?: string;
  example_en?: string;
}

const SPEEDS = [0.7, 0.85, 1.0, 1.15] as const;

function loadDoneIds(userId?: string): string[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`jvx-dialogue-done-v1:${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

function saveDoneIds(userId: string | undefined, ids: string[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`jvx-dialogue-done-v1:${userId}`, JSON.stringify(ids));
  } catch {
    // noop
  }
}

export function JvxDialoguePlayer({
  series,
  onBack,
}: {
  series: JvxDialogueSeries;
  onBack: () => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneIds(user?.id));
  const [activeEpisode, setActiveEpisode] = useState<JvxDialogueEpisode>(series.episodes[0]);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopLineIdx, setLoopLineIdx] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number>(1.0);
  const [captionMode, setCaptionMode] = useState<'bilingual' | 'en' | 'hidden'>('bilingual');
  const [autoScroll, setAutoScroll] = useState(true);
  const [tab, setTab] = useState<'captions' | 'warmup' | 'quiz'>('captions');
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [lookup, setLookup] = useState<WordLookup | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const playCtrlRef = useRef<AbortController | null>(null);
  const captionsBoxRef = useRef<HTMLDivElement | null>(null);
  const activeLineElRef = useRef<HTMLDivElement | null>(null);
  const speedRef = useRef(speed);
  const loopIdxRef = useRef<number | null>(null);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    loopIdxRef.current = loopLineIdx;
  }, [loopLineIdx]);

  // Pré-carrega todas as falas do episódio atual em fila silenciosa
  useEffect(() => {
    prefetchAudio(activeEpisode.lines.map((l) => ({ text: l.text_en, lang: 'en-US' })));
  }, [activeEpisode]);

  // Para qualquer áudio ao sair do player
  useEffect(() => {
    return () => {
      playCtrlRef.current?.abort();
      stopCurrentAudio();
    };
  }, []);

  // Heartbeat de estudo enquanto estiver reproduzindo
  useEffect(() => {
    if (!isPlaying || !user) return;
    const timer = window.setInterval(() => {
      void supabase
        .schema('core_learning')
        .rpc('record_study_heartbeat', { p_lesson_id: null, p_seconds: 60 })
        .then(() => undefined, () => undefined);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isPlaying, user]);

  // Auto-scroll suave dentro da caixa de legenda
  useEffect(() => {
    if (!autoScroll || !isPlaying || tab !== 'captions') return;
    const container = captionsBoxRef.current;
    const activeEl = activeLineElRef.current;
    if (!container || !activeEl) return;
    const targetTop =
      activeEl.offsetTop - container.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeLineIdx, autoScroll, isPlaying, tab]);

  const stopPlayback = () => {
    playCtrlRef.current?.abort();
    playCtrlRef.current = null;
    stopCurrentAudio();
    setIsPlaying(false);
  };

  const markEpisodeDone = (episodeId: string) => {
    setDoneIds((prev) => {
      if (prev.includes(episodeId)) return prev;
      const next = [...prev, episodeId];
      saveDoneIds(user?.id, next);
      return next;
    });
  };

  const runSequenceFrom = async (startIdx: number, episode: JvxDialogueEpisode) => {
    playCtrlRef.current?.abort();
    const ctrl = new AbortController();
    playCtrlRef.current = ctrl;
    setIsPlaying(true);

    let idx = Math.max(0, Math.min(episode.lines.length - 1, startIdx));
    while (!ctrl.signal.aborted && idx < episode.lines.length) {
      setActiveLineIdx(idx);
      const line = episode.lines[idx];
      const completed = await playAudioLineAndWait(line.text_en, 'en-US', {
        speed: speedRef.current,
        signal: ctrl.signal,
      });
      if (!completed || ctrl.signal.aborted) break;

      if (loopIdxRef.current === idx) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }

      idx += 1;
      if (idx < episode.lines.length) {
        await new Promise((r) => setTimeout(r, 260));
      } else {
        markEpisodeDone(episode.id);
      }
    }

    if (playCtrlRef.current === ctrl) {
      playCtrlRef.current = null;
      setIsPlaying(false);
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    void runSequenceFrom(activeLineIdx, activeEpisode);
  };

  const handleSelectEpisode = (ep: JvxDialogueEpisode) => {
    stopPlayback();
    setActiveEpisode(ep);
    setActiveLineIdx(0);
    setLoopLineIdx(null);
    setQuizAnswers({});
    setLookup(null);
    setTab('captions');
  };

  const handleJumpToLine = (idx: number) => {
    setLoopLineIdx(null);
    void runSequenceFrom(idx, activeEpisode);
  };

  const handleLoopLine = (idx: number) => {
    if (loopLineIdx === idx && isPlaying) {
      setLoopLineIdx(null);
      stopPlayback();
      return;
    }
    setLoopLineIdx(idx);
    loopIdxRef.current = idx;
    setNotice('Loop Shadowing ativo nessa frase — toque novamente para sair');
    window.setTimeout(() => setNotice(null), 2600);
    void runSequenceFrom(idx, activeEpisode);
  };

  const handleWordClick = async (rawToken: string, contextText: string) => {
    const clean = rawToken.replace(/[.,!?;:"'()[\]{}—–]/g, '').trim();
    if (!clean || clean.length < 2) return;
    setLookupLoading(true);
    setLookup({ word: clean, translation_pt: 'Traduzindo...' });
    try {
      const { data, error } = await supabase.functions.invoke('ai-vocab-tools', {
        body: { action: 'quick_translate', word: clean, contextSentence: contextText.slice(0, 220) },
      });
      if (error || !data) throw new Error('Falha na tradução.');
      setLookup(data as WordLookup);
    } catch {
      setLookup({ word: clean, translation_pt: 'Não foi possível traduzir agora.' });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSaveWordToSrs = async (wordStr: string) => {
    if (!user) return;
    const norm = wordStr.replace(/[.,!?;:"'()[\]{}]/g, '').trim().toLowerCase();
    if (!norm) return;
    const { data: match } = await supabase
      .schema('core_curriculum')
      .from('vocabulary_words')
      .select('id')
      .eq('normalized_word', norm)
      .maybeSingle();

    if (match?.id) {
      await supabase
        .schema('core_learning')
        .from('vocabulary_progress')
        .upsert(
          {
            student_id: user.id,
            word_id: match.id,
            status: 'unknown',
            due_at: new Date().toISOString(),
            interval_days: 0,
            ease_factor: 2.5,
            repetitions: 0,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'student_id,word_id' }
        );
    }
    setNotice(
      match?.id
        ? `"${wordStr}" adicionada às suas 2.000 Palavras!`
        : `"${wordStr}" consultada! Ouça e repita em voz alta.`
    );
    window.setTimeout(() => setNotice(null), 2600);
  };

  const isCompleted = doneIds.includes(activeEpisode.id);
  const progressPct = Math.round(
    ((activeLineIdx + 1) / Math.max(1, activeEpisode.lines.length)) * 100
  );

  return (
    <div className="space-y-5">
      {/* Header da Série */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onBack();
            }}
            className="p-2 rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30 cursor-pointer shrink-0"
            aria-label="Voltar aos podcasts"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#D4AF37] text-[#0B1F3B]">
                {series.cefr_level}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#22C9A4]/15 text-[#22C9A4]">
                🇺🇸 American • Sem Anúncios
              </span>
            </div>
            <h2 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white truncate">
              {series.title}
            </h2>
          </div>
        </div>
        <StatusBadge tone="success" label="Legenda Instantânea" />
      </div>

      {notice && (
        <div className="rounded-xl border border-[#22C9A4]/50 bg-[#22C9A4]/15 px-4 py-2.5 text-xs font-bold text-[#22C9A4] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Lista de episódios (no mobile fica abaixo) */}
        <div className="order-2 lg:order-1 lg:col-span-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            Episódios ({series.episodes.length})
          </p>
          <div className="space-y-2 max-h-80 lg:max-h-[680px] overflow-y-auto pr-1">
            {series.episodes.map((ep, ei) => {
              const active = ep.id === activeEpisode.id;
              const done = doneIds.includes(ep.id);
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => handleSelectEpisode(ep)}
                  className={`w-full text-left rounded-xl border p-3 transition space-y-1 cursor-pointer ${
                    active
                      ? 'border-[#D4AF37] bg-[#D4AF37]/12'
                      : 'border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold text-[#D4AF37]">EP {ei + 1} • {ep.durationLabel}</span>
                    <span className="flex items-center gap-1">
                      <span className="rounded bg-[#22C9A4]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#22C9A4]">
                        Legenda ✓
                      </span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-[#22C9A4]" />}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#0B1F3B] dark:text-white leading-snug">
                    {ep.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                    {ep.title_pt}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Player + Legenda Sincronizada */}
        <div className="order-1 lg:order-2 lg:col-span-8 space-y-4">
          <ContentCard variant="highlight" className="p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C9A4]">
                  JVX Originals • 0% Propagandas • Inglês Americano
                </span>
                <h3 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                  {activeEpisode.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {activeEpisode.title_pt} — {activeEpisode.summary_pt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => markEpisodeDone(activeEpisode.id)}
                className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  isCompleted
                    ? 'border-[#22C9A4]/60 bg-[#22C9A4]/20 text-[#22C9A4]'
                    : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-500 dark:text-slate-300 hover:border-[#22C9A4]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isCompleted ? 'Ouvido' : 'Concluir'}
              </button>
            </div>

            {/* Progresso por fala */}
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-slate-200 dark:bg-[#06152B] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#D4AF37] to-[#22C9A4] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 font-semibold">
                <span>
                  Fala {activeLineIdx + 1} de {activeEpisode.lines.length}
                </span>
                <span>{progressPct}%</span>
              </div>
            </div>

            {/* Controles principais */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <SecondaryButton
                  size="sm"
                  disabled={activeLineIdx <= 0}
                  onClick={() => handleJumpToLine(Math.max(0, activeLineIdx - 1))}
                  aria-label="Fala anterior"
                >
                  <SkipBack className="h-4 w-4" />
                </SecondaryButton>
                <PrimaryButton
                  onClick={handleTogglePlay}
                  className={!isPlaying ? 'jvx-spotlight-ring' : undefined}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isPlaying ? 'Pausar' : 'Ouvir diálogo'}
                </PrimaryButton>
                <SecondaryButton
                  size="sm"
                  disabled={activeLineIdx >= activeEpisode.lines.length - 1}
                  onClick={() =>
                    handleJumpToLine(Math.min(activeEpisode.lines.length - 1, activeLineIdx + 1))
                  }
                  aria-label="Próxima fala"
                >
                  <SkipForward className="h-4 w-4" />
                </SecondaryButton>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                      speed === sp
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'bg-slate-200 dark:bg-[#06152B] text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>
          </ContentCard>

          {/* Legenda Sincronizada estilo Spotify + Warm-up + Quiz */}
          <ContentCard className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-[#1F4E79]/40 pb-2.5">
              {(
                [
                  ['captions', 'Legenda Sincronizada'],
                  ['warmup', 'Warm-up'],
                  ['quiz', 'Quiz & Debate IA'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTab(k)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    tab === k
                      ? 'bg-[#D4AF37] text-[#0B1F3B]'
                      : 'text-slate-500 dark:text-slate-300 hover:bg-[#1F4E79]/30'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'captions' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] p-0.5">
                    {(
                      [
                        ['bilingual', 'EN + PT'],
                        ['en', 'Só Inglês'],
                        ['hidden', 'Ocultar'],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCaptionMode(mode)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                          captionMode === mode
                            ? 'bg-[#D4AF37] text-[#0B1F3B]'
                            : 'text-slate-500 dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAutoScroll((s) => !s)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      autoScroll
                        ? 'border-[#22C9A4]/60 bg-[#22C9A4]/15 text-[#22C9A4]'
                        : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-400'
                    }`}
                  >
                    {autoScroll ? 'Auto-rolar: ON' : 'Auto-rolar: OFF'}
                  </button>
                </div>

                {captionMode === 'hidden' ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] p-6 text-center space-y-2">
                    <Headphones className="h-6 w-6 text-[#D4AF37] mx-auto" />
                    <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                      Modo Desafio (Ouvido Puro)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ouça primeiro sem ler. Toque em <strong>EN + PT</strong> ou <strong>Só Inglês</strong> para conferir!
                    </p>
                  </div>
                ) : (
                  <div
                    ref={captionsBoxRef}
                    className="space-y-2 max-h-[400px] overflow-y-auto pr-1 scroll-smooth"
                  >
                    {activeEpisode.lines.map((line, li) => {
                      const isActive = li === activeLineIdx;
                      const isLooping = loopLineIdx === li;
                      return (
                        <div
                          key={li}
                          ref={isActive ? activeLineElRef : null}
                          onClick={() => handleJumpToLine(li)}
                          className={`rounded-xl border p-3 transition cursor-pointer space-y-1 ${
                            isActive
                              ? 'border-[#D4AF37] bg-[#D4AF37]/15 dark:bg-[#173963] shadow-sm'
                              : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]/85 hover:border-[#D4AF37]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span
                              className={`font-bold uppercase tracking-wider ${
                                line.role === 'A'
                                  ? 'text-[#D4AF37]'
                                  : 'text-[#22C9A4]'
                              }`}
                            >
                              {line.speaker}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoopLine(li);
                              }}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold transition cursor-pointer ${
                                isLooping
                                  ? 'bg-[#22C9A4] text-[#0B1F3B]'
                                  : 'bg-white/60 dark:bg-[#0B1F3B] text-slate-500 dark:text-slate-300 hover:text-[#22C9A4]'
                              }`}
                            >
                              <Repeat className="h-3 w-3" /> {isLooping ? 'Parar loop' : 'Loop'}
                            </button>
                          </div>

                          <p
                            className={`leading-relaxed ${
                              isActive
                                ? 'text-sm sm:text-[15px] font-bold text-[#0B1F3B] dark:text-white'
                                : 'text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {line.text_en.split(/\s+/).map((tok, ti) => (
                              <button
                                key={`${li}-${ti}-${tok}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleWordClick(tok, line.text_en);
                                }}
                                className="mr-1 inline hover:bg-[#D4AF37]/30 hover:text-[#D4AF37] rounded px-0.5 transition text-left"
                              >
                                {tok}
                              </button>
                            ))}
                          </p>

                          {captionMode === 'bilingual' && (
                            <p className="text-xs text-slate-500 dark:text-slate-300 leading-snug">
                              {line.text_pt}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {lookup && (
                  <div className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-3.5 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#D4AF37]">{lookup.word}</span>
                        {lookup.ipa && <span className="text-[11px] font-mono text-slate-400">{lookup.ipa}</span>}
                        {lookupLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />}
                      </div>
                      <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                        {lookup.translation_pt}
                      </p>
                      {lookup.example_en && (
                        <p className="text-xs text-slate-400">{lookup.example_en}</p>
                      )}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void speakEnglish(lookup.word)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] cursor-pointer"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Ouvir
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveWordToSrs(lookup.word)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#22C9A4] cursor-pointer"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" /> + Salvar nas 2.000
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLookup(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {tab === 'warmup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeEpisode.warmup_vocab.map((v) => (
                  <div
                    key={v.word}
                    className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#0B1F3B] dark:text-white">
                        {v.word}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void speakEnglish(v.word)}
                          className="p-1 text-[#D4AF37] hover:bg-[#D4AF37]/15 rounded cursor-pointer"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveWordToSrs(v.word)}
                          className="p-1 text-[#22C9A4] hover:bg-[#22C9A4]/15 rounded cursor-pointer"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-[#D4AF37]">{v.translation_pt}</p>
                    <p className="text-[11px] text-slate-400">{v.context_en}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === 'quiz' && (
              <div className="space-y-5">
                {activeEpisode.quiz.map((q, qi) => {
                  const picked = quizAnswers[qi];
                  const answered = picked !== undefined;
                  return (
                    <div key={qi} className="space-y-2">
                      <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                        {qi + 1}. {q.question_en}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => {
                          const isCorrect = oi === q.correct_index;
                          const isPicked = picked === oi;
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => setQuizAnswers((prev) => ({ ...prev, [qi]: oi }))}
                              className={`rounded-xl border px-3 py-2 text-xs font-semibold text-left transition cursor-pointer ${
                                answered
                                  ? isCorrect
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
                      {answered && <p className="text-xs text-slate-400">{q.explanation_pt}</p>}
                    </div>
                  );
                })}

                <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                    <MessageSquare className="h-4 w-4" /> Prática com Tutor IA
                  </div>
                  <p className="text-sm text-[#0B1F3B] dark:text-slate-100">
                    {activeEpisode.discussion_prompt}
                  </p>
                  <PrimaryButton
                    onClick={() => {
                      stopPlayback();
                      navigate(
                        `/tutor?topic=${encodeURIComponent(`Dialogue Practice: ${activeEpisode.title}`)}`
                      );
                    }}
                  >
                    <Bot className="h-4 w-4" />
                    Praticar este diálogo com o Tutor IA →
                  </PrimaryButton>
                </div>
              </div>
            )}
          </ContentCard>
        </div>
      </div>
    </div>
  );
}
