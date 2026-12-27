export const PASSING_SCORE = 70;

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
