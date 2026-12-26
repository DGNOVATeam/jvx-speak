import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Bot,
  CheckCircle2,
  Clock,
  Headphones,
  Lightbulb,
  Sparkles,
  Table2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { GoalsAndAchievementsPanel } from '@/components/gamification/GoalsAndAchievementsPanel';

export function DashboardPage() {
  const { user, profile } = useAuth();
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
        .select('id, title, estimated_minutes, unit:units(title, cefr_level, order_index, course_id), lesson_competencies(competency_id)')
        .eq('is_published', true)
        .order('order_index', { ascending: true });
      return (data ?? [])
        .filter((l) => (l.unit as { course_id?: string } | null)?.course_id === activeCourseId)
        .sort((a, b) => {
          const ua = (a.unit as { order_index?: number } | null)?.order_index ?? 0;
          const ub = (b.unit as { order_index?: number } | null)?.order_index ?? 0;
          return ua - ub;
        });
    },
  });

  const { data: mastery } = useQuery({
    queryKey: ['mastery', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('mastery_records')
        .select('competency_id, mastery_score, evidence_count, status')
        .eq('student_id', user!.id);
      return data ?? [];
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

  const masteryMap = new Map((mastery ?? []).map((m) => [m.competency_id, m]));
  const recommendedLesson =
    (nextDecision?.competencyId
      ? (lessons ?? []).find((l) =>
          (l.lesson_competencies as Array<{ competency_id: string }> | undefined)?.some(
            (lc) => lc.competency_id === nextDecision.competencyId
          )
        )
      : undefined) ?? lessons?.[0];
  const masteredCount = (mastery ?? []).filter((m) => m.status === 'mastered').length;

  const totalReviews = (reviews?.length ?? 0) + (vocabStats?.due ?? 0);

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

      {/* 4 Mini-KPIs em 1 única linha */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <Link
          to="/skills"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-2.5 sm:p-3 text-center hover:border-[#D4AF37] transition"
        >
          <span className="block text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-300 truncate">
            Nível
          </span>
          <span className="block mt-0.5 text-lg sm:text-2xl font-extrabold text-[#D4AF37]">
            {studentCefr}
          </span>
        </Link>

        <Link
          to="/courses"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-2.5 sm:p-3 text-center hover:border-emerald-500 transition"
        >
          <span className="block text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-300 truncate">
            Lições
          </span>
          <span className="block mt-0.5 text-lg sm:text-2xl font-extrabold text-emerald-500">
            {masteredCount}
          </span>
        </Link>

        <Link
          to="/vocabulary"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-2.5 sm:p-3 text-center hover:border-[#22C9A4] transition"
        >
          <span className="block text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-300 truncate">
            Palavras
          </span>
          <span className="block mt-0.5 text-lg sm:text-2xl font-extrabold text-[#22C9A4]">
            {vocabStats?.active ?? 0}
          </span>
        </Link>

        <Link
          to="/schedule"
          className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-2.5 sm:p-3 text-center hover:border-amber-400 transition"
        >
          <span className="block text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-300 truncate">
            Revisões
          </span>
          <span className="block mt-0.5 text-lg sm:text-2xl font-extrabold text-[#0B1F3B] dark:text-white">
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
                {recommendedLesson?.title ?? 'Trilha guiada CEFR'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#B68D1F] dark:text-[#D4AF37] group-hover:translate-x-0.5 transition">
              Continuar aula <ArrowRight className="h-3.5 w-3.5" />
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

      {/* Rotina Diária Guiada (~20 min) */}
      <section className="rounded-2xl border border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D4AF37]" />
            <h2 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white">
              O que fazer todo dia (~20 min)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <Clock className="h-3.5 w-3.5 text-[#D4AF37]" /> 4 passos simples
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-[#1F4E79]/30">
          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="h-6 w-6 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Aula do módulo <span className="font-normal text-slate-400">(~8 min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {nextDecision?.reason ||
                    'Siga sua trilha CEFR para aprender estrutura e vocabulário em contexto.'}
                </p>
              </div>
            </div>
            <Link
              to={recommendedLesson ? `/lessons/${recommendedLesson.id}` : '/courses'}
              className="shrink-0 rounded-lg bg-[#D4AF37] px-2.5 py-1.5 text-[11px] font-bold text-[#0B1F3B] hover:brightness-105 transition"
            >
              Ir para aula
            </Link>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="h-6 w-6 rounded-full bg-[#22C9A4]/20 text-[#22C9A4] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Vocabulário 2000 <span className="font-normal text-slate-400">(~5 min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  10 palavras novas ou revisões SRS. Ouça, pratique e avance rumo a 95% da fala.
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
              <span className="h-6 w-6 rounded-full bg-amber-400/20 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Podcast real <span className="font-normal text-slate-400">(~5 min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {recommendedPodcast?.title
                    ? `${recommendedPodcast.title}: treine o ouvido com velocidade ajustável e Loop A-B.`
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
              <span className="h-6 w-6 rounded-full bg-indigo-400/20 text-indigo-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                4
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0B1F3B] dark:text-white">
                  Conversação com IA <span className="font-normal text-slate-400">(~2+ min)</span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  Fale em voz alta sobre sua lição ou episódio de hoje.
                </p>
              </div>
            </div>
            <Link
              to="/tutor"
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] px-2.5 py-1.5 text-[11px] font-bold text-[#0B1F3B] dark:text-[#D4AF37] hover:border-[#D4AF37] transition"
            >
              <Bot className="h-3.5 w-3.5" /> Falar
            </Link>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 dark:border-[#1F4E79]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-300 font-medium">
            Precisa entender as regras?
          </span>
          <div className="flex flex-wrap items-center gap-2">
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

      {/* Aulas Piloto Disponíveis */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            Unidades Piloto (A1 / A2)
          </h2>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] hover:underline"
          >
            Ver todos os cursos <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(lessons ?? []).map((lesson) => {
            const unit = lesson.unit as { title?: string; cefr_level?: string } | null;
            const compIds =
              (lesson.lesson_competencies as Array<{ competency_id: string }> | undefined)?.map(
                (lc) => lc.competency_id
              ) ?? [];
            const isMastered =
              compIds.length > 0 && compIds.every((cid) => masteryMap.get(cid)?.status === 'mastered');
            return (
              <Link
                key={lesson.id}
                to={`/lessons/${lesson.id}`}
                className={`group rounded-xl border p-5 transition ${
                  isMastered
                    ? 'border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="rounded-md bg-blue-600/10 px-2 py-0.5 text-xs font-semibold text-blue-600">
                    {unit?.cefr_level ?? 'A1'}
                  </span>
                  {isMastered ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Dominada
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">{lesson.estimated_minutes} min</span>
                  )}
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition">
                  {lesson.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{unit?.title}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
