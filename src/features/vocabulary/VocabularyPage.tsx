import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Flame,
  FolderKanban,
  Loader2,
  Play,
  Search,
  Sparkles,
  Table2,
  Volume2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { speakEnglish } from '@/lib/speech';
import {
  ContentCard,
  PageContainer,
  PageHeader,
  PrimaryButton,
  ProgressIndicator,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import { calculateNextReview, estimateCoveragePct, type VocabStatus } from './srs';
import { DailySessionView } from './DailySessionView';
import { VerbMatrixModal } from './VerbMatrixModal';
import { VerbMatrixView } from './VerbMatrixView';
import { isIrregularVerb, isMatrixVerb } from './verbMatrixUtils';
import type { DailySentenceRow, VocabCategory, VocabProgressRow, VocabWord } from './types';

async function fetchAllVocabWords(): Promise<VocabWord[]> {
  const [page1, page2] = await Promise.all([
    supabase
      .schema('core_curriculum')
      .from('vocabulary_words')
      .select('id, category_id, word, normalized_word, part_of_speech, cefr_level, frequency_rank, ipa, translation_pt, secondary_meanings_pt, example_en, example_pt, business_example_en, business_example_pt, is_enriched')
      .order('frequency_rank', { ascending: true })
      .range(0, 999),
    supabase
      .schema('core_curriculum')
      .from('vocabulary_words')
      .select('id, category_id, word, normalized_word, part_of_speech, cefr_level, frequency_rank, ipa, translation_pt, secondary_meanings_pt, example_en, example_pt, business_example_en, business_example_pt, is_enriched')
      .order('frequency_rank', { ascending: true })
      .range(1000, 1999),
  ]);
  return [...(page1.data ?? []), ...(page2.data ?? [])] as VocabWord[];
}

function buildSessionWordIds(
  pool: VocabWord[],
  progressMap: Map<string, VocabProgressRow>,
  count: number
): string[] {
  const nowMs = Date.now();
  const due = pool.filter((w) => {
    const p = progressMap.get(w.id);
    return p && new Date(p.due_at).getTime() <= nowMs && p.status !== 'active';
  });
  const unseen = pool.filter((w) => !progressMap.has(w.id));
  const fallback = pool.filter((w) => progressMap.get(w.id)?.status !== 'active');

  const picked: string[] = [];
  const seen = new Set<string>();
  for (const w of [...due, ...unseen, ...fallback]) {
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    picked.push(w.id);
    if (picked.length >= count) break;
  }
  return picked;
}

export function VocabularyPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'verbs' ? 'verbs' : 'categories';

  const [tab, setTab] = useState<'session' | 'categories' | 'verbs' | 'history'>(initialTab);
  const [dailyGoal, setDailyGoal] = useState<10 | 15 | 20>(10);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [sessionCategoryId, setSessionCategoryId] = useState<string | null>(null);
  const [sessionWordIds, setSessionWordIds] = useState<string[]>([]);
  const [sessionKey, setSessionKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | VocabStatus | 'new'>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);

  // Verbos (13 tempos)
  const [verbSearch, setVerbSearch] = useState('');
  const [verbTypeFilter, setVerbTypeFilter] = useState<'all' | 'irregular' | 'regular' | 'phrasal'>('all');
  const [selectedVerbId, setSelectedVerbId] = useState<string | null>(null);
  const [modalVerb, setModalVerb] = useState<VocabWord | null>(null);

  useEffect(() => {
    if (searchParams.get('tab') === 'verbs') {
      setTab('verbs');
    }
  }, [searchParams]);

  const { data: enrollment } = useQuery({
    queryKey: ['vocab-enrollment', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('enrollments')
        .select('estimated_cefr_level')
        .eq('student_id', user!.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: categories = [], isLoading: loadingCats } = useQuery({
    queryKey: ['vocab-categories'],
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('vocabulary_categories')
        .select('*')
        .order('order_index', { ascending: true });
      return (data ?? []) as VocabCategory[];
    },
  });

  const { data: words = [], isLoading: loadingWords } = useQuery({
    queryKey: ['vocab-words-all'],
    queryFn: fetchAllVocabWords,
    staleTime: 10 * 60 * 1000,
  });

  const { data: progressRows = [] } = useQuery({
    queryKey: ['vocab-progress', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [p1, p2] = await Promise.all([
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id, status, due_at, interval_days, ease_factor, repetitions, listening_hits, speaking_hits, context_hits, last_reviewed_at')
          .eq('student_id', user!.id)
          .range(0, 999),
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id, status, due_at, interval_days, ease_factor, repetitions, listening_hits, speaking_hits, context_hits, last_reviewed_at')
          .eq('student_id', user!.id)
          .range(1000, 1999),
      ]);
      return [...(p1.data ?? []), ...(p2.data ?? [])] as VocabProgressRow[];
    },
  });

  const { data: sentences = [] } = useQuery({
    queryKey: ['vocab-sentences', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('vocabulary_daily_sentences')
        .select('*')
        .eq('student_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(25);
      return (data ?? []) as DailySentenceRow[];
    },
  });

  const progressMap = useMemo(() => {
    const map = new Map<string, VocabProgressRow>();
    for (const r of progressRows) map.set(r.word_id, r);
    return map;
  }, [progressRows]);

  const stats = useMemo(() => {
    let active = 0;
    let passive = 0;
    let unknown = 0;
    let dueNow = 0;
    const nowMs = Date.now();
    for (const r of progressRows) {
      if (r.status === 'active') active++;
      else if (r.status === 'passive') passive++;
      else unknown++;
      if (new Date(r.due_at).getTime() <= nowMs) dueNow++;
    }
    const coverage = estimateCoveragePct(active, passive);
    const remaining = Math.max(0, words.length - active);
    const monthsLeft = remaining === 0 ? 0 : Math.ceil(remaining / (dailyGoal * 30));
    return { active, passive, unknown, dueNow, coverage, remaining, monthsLeft };
  }, [progressRows, words.length, dailyGoal]);

  const wordsById = useMemo(() => {
    const map = new Map<string, VocabWord>();
    for (const w of words) map.set(w.id, w);
    return map;
  }, [words]);

  const activeSessionWords = useMemo(() => {
    return sessionWordIds
      .map((id) => wordsById.get(id))
      .filter((w): w is VocabWord => Boolean(w));
  }, [sessionWordIds, wordsById]);

  useEffect(() => {
    if (tab === 'session' && sessionWordIds.length === 0 && words.length > 0) {
      const pool = sessionCategoryId
        ? words.filter((w) => w.category_id === sessionCategoryId)
        : words;
      setSessionWordIds(buildSessionWordIds(pool, progressMap, dailyGoal));
    }
  }, [tab, sessionWordIds.length, words, sessionCategoryId, progressMap, dailyGoal]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;
  const sessionCategory = categories.find((c) => c.id === sessionCategoryId) ?? null;

  const filteredCategoryWords = useMemo(() => {
    if (!selectedCategoryId) return [];
    const q = search.trim().toLowerCase();
    return words.filter((w) => {
      if (w.category_id !== selectedCategoryId) return false;
      if (q && !w.word.toLowerCase().includes(q) && !w.translation_pt.toLowerCase().includes(q)) return false;
      if (statusFilter === 'all') return true;
      const prog = progressMap.get(w.id);
      if (statusFilter === 'new') return !prog;
      return prog?.status === statusFilter;
    });
  }, [selectedCategoryId, words, search, statusFilter, progressMap]);

  const handleQuickTriage = async (wordId: string, targetStatus: VocabStatus) => {
    if (!user) return;
    const prev = progressMap.get(wordId);
    const quality = targetStatus === 'active' ? 4 : targetStatus === 'passive' ? 2 : 0;
    const next = calculateNextReview(prev, quality);
    const nowIso = new Date().toISOString();
    const row: VocabProgressRow = {
      word_id: wordId,
      status: targetStatus,
      due_at: next.due_at,
      interval_days: next.interval_days,
      ease_factor: next.ease_factor,
      repetitions: next.repetitions,
      listening_hits: prev?.listening_hits ?? 0,
      speaking_hits: prev?.speaking_hits ?? 0,
      context_hits: prev?.context_hits ?? 0,
      last_reviewed_at: nowIso,
    };

    queryClient.setQueryData<VocabProgressRow[]>(['vocab-progress', user.id], (old = []) => {
      const filtered = old.filter((r) => r.word_id !== wordId);
      return [...filtered, row];
    });

    await supabase
      .schema('core_learning')
      .from('vocabulary_progress')
      .upsert({ student_id: user.id, ...row, updated_at: nowIso }, { onConflict: 'student_id,word_id' });
  };

  const handleStartSession = (catId: string | null, goalOverride?: 10 | 15 | 20) => {
    const goal = goalOverride ?? dailyGoal;
    if (goalOverride) setDailyGoal(goalOverride);
    const pool = catId ? words.filter((w) => w.category_id === catId) : words;
    setSessionWordIds(buildSessionWordIds(pool, progressMap, goal));
    setSessionCategoryId(catId);
    setSessionKey((k) => k + 1);
    setTab('session');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayWord = async (w: VocabWord) => {
    setPlayingId(w.id);
    try {
      await speakEnglish(w.word, 1.0);
    } finally {
      window.setTimeout(() => setPlayingId((id) => (id === w.id ? null : id)), 450);
    }
  };

  const coreCategories = categories.filter((c) => c.source_origin === 'pdf_core');
  const expansionCategories = categories.filter((c) => c.source_origin === 'oxford_longman_expansion');

  const matrixVerbs = useMemo(() => words.filter((w) => isMatrixVerb(w)), [words]);
  const filteredVerbs = useMemo(() => {
    const q = verbSearch.trim().toLowerCase();
    return matrixVerbs.filter((w) => {
      if (q && !w.word.toLowerCase().includes(q) && !w.translation_pt.toLowerCase().includes(q)) return false;
      if (verbTypeFilter === 'phrasal') return w.part_of_speech === 'phrasal_verb';
      if (verbTypeFilter === 'irregular') return isIrregularVerb(w.word);
      if (verbTypeFilter === 'regular') return w.part_of_speech === 'verb' && !isIrregularVerb(w.word);
      return true;
    });
  }, [matrixVerbs, verbSearch, verbTypeFilter]);

  const selectedVerb = selectedVerbId ? wordsById.get(selectedVerbId) ?? null : null;

  const isLoading = loadingCats || loadingWords;

  return (
    <PageContainer className="space-y-4 sm:space-y-6">
      {tab === 'session' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-[#1F4E79]/50 bg-white/90 dark:bg-[#0B1F3B]/90 px-3 py-2.5 backdrop-blur">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setTab('categories')}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#06152B] px-2.5 py-1.5 text-xs font-bold text-[#0B1F3B] dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/40 transition shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span>Voltar</span>
            </button>
            <StatusBadge
              tone="gold"
              label={sessionCategory ? sessionCategory.title : 'Todas as 2.000'}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="hidden sm:inline text-[11px] text-slate-400 mr-1">Meta:</span>
            {([10, 15, 20] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => handleStartSession(sessionCategoryId, g)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  dailyGoal === g
                    ? 'bg-[#D4AF37] text-[#0B1F3B]'
                    : 'bg-slate-100 dark:bg-[#06152B] text-slate-600 dark:text-slate-300 hover:bg-[#1F4E79]/40'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <PageHeader
            eyebrow="Método Paul Nation · Oxford 3000 + Longman 3000 + AWL"
            title="Vocabulário 2000 — Domínio Ativo"
            subtitle="As 2.000 palavras e phrasal verbs que cobrem ~95% do inglês falado com áudio neural, repetição espaçada e prática de fala."
            icon={<BookOpenCheck className="h-6 w-6 text-[#D4AF37]" />}
            actions={
              <PrimaryButton onClick={() => handleStartSession(null)}>
                <Play className="h-4 w-4" />
                Iniciar sessão ({dailyGoal} palavras)
              </PrimaryButton>
            }
          />

          {/* Hero de Cobertura 0% -> 95% */}
          <ContentCard variant="highlight" className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                  Cobertura estimada do inglês falado
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="jvx-heading text-4xl font-extrabold text-[#D4AF37]">
                    {stats.coverage}%
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-300">
                    de 95% · <strong>{stats.active}</strong> / {words.length || 2000} dominadas
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Meta diária:</span>
                {([10, 15, 20] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setDailyGoal(g)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      dailyGoal === g
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'bg-slate-200 dark:bg-[#06152B] text-slate-600 dark:text-slate-300 hover:bg-[#1F4E79]/40'
                    }`}
                  >
                    {g}/dia
                  </button>
                ))}
              </div>
            </div>

            <ProgressIndicator
              value={(stats.coverage / 95) * 100}
              label={`Projeção: ${stats.monthsLeft === 0 ? 'ciclo completo!' : `~${stats.monthsLeft} meses no ritmo de ${dailyGoal}/dia`}`}
              tone="gold"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl bg-white/70 dark:bg-[#06152B]/80 border border-slate-200 dark:border-[#1F4E79]/40 p-3">
                <span className="text-[11px] font-semibold text-[#22C9A4]">✓ Ativas (Domino)</span>
                <p className="text-xl font-bold text-[#0B1F3B] dark:text-white mt-0.5">{stats.active}</p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-[#06152B]/80 border border-slate-200 dark:border-[#1F4E79]/40 p-3">
                <span className="text-[11px] font-semibold text-amber-400">■ Passivas (Conheço)</span>
                <p className="text-xl font-bold text-[#0B1F3B] dark:text-white mt-0.5">{stats.passive}</p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-[#06152B]/80 border border-slate-200 dark:border-[#1F4E79]/40 p-3">
                <span className="text-[11px] font-semibold text-rose-400">✗ Em aprendizado</span>
                <p className="text-xl font-bold text-[#0B1F3B] dark:text-white mt-0.5">{stats.unknown}</p>
              </div>
              <div className="rounded-xl bg-white/70 dark:bg-[#06152B]/80 border border-slate-200 dark:border-[#1F4E79]/40 p-3">
                <span className="text-[11px] font-semibold text-blue-400">Revisões hoje</span>
                <p className="text-xl font-bold text-[#0B1F3B] dark:text-white mt-0.5">{stats.dueNow}</p>
              </div>
            </div>
          </ContentCard>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-[#1F4E79]/40 pb-2">
            <button
              type="button"
              onClick={() => setTab('categories')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'categories'
                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30'
              }`}
            >
              <FolderKanban className="h-4 w-4" />
              25 Categorias & Triagem
            </button>
            <button
              type="button"
              onClick={() => {
                if (sessionWordIds.length === 0) {
                  handleStartSession(sessionCategoryId);
                } else {
                  setTab('session');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30'
              }`}
            >
              <Flame className="h-4 w-4" />
              Sessão Diária (4 Pilares)
            </button>
            <button
              type="button"
              onClick={() => setTab('verbs')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'verbs'
                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30'
              }`}
            >
              <Table2 className="h-4 w-4" />
              Verbos (13 Tempos)
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'history'
                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30'
              }`}
            >
              <CalendarClock className="h-4 w-4" />
              Revisões & Frases IA ({sentences.length})
            </button>
          </div>
        </>
      )}

      {isLoading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
          Carregando as 2.000 palavras...
        </div>
      ) : tab === 'session' && user ? (
        <DailySessionView
          key={sessionKey}
          studentId={user.id}
          sessionWords={activeSessionWords}
          allWordsPool={words}
          progressMap={progressMap}
          cefrLevel={enrollment?.estimated_cefr_level ?? 'A2'}
          onWordUpdated={(updated) => {
            queryClient.setQueryData<VocabWord[]>(['vocab-words-all'], (old = []) =>
              old.map((w) => (w.id === updated.id ? updated : w))
            );
          }}
          onProgressSaved={(wordId, row) => {
            queryClient.setQueryData<VocabProgressRow[]>(['vocab-progress', user.id], (old = []) => [
              ...old.filter((r) => r.word_id !== wordId),
              row,
            ]);
          }}
          onFinishSession={() => {
            void queryClient.invalidateQueries({ queryKey: ['vocab-progress', user.id] });
            void queryClient.invalidateQueries({ queryKey: ['vocab-sentences', user.id] });
            setTab('categories');
          }}
        />
      ) : tab === 'categories' ? (
        selectedCategory ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(null);
                    setSearch('');
                    setStatusFilter('all');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Voltar às 25 categorias
                </button>
                <h2 className="jvx-heading text-xl font-bold text-[#0B1F3B] dark:text-white">
                  {selectedCategory.order_index}. {selectedCategory.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-300">{selectedCategory.description}</p>
              </div>
              <PrimaryButton size="sm" onClick={() => handleStartSession(selectedCategory.id)}>
                <Play className="h-4 w-4" /> Estudar esta categoria
              </PrimaryButton>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar palavra em inglês ou tradução..."
                  className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#0B1F3B] pl-9 pr-3 py-2 text-sm text-[#0B1F3B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {(
                  [
                    ['all', 'Todas'],
                    ['new', 'Novas'],
                    ['unknown', '✗'],
                    ['passive', '■'],
                    ['active', '✓'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStatusFilter(k)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                      statusFilter === k
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'bg-slate-200 dark:bg-[#0B1F3B] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredCategoryWords.map((w) => {
                const prog = progressMap.get(w.id);
                const st = prog?.status ?? null;
                return (
                  <div
                    key={w.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void handlePlayWord(w)}
                        aria-label={`Ouvir ${w.word}`}
                        className="h-9 w-9 rounded-lg bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0 hover:bg-[#D4AF37]/25 transition"
                      >
                        <Volume2 className={`h-4 w-4 ${playingId === w.id ? 'animate-pulse' : ''}`} />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#0B1F3B] dark:text-white truncate">
                            {w.word}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#06152B] text-slate-500 dark:text-slate-400">
                            {w.cefr_level}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-300 truncate">
                          {w.translation_pt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isMatrixVerb(w) && (
                        <button
                          type="button"
                          title="Abrir Matriz dos 13 Tempos"
                          onClick={() => setModalVerb(w)}
                          className="h-8 rounded-lg px-2 text-[10px] font-bold border border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37]/20 transition mr-0.5"
                        >
                          13T
                        </button>
                      )}
                      <button
                        type="button"
                        title="Não sei (✗)"
                        onClick={() => void handleQuickTriage(w.id, 'unknown')}
                        className={`h-8 w-8 rounded-lg text-xs font-bold border transition ${
                          st === 'unknown'
                            ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                            : 'border-slate-200 dark:border-[#1F4E79]/40 text-slate-400 hover:border-rose-400'
                        }`}
                      >
                        ✗
                      </button>
                      <button
                        type="button"
                        title="Conheço mas não uso (■)"
                        onClick={() => void handleQuickTriage(w.id, 'passive')}
                        className={`h-8 w-8 rounded-lg text-xs font-bold border transition ${
                          st === 'passive'
                            ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                            : 'border-slate-200 dark:border-[#1F4E79]/40 text-slate-400 hover:border-amber-400'
                        }`}
                      >
                        ■
                      </button>
                      <button
                        type="button"
                        title="Já domino (✓)"
                        onClick={() => void handleQuickTriage(w.id, 'active')}
                        className={`h-8 w-8 rounded-lg text-xs font-bold border transition ${
                          st === 'active'
                            ? 'bg-[#22C9A4]/20 border-[#22C9A4] text-[#22C9A4]'
                            : 'border-slate-200 dark:border-[#1F4E79]/40 text-slate-400 hover:border-[#22C9A4]'
                        }`}
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                  Expansão Oxford / Longman / Executivo (5 Categorias)
                </h2>
                <StatusBadge tone="gold" label="Alta fluência real" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {expansionCategories.map((cat) => {
                  const catWords = words.filter((w) => w.category_id === cat.id);
                  const mastered = catWords.filter((w) => progressMap.get(w.id)?.status === 'active').length;
                  const pct = catWords.length ? Math.round((mastered / catWords.length) * 100) : 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="text-left rounded-2xl border border-[#D4AF37]/40 bg-white dark:bg-[#0B1F3B] p-4 hover:border-[#D4AF37] transition space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#D4AF37]">
                          #{cat.order_index} · {cat.cefr_range}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {mastered}/{catWords.length}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-[#0B1F3B] dark:text-white">{cat.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {cat.description}
                      </p>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#06152B] overflow-hidden">
                        <div className="h-full bg-[#D4AF37]" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                Base Essencial — 20 Categorias Temáticas
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {coreCategories.map((cat) => {
                  const catWords = words.filter((w) => w.category_id === cat.id);
                  const mastered = catWords.filter((w) => progressMap.get(w.id)?.status === 'active').length;
                  const pct = catWords.length ? Math.round((mastered / catWords.length) * 100) : 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className="text-left rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 hover:border-[#22C9A4] transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#22C9A4]">
                          #{cat.order_index} · {cat.cefr_range}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {mastered}/{catWords.length}
                        </span>
                      </div>
                      <p className="font-bold text-sm text-[#0B1F3B] dark:text-white leading-snug">
                        {cat.title}
                      </p>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#06152B] overflow-hidden">
                        <div className="h-full bg-[#22C9A4]" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )
      ) : tab === 'verbs' ? (
        selectedVerb ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setSelectedVerbId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0B1F3B] border border-slate-200 dark:border-[#1F4E79]/50 px-3 py-2 text-xs font-bold text-[#0B1F3B] dark:text-slate-100 hover:border-[#D4AF37] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D4AF37]" />
              Voltar à lista de verbos ({matrixVerbs.length})
            </button>
            <VerbMatrixView word={selectedVerb} />
          </div>
        ) : (
          <div className="space-y-4">
            <ContentCard variant="highlight" className="p-4 sm:p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="jvx-heading text-base sm:text-lg font-bold text-[#0B1F3B] dark:text-white flex items-center gap-2">
                  <Table2 className="h-5 w-5 text-[#D4AF37]" />
                  Matriz Visual dos 13 Tempos Verbais
                </h2>
                <StatusBadge tone="gold" label={`${matrixVerbs.length} verbos disponíveis`} />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Toque em qualquer verbo para ver a mesma frase-base nos <strong>6 tempos essenciais</strong> ou em todos os <strong>13 tempos</strong>, alternando entre Afirmativa (+), Negativa (−) e Pergunta (?) com áudio e treino rápido.
              </p>
            </ContentCard>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={verbSearch}
                  onChange={(e) => setVerbSearch(e.target.value)}
                  placeholder="Buscar verbo (ex: arrive, go, make, give up)..."
                  className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#0B1F3B] pl-9 pr-3 py-2 text-sm text-[#0B1F3B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                />
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {(
                  [
                    ['all', 'Todos'],
                    ['irregular', 'Irregulares'],
                    ['regular', 'Regulares'],
                    ['phrasal', 'Phrasal'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setVerbTypeFilter(k)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                      verbTypeFilter === k
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'bg-slate-200 dark:bg-[#0B1F3B] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredVerbs.map((w) => {
                const irregular = isIrregularVerb(w.word);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      setSelectedVerbId(w.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-left rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3.5 hover:border-[#D4AF37] transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-sm text-[#0B1F3B] dark:text-white truncate">
                          {w.word}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            w.part_of_speech === 'phrasal_verb'
                              ? 'bg-purple-500/15 text-purple-400'
                              : irregular
                                ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                                : 'bg-[#22C9A4]/15 text-[#22C9A4]'
                          }`}
                        >
                          {w.part_of_speech === 'phrasal_verb'
                            ? 'Phrasal'
                            : irregular
                              ? 'Irreg.'
                              : 'Reg.'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-300 truncate mt-0.5">
                        {w.translation_pt}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#D4AF37] shrink-0">
                      13T →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <ContentCard className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="jvx-heading text-base font-bold text-[#0B1F3B] dark:text-white">
                Suas frases de produção ativa (&ldquo;1 Frase, 3 Palavras&rdquo;)
              </h3>
              <SecondaryButton size="sm" onClick={() => handleStartSession(null)}>
                <Sparkles className="h-4 w-4 text-[#D4AF37]" /> Nova sessão
              </SecondaryButton>
            </div>
            {sentences.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">
                Conclua sua primeira Sessão Diária para criar frases e receber correção do Professor IA.
              </p>
            ) : (
              <div className="space-y-3">
                {sentences.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex gap-1.5 flex-wrap">
                        {(s.target_words ?? []).map((tw) => (
                          <span
                            key={tw}
                            className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37]"
                          >
                            {tw}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#22C9A4]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {s.ai_score}/100
                      </span>
                    </div>
                    <p className="text-sm text-[#0B1F3B] dark:text-white font-medium">
                      {s.student_sentence}
                    </p>
                    {s.corrected_sentence && s.corrected_sentence !== s.student_sentence && (
                      <p className="text-xs text-[#22C9A4]">Correção: {s.corrected_sentence}</p>
                    )}
                    <p className="text-xs text-slate-500 dark:text-slate-300">{s.ai_feedback_pt}</p>
                  </div>
                ))}
              </div>
            )}
          </ContentCard>
        </div>
      )}

      <VerbMatrixModal word={modalVerb} onClose={() => setModalVerb(null)} />
    </PageContainer>
  );
}
