import { describe, expect, it } from 'vitest';
import { calculateNextReview, checkSpokenMatch, estimateCoveragePct } from './srs';

describe('vocabulary SRS engine', () => {
  it('resets interval and sets unknown when quality is 0', () => {
    const res = calculateNextReview(
      { status: 'active', interval_days: 14, ease_factor: 2.5, repetitions: 4 },
      0,
      new Date('2026-12-20T12:00:00Z')
    );
    expect(res.status).toBe('unknown');
    expect(res.interval_days).toBe(1);
    expect(res.repetitions).toBe(0);
    expect(res.ease_factor).toBeLessThan(2.5);
  });

  it('promotes to passive on quality 2 and active on quality 4', () => {
    const passive = calculateNextReview(null, 2, new Date('2026-12-20T12:00:00Z'));
    expect(passive.status).toBe('passive');
    expect(passive.interval_days).toBeGreaterThanOrEqual(2);

    const active = calculateNextReview(null, 4, new Date('2026-12-20T12:00:00Z'));
    expect(active.status).toBe('active');
    expect(active.interval_days).toBe(7);
  });

  it('estimates Paul Nation spoken coverage curve up to 95%', () => {
    expect(estimateCoveragePct(0, 0)).toBe(0);
    expect(estimateCoveragePct(500, 0)).toBeGreaterThanOrEqual(60);
    expect(estimateCoveragePct(1000, 0)).toBeGreaterThan(estimateCoveragePct(500, 0));
    expect(estimateCoveragePct(2000, 0)).toBe(95);
    expect(estimateCoveragePct(2500, 500)).toBe(95);
  });

  it('matches spoken English tolerantly for single words and phrasal verbs', () => {
    expect(checkSpokenMatch('airport', 'Airport.').matched).toBe(true);
    expect(checkSpokenMatch('figure out', 'I need to figure out this problem').matched).toBe(true);
    expect(checkSpokenMatch('strategy', 'banana').matched).toBe(false);
  });
});
