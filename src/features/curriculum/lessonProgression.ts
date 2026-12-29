export const PASSING_SCORE = 70;
export type LessonStep = 1 | 2 | 3 | 4;

const LESSON_DRAFT_PREFIX = 'jvx-lesson-draft-v1:';
const LESSON_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface LessonDraftMessage {
  role: 'student' | 'teacher';
  text: string;
  explanationPt?: string;
  corrections?: Array<{ original: string; corrected: string; reason_pt: string }>;
  suggestions?: string[];
}

export interface LessonDraftSnapshot {
  step: LessonStep;
  playedChunks: string[];
  scenarioIdx: number;
  messages: LessonDraftMessage[];
  lessonProgress: number;
  exerciseAnswer: string;
  savedAt: number;
}

export interface OrderedLessonInput {
  id: string;
  title: string;
  unitOrder: number;
  lessonOrder: number;
  cefrLevel?: string;
  unitTitle?: string;
  estimatedMinutes?: number;
}

export interface LessonProgressRecord {
  lesson_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  input_done: boolean;
  fixation_done: boolean;
  dialogue_done: boolean;
  best_score: number;
  attempts_count: number;
  completed_at: string | null;
  last_practiced_at: string;
  review_marked_for: string | null;
  review_note?: string | null;
}

export interface LessonTrackItem<T extends OrderedLessonInput = OrderedLessonInput> {
  lesson: T;
  id: string;
  title: string;
  sequenceNumber: number;
  totalLessons: number;
  progress: LessonProgressRecord | null;
  isCompleted: boolean;
  isLocked: boolean;
  isCurrent: boolean;
  unlockRequirement: string | null;
  stepsDoneCount: number;
  bestScore: number;
}

export interface LessonTrackState<T extends OrderedLessonInput = OrderedLessonInput> {
  items: LessonTrackItem<T>[];
  byId: Map<string, LessonTrackItem<T>>;
  currentItem: LessonTrackItem<T> | null;
  completedCount: number;
  totalCount: number;
}

export function getTodaySaoPauloIso(now = new Date()): string {
  return now.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function toSaoPauloDateIso(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp.slice(0, 10);
  return date.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function addDaysToDateIso(baseDateIso: string, days: number): string {
  const safeBase = baseDateIso.slice(0, 10);
  const dt = new Date(`${safeBase}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function formatShortDatePt(dateIso: string): string {
  const parts = dateIso.slice(0, 10).split('-');
  if (parts.length !== 3) return dateIso;
  return `${parts[2]}/${parts[1]}`;
}

export function sortCourseLessons<T extends { unitOrder: number; lessonOrder: number }>(
  lessons: T[]
): T[] {
  return [...lessons].sort((a, b) => {
    if (a.unitOrder !== b.unitOrder) return a.unitOrder - b.unitOrder;
    return a.lessonOrder - b.lessonOrder;
  });
}

export function isLessonCompleted(progress?: LessonProgressRecord | null): boolean {
  if (!progress) return false;
  return progress.status === 'completed' || Number(progress.best_score) >= PASSING_SCORE;
}

export function computeLessonTrackState<T extends OrderedLessonInput>(
  lessons: T[],
  progressMap: Map<string, LessonProgressRecord>,
  options?: { isAdmin?: boolean }
): LessonTrackState<T> {
  const sorted = sortCourseLessons(lessons);
  const totalCount = sorted.length;
  const isAdmin = Boolean(options?.isAdmin);

  const items: LessonTrackItem<T>[] = sorted.map((lesson, idx) => {
    const progress = progressMap.get(lesson.id) ?? null;
    const completed = isLessonCompleted(progress);
    const prevLesson = idx > 0 ? sorted[idx - 1] : null;
    const prevCompleted = prevLesson ? isLessonCompleted(progressMap.get(prevLesson.id)) : true;
    const isLocked = idx > 0 && !prevCompleted && !isAdmin;
    const unlockRequirement =
      isLocked && prevLesson
        ? `Conclua a Lição ${idx} (${prevLesson.title}) com nota ≥ ${PASSING_SCORE}%`
        : null;
    const stepsDoneCount =
      (progress?.input_done ? 1 : 0) +
      (progress?.fixation_done ? 1 : 0) +
      (progress?.dialogue_done ? 1 : 0) +
      (completed ? 1 : 0);

    return {
      lesson,
      id: lesson.id,
      title: lesson.title,
      sequenceNumber: idx + 1,
      totalLessons: totalCount,
      progress,
      isCompleted: completed,
      isLocked,
      isCurrent: false,
      unlockRequirement,
      stepsDoneCount,
      bestScore: Number(progress?.best_score ?? 0),
    };
  });

  const firstOpen =
    items.find((item) => !item.isCompleted && !item.isLocked) ??
    items.find((item) => !item.isCompleted) ??
    items[items.length - 1] ??
    null;

  if (firstOpen) {
    firstOpen.isCurrent = true;
  }

  const byId = new Map<string, LessonTrackItem<T>>();
  let completedCount = 0;
  for (const item of items) {
    byId.set(item.id, item);
    if (item.isCompleted) completedCount += 1;
  }

  return {
    items,
    byId,
    currentItem: firstOpen,
    completedCount,
    totalCount,
  };
}

export function computeResumeStep(progress?: LessonProgressRecord | null): LessonStep {
  if (!progress || isLessonCompleted(progress)) return 1;
  if (progress.dialogue_done) return 4;
  if (progress.fixation_done) return 3;
  if (progress.input_done) return 2;
  return 1;
}

export function buildLessonDraftKey(userId: string, lessonId: string): string {
  return `${LESSON_DRAFT_PREFIX}${userId}:${lessonId}`;
}

export function loadLessonDraft(
  userId?: string,
  lessonId?: string,
  nowMs = Date.now()
): LessonDraftSnapshot | null {
  if (typeof window === 'undefined' || !userId || !lessonId) return null;
  try {
    const raw = window.localStorage.getItem(buildLessonDraftKey(userId, lessonId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LessonDraftSnapshot>;
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (nowMs - parsed.savedAt > LESSON_DRAFT_MAX_AGE_MS) {
      window.localStorage.removeItem(buildLessonDraftKey(userId, lessonId));
      return null;
    }
    const step: LessonStep =
      parsed.step === 1 || parsed.step === 2 || parsed.step === 3 || parsed.step === 4
        ? parsed.step
        : 1;
    return {
      step,
      playedChunks: Array.isArray(parsed.playedChunks) ? parsed.playedChunks : [],
      scenarioIdx: typeof parsed.scenarioIdx === 'number' && parsed.scenarioIdx >= 0 ? parsed.scenarioIdx : 0,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      lessonProgress: typeof parsed.lessonProgress === 'number' ? parsed.lessonProgress : 0,
      exerciseAnswer: typeof parsed.exerciseAnswer === 'string' ? parsed.exerciseAnswer : '',
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function saveLessonDraft(
  userId: string | undefined,
  lessonId: string | undefined,
  snapshot: LessonDraftSnapshot
): void {
  if (typeof window === 'undefined' || !userId || !lessonId) return;
  try {
    window.localStorage.setItem(
      buildLessonDraftKey(userId, lessonId),
      JSON.stringify(snapshot)
    );
  } catch {
    // quota / modo privado
  }
}

export function clearLessonDraft(userId?: string, lessonId?: string): void {
  if (typeof window === 'undefined' || !userId || !lessonId) return;
  try {
    window.localStorage.removeItem(buildLessonDraftKey(userId, lessonId));
  } catch {
    // noop
  }
}
