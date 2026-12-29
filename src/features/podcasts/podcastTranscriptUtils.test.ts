import { describe, expect, it } from 'vitest';
import {
  findActiveSegmentIndex,
  sanitizeTranscriptSegments,
} from './podcastTranscriptUtils';
import { JVX_DIALOGUE_SERIES } from './jvxDialoguesData';

describe('podcastTranscriptUtils', () => {
  it('sanitizes, fixes missing end times, drops invalid entries, and sorts chronologically', () => {
    const raw = [
      { start_sec: 12.5, end_sec: 18, speaker: ' Sam ', text_en: ' Welcome back. ', text_pt: 'Bem-vindo de volta.' },
      { start_sec: 0, end_sec: 0, text_en: 'Hello everyone.', text_pt: 'Olá a todos.' },
      { start_sec: -2, end_sec: 5, text_en: '   ', text_pt: 'Ignorar' },
      null,
      { start_sec: 'bad', text_en: 'Ignore me', text_pt: '' },
    ];

    const cleaned = sanitizeTranscriptSegments(raw);
    expect(cleaned).toHaveLength(2);
    expect(cleaned[0]).toEqual({
      start_sec: 0,
      end_sec: 6,
      text_en: 'Hello everyone.',
      text_pt: 'Olá a todos.',
    });
    expect(cleaned[1]).toEqual({
      start_sec: 12.5,
      end_sec: 18,
      speaker: 'Sam',
      text_en: 'Welcome back.',
      text_pt: 'Bem-vindo de volta.',
    });
  });

  it('finds active segment smoothly across speech and small gaps', () => {
    const segs = [
      { start_sec: 2, end_sec: 7, text_en: 'First line.', text_pt: 'Primeira linha.' },
      { start_sec: 9, end_sec: 14, text_en: 'Second line.', text_pt: 'Segunda linha.' },
      { start_sec: 15, end_sec: 22, text_en: 'Third line.', text_pt: 'Terceira linha.' },
    ];

    expect(findActiveSegmentIndex(segs, 0)).toBe(-1);
    expect(findActiveSegmentIndex(segs, 1.7)).toBe(0); // tolerância 0.35s
    expect(findActiveSegmentIndex(segs, 5.2)).toBe(0);
    expect(findActiveSegmentIndex(segs, 8.0)).toBe(0); // gap mantém anterior
    expect(findActiveSegmentIndex(segs, 11.4)).toBe(1);
    expect(findActiveSegmentIndex(segs, 25)).toBe(2);
    expect(findActiveSegmentIndex([], 5)).toBe(-1);
  });
});

describe('JVX_DIALOGUE_SERIES', () => {
  it('contains valid ad-free American English dialogue episodes for A1, A2, and B1', () => {
    expect(JVX_DIALOGUE_SERIES.map((s) => s.cefr_level)).toEqual(['A1', 'A2', 'B1']);
    const totalEpisodes = JVX_DIALOGUE_SERIES.reduce((acc, s) => acc + s.episodes.length, 0);
    expect(totalEpisodes).toBe(18);

    const seenIds = new Set<string>();
    for (const series of JVX_DIALOGUE_SERIES) {
      expect(series.accent).toBe('American');
      for (const ep of series.episodes) {
        expect(seenIds.has(ep.id)).toBe(false);
        seenIds.add(ep.id);
        expect(ep.lines.length).toBeGreaterThanOrEqual(5);
        for (const line of ep.lines) {
          expect(line.text_en.trim().length).toBeGreaterThan(0);
          expect(line.text_pt.trim().length).toBeGreaterThan(0);
        }
        expect(ep.warmup_vocab.length).toBeGreaterThanOrEqual(2);
        expect(ep.quiz.length).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
