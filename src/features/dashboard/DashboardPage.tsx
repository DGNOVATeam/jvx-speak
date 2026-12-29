import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  Bot,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  Lightbulb,
  Lock,
  Sparkles,
  Table2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { GoalsAndAchievementsPanel } from '@/components/gamification/GoalsAndAchievementsPanel';
import {
  PASSING_SCORE,
  computeLessonTrackState,
  computeResumeStep,
  formatShortDatePt,
  getTodaySaoPauloIso,
  toSaoPauloDateIso,
  type LessonProgressRecord,
} from '@/features/curriculum/lessonProgression';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const [todayIso] = useState(() => getTodaySaoPauloIso());
  const activeCourseId = profile?.active_course_id ?? '11111111-1111-1111-1111-111111111111';

  const { data: enrollment } = useQuery({
    queryKey: ['enrollment', user?.id, activeCourseId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('enrollments')
        .select('estimated_cefr_level, course_id')
        .eq('student_id', user!.id)
        .eq('course_id', activeCourseId)
        .maybeSingle();
      return data;
    },
  });

  const { data: lessons } = useQuery({
    queryKey: ['pilot-lessons', activeCourseId],
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('lessons')
        .select('id, title, order_index, estimated_minutes, unit:units(title, cefr_level, order_index, course_id), lesson_competencies(competency_id)')
        .eq('is_published', true)
        .order('order_index', { ascending: true });
      return (data ?? [])
        .filter((l) => (l.unit as { course_id?: string } | null)?.course_id === activeCourseId)
        .map((l) => {
          const unit = l.unit as { title?: string; cefr_level?: string; order_index?: number } | null;
          return {
            id: l.id,
            title: l.title,
            estimatedMinutes: l.estimated_minutes,
            unitOrder: unit?.order_index ?? 0,
            lessonOrder: (l as { order_index?: number }).order_index ?? 0,
            unitTitle: unit?.title,
            cefrLevel: unit?.cefr_level,
            lesson_competencies: l.lesson_competencies,
          };
        });
    },
  });

  const { data: lessonProgressRows = [] } = useQuery({
    queryKey: ['lesson-progress', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('lesson_progress')
        .select('*')
        .eq('student_id', user!.id);
      return (data ?? []) as LessonProgressRecord[];
    },
  });

  const { data: todayStats } = useQuery({
    queryKey: ['dashboard-today', user?.id, todayIso],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const todayStartIso = `${todayIso}T00:00:00-03:00`;
      const [presenceRes, prefsRes, vocabTodayRes, podcastTodayRes, aiTodayRes] = await Promise.all([
        supabase
          .schema('core_learning')
          .from('daily_presence')
          .select('seconds_spent')
          .eq('student_id', user!.id)
          .eq('activity_date', todayIso)
          .maybeSingle(),
        supabase
          .schema('core_identity')
          .from('student_preferences')
          .select('daily_minutes_goal')
          .eq('student_id', user!.id)
          .maybeSingle(),
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id', { count: 'exact', head: true })
          .eq('student_id', user!.id)
          .gte('last_reviewed_at', todayStartIso),
        supabase
          .schema('core_learning')
          .from('podcast_progress')
          .select('episode_id', { count: 'exact', head: true })
          .eq('student_id', user!.id)
          .gte('updated_at', todayStartIso),
        supabase
          .schema('core_ai')
          .from('ai_interactions')
          .select('id', { count: 'exact', head: true })
          .eq('student_id', user!.id)
          .gte('created_at', todayStartIso),
      ]);

      return {
        todayMinutes: Math.round((presenceRes.data?.seconds_spent ?? 0) / 60),
        dailyMinutesGoal: prefsRes.data?.daily_minutes_goal ?? 20,
        vocabToday: vocabTodayRes.count ?? 0,
        podcastsToday: podcastTodayRes.count ?? 0,
        aiToday: aiTodayRes.count ?? 0,
      };
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('review_schedule')
        .select('id, competency_id, due_at, status')
        .eq('student_id', user!.id)
        .eq('status', 'pending');
      return data ?? [];
    },
  });

  const { data: nextDecision } = useQuery({
    queryKey: ['pedagogical-next', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('pedagogical-next');
      if (error) return null;
      return data?.decision ?? null;
    },
  });

  const { data: vocabStats } = useQuery({
    queryKey: ['dash-vocab-stats', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const nowIso = new Date().toISOString();
      const [activeRes, dueRes] = await Promise.all([
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id', { count: 'exact', head: true })
          .eq('student_id', user!.id)
          .eq('status', 'active'),
        supabase
          .schema('core_learning')
          .from('vocabulary_progress')
          .select('word_id', { count: 'exact', head: true })
          .eq('student_id', user!.id)
          .lte('due_at', nowIso),
      ]);
      return { active: activeRes.count ?? 0, due: dueRes.count ?? 0 };
    },
  });

  const studentCefr = enrollment?.estimated_cefr_level ?? 'A1';
  const { data: recommendedPodcast } = useQuery({
    queryKey: ['dash-recommended-podcast', studentCefr],
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('podcasts')
        .select('id, title, cefr_level, accent, cover_url, avg_duration_min')
        .eq('is_active', true)
        .eq('cefr_level', studentCefr)
        .order('order_index', { ascending: true })
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const progressMap = new Map(lessonProgressRows.map((row) => [row.lesson_id, row]));
  const trackState = computeLessonTrackState(lessons ?? [], progressMap, {
    isAdmin: profile?.role === 'admin',
  });
  const recommendedLesson = trackState.currentItem;
  const recommendedResumeStep = recommendedLesson
    ? computeResumeStep(recommendedLesson.progress)
    : 1;
  const masteredCount = trackState.completedCount;

  const dueLessonReviews = trackState.items.filter((item) => {
    const rev = item.progress?.review_marked_for;
    return Boolean(rev && rev <= todayIso);
  });
  const lessonDoneToday = lessonProgressRows.some(
    (r) =>
      toSaoPauloDateIso(r.last_practiced_at) === todayIso ||
      (r.completed_at && toSaoPauloDateIso(r.completed_at) === todayIso)
  );
  const vocabToday = todayStats?.vocabToday ?? 0;
  const podcastsToday = todayStats?.podcastsToday ?? 0;
  const aiToday = todayStats?.aiToday ?? 0;
  const todayMinutes = todayStats?.todayMinutes ?? 0;
  const dailyMinutesGoal = todayStats?.dailyMinutesGoal ?? 20;

  const step1Done = lessonDoneToday;
  const step2Done = vocabToday >= 10;
  const step3Done = podcastsToday >= 1;
  const step4Done = dueLessonReviews.length === 0 && aiToday >= 1;
  const dailyStepsDone =
    (step1Done ? 1 : 0) + (step2Done ? 1 : 0) + (step3Done ? 1 : 0) + (step4Done ? 1 : 0);

  const totalReviews =
    (reviews?.length ?? 0) + (vocabStats?.due ?? 0) + dueLessonReviews.length;

  return (
    <div className="space-y-5">
      {/* Greeting compacto */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            Olá, {profile?.full_name || 'Aluno'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Escolha como praticar hoje ou siga a rotina diária.
          </p>
        </div>
      </div>

      {/* 4 Mini-KPIs compactos em 1 única linha */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        <Link
          to="/skills"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] px-2 py-1.5 sm:px-3 sm:py-2 text-center hover:border-[#D4AF37] transition"
        >
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-300 truncate">
            Nível
          </span>
          <span className="block text-sm sm:text-lg font-extrabold leading-tight text-[#D4AF37]">
            {studentCefr}
          </span>
        </Link>

        <Link
          to="/courses"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] px-2 py-1.5 sm:px-3 sm:py-2 text-center hover:border-emerald-500 transition"
        >
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-300 truncate">
            Lições
          </span>
          <span className="block text-sm sm:text-lg font-extrabold leading-tight text-emerald-500">
            {trackState.completedCount}/{trackState.totalCount || 0}
          </span>
        </Link>

        <Link
          to="/vocabulary"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] px-2 py-1.5 sm:px-3 sm:py-2 text-center hover:border-[#22C9A4] transition"
        >
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-300 truncate">
            Palavras
          </span>
          <span className="block text-sm sm:text-lg font-extrabold leading-tight text-[#22C9A4]">
            {vocabStats?.active ?? 0}
          </span>
        </Link>

        <Link
          to="/schedule"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] px-2 py-1.5 sm:px-3 sm:py-2 text-center hover:border-amber-400 transition"
        >
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-300 truncate">
            Revisões
          </span>
          <span className="block text-sm sm:text-lg font-extrabold leading-tight text-[#0B1F3B] dark:text-white">
            {totalReviews}
          </span>
        </Link>
      </div>

      {/* Na Cara do Gol — 4 Pilares de Estudo */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
          Pratique agora
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1: Seguir Lição */}
          <Link
            to={recommendedLesson ? `/lessons/${recommendedLesson.id}` : '/courses'}
            className="group rounded-2xl border border-[#D4AF37]/60 bg-[#D4AF37]/10 dark:bg-[#0B1F3B] p-3.5 sm:p-4 hover:border-[#D4AF37] transition flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#B68D1F] dark:text-[#D4AF37] truncate">
                  1 · Lição {studentCefr}
                </span>
                <BookOpen className="h-4 w-4 text-[#D4AF37] shrink-0" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white leading-tight">
                Seguir Lição
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                {recommendedLesson
                  ? `Lição ${recommendedLesson.sequenceNumber} · ${recommendedLesson.title}`
                  : 'Trilha guiada CEFR'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#B68D1F] dark:text-[#D4AF37] group-hover:translate-x-0.5 transition">
              {recommendedLesson &&
              !recommendedLesson.isCompleted &&
              recommendedResumeStep > 1
                ? `Continuar na Etapa ${recommendedResumeStep}/4`
                : 'Continuar aula'}{' '}
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          {/* Card 2: 2.000 Palavras */}
          <Link
            to="/vocabulary"
            className="group rounded-2xl border border-[#22C9A4]/50 bg-white dark:bg-[#0B1F3B] p-3.5 sm:p-4 hover:border-[#22C9A4] transition flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C9A4] truncate">
                  2 · Vocabulário
                </span>
                <BookOpenCheck className="h-4 w-4 text-[#22C9A4] shrink-0" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white leading-tight">
                2.000 Palavras
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                {vocabStats?.due
                  ? `${vocabStats.due} revisões hoje`
                  : `${vocabStats?.active ?? 0}/2000 · 10/dia`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#22C9A4] group-hover:translate-x-0.5 transition">
              Treinar agora <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          {/* Card 3: Podcasts */}
          <Link
            to="/podcasts"
            className="group rounded-2xl border border-amber-400/50 bg-white dark:bg-[#0B1F3B] p-3.5 sm:p-4 hover:border-amber-400 transition flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 dark:text-amber-400 truncate">
                  3 · Listening {studentCefr}
                </span>
                <Headphones className="h-4 w-4 text-amber-400 shrink-0" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white leading-tight">
                Podcasts
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                {recommendedPodcast?.title ?? '24 podcasts por nível'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-500 dark:text-amber-400 group-hover:translate-x-0.5 transition">
              Ouvir agora <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          {/* Card 4: Tutor IA */}
          <Link
            to="/tutor"
            className="group rounded-2xl border border-[#1F4E79]/60 bg-white dark:bg-[#0B1F3B] p-3.5 sm:p-4 hover:border-[#D4AF37] transition flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 truncate">
                  4 · Fala ao vivo
                </span>
                <img
                  src="/media/tutors/ai-robot-tutor.png"
                  alt="Tutor IA"
                  className="h-5 w-5 rounded-md object-cover shrink-0 border border-[#1F4E79]/60"
                />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white leading-tight">
                Tutor IA
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                Conversação por voz e texto
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#D4AF37] group-hover:translate-x-0.5 transition">
              Conversar <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* O que você precisa estudar hoje (Card Destaque) + Atalho Ver meu Calendário */}
      <section className="rounded-2xl border-2 border-[#D4AF37]/80 bg-gradient-to-br from-amber-50 via-white to-emerald-50/70 dark:from-[#16345C] dark:via-[#102B4F] dark:to-[#0D3847] p-4 sm:p-5 space-y-3 shadow-lg shadow-[#D4AF37]/15">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A7B16] dark:text-[#F0CF65]">
              <Sparkles className="h-3 w-3" /> Seu Plano Diário
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B1F3B] dark:text-white">
              O que você precisa estudar hoje (~{dailyMinutesGoal} min)
            </h2>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-200">
              {dailyStepsDone}/4 passos feitos hoje • {todayMinutes}/{dailyMinutesGoal} min estudados
            </p>
          </div>
          <Link
            to="/schedule"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3 py-1.5 text-[11px] sm:text-xs font-bold text-[#0B1F3B] shadow hover:brightness-105 transition shrink-0"
          >
            <Calendar className="h-3.5 w-3.5" />
            Ver meu Calendário →
          </Link>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-200/90 dark:bg-[#06152B] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#22C9A4] transition-all duration-500"
            style={{ width: `${Math.round((dailyStepsDone / 4) * 100)}%` }}
          />
        </div>

        <div className="rounded-xl bg-white/80 dark:bg-[#071933]/70 border border-slate-200/70 dark:border-[#22C9A4]/20 px-3 divide-y divide-slate-100 dark:divide-[#1F4E79]/40">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  step1Done
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : 'bg-[#D4AF37]/20 text-[#D4AF37]'
                }`}
              >
                {step1Done ? <CheckCircle2 className="h-4 w-4" /> : '1'}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  {recommendedLesson
                    ? `Lição ${recommendedLesson.sequenceNumber}: ${recommendedLesson.title}`
                    : 'Lição da Trilha'}{' '}
                  <span className="font-normal text-slate-400">(~8 min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {step1Done
                    ? 'Praticada hoje! Faça ≥ 70% no Exercício Final para liberar a próxima.'
                    : `Meta: concluir as 4 etapas com ≥ ${PASSING_SCORE}% no Exercício Final.`}
                </p>
              </div>
            </div>
            <Link
              to={recommendedLesson ? `/lessons/${recommendedLesson.id}` : '/courses'}
              className="shrink-0 rounded-lg bg-[#D4AF37] px-2.5 py-1.5 text-[11px] font-bold text-[#0B1F3B] hover:brightness-105 transition"
            >
              {recommendedLesson ? `Lição ${recommendedLesson.sequenceNumber}` : 'Ir para aula'}
            </Link>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  step2Done
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : 'bg-[#22C9A4]/20 text-[#22C9A4]'
                }`}
              >
                {step2Done ? <CheckCircle2 className="h-4 w-4" /> : '2'}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Vocabulário 2000 <span className="font-normal text-slate-400">({vocabToday}/10 hoje)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {step2Done
                    ? 'Meta de palavras do dia concluída!'
                    : vocabToday > 0
                    ? `Faltam ${Math.max(0, 10 - vocabToday)} palavras para bater a meta de hoje.`
                    : '10 palavras novas ou revisões SRS rumo a 95% da fala.'}
                </p>
              </div>
            </div>
            <Link
              to="/vocabulary"
              className="shrink-0 rounded-lg border border-[#22C9A4]/50 bg-[#22C9A4]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#22C9A4] hover:bg-[#22C9A4]/25 transition"
            >
              Treinar
            </Link>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  step3Done
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : 'bg-amber-400/20 text-amber-400'
                }`}
              >
                {step3Done ? <CheckCircle2 className="h-4 w-4" /> : '3'}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Podcast real <span className="font-normal text-slate-400">(~5 min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {step3Done
                    ? 'Listening de hoje concluído!'
                    : recommendedPodcast?.title
                    ? `${recommendedPodcast.title}: ouça com velocidade ajustável e Loop A-B.`
                    : 'Treine o ouvido com velocidade ajustável, Loop A-B e tradução ao clique.'}
                </p>
              </div>
            </div>
            <Link
              to="/podcasts"
              className="shrink-0 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-500 dark:text-amber-400 hover:bg-amber-400/25 transition"
            >
              Ouvir
            </Link>
          </div>

          <div className="pt-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  step4Done
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : 'bg-indigo-400/20 text-indigo-400'
                }`}
              >
                {step4Done ? <CheckCircle2 className="h-4 w-4" /> : '4'}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  {dueLessonReviews.length > 0
                    ? `Revisão marcada: ${dueLessonReviews[0].title}`
                    : 'Revisões & Fala ao vivo'}{' '}
                  <span className="font-normal text-slate-400">(~2+ min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {dueLessonReviews.length > 0
                    ? `Você agendou esta revisão para ${formatShortDatePt(dueLessonReviews[0].progress!.review_marked_for!)}.`
                    : step4Done
                    ? 'Fala / revisão de hoje registrada!'
                    : nextDecision?.reason || 'Fale em voz alta sobre sua lição ou episódio de hoje.'}
                </p>
              </div>
            </div>
            {dueLessonReviews.length > 0 ? (
              <Link
                to={`/lessons/${dueLessonReviews[0].id}`}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 border border-indigo-400/50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/30 transition"
              >
                <Bookmark className="h-3.5 w-3.5" /> Revisar
              </Link>
            ) : (
              <Link
                to="/tutor"
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] px-2.5 py-1.5 text-[11px] font-bold text-[#0B1F3B] dark:text-[#D4AF37] hover:border-[#D4AF37] transition"
              >
                <Bot className="h-3.5 w-3.5" /> Falar
              </Link>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 dark:border-[#1F4E79]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-300 font-medium inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#D4AF37]" /> Precisa entender as regras?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/essentials"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-bold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20 transition"
            >
              <Calculator className="h-3.5 w-3.5" /> Fundamentos (Números & Horas)
            </Link>
            <Link
              to="/grammar"
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-1 text-[11px] font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20 transition"
            >
              <Lightbulb className="h-3.5 w-3.5" /> Guia de Gramática
            </Link>
            <Link
              to="/vocabulary?tab=verbs"
              className="inline-flex items-center gap-1 rounded-lg border border-[#22C9A4]/40 bg-[#22C9A4]/10 px-2.5 py-1 text-[11px] font-bold text-[#22C9A4] hover:bg-[#22C9A4]/20 transition"
            >
              <Table2 className="h-3.5 w-3.5" /> Verbos (13 Tempos)
            </Link>
          </div>
        </div>
      </section>

      {/* Meta Diária & Gamificação (Compacta) */}
      <GoalsAndAchievementsPanel
        compact
        masteredCount={masteredCount}
        cefrLevel={studentCefr}
      />

      {/* Sua Sequência de Lições */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            Sua Sequência de Lições ({trackState.completedCount}/{trackState.totalCount})
          </h2>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] hover:underline"
          >
            Ver trilha completa <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trackState.items.map((item) => {
            const isMastered = item.isCompleted;
            const isLocked = item.isLocked;
            const isCurrent = item.isCurrent && !isMastered;
            const cardContent = (
              <>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="rounded-md bg-blue-600/10 px-2 py-0.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    Lição {item.sequenceNumber} · {item.lesson.cefrLevel ?? 'A1'}
                  </span>
                  {isMastered ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Concluída ({Math.round(item.bestScore)}%)
                    </span>
                  ) : isLocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400">
                      <Lock className="h-3.5 w-3.5" />
                      Bloqueada
                    </span>
                  ) : isCurrent ? (
                    <span className="rounded-md bg-[#D4AF37]/20 px-2 py-0.5 text-[11px] font-bold text-[#9A7B16] dark:text-[#D4AF37]">
                      Atual
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">
                      {item.lesson.estimatedMinutes ?? 15} min
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-[#D4AF37] transition">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isLocked
                    ? `Conclua a Lição ${item.sequenceNumber - 1} (≥ ${PASSING_SCORE}%) para liberar`
                    : item.lesson.unitTitle}
                </p>
              </>
            );

            if (isLocked) {
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-5 opacity-75"
                >
                  {cardContent}
                </div>
              );
            }

            return (
              <Link
                key={item.id}
                to={`/lessons/${item.id}`}
                className={`group rounded-xl border p-5 transition ${
                  isMastered
                    ? 'border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500'
                    : isCurrent
                    ? 'border-[#D4AF37] bg-[#D4AF37]/5 dark:bg-slate-900 hover:brightness-105'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500'
                }`}
              >
                {cardContent}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
