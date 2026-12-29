import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Send,
  CheckCircle2,
  Volume2,
  ArrowRight,
  Blocks,
  Mic,
  MicOff,
  BookMarked,
  Lightbulb,
  Trophy,
  Headphones,
  LifeBuoy,
  Bookmark,
  Calendar,
  Lock,
  RotateCcw,
  Target,
} from 'lucide-react';
import { openStudentSupportChat } from '@/components/support/StudentSupportWidget';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { normalizeUiLocale } from '@/lib/i18n';
import { resolveLessonMedia } from '@/lib/pedagogicalMedia';
import {
  ContentCard,
  PageContainer,
  PrimaryButton,
  SecondaryButton,
  SpeechSpeedControl,
} from '@/components/ui';
import {
  AIConversationPanel,
  AudioPhraseCard,
  GrammarCard,
  LessonHero,
  LessonStepper,
  LessonSupportPanel,
  VocabularyPanel,
} from '@/components/pedagogy';
import { prefetchAudio, speakText, startSpeechRecognition, type SpeechRecognitionHandle } from '@/lib/speech';
import {
  buildFixationChallenges,
  getLessonPedagogy,
  type WordItem,
} from '@/features/curriculum/lessonPedagogy';
import { FixationGameStage } from '@/features/curriculum/FixationGameStage';
import { LessonReferenceModal } from '@/features/curriculum/LessonReferenceModal';
import {
  PASSING_SCORE,
  addDaysToDateIso,
  clearLessonDraft,
  computeLessonTrackState,
  computeResumeStep,
  formatShortDatePt,
  getTodaySaoPauloIso,
  loadLessonDraft,
  saveLessonDraft,
  type LessonProgressRecord,
  type LessonStep,
} from '@/features/curriculum/lessonProgression';

interface ChatMessage {
  role: 'student' | 'teacher';
  text: string;
  explanationPt?: string;
  corrections?: Array<{ original: string; corrected: string; reason_pt: string }>;
  suggestions?: string[];
}

const SCENARIOS = [
  'Networking em evento de negócios',
  'Call com cliente internacional',
  'Reunião diária com sócio',
  'Café com potencial parceiro',
];

export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { user, profile } = useAuth();
  const nativeLang = normalizeUiLocale(profile?.native_language);
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fixationRound, setFixationRound] = useState(0);
  const [refModal, setRefModal] = useState<'glossary' | 'grammar' | null>(null);
  const [showReviewPicker, setShowReviewPicker] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [todayIso] = useState(() => getTodaySaoPauloIso());
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [wordBank, setWordBank] = useState<WordItem[]>([]);
  const [lessonProgress, setLessonProgress] = useState(0);
  const [dialogueRecorded, setDialogueRecorded] = useState(false);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [playingText, setPlayingText] = useState<string | null>(null);
  const [playedChunks, setPlayedChunks] = useState<string[]>([]);

  const [exerciseAnswer, setExerciseAnswer] = useState('');
  const [customPrompt, setCustomPrompt] = useState<{ question: string; hint?: string } | null>(null);
  const [evalLoading, setEvalLoading] = useState(false);
  const [evalResult, setEvalResult] = useState<{
    evaluation: {
      feedback_pt: string;
      score_0_100: number;
      detected_error_tags: string[];
      adapted_exercise?: { question: string; hint_pt: string; expected_chunks: string[] };
    };
    mastery: { masteryScore: number; evidenceCount: number; status: string };
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, errorMsg]);

  const { data: lesson, isLoading } = useQuery({
    queryKey: ['lesson', lessonId],
    enabled: Boolean(lessonId),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('lessons')
        .select('*, unit:units(*, course:courses(target_language)), lesson_competencies(competency_id)')
        .eq('id', lessonId!)
        .single();
      return data;
    },
  });

  const { data: allLessons, isLoading: isAllLessonsLoading } = useQuery({
    queryKey: ['all-lessons-nav'],
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('lessons')
        .select('id, title, order_index, estimated_minutes, unit:units(order_index, course_id, title, cefr_level)')
        .eq('is_published', true);
      return data ?? [];
    },
  });

  const {
    data: lessonProgressRows = [],
    isLoading: isProgressLoading,
    isFetched: isProgressFetched,
  } = useQuery({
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

  const progressMap = new Map(lessonProgressRows.map((row) => [row.lesson_id, row]));

  const activeCourseId =
    (lesson?.unit as { course_id?: string } | null)?.course_id ??
    profile?.active_course_id ??
    '11111111-1111-1111-1111-111111111111';
  const orderedCourseLessons = (allLessons ?? [])
    .filter((l) => (l.unit as { course_id?: string } | null)?.course_id === activeCourseId)
    .map((l) => {
      const unit = l.unit as { order_index?: number; title?: string; cefr_level?: string } | null;
      return {
        id: l.id,
        title: l.title,
        unitOrder: unit?.order_index ?? 0,
        lessonOrder: (l as { order_index?: number }).order_index ?? 0,
        unitTitle: unit?.title,
        cefrLevel: unit?.cefr_level,
        estimatedMinutes: (l as { estimated_minutes?: number }).estimated_minutes,
      };
    });

  const trackState = computeLessonTrackState(orderedCourseLessons, progressMap, {
    isAdmin: profile?.role === 'admin',
  });
  const currentTrackItem = lessonId ? trackState.byId.get(lessonId) ?? null : null;
  const currentProgress = lessonId ? progressMap.get(lessonId) ?? null : null;
  const currentIdx = trackState.items.findIndex((item) => item.id === lessonId);
  const nextLesson = currentIdx >= 0 ? trackState.items[currentIdx + 1] : undefined;

  const saveLessonProgress = async (
    patch: Partial<Omit<LessonProgressRecord, 'lesson_id'>>
  ) => {
    if (!user?.id || !lessonId) return;
    const nowIso = new Date().toISOString();
    const existing = progressMap.get(lessonId);
    const nextBest = Math.max(
      Number(existing?.best_score ?? 0),
      Number(patch.best_score ?? 0)
    );
    const mergedCompleted =
      patch.status === 'completed' ||
      existing?.status === 'completed' ||
      nextBest >= PASSING_SCORE;

    const payload = {
      student_id: user.id,
      lesson_id: lessonId,
      status: mergedCompleted ? 'completed' : patch.status ?? existing?.status ?? 'in_progress',
      input_done: Boolean(existing?.input_done || patch.input_done || mergedCompleted),
      fixation_done: Boolean(existing?.fixation_done || patch.fixation_done || mergedCompleted),
      dialogue_done: Boolean(existing?.dialogue_done || patch.dialogue_done || mergedCompleted),
      best_score: nextBest,
      attempts_count: patch.attempts_count ?? existing?.attempts_count ?? 0,
      completed_at:
        patch.completed_at !== undefined
          ? patch.completed_at
          : mergedCompleted
          ? existing?.completed_at ?? nowIso
          : existing?.completed_at ?? null,
      last_practiced_at: nowIso,
      review_marked_for:
        patch.review_marked_for !== undefined
          ? patch.review_marked_for
          : existing?.review_marked_for ?? null,
      review_note:
        patch.review_note !== undefined ? patch.review_note : existing?.review_note ?? null,
      updated_at: nowIso,
    };

    const { error: upsertErr } = await supabase
      .schema('core_learning')
      .from('lesson_progress')
      .upsert(payload, { onConflict: 'student_id,lesson_id' });

    if (upsertErr) {
      console.error('[LessonPage] saveLessonProgress error:', upsertErr);
    }

    const updatedRecord: LessonProgressRecord = {
      lesson_id: payload.lesson_id,
      status: payload.status,
      input_done: payload.input_done,
      fixation_done: payload.fixation_done,
      dialogue_done: payload.dialogue_done,
      best_score: payload.best_score,
      attempts_count: payload.attempts_count,
      completed_at: payload.completed_at,
      last_practiced_at: payload.last_practiced_at,
      review_marked_for: payload.review_marked_for,
      review_note: payload.review_note,
    };

    queryClient.setQueryData<LessonProgressRecord[]>(
      ['lesson-progress', user.id],
      (prev = []) => {
        const idx = prev.findIndex((r) => r.lesson_id === lessonId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updatedRecord;
          return next;
        }
        return [...prev, updatedRecord];
      }
    );

    queryClient.invalidateQueries({ queryKey: ['lesson-progress'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
    queryClient.invalidateQueries({ queryKey: ['study-calendar'] });
  };

  const handleMarkReview = async (daysFromToday: number | null) => {
    const targetDate = daysFromToday === null ? null : addDaysToDateIso(todayIso, daysFromToday);
    await saveLessonProgress({ review_marked_for: targetDate });
    setShowReviewPicker(false);
    setReviewNotice(
      targetDate
        ? `Revisão agendada para ${formatShortDatePt(targetDate)} no seu Calendário!`
        : 'Marcação de revisão removida.'
    );
    window.setTimeout(() => setReviewNotice(null), 3500);
  };

  const initSession = (idx = scenarioIdx) => {
    const firstChunk = (lesson?.vocabulary_chunks as Array<{ chunk: string }> | undefined)?.[0]?.chunk;
    const langForLesson =
      ((lesson?.unit as { course?: { target_language?: string } } | null)?.course?.target_language as
        | 'en'
        | 'es-ES'
        | undefined) ?? 'en';
    const ped = lesson ? getLessonPedagogy(lesson.title, langForLesson, nativeLang) : null;
    setMessages([
      {
        role: 'teacher',
        text: lesson
          ? `Hello! Scenario: ${SCENARIOS[idx]}. Let's practice "${lesson.title}". Build your own sentence using the chunks and word bank!`
          : 'Hello! Ready to practice?',
        explanationPt: `Cenário: ${SCENARIOS[idx]}. Monte sua própria frase combinando os chunks com as peças do Banco de Vocabulário ao lado.`,
        suggestions: firstChunk ? [firstChunk] : [],
      },
    ]);
    setWordBank(ped?.quickWords ?? []);
    setLessonProgress(0);
    setDialogueRecorded(false);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (!lesson) return;
    if (user?.id && !isProgressFetched) return;
    const key = `${user?.id ?? 'anon'}:${lesson.id}`;
    if (hydratedKeyRef.current === key) return;
    hydratedKeyRef.current = key;

    const draft = loadLessonDraft(user?.id, lesson.id);
    const serverStep = computeResumeStep(currentProgress);
    const alreadyDone = Boolean(
      currentProgress &&
        (currentProgress.status === 'completed' ||
          Number(currentProgress.best_score) >= PASSING_SCORE)
    );
    const initialStep: LessonStep = alreadyDone
      ? draft?.step ?? 1
      : (Math.max(draft?.step ?? 1, serverStep) as LessonStep);

    setScenarioIdx(draft?.scenarioIdx ?? 0);
    setStep(initialStep);
    setFixationRound(0);
    setExerciseAnswer(draft?.exerciseAnswer ?? '');
    setCustomPrompt(null);
    setEvalResult(null);
    setPlayedChunks(draft?.playedChunks ?? []);

    if (draft && draft.messages.length > 0) {
      setMessages(draft.messages);
      setLessonProgress(draft.lessonProgress);
      setDialogueRecorded(Boolean(currentProgress?.dialogue_done));
      setErrorMsg(null);
    } else {
      initSession(draft?.scenarioIdx ?? 0);
    }
  }, [lessonId, lesson?.id, user?.id, isProgressFetched]);

  useEffect(() => {
    if (!lesson || !user?.id) return;
    if (hydratedKeyRef.current !== `${user.id}:${lesson.id}`) return;
    saveLessonDraft(user.id, lesson.id, {
      step,
      playedChunks,
      scenarioIdx,
      messages,
      lessonProgress,
      exerciseAnswer,
      savedAt: Date.now(),
    });
  }, [lesson, user?.id, step, playedChunks, scenarioIdx, messages, lessonProgress, exerciseAnswer]);

  const targetLang =
    ((lesson?.unit as { course?: { target_language?: string } } | null)?.course?.target_language as
      | 'en'
      | 'es-ES'
      | undefined) ?? 'en';
  const speechLang: 'en-US' | 'es-ES' = targetLang === 'es-ES' ? 'es-ES' : 'en-US';

  // JVX Turbo Prefetch: pré-carrega chunks, palavras, exemplos e glossário completo ao abrir
  useEffect(() => {
    if (!lesson) return;
    const lessonChunks = (lesson.vocabulary_chunks as Array<{ chunk: string }>) ?? [];
    const ped = getLessonPedagogy(lesson.title, targetLang, nativeLang);
    const items: Array<{ text: string; lang: string }> = [
      ...lessonChunks.map((c) => ({ text: c.chunk, lang: speechLang })),
      ...ped.quickWords.map((w) => ({ text: w.en, lang: speechLang })),
      ...ped.grammarRules
        .map((r) => r.audioExample)
        .filter((txt): txt is string => Boolean(txt))
        .map((txt) => ({ text: txt, lang: speechLang })),
      ...ped.glossary.flatMap((g) =>
        g.items.map((item) => ({ text: item.example || item.term, lang: speechLang }))
      ),
    ];
    prefetchAudio(items);
  }, [lesson?.id, lesson?.title, speechLang, targetLang, nativeLang]);

  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micTarget, setMicTarget] = useState<'chat' | 'final'>('chat');
  const [recordingSec, setRecordingSec] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionHandle | null>(null);
  const micBaseTextRef = useRef('');

  useEffect(() => {
    if (!isListening) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setRecordingSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => {
      window.clearInterval(id);
      setRecordingSec(0);
    };
  }, [isListening]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const joinWithBase = (base: string, transcript: string) =>
    base ? `${base} ${transcript}`.trim() : transcript;

  const toggleMicFor = (target: 'chat' | 'final') => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    setErrorMsg(null);
    setMicTarget(target);
    micBaseTextRef.current = (target === 'final' ? exerciseAnswer : input).trim();
    setIsListening(true);
    recognitionRef.current = startSpeechRecognition({
      lang: speechLang,
      mode: 'manual',
      maxDurationMs: 60000,
      onInterim: (liveTranscript) => {
        const merged = joinWithBase(micBaseTextRef.current, liveTranscript);
        if (target === 'final') {
          setExerciseAnswer(merged);
        } else {
          setInput(merged);
        }
      },
      onResult: (transcript) => {
        const merged = joinWithBase(micBaseTextRef.current, transcript);
        if (target === 'final') {
          setExerciseAnswer(merged);
        } else {
          setInput(merged);
        }
      },
      onError: (msg) => setErrorMsg(msg),
      onEnd: () => {
        setIsListening(false);
        recognitionRef.current = null;
      },
      onTranscribing: setIsTranscribing,
    });
  };

  const toggleMic = () => toggleMicFor('chat');

  const handlePlay = async (text: string) => {
    setPlayedChunks((prev) => (prev.includes(text) ? prev : [...prev, text]));
    setPlayingText(text);
    try {
      await speakText(text, speechLang);
    } finally {
      setPlayingText(null);
    }
  };

  const handleInsertWord = (word: string) => {
    if (step === 3) {
      setInput((prev) => (prev ? `${prev.trim()} ${word}` : word));
      chatInputRef.current?.focus();
    } else if (step === 4) {
      setExerciseAnswer((prev) => (prev ? `${prev.trim()} ${word}` : word));
    }
  };

  const handleSend = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || !lessonId || sending) return;

    setErrorMsg(null);
    const nextHistory = [...messages, { role: 'student' as const, text: content }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const { data, error } = await supabase.functions.invoke('ai-teacher-chat', {
        body: {
          lessonId,
          studentMessage: content,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          scenarioVariant: SCENARIOS[scenarioIdx],
        },
      });

      if (error || !data?.teacher) {
        let detailedMsg = error?.message || 'Erro ao chamar TeacherAgent.';
        if (error && 'context' in error && error.context instanceof Response) {
          try {
            const errJson = await error.context.json();
            if (errJson?.error) detailedMsg = errJson.error;
          } catch {
            // ignore
          }
        }
        throw new Error(detailedMsg);
      }

      const t = data.teacher;
      if (t.reply_en) {
        prefetchAudio([{ text: t.reply_en, lang: speechLang }]);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'teacher',
          text: t.reply_en,
          explanationPt: t.explanation_pt,
          corrections: t.inline_corrections,
          suggestions: t.suggested_next_prompts,
        },
      ]);

      if (Array.isArray(t.word_bank) && t.word_bank.length > 0) {
        setWordBank(t.word_bank);
      }
      if (typeof t.lesson_progress_pct === 'number') {
        setLessonProgress((prev) => Math.max(prev, t.lesson_progress_pct));
      }
      void saveLessonProgress({ input_done: true, dialogue_done: true });
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handleAdvanceToExercise = async () => {
    const compId = (lesson?.lesson_competencies as Array<{ competency_id: string }> | undefined)?.[0]?.competency_id;
    if (compId && !dialogueRecorded && messages.some((m) => m.role === 'student')) {
      await supabase.functions.invoke('submit-attempt', {
        body: {
          competencyId: compId,
          studentResponse: {
            scenario: SCENARIOS[scenarioIdx],
            turns: messages.filter((m) => m.role === 'student').length,
          },
          isCorrect: true,
          score0To100: Math.max(80, lessonProgress),
          evidenceType: 'ai_dialogue',
        },
      });
      setDialogueRecorded(true);
      queryClient.invalidateQueries({ queryKey: ['mastery'] });
      queryClient.invalidateQueries({ queryKey: ['pedagogical-next'] });
    }
    void saveLessonProgress({ input_done: true, fixation_done: true, dialogue_done: true });
    setStep(4);
  };

  const exercisePrompt = lesson
    ? `Sem usar frases prontas: combine os chunks de "${lesson.title}" com palavras do seu contexto profissional (1 a 3 frases em ${targetLang === 'es-ES' ? 'espanhol' : 'inglês'}).`
    : '';
  const activePrompt = customPrompt?.question ?? exercisePrompt;

  const handleEvaluateExercise = async () => {
    const compId = (lesson?.lesson_competencies as Array<{ competency_id: string }> | undefined)?.[0]?.competency_id;
    if (!compId || !lessonId || !exerciseAnswer.trim() || evalLoading) return;

    setErrorMsg(null);
    setEvalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-adaptive-eval', {
        body: {
          lessonId,
          competencyId: compId,
          promptQuestion: activePrompt,
          studentAnswer: exerciseAnswer.trim(),
        },
      });

      if (error || !data?.evaluation) {
        let detailedMsg = error?.message || 'Erro ao avaliar exercício.';
        if (error && 'context' in error && error.context instanceof Response) {
          try {
            const errJson = await error.context.json();
            if (errJson?.error) detailedMsg = errJson.error;
          } catch {
            // ignore
          }
        }
        throw new Error(detailedMsg);
      }

      setEvalResult(data);
      const attemptScore = Number(data.evaluation.score_0_100 ?? 0);
      const nextBest = Math.max(Number(currentProgress?.best_score ?? 0), attemptScore);
      const passed = nextBest >= PASSING_SCORE;
      await saveLessonProgress({
        input_done: true,
        fixation_done: true,
        dialogue_done: true,
        best_score: nextBest,
        attempts_count: (currentProgress?.attempts_count ?? 0) + 1,
        status: passed ? 'completed' : 'in_progress',
        completed_at: passed
          ? currentProgress?.completed_at ?? new Date().toISOString()
          : currentProgress?.completed_at ?? null,
      });
      if (passed) {
        clearLessonDraft(user?.id, lessonId);
      }
      queryClient.invalidateQueries({ queryKey: ['mastery'] });
      queryClient.invalidateQueries({ queryKey: ['pedagogical-next'] });
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setEvalLoading(false);
    }
  };

  if (isLoading || isAllLessonsLoading || (Boolean(user?.id) && isProgressLoading)) {
    return <div className="text-sm text-slate-500">Carregando aula e seu progresso...</div>;
  }

  if (!lesson) {
    return <div className="text-sm text-rose-500">Aula não encontrada.</div>;
  }

  if (currentTrackItem?.isLocked) {
    return (
      <PageContainer>
        <div className="max-w-lg mx-auto my-10 rounded-3xl border border-[#D4AF37]/40 bg-white dark:bg-[#0B1F3B] p-6 sm:p-8 text-center space-y-4 shadow-xl">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
              Lição {currentTrackItem.sequenceNumber} de {currentTrackItem.totalLessons} • Bloqueada
            </p>
            <h1 className="text-xl font-bold text-[#0B1F3B] dark:text-white">{lesson.title}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentTrackItem.unlockRequirement ??
                `Para liberar esta aula, conclua a lição anterior com nota mínima de ${PASSING_SCORE}% no Exercício Final.`}
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            {trackState.currentItem && (
              <Link
                to={`/lessons/${trackState.currentItem.id}`}
                className="jvx-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold"
              >
                <span>
                  Ir para Lição {trackState.currentItem.sequenceNumber}: {trackState.currentItem.title}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            )}
            <Link
              to="/courses"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] transition"
            >
              Ver trilha de aulas
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  const chunks = (lesson.vocabulary_chunks as Array<{ chunk: string; pt: string }>) ?? [];
  const nextUnplayedChunkIdx = chunks.findIndex((c) => !playedChunks.includes(c.chunk));
  const allChunksHeard = chunks.length > 0 && nextUnplayedChunkIdx === -1;
  const heardChunksCount = chunks.filter((c) => playedChunks.includes(c.chunk)).length;
  const pedagogy = getLessonPedagogy(lesson.title, targetLang, nativeLang);
  const activeWordBank = wordBank.length > 0 ? wordBank : pedagogy.quickWords;
  const fixationChallenges = buildFixationChallenges(chunks, pedagogy.quickWords, {
    glossary: pedagogy.glossary,
    grammarRules: pedagogy.grammarRules,
    roundSeed: fixationRound,
  });
  const media = resolveLessonMedia(lesson.title);
  const cefrLevel = (lesson.unit as { cefr_level?: string })?.cefr_level ?? 'A1';
  const unitTitle = (lesson.unit as { title?: string })?.title;
  const lessonObjective =
    (lesson as { objective_pt?: string; description?: string }).objective_pt ??
    (lesson as { description?: string }).description ??
    `Dominar os chunks de "${lesson.title}" com áudio, fixação e prática guiada no cenário ${SCENARIOS[scenarioIdx]}.`;

  return (
    <PageContainer>
      {/* Cabeçalho Contextual da Lição (JVX SPEAK 2.0) */}
      <LessonHero
        title={lesson.title}
        unitTitle={unitTitle}
        cefrLevel={cefrLevel}
        targetLanguage={targetLang}
        media={media}
        estimatedMinutes={(lesson as { estimated_minutes?: number }).estimated_minutes}
        objective={lessonObjective}
        progressPct={lessonProgress > 0 ? lessonProgress : null}
        progressLabel="Progresso nesta sessão"
      />

      {/* Contextual Help Bar for this Lesson */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-white/80 dark:bg-[#0B1F3B]/80 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <LifeBuoy className="h-4 w-4 text-[#D4AF37] shrink-0" />
          <span>
            Ficou com dúvida em <strong>{lesson.title}</strong>? Envie sua pergunta ou print da tela para o professor.
          </span>
        </div>
        <button
          type="button"
          onClick={openStudentSupportChat}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 px-3 py-1.5 text-xs font-bold text-[#0B1F3B] dark:text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B1F3B] transition"
        >
          <LifeBuoy className="h-3.5 w-3.5" />
          Tirar Dúvida (Help)
        </button>
      </div>

      {/* Barra do Método JVX & Revisão Manual */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#0B1F3B] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="rounded-lg bg-[#D4AF37]/20 px-2.5 py-1 text-[11px] font-bold text-[#9A7B16] dark:text-[#D4AF37]">
              Lição {currentTrackItem?.sequenceNumber ?? 1} de {currentTrackItem?.totalLessons ?? 1}
            </span>
            {currentTrackItem?.isCompleted ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Concluída · Melhor nota: {Math.round(currentTrackItem.bestScore)}%
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-300">
                Meta para liberar a próxima: <strong className="text-[#0B1F3B] dark:text-white">Exercício Final ≥ {PASSING_SCORE}%</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentProgress?.review_marked_for && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                <Calendar className="h-3 w-3" />
                Revisão: {formatShortDatePt(currentProgress.review_marked_for)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowReviewPicker((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] transition cursor-pointer"
            >
              <Bookmark className="h-3.5 w-3.5 text-[#D4AF37]" />
              {currentProgress?.review_marked_for ? 'Alterar revisão' : 'Marcar para revisar'}
            </button>
          </div>
        </div>

        {/* 4 pills de progresso da lição */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: '1. Input & Áudio', done: Boolean(currentProgress?.input_done || currentTrackItem?.isCompleted) },
            { label: '2. Fixação (XP)', done: Boolean(currentProgress?.fixation_done || currentTrackItem?.isCompleted) },
            { label: '3. Prática IA', done: Boolean(currentProgress?.dialogue_done || currentTrackItem?.isCompleted) },
            { label: `4. Final ≥ ${PASSING_SCORE}%`, done: Boolean(currentTrackItem?.isCompleted) },
          ].map((pill) => (
            <div
              key={pill.label}
              className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 ${
                pill.done
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]/60 text-slate-500 dark:text-slate-400'
              }`}
            >
              <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${pill.done ? 'text-emerald-500' : 'opacity-35'}`} />
              <span className="truncate">{pill.label}</span>
            </div>
          ))}
        </div>

        {showReviewPicker && (
          <div className="pt-2 border-t border-slate-200 dark:border-[#1F4E79]/40 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-300 font-medium">Agendar revisão no Calendário:</span>
            <button
              type="button"
              onClick={() => void handleMarkReview(1)}
              className="rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/50 px-2.5 py-1 font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0B1F3B] transition cursor-pointer"
            >
              Amanhã
            </button>
            <button
              type="button"
              onClick={() => void handleMarkReview(3)}
              className="rounded-lg bg-[#22C9A4]/15 border border-[#22C9A4]/50 px-2.5 py-1 font-bold text-[#0F8B6D] dark:text-[#22C9A4] hover:bg-[#22C9A4]/30 transition cursor-pointer"
            >
              +3 dias
            </button>
            <button
              type="button"
              onClick={() => void handleMarkReview(7)}
              className="rounded-lg bg-indigo-500/15 border border-indigo-400/50 px-2.5 py-1 font-bold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/30 transition cursor-pointer"
            >
              +7 dias
            </button>
            {currentProgress?.review_marked_for && (
              <button
                type="button"
                onClick={() => void handleMarkReview(null)}
                className="rounded-lg border border-rose-400/40 px-2.5 py-1 font-semibold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
              >
                Remover
              </button>
            )}
          </div>
        )}

        {reviewNotice && (
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            ✓ {reviewNotice}
          </p>
        )}
      </div>

      {/* Stepper Pedagógico: 4 Etapas */}
      <LessonStepper
        steps={[
          { step: 1, label: 'Input & Vocabulário' },
          { step: 2, label: 'Fixação (XP)' },
          { step: 3, label: 'Prática Guiada IA' },
          { step: 4, label: 'Exercício Final' },
        ]}
        currentStep={step}
        onSelectStep={(nextStep) => setStep(nextStep)}
        scenarioLabel={SCENARIOS[scenarioIdx]}
        onChangeScenario={() => {
          const next = (scenarioIdx + 1) % SCENARIOS.length;
          setScenarioIdx(next);
          initSession(next);
          setStep(3);
        }}
      />

      {step === 1 ? (
        /* ETAPA 1 — REDESENHO JVX SPEAK 2.0 (Desktop 2 colunas / Mobile coluna única) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Coluna Principal: Chunks Estruturais + Vocabulário */}
          <div className="lg:col-span-7 min-w-0 space-y-5">
            <ContentCard variant="default" padding="md" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="jvx-heading text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-[var(--jvx-text-primary)] flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-[var(--jvx-gold)]" aria-hidden="true" />
                  Chunks Estruturais (Ouça e repita)
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <SpeechSpeedControl compact />
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--jvx-text-secondary)]">
                    {chunks.length} frases-chave
                  </span>
                </div>
              </div>
              <div
                className={`jvx-action-cue justify-between ${
                  allChunksHeard
                    ? '!border-[#22C9A4]/45 !bg-[#22C9A4]/12 !text-[#0F6E58] dark:!text-[#7CE8CE]'
                    : ''
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  {allChunksHeard ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {allChunksHeard
                      ? `Excelente! Você ouviu todas as ${chunks.length} frases. Agora toque em "Avançar para Fixação (XP)".`
                      : `Passo 1: Toque e ouça a frase ${nextUnplayedChunkIdx + 1} de ${chunks.length} em destaque e repita em voz alta.`}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-white/60 dark:bg-[#0B1F3B]/70 px-2 py-0.5 text-[10px] font-bold">
                  {heardChunksCount}/{chunks.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {chunks.map((c, chunkIdx) => (
                  <AudioPhraseCard
                    key={c.chunk}
                    phrase={c.chunk}
                    translation={c.pt}
                    stepNumber={chunkIdx + 1}
                    isPlaying={playingText === c.chunk}
                    isHeard={playedChunks.includes(c.chunk)}
                    isHighlighted={!allChunksHeard && chunkIdx === nextUnplayedChunkIdx}
                    onPlay={handlePlay}
                  />
                ))}
              </div>
            </ContentCard>

            <ContentCard variant="default" padding="md" className="space-y-3">
              <h2 className="jvx-heading text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-[var(--jvx-text-primary)] flex items-center gap-2">
                <Blocks className="h-4 w-4 text-[var(--jvx-gold)]" aria-hidden="true" />
                Vocabulário da Lição (Peças de Montar)
              </h2>
              <VocabularyPanel
                items={activeWordBank}
                playingText={playingText}
                onInsertWord={handleInsertWord}
                onPlay={handlePlay}
                onOpenGlossary={() => setRefModal('glossary')}
              />
            </ContentCard>
          </div>

          {/* Coluna Complementar: Objetivos, Regras Gramaticais & Avanço */}
          <div className="lg:col-span-5 min-w-0 space-y-5">
            <ContentCard variant="highlight" padding="md" className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--jvx-info)]">
                  Etapa 1 de 4 • Preparação Guiada
                </p>
                <h2 className="jvx-heading text-base sm:text-lg font-bold text-[#0B1F3B] dark:text-[var(--jvx-text-primary)]">
                  Como estudar esta lição
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--jvx-text-secondary)] leading-relaxed">
                  1. Ouça cada <strong>Chunk Estrutural</strong> e repita em voz alta.
                  <br />
                  2. Explore o <strong>Vocabulário</strong> e o <strong>Glossário Completo</strong>.
                  <br />
                  3. Avance para a <strong>Fixação (XP)</strong> antes de conversar com a Teacher IA.
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-[var(--jvx-border-subtle)]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--jvx-gold)] flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    Regras Gramaticais ({pedagogy.grammarRules.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setRefModal('grammar')}
                    className="text-xs font-semibold text-[var(--jvx-info)] hover:underline cursor-pointer"
                  >
                    Expandir regras
                  </button>
                </div>

                <div className="space-y-3">
                  {pedagogy.grammarRules.map((rule) => (
                    <GrammarCard
                      key={rule.title}
                      rule={rule}
                      isPlaying={playingText === rule.audioExample}
                      onPlay={handlePlay}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <PrimaryButton
                  fullWidth
                  size="lg"
                  className={
                    allChunksHeard
                      ? 'jvx-spotlight-ring shadow-[0_10px_28px_-6px_rgba(212,175,55,0.55)]'
                      : undefined
                  }
                  onClick={() => {
                    void saveLessonProgress({ input_done: true });
                    setStep(2);
                  }}
                >
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  <span>Avançar para Fixação (XP)</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </PrimaryButton>
                <SecondaryButton
                  fullWidth
                  size="sm"
                  onClick={() => setRefModal('glossary')}
                >
                  <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Consultar Glossário Completo</span>
                </SecondaryButton>
              </div>
            </ContentCard>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Coluna Esquerda (Desktop) / Seção Expansível abaixo (Mobile na Etapa 4): Material de Apoio */}
          <div className="lg:col-span-5 min-w-0 order-2 lg:order-1">
            <LessonSupportPanel
              chunks={chunks}
              wordBank={activeWordBank}
              grammarRules={pedagogy.grammarRules}
              playingText={playingText}
              onPlay={handlePlay}
              onInsertWord={handleInsertWord}
              onOpenGlossary={() => setRefModal('glossary')}
              onOpenGrammarModal={() => setRefModal('grammar')}
              collapsibleOnMobile={step === 3 || step === 4}
            />
          </div>

          {/* Coluna Direita (Desktop) / Primeiro bloco (Mobile): Etapa ativa */}
          {step === 4 ? (
            <div className="lg:col-span-7 min-w-0 order-1 lg:order-2">
              <ContentCard
                variant="highlight"
                padding="none"
                className="overflow-hidden border-[var(--jvx-gold)]/65 dark:border-[var(--jvx-border-gold)] shadow-[var(--jvx-shadow-card)]"
              >
                <div className="relative p-4 sm:p-6 space-y-5 bg-gradient-to-b from-[var(--jvx-gold)]/[0.06] via-transparent to-transparent">
                  {/* Identificação da Etapa + Áudio da Missão */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A7B16] dark:text-[var(--jvx-gold)]">
                      <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Etapa 4 de 4 — {customPrompt ? 'Reforço Adaptado' : 'Exercício Final'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlay(activePrompt)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--jvx-border-subtle)] bg-slate-50 dark:bg-[var(--jvx-bg)]/80 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-[#9A7B16] dark:text-[var(--jvx-gold)] hover:border-[var(--jvx-gold)] transition cursor-pointer"
                        title="Ouvir missão em áudio"
                      >
                        <Volume2
                          className={`h-3.5 w-3.5 ${playingText === activePrompt ? 'animate-pulse' : ''}`}
                          aria-hidden="true"
                        />
                        <span>Ouvir missão</span>
                      </button>

                      {customPrompt && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomPrompt(null);
                            setExerciseAnswer('');
                            setEvalResult(null);
                          }}
                          className="text-xs text-slate-500 dark:text-[var(--jvx-text-secondary)] hover:text-[var(--jvx-info)] underline cursor-pointer"
                        >
                          Voltar à missão original
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Título + Instrução Real da Missão */}
                  <div className="space-y-2">
                    <h2 className="jvx-heading text-xl sm:text-2xl font-bold text-[#0B1F3B] dark:text-[var(--jvx-text-primary)]">
                      Seu desafio final
                    </h2>
                    <p className="text-sm sm:text-[15px] text-slate-700 dark:text-[var(--jvx-text-secondary)] leading-relaxed">
                      {activePrompt}
                    </p>
                    {customPrompt?.hint && (
                      <p className="text-xs text-slate-500 dark:text-[var(--jvx-text-secondary)] bg-slate-100 dark:bg-[var(--jvx-bg)]/70 rounded-lg px-3 py-2 border border-slate-200 dark:border-[var(--jvx-border-subtle)]">
                        Dica de reforço: {customPrompt.hint}
                      </p>
                    )}
                  </div>

                  {/* Área de Resposta */}
                  <div className="space-y-2.5">
                    <div
                      className={`jvx-action-cue ${
                        (evalResult && evalResult.evaluation.score_0_100 >= PASSING_SCORE) ||
                        exerciseAnswer.trim().length > 0
                          ? '!border-[#22C9A4]/45 !bg-[#22C9A4]/12 !text-[#0F6E58] dark:!text-[#7CE8CE]'
                          : ''
                      }`}
                    >
                      {evalResult && evalResult.evaluation.score_0_100 >= PASSING_SCORE ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {evalResult && evalResult.evaluation.score_0_100 >= PASSING_SCORE
                          ? `Parabéns! Você atingiu ${evalResult.evaluation.score_0_100}% e liberou a próxima lição!`
                          : exerciseAnswer.trim().length === 0
                            ? 'Passo 1 de 2: Fale no microfone (recomendado) ou escreva de 1 a 3 frases usando os chunks da lição.'
                            : 'Passo 2 de 2: Toque em "Enviar para Avaliação" para validar sua nota (meta ≥ 70%).'}
                      </span>
                    </div>

                    <div className="relative">
                      <label htmlFor="final-exercise-answer" className="sr-only">
                        Resposta do desafio final
                      </label>
                      <textarea
                        id="final-exercise-answer"
                        rows={4}
                        value={exerciseAnswer}
                        onChange={(e) => setExerciseAnswer(e.target.value)}
                        placeholder={
                          isTranscribing
                            ? 'Transcrevendo sua fala...'
                            : isListening && micTarget === 'final'
                              ? 'Ouvindo sua fala no microfone...'
                              : 'Fale no microfone ou escreva suas frases aplicando os chunks + vocabulário...'
                        }
                        className="w-full rounded-xl border border-slate-300 dark:border-[var(--jvx-border-subtle)] bg-slate-50 dark:bg-[var(--jvx-bg)]/90 p-3.5 pb-7 text-sm text-slate-900 dark:text-[var(--jvx-text-primary)] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[var(--jvx-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--jvx-gold)]/20 transition resize-y min-h-[120px]"
                      />
                      <span
                        aria-live="polite"
                        className="pointer-events-none absolute bottom-2.5 right-3 text-[11px] font-medium text-slate-400 dark:text-slate-500"
                      >
                        {exerciseAnswer.length} caracteres
                      </span>
                    </div>

                    {/* Controles de Microfone e Áudio da Própria Resposta */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleMicFor('final')}
                        disabled={isTranscribing}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 min-h-[46px] text-xs font-bold transition cursor-pointer ${
                          isListening && micTarget === 'final'
                            ? 'bg-rose-600 border-rose-500 text-white animate-pulse'
                            : exerciseAnswer.trim().length === 0 && !evalResult
                              ? 'border-[#F8E7A6] bg-gradient-to-r from-[#D4AF37] to-[#E5C158] text-[#0B1F3B] shadow-md jvx-spotlight-ring hover:brightness-105'
                              : 'border-slate-300 dark:border-[var(--jvx-border-subtle)] bg-white dark:bg-[var(--jvx-bg)]/80 text-[#9A7B16] dark:text-[var(--jvx-gold)] hover:border-[var(--jvx-gold)]'
                        }`}
                      >
                        {isListening && micTarget === 'final' ? (
                          <>
                            <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Parar gravação ({Math.floor(recordingSec / 60)}:
                              {String(recordingSec % 60).padStart(2, '0')}) • Toque ao terminar
                            </span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{isTranscribing ? 'Transcrevendo...' : 'Falar resposta (Speaking)'}</span>
                          </>
                        )}
                      </button>

                      {exerciseAnswer.trim() && (
                        <button
                          type="button"
                          onClick={() => handlePlay(exerciseAnswer)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--jvx-border-subtle)] bg-slate-50 dark:bg-[var(--jvx-bg)]/80 px-3.5 py-2.5 min-h-[44px] text-xs font-medium text-slate-700 dark:text-[var(--jvx-text-secondary)] hover:border-[var(--jvx-gold)] hover:text-[var(--jvx-gold)] transition cursor-pointer"
                        >
                          <Volume2
                            className={`h-3.5 w-3.5 shrink-0 ${
                              playingText === exerciseAnswer ? 'animate-pulse text-[var(--jvx-gold)]' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>Ouvir minha resposta</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* CTA Principal */}
                  <PrimaryButton
                    fullWidth
                    size="lg"
                    disabled={evalLoading || !exerciseAnswer.trim()}
                    onClick={handleEvaluateExercise}
                    className={
                      exerciseAnswer.trim().length > 0 && !evalLoading && !evalResult
                        ? 'shadow-md jvx-spotlight-ring'
                        : 'shadow-md'
                    }
                  >
                    <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {evalLoading ? 'Avaliando resposta...' : 'Enviar para Avaliação & Atualizar Domínio'}
                    </span>
                  </PrimaryButton>

                  {errorMsg && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-400">
                      {errorMsg}
                    </div>
                  )}

                  {evalResult && (
                    <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-500 dark:text-[var(--jvx-text-secondary)]">
                          Nota da Tentativa
                        </span>
                        <span className="text-lg font-bold text-emerald-500">
                          {evalResult.evaluation.score_0_100}/100
                        </span>
                      </div>
                      <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                        {evalResult.evaluation.feedback_pt}
                      </p>
                      {evalResult.evaluation.detected_error_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {evalResult.evaluation.detected_error_tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-500"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-[var(--jvx-text-secondary)] flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                        <span>
                          Domínio consolidado:{' '}
                          <strong className="text-slate-900 dark:text-white">
                            {evalResult.mastery.masteryScore}%
                          </strong>{' '}
                          ({evalResult.mastery.evidenceCount} evidências • {evalResult.mastery.status})
                        </span>
                      </div>

                      {(currentTrackItem?.isCompleted || evalResult.evaluation.score_0_100 >= PASSING_SCORE) ? (
                        <div className="mt-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                              🎉 Lição {currentTrackItem?.sequenceNumber ?? 1} concluída! {nextLesson ? 'Próxima lição desbloqueada.' : 'Você concluiu todas as lições atuais!'}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              Escolha o que fazer agora: avance para a próxima aula ou agende uma revisão no seu Calendário.
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            {nextLesson && (
                              <Link
                                to={`/lessons/${nextLesson.id}`}
                                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 px-4 text-xs font-bold text-white transition jvx-spotlight-ring"
                              >
                                <span>Ir para Lição {nextLesson.sequenceNumber}: {nextLesson.title}</span>
                                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setExerciseAnswer('');
                                setEvalResult(null);
                                setCustomPrompt(null);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#06152B] px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] transition cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Refazer exercício
                            </button>
                          </div>

                          <div className="pt-2 border-t border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-600 dark:text-slate-300">Marcar revisão:</span>
                              <button
                                type="button"
                                onClick={() => void handleMarkReview(1)}
                                className="rounded-lg bg-white/80 dark:bg-[#06152B] border border-[#D4AF37]/40 px-2 py-1 font-bold text-[#9A7B16] dark:text-[#D4AF37] cursor-pointer"
                              >
                                Amanhã
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMarkReview(3)}
                                className="rounded-lg bg-white/80 dark:bg-[#06152B] border border-[#22C9A4]/40 px-2 py-1 font-bold text-[#0F8B6D] dark:text-[#22C9A4] cursor-pointer"
                              >
                                +3 dias
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMarkReview(7)}
                                className="rounded-lg bg-white/80 dark:bg-[#06152B] border border-indigo-400/40 px-2 py-1 font-bold text-indigo-600 dark:text-indigo-300 cursor-pointer"
                              >
                                +7 dias
                              </button>
                            </div>
                            <Link
                              to="/schedule"
                              className="inline-flex items-center gap-1 font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:underline"
                            >
                              <Calendar className="h-3.5 w-3.5" /> Ver no Calendário →
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                          Você tirou <strong>{Math.round(evalResult.evaluation.score_0_100)}%</strong>. Para concluir esta lição e desbloquear a próxima, alcance pelo menos <strong>{PASSING_SCORE}%</strong>. Use o reforço abaixo ou tente novamente!
                        </div>
                      )}

                      {evalResult.evaluation.adapted_exercise && (
                        <div className="mt-2 rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs space-y-2">
                          <div>
                            <p className="font-semibold text-blue-500 dark:text-blue-400 mb-1">
                              Reforço Adaptado Recomendado:
                            </p>
                            <p className="text-slate-800 dark:text-slate-200">
                              {evalResult.evaluation.adapted_exercise.question}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                              Dica: {evalResult.evaluation.adapted_exercise.hint_pt}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const adapted = evalResult.evaluation.adapted_exercise!;
                              setCustomPrompt({ question: adapted.question, hint: adapted.hint_pt });
                              setExerciseAnswer('');
                              setEvalResult(null);
                            }}
                            className="rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                          >
                            Praticar este Reforço Agora →
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </ContentCard>
            </div>
          ) : step === 3 ? (
            /* Coluna Direita (Desktop) / Primeiro bloco (Mobile): Etapa 3 — Tutor IA */
            <div className="lg:col-span-7 min-w-0 order-1 lg:order-2">
              <AIConversationPanel
                cefrLevel={cefrLevel}
                targetLanguage={targetLang}
                messages={messages}
                lessonProgress={lessonProgress}
                input={input}
                inputRef={chatInputRef}
                messagesEndRef={messagesEndRef}
                isSending={sending}
                isListening={isListening}
                isTranscribing={isTranscribing}
                micTarget={micTarget}
                playingText={playingText}
                errorMsg={errorMsg}
                onChangeInput={setInput}
                onToggleMic={toggleMic}
                onSend={handleSend}
                onPlay={handlePlay}
                onAdvanceToExercise={handleAdvanceToExercise}
              />
            </div>
          ) : (
            /* Coluna Direita: Etapa 2 (preservada) */
            <div className="lg:col-span-7 min-w-0 order-1 lg:order-2 flex flex-col rounded-2xl border border-slate-200 dark:border-[var(--jvx-border-subtle)] bg-white dark:bg-[var(--jvx-surface-card)] overflow-hidden min-h-[460px] lg:h-[640px]">
              <FixationGameStage
                challenges={fixationChallenges}
                playingText={playingText}
                onPlay={handlePlay}
                lessonSequenceNumber={currentTrackItem?.sequenceNumber}
                nextLesson={
                  nextLesson
                    ? {
                        id: nextLesson.id,
                        title: nextLesson.title,
                        sequenceNumber: nextLesson.sequenceNumber,
                      }
                    : null
                }
                isLessonCompleted={Boolean(currentTrackItem?.isCompleted)}
                roundNumber={fixationRound + 1}
                onReplayNewRound={() => setFixationRound((r) => r + 1)}
                onComplete={() => {
                  void saveLessonProgress({ input_done: true, fixation_done: true });
                  setStep(3);
                }}
              />
            </div>
          )}
        </div>
      )}

      <LessonReferenceModal
        mode={refModal}
        lessonTitle={lesson.title}
        speechLang={speechLang}
        glossary={pedagogy.glossary}
        grammarRules={pedagogy.grammarRules}
        playingText={playingText}
        onPlay={handlePlay}
        onClose={() => setRefModal(null)}
      />
    </PageContainer>
  );
}
