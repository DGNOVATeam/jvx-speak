import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PASSING_SCORE,
  addDaysToDateIso,
  clearLessonDraft,
  computeLessonTrackState,
  computeResumeStep,
  formatShortDatePt,
  loadLessonDraft,
  saveLessonDraft,
  sortCourseLessons,
  type LessonProgressRecord,
  type OrderedLessonInput,
} from './lessonProgression';

function makeProgress(
  lessonId: string,
  overrides: Partial<LessonProgressRecord> = {}
): LessonProgressRecord {
  return {
    lesson_id: lessonId,
    status: 'in_progress',
    input_done: false,
    fixation_done: false,
    dialogue_done: false,
    best_score: 0,
    attempts_count: 0,
    completed_at: null,
    last_practiced_at: '2026-12-26T12:00:00Z',
    review_marked_for: null,
    ...overrides,
  };
}

const sampleLessons: OrderedLessonInput[] = [
  { id: 'l3', title: 'Minha rotina', unitOrder: 2, lessonOrder: 1 },
  { id: 'l2', title: 'Sua empresa', unitOrder: 1, lessonOrder: 2 },
  { id: 'l1', title: 'Primeiro contato', unitOrder: 1, lessonOrder: 1 },
];

describe('lessonProgression', () => {
  it('sorts lessons deterministically by unitOrder then lessonOrder', () => {
    const sorted = sortCourseLessons(sampleLessons);
    expect(sorted.map((l) => l.id)).toEqual(['l1', 'l2', 'l3']);
  });

  it('locks lesson 2 and 3 until previous lesson reaches >= 70%', () => {
    const progressMap = new Map<string, LessonProgressRecord>([
      ['l1', makeProgress('l1', { best_score: PASSING_SCORE - 5, status: 'in_progress' })],
    ]);
    const state = computeLessonTrackState(sampleLessons, progressMap);

    expect(state.completedCount).toBe(0);
    expect(state.currentItem?.id).toBe('l1');
    expect(state.byId.get('l1')?.isLocked).toBe(false);
    expect(state.byId.get('l2')?.isLocked).toBe(true);
    expect(state.byId.get('l2')?.unlockRequirement).toContain('Lição 1');
    expect(state.byId.get('l3')?.isLocked).toBe(true);
  });

  it('unlocks lesson 2 immediately when lesson 1 reaches >= 70%, keeping lesson 3 locked', () => {
    const progressMap = new Map<string, LessonProgressRecord>([
      ['l1', makeProgress('l1', { best_score: 70, status: 'in_progress' })],
    ]);
    const state = computeLessonTrackState(sampleLessons, progressMap);

    expect(state.completedCount).toBe(1);
    expect(state.byId.get('l1')?.isCompleted).toBe(true);
    expect(state.byId.get('l2')?.isLocked).toBe(false);
    expect(state.byId.get('l2')?.isCurrent).toBe(true);
    expect(state.byId.get('l3')?.isLocked).toBe(true);
    expect(state.currentItem?.id).toBe('l2');
  });

  it('allows admin to bypass locks while keeping current item on first incomplete lesson', () => {
    const progressMap = new Map<string, LessonProgressRecord>();
    const state = computeLessonTrackState(sampleLessons, progressMap, { isAdmin: true });

    expect(state.byId.get('l1')?.isLocked).toBe(false);
    expect(state.byId.get('l2')?.isLocked).toBe(false);
    expect(state.byId.get('l3')?.isLocked).toBe(false);
    expect(state.currentItem?.id).toBe('l1');
  });

  it('adds days across month/year boundaries and formats short PT dates', () => {
    expect(addDaysToDateIso('2026-12-27', 1)).toBe('2026-12-28');
    expect(addDaysToDateIso('2026-12-27', 7)).toBe('2027-01-03');
    expect(formatShortDatePt('2027-01-03')).toBe('03/01');
  });

  it('computes the exact resume step from lesson_progress flags', () => {
    expect(computeResumeStep(null)).toBe(1);
    expect(computeResumeStep(makeProgress('l4'))).toBe(1);
    expect(computeResumeStep(makeProgress('l4', { input_done: true }))).toBe(2);
    expect(computeResumeStep(makeProgress('l4', { input_done: true, fixation_done: true }))).toBe(3);
    expect(
      computeResumeStep(
        makeProgress('l4', { input_done: true, fixation_done: true, dialogue_done: true })
      )
    ).toBe(4);
    expect(
      computeResumeStep(
        makeProgress('l4', {
          status: 'completed',
          best_score: 90,
          input_done: true,
          fixation_done: true,
          dialogue_done: true,
        })
      )
    ).toBe(1);
  });
});

describe('lessonDraft localStorage persistence', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      vi.unstubAllGlobals();
    } else {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('persists, restores, expires, and clears lesson drafts safely', () => {
    const now = 1_798_500_000_000;
    saveLessonDraft('u1', 'l4', {
      step: 3,
      playedChunks: ['On Mondays, I review the goals.'],
      scenarioIdx: 1,
      messages: [{ role: 'student', text: 'On Mondays I review goals' }],
      lessonProgress: 40,
      exerciseAnswer: 'draft answer',
      savedAt: now,
    });

    const restored = loadLessonDraft('u1', 'l4', now + 60_000);
    expect(restored?.step).toBe(3);
    expect(restored?.playedChunks).toEqual(['On Mondays, I review the goals.']);
    expect(restored?.exerciseAnswer).toBe('draft answer');

    // Expiração > 7 dias
    expect(loadLessonDraft('u1', 'l4', now + 8 * 24 * 60 * 60 * 1000)).toBeNull();

    saveLessonDraft('u1', 'l4', {
      step: 4,
      playedChunks: [],
      scenarioIdx: 0,
      messages: [],
      lessonProgress: 80,
      exerciseAnswer: 'hello',
      savedAt: now,
    });
    clearLessonDraft('u1', 'l4');
    expect(loadLessonDraft('u1', 'l4', now)).toBeNull();
  });
});
