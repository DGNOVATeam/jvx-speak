import { describe, expect, it } from 'vitest';
import { isIrregularVerb, isMatrixVerb, splitHighlight } from './verbMatrixUtils';

describe('verbMatrixUtils', () => {
  it('detects base verbs and phrasal verbs while skipping conjugated forms', () => {
    expect(isMatrixVerb({ word: 'arrive', part_of_speech: 'verb' })).toBe(true);
    expect(isMatrixVerb({ word: 'give up', part_of_speech: 'phrasal_verb' })).toBe(true);
    expect(isMatrixVerb({ word: 'was', part_of_speech: 'verb' })).toBe(false);
    expect(isMatrixVerb({ word: 'been', part_of_speech: 'verb' })).toBe(false);
    expect(isMatrixVerb({ word: 'table', part_of_speech: 'noun' })).toBe(false);
  });

  it('detects irregular verbs including phrasal verbs starting with irregular base', () => {
    expect(isIrregularVerb('go')).toBe(true);
    expect(isIrregularVerb('give up')).toBe(true);
    expect(isIrregularVerb('take off')).toBe(true);
    expect(isIrregularVerb('arrive')).toBe(false);
    expect(isIrregularVerb('work')).toBe(false);
  });

  it('splits sentence highlight case-insensitively with safe fallback', () => {
    expect(splitHighlight('I have arrived at work early.', 'have arrived')).toEqual([
      { text: 'I ', highlighted: false },
      { text: 'have arrived', highlighted: true },
      { text: ' at work early.', highlighted: false },
    ]);

    expect(splitHighlight('I work every day.', 'not present')).toEqual([
      { text: 'I work every day.', highlighted: false },
    ]);

    expect(splitHighlight('Arrive early!', 'arrive')).toEqual([
      { text: 'Arrive', highlighted: true },
      { text: ' early!', highlighted: false },
    ]);
  });
});
