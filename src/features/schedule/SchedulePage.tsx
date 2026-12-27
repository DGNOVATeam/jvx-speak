import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Headphones,
  HelpCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import {
  PASSING_SCORE,
  addDaysToDateIso,
  computeLessonTrackState,
  formatShortDatePt,
  getTodaySaoPauloIso,
  toSaoPauloDateIso,
  type LessonProgressRecord,
} from '@/features/curriculum/lessonProgression';

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function formatDateHeadingPt(dateIso: string): string {
  const dt = new Date(`${dateIso}T12:00:00Z`);
  return dt.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function SchedulePage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const activeCourseId = profile?.active_course_id ?? '11111111-1111-1111-1111-111111111111';

  const [todayIso] = useState(() => getTodaySaoPauloIso());
  const [selectedDate, setSelectedDate] = useState(() => todayIso);
  const [viewYear, setViewYear] = useState(() => Number(todayIso.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(todayIso.slice(5, 7)) - 1);
  const [showMethod, setShowMethod] = useState(false);
  const [scheduleLessonId, setScheduleLessonId] = useState<string>('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [busyLessonId, setBusyLessonId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['study-calendar', user?.id, activeCourseId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [
        presenceRes,
        prefsRes,
        lessonProgressRes,
        lessonsRes,
        reviewsRes,
        competenciesRes,
        lessonCompsRes,
        vocabRes,
        podcastRes,
      ] = await Promise.all([
        supabase
          .schema('core_learning')
          .from('daily_presence')
          .select('activity_date, seconds_spent, last_lesson_id')
          .eq('student_id', user!.id)
          .order('activity_date', { ascending: false })
          .limit(180),
        supabase
          .schema('core_identity')
          .from('student_preferences')
          .select('daily_minutes_goal')
          .eq('student_id', user!.id)
          .maybeSingle(),
        supabase
          .schema('core_learning')
          .from('lesson_progress')
          .select('*')
          .eq('student_id', user!.id),
        supabase
          .schema('core_curriculum')
          .from('lessons')
          .select('id, title, order_index, estimated_minutes, unit:units(order_index, course_id, title, cefr_level)')
          .eq('is_published', true),
        supabase
          .schema('core_learning')
          .from('review_schedule')
          .select('*')
          .eq('student_id', user!.id)
          .order('due_at', { ascending: true }),
        supabase
          .schema('core_curriculum')
          .from('competencies')
          .select('id, code, title, cefr_level'),
        supabase
          .schema('core_curriculum')
          .from('lesson_competencies')
          .select('lesson_id, competency_id'),
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id, last_reviewed_at, updated_at')
          .eq('student_id', user!.id),
        supabase
          .schema('core_learning')
          .from('podcast_progress')
          .select('episode_id, updated_at, completed')
          .eq('student_id', user!.id),
      ]);

      return {
        presence: presenceRes.data ?? [],
        dailyMinutesGoal: prefsRes.data?.daily_minutes_goal ?? 20,
        lessonProgress: (lessonProgressRes.data ?? []) as LessonProgressRecord[],
        lessons: lessonsRes.data ?? [],
        reviews: reviewsRes.data ?? [],
        competencies: competenciesRes.data ?? [],
        lessonComps: lessonCompsRes.data ?? [],
        vocabProgress: vocabRes.data ?? [],
        podcastProgress: podcastRes.data ?? [],
      };
    },
  });

  const presenceByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data?.presence ?? []) {
      map.set(row.activity_date, Math.round(Number(row.seconds_spent ?? 0) / 60));
    }
    return map;
  }, [data?.presence]);

  const progressMap = useMemo(
    () => new Map((data?.lessonProgress ?? []).map((r) => [r.lesson_id, r])),
    [data?.lessonProgress]
  );

  const courseLessons = useMemo(
    () =>
      (data?.lessons ?? [])
        .filter((l) => (l.unit as { course_id?: string } | null)?.course_id === activeCourseId)
        .map((l) => {
          const unit = l.unit as {
            order_index?: number;
            title?: string;
            cefr_level?: string;
          } | null;
          return {
            id: l.id,
            title: l.title,
            unitOrder: unit?.order_index ?? 0,
            lessonOrder: (l as { order_index?: number }).order_index ?? 0,
            unitTitle: unit?.title,
            cefrLevel: unit?.cefr_level,
            estimatedMinutes: (l as { estimated_minutes?: number }).estimated_minutes,
          };
        }),
    [data?.lessons, activeCourseId]
  );

  const trackState = useMemo(
    () =>
      computeLessonTrackState(courseLessons, progressMap, {
        isAdmin: profile?.role === 'admin',
      }),
    [courseLessons, progressMap, profile?.role]
  );

  const compMap = useMemo(
    () => new Map((data?.competencies ?? []).map((c) => [c.id, c])),
    [data?.competencies]
  );
  const lessonByComp = useMemo(
    () => new Map((data?.lessonComps ?? []).map((lc) => [lc.competency_id, lc.lesson_id])),
    [data?.lessonComps]
  );

  const vocabCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of data?.vocabProgress ?? []) {
      const ts = v.last_reviewed_at ?? v.updated_at;
      if (!ts) continue;
      const d = toSaoPauloDateIso(ts);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
    return map;
  }, [data?.vocabProgress]);

  const podcastCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of data?.podcastProgress ?? []) {
      if (!p.updated_at) continue;
      const d = toSaoPauloDateIso(p.updated_at);
      map.set(d, (map.get(d) ?? 0) + 1);
    }
    return map;
  }, [data?.podcastProgress]);

  const manualReviewDates = useMemo(() => {
    const map = new Map<string, typeof trackState.items>();
    for (const item of trackState.items) {
      const revDate = item.progress?.review_marked_for;
      if (!revDate) continue;
      const list = map.get(revDate) ?? [];
      list.push(item);
      map.set(revDate, list);
    }
    return map;
  }, [trackState]);

  const srsByDate = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['reviews']>();
    for (const rev of data?.reviews ?? []) {
      if (rev.status !== 'pending') continue;
      const d = toSaoPauloDateIso(rev.due_at);
      const list = map.get(d) ?? [];
      list.push(rev);
      map.set(d, list);
    }
    return map;
  }, [data?.reviews]);

  const dailyMinutesGoal = data?.dailyMinutesGoal ?? 20;
  const currentMonthKey = toMonthKey(viewYear, viewMonth);

  const monthStats = useMemo(() => {
    let activeDays = 0;
    let totalMinutes = 0;
    for (const [dateIso, mins] of presenceByDate.entries()) {
      if (dateIso.startsWith(currentMonthKey) && mins > 0) {
        activeDays += 1;
        totalMinutes += mins;
      }
    }

    const activeDateSet = new Set(
      Array.from(presenceByDate.entries())
        .filter(([, mins]) => mins > 0)
        .map(([d]) => d)
    );
    let streak = 0;
    let cursor = activeDateSet.has(todayIso) ? todayIso : addDaysToDateIso(todayIso, -1);
    while (activeDateSet.has(cursor)) {
      streak += 1;
      cursor = addDaysToDateIso(cursor, -1);
    }

    const pendingManual = trackState.items.filter((i) => Boolean(i.progress?.review_marked_for)).length;
    const pendingSrs = (data?.reviews ?? []).filter((r) => r.status === 'pending').length;

    return {
      activeDays,
      totalMinutes,
      streak,
      pendingReviews: pendingManual + pendingSrs,
    };
  }, [presenceByDate, currentMonthKey, todayIso, trackState, data?.reviews]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startWeekday = firstDay.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<{ dateIso: string; day: number } | null> = [];

    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateIso = `${currentMonthKey}-${String(d).padStart(2, '0')}`;
      cells.push({ dateIso, day: d });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth, currentMonthKey]);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(null), 3500);
  };

  const updateLessonReviewDate = async (lessonId: string, nextDate: string | null, notice: string) => {
    if (!user?.id || busyLessonId) return;
    setBusyLessonId(lessonId);
    try {
      const existing = progressMap.get(lessonId);
      const nowIso = new Date().toISOString();
      await supabase
        .schema('core_learning')
        .from('lesson_progress')
        .upsert(
          {
            student_id: user.id,
            lesson_id: lessonId,
            status: existing?.status ?? 'in_progress',
            input_done: existing?.input_done ?? false,
            fixation_done: existing?.fixation_done ?? false,
            dialogue_done: existing?.dialogue_done ?? false,
            best_score: existing?.best_score ?? 0,
            attempts_count: existing?.attempts_count ?? 0,
            completed_at: existing?.completed_at ?? null,
            last_practiced_at: existing?.last_practiced_at ?? nowIso,
            review_marked_for: nextDate,
            updated_at: nowIso,
          },
          { onConflict: 'student_id,lesson_id' }
        );

      queryClient.invalidateQueries({ queryKey: ['study-calendar'] });
      queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      showNotice(notice);
    } finally {
      setBusyLessonId(null);
    }
  };

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(Number(todayIso.slice(0, 4)));
    setViewMonth(Number(todayIso.slice(5, 7)) - 1);
    setSelectedDate(todayIso);
  };

  if (isLoading) {
    return <div className="text-sm text-slate-500">Carregando seu calendário de estudos...</div>;
  }

  const selectedMinutes = presenceByDate.get(selectedDate) ?? 0;
  const selectedGoalPct = Math.min(100, Math.round((selectedMinutes / Math.max(1, dailyMinutesGoal)) * 100));
  const selectedVocabCount = vocabCountByDate.get(selectedDate) ?? 0;
  const selectedPodcastCount = podcastCountByDate.get(selectedDate) ?? 0;

  const selectedDayLessons = trackState.items.filter((item) => {
    const p = item.progress;
    if (!p) return false;
    const practicedDay = toSaoPauloDateIso(p.last_practiced_at);
    const completedDay = p.completed_at ? toSaoPauloDateIso(p.completed_at) : null;
    return practicedDay === selectedDate || completedDay === selectedDate;
  });

  const selectedManualReviews = manualReviewDates.get(selectedDate) ?? [];
  const selectedSrsReviews = (data?.reviews ?? []).filter((rev) => {
    if (rev.status !== 'pending') return false;
    const dueDay = toSaoPauloDateIso(rev.due_at);
    if (selectedDate === todayIso) {
      return dueDay <= todayIso;
    }
    return dueDay === selectedDate;
  });

  const upcomingManualReviews = trackState.items
    .filter((item) => Boolean(item.progress?.review_marked_for))
    .sort((a, b) =>
      (a.progress?.review_marked_for ?? '').localeCompare(b.progress?.review_marked_for ?? '')
    );

  const upcomingSrsReviews = (data?.reviews ?? []).filter((r) => r.status === 'pending');

  const schedulableLessons = trackState.items.filter((item) => !item.isLocked);
  const chosenScheduleLessonId =
    scheduleLessonId || trackState.currentItem?.id || schedulableLessons[0]?.id || '';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0B1F3B] dark:text-white flex items-center gap-2">
            <CalendarIcon className="h-6 w-6 text-[#D4AF37]" />
            Meu Plano & Calendário
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-300">
            Acompanhe o tempo estudado por dia, o que você concluiu e suas revisões agendadas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3.5 py-2 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:bg-[#D4AF37]/20 transition shrink-0 cursor-pointer"
        >
          <HelpCircle className="h-4 w-4" />
          <span>Como funciona o Método JVX (1 min)</span>
          {showMethod ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {showMethod && (
        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3B] dark:text-white">
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
            A regra simples para evoluir todo dia
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {[
              { step: '1. Input & Áudio', text: 'Ouça os chunks e o glossário na velocidade confortável (0.7x a 1.15x).' },
              { step: '2. Fixação (XP)', text: 'Faça o mini-jogo rápido para fixar vocabulário e ordem das frases.' },
              { step: '3. Prática com IA', text: 'Converse com a Teacher IA montando suas próprias frases.' },
              { step: `4. Nota ≥ ${PASSING_SCORE}%`, text: 'Concluiu o Exercício Final com ≥ 70%? A próxima lição abre na hora + você agenda revisões!' },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#06152B] p-3 space-y-1"
              >
                <p className="font-bold text-[#9A7B16] dark:text-[#D4AF37]">{item.step}</p>
                <p className="text-slate-600 dark:text-slate-300 leading-snug">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {actionNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          ✓ {actionNotice}
        </div>
      )}

      {/* 4 Mini-KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3 text-center">
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-300">
            Dias ativos (mês)
          </span>
          <span className="block mt-0.5 text-xl font-extrabold text-emerald-500">
            {monthStats.activeDays}
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3 text-center">
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-300">
            Tempo no mês
          </span>
          <span className="block mt-0.5 text-xl font-extrabold text-[#D4AF37]">
            {monthStats.totalMinutes} min
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3 text-center">
          <span className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-300">
            <Flame className="h-3.5 w-3.5 text-amber-400" /> Sequência
          </span>
          <span className="block mt-0.5 text-xl font-extrabold text-amber-500">
            {monthStats.streak}d
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-3 text-center">
          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-300">
            Revisões pendentes
          </span>
          <span className="block mt-0.5 text-xl font-extrabold text-[#0B1F3B] dark:text-white">
            {monthStats.pendingReviews}
          </span>
        </div>
      </div>

      {/* Grid: Calendário Mensal + Diário do Dia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calendário Mensal */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 hover:border-[#D4AF37] transition cursor-pointer"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="px-2 text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white min-w-[140px] text-center">
                {MONTH_NAMES_PT[viewMonth]} {viewYear}
              </h2>
              <button
                type="button"
                onClick={goNextMonth}
                className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 hover:border-[#D4AF37] transition cursor-pointer"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={goToday}
              className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:bg-[#D4AF37]/20 transition cursor-pointer"
            >
              Hoje
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] font-bold text-slate-400">
            {WEEKDAYS.map((wd, idx) => (
              <div key={`${wd}-${idx}`} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-12 sm:h-14" />;
              }
              const mins = presenceByDate.get(cell.dateIso) ?? 0;
              const hitGoal = mins >= dailyMinutesGoal;
              const partial = mins > 0 && !hitGoal;
              const hasManualReview = (manualReviewDates.get(cell.dateIso)?.length ?? 0) > 0;
              const hasSrsReview = (srsByDate.get(cell.dateIso)?.length ?? 0) > 0;
              const isSelected = cell.dateIso === selectedDate;
              const isToday = cell.dateIso === todayIso;

              return (
                <button
                  key={cell.dateIso}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateIso)}
                  className={`h-12 sm:h-14 rounded-xl border p-1 flex flex-col items-center justify-between transition cursor-pointer ${
                    isSelected
                      ? 'border-[#D4AF37] bg-[#D4AF37]/15 shadow-sm'
                      : hitGoal
                      ? 'border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400'
                      : partial
                      ? 'border-amber-400/40 bg-amber-500/10 hover:border-amber-400'
                      : 'border-slate-200/80 dark:border-[#1F4E79]/30 bg-slate-50/70 dark:bg-[#06152B]/60 hover:border-[#D4AF37]/50'
                  }`}
                >
                  <span
                    className={`text-[11px] sm:text-xs font-bold leading-none ${
                      isToday ? 'text-[#9A7B16] dark:text-[#D4AF37]' : 'text-[#0B1F3B] dark:text-white'
                    }`}
                  >
                    {cell.day}
                  </span>

                  <div className="flex items-center justify-center gap-1 min-h-[14px]">
                    {mins > 0 && (
                      <span
                        className={`text-[9px] sm:text-[10px] font-bold leading-none ${
                          hitGoal ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {mins}m
                      </span>
                    )}
                    {(hasManualReview || hasSrsReview) && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0"
                        title="Revisão agendada"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-[#1F4E79]/30 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Meta batida (≥ {dailyMinutesGoal}m)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Estudo parcial
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Revisão agendada
            </span>
          </div>
        </div>

        {/* Diário do Dia Selecionado */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A7B16] dark:text-[#D4AF37]">
              {selectedDate === todayIso ? 'Diário de Hoje' : 'Diário do Dia'}
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#0B1F3B] dark:text-white capitalize">
              {formatDateHeadingPt(selectedDate)}
            </h2>
          </div>

          {/* Tempo estudado */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-[#D4AF37]" /> Tempo estudado
              </span>
              <span className="font-bold text-[#0B1F3B] dark:text-white">
                {selectedMinutes} / {dailyMinutesGoal} min
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  selectedMinutes >= dailyMinutesGoal ? 'bg-emerald-500' : 'bg-[#D4AF37]'
                }`}
                style={{ width: `${selectedGoalPct}%` }}
              />
            </div>
          </div>

          {/* O que estudou */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Atividade registrada
            </h3>
            {selectedDayLessons.length === 0 &&
            selectedVocabCount === 0 &&
            selectedPodcastCount === 0 &&
            selectedMinutes === 0 ? (
              <p className="text-xs text-slate-400">
                Nenhum estudo registrado nesta data.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedDayLessons.map((item) => (
                  <Link
                    key={item.id}
                    to={`/lessons/${item.id}`}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 flex items-center justify-between gap-2 hover:border-emerald-500 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="h-4 w-4 text-emerald-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B1F3B] dark:text-white truncate">
                          Lição {item.sequenceNumber}: {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-300">
                          {item.isCompleted
                            ? `Concluída · Nota ${Math.round(item.bestScore)}%`
                            : 'Praticada'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  </Link>
                ))}

                {selectedVocabCount > 0 && (
                  <div className="rounded-xl border border-[#22C9A4]/30 bg-[#22C9A4]/5 p-3 flex items-center gap-2 text-xs">
                    <CheckCircle2 className="h-4 w-4 text-[#22C9A4] shrink-0" />
                    <span className="font-semibold text-[#0B1F3B] dark:text-white">
                      {selectedVocabCount} palavra(s) praticada(s) no Vocabulário 2000
                    </span>
                  </div>
                )}

                {selectedPodcastCount > 0 && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 flex items-center gap-2 text-xs">
                    <Headphones className="h-4 w-4 text-amber-400 shrink-0" />
                    <span className="font-semibold text-[#0B1F3B] dark:text-white">
                      {selectedPodcastCount} episódio(s) de podcast ouvido(s)
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Revisões deste dia */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-[#1F4E79]/30">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
              Revisões para este dia
            </h3>

            {selectedManualReviews.length === 0 && selectedSrsReviews.length === 0 ? (
              <p className="text-xs text-slate-400">
                Nenhuma revisão agendada para esta data.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedManualReviews.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-indigo-400/40 bg-indigo-500/10 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                          <Bookmark className="h-3 w-3" /> Revisão Marcada
                        </span>
                        <p className="text-xs font-bold text-[#0B1F3B] dark:text-white">
                          Lição {item.sequenceNumber}: {item.title}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Link
                        to={`/lessons/${item.id}`}
                        className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-[11px] font-bold text-white transition"
                      >
                        Revisar Agora →
                      </Link>
                      <button
                        type="button"
                        disabled={busyLessonId === item.id}
                        onClick={() =>
                          void updateLessonReviewDate(
                            item.id,
                            addDaysToDateIso(selectedDate, 3),
                            `Revisão adiada para ${formatShortDatePt(addDaysToDateIso(selectedDate, 3))}.`
                          )
                        }
                        className="rounded-lg border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#06152B] px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                      >
                        +3 dias
                      </button>
                      <button
                        type="button"
                        disabled={busyLessonId === item.id}
                        onClick={() =>
                          void updateLessonReviewDate(item.id, null, 'Revisão marcada como concluída!')
                        }
                        className="rounded-lg border border-emerald-500/50 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer"
                      >
                        Concluir ✓
                      </button>
                    </div>
                  </div>
                ))}

                {selectedSrsReviews.map((rev) => {
                  const comp = compMap.get(rev.competency_id);
                  const lessonId = lessonByComp.get(rev.competency_id);
                  const isOverdue = toSaoPauloDateIso(rev.due_at) <= todayIso;
                  return (
                    <div
                      key={rev.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${
                        isOverdue
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                          <AlertCircle className="h-3 w-3" /> Revisão Automática (SRS)
                        </span>
                        <p className="text-xs font-bold text-[#0B1F3B] dark:text-white truncate">
                          {comp?.title ?? 'Competência'}
                        </p>
                      </div>
                      {lessonId && (
                        <Link
                          to={`/lessons/${lessonId}`}
                          className="shrink-0 rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition"
                        >
                          Revisar
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Agendar Revisão Manual + Próximas Revisões */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B1F3B] dark:text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#D4AF37]" />
            Agendar revisão manual
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            Escolha uma lição desbloqueada e coloque um lembrete direto no seu Calendário:
          </p>
          <select
            value={chosenScheduleLessonId}
            onChange={(e) => setScheduleLessonId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-3 py-2.5 text-xs font-semibold text-[#0B1F3B] dark:text-white"
          >
            {schedulableLessons.map((item) => (
              <option key={item.id} value={item.id}>
                Lição {item.sequenceNumber}: {item.title}
                {item.isCompleted ? ` (Concluída · ${Math.round(item.bestScore)}%)` : ''}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Amanhã', days: 1 },
              { label: '+3 dias', days: 3 },
              { label: '+7 dias', days: 7 },
            ].map((opt) => (
              <button
                key={opt.days}
                type="button"
                disabled={!chosenScheduleLessonId || busyLessonId === chosenScheduleLessonId}
                onClick={() => {
                  const targetDate = addDaysToDateIso(todayIso, opt.days);
                  void updateLessonReviewDate(
                    chosenScheduleLessonId,
                    targetDate,
                    `Revisão agendada para ${formatShortDatePt(targetDate)}!`
                  );
                }}
                className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3 py-2 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B1F3B] transition cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
            Próximas revisões ({upcomingManualReviews.length + upcomingSrsReviews.length})
          </h2>

          {upcomingManualReviews.length === 0 && upcomingSrsReviews.length === 0 ? (
            <p className="text-xs text-slate-400">
              Nenhuma revisão pendente no momento. Marque uma lição ao lado ou complete exercícios nas aulas.
            </p>
          ) : (
            <div className="space-y-2">
              {upcomingManualReviews.map((item) => {
                const revDate = item.progress!.review_marked_for!;
                const isDue = revDate <= todayIso;
                return (
                  <div
                    key={`m-${item.id}`}
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                      isDue
                        ? 'border-indigo-400/50 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-indigo-500">
                        Manual • {formatShortDatePt(revDate)}{isDue ? ' (Hoje/Atrasada)' : ''}
                      </span>
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-white truncate">
                        Lição {item.sequenceNumber}: {item.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/lessons/${item.id}`}
                        className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                      >
                        Abrir
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          void updateLessonReviewDate(item.id, null, 'Revisão concluída!')
                        }
                        className="rounded-lg border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-bold text-emerald-500 cursor-pointer"
                      >
                        ✓
                      </button>
                    </div>
                  </div>
                );
              })}

              {upcomingSrsReviews.map((rev) => {
                const comp = compMap.get(rev.competency_id);
                const lessonId = lessonByComp.get(rev.competency_id);
                const dueDate = new Date(rev.due_at);
                const isOverdue = toSaoPauloDateIso(rev.due_at) <= todayIso;
                return (
                  <div
                    key={rev.id}
                    className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                      isOverdue
                        ? 'border-amber-500/40 bg-amber-500/5'
                        : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-amber-500">
                        SRS • {dueDate.toLocaleDateString('pt-BR')} • Intervalo {rev.interval_days}d
                      </span>
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-white truncate">
                        {comp?.title ?? 'Competência'}
                      </p>
                    </div>
                    {lessonId && (
                      <Link
                        to={`/lessons/${lessonId}`}
                        className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                      >
                        Revisar
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
