import { describe, expect, it } from 'vitest';
import {
  checkEssentialSpokenMatch,
  dateToEnglish,
  generateReflexDrills,
  moneyToEnglish,
  numberToEnglish,
  spellTextToEnglish,
  timeToEnglish,
} from './essentialsEngine';

describe('essentialsEngine', () => {
  it('converts integers, thousands, decimals, and millions to English', () => {
    expect(numberToEnglish(0)).toBe('zero');
    expect(numberToEnglish(13)).toBe('thirteen');
    expect(numberToEnglish(30)).toBe('thirty');
    expect(numberToEnglish(1200)).toBe('one thousand two hundred');
    expect(numberToEnglish(1500.5)).toBe('one thousand five hundred point five');
    expect(numberToEnglish(1_000_000)).toBe('one million');
  });

  it('formats natural and formal money expressions', () => {
    const nineteen = moneyToEnglish(19.99, 'USD');
    expect(nineteen.display).toBe('$19.99');
    expect(nineteen.natural).toBe('nineteen ninety-nine');
    expect(nineteen.formal).toBe('nineteen dollars and ninety-nine cents');

    expect(moneyToEnglish(2.5, 'USD').natural).toBe('two fifty');
    expect(moneyToEnglish(14.05, 'USD').natural).toBe('fourteen oh five');
    expect(moneyToEnglish(100, 'EUR').display).toBe('€100.00');
    expect(moneyToEnglish(100, 'EUR').natural).toBe('one hundred euros');
  });

  it('converts 24h times including midnight, noon, oh-minutes, and past/to', () => {
    expect(timeToEnglish(0, 0).naturalSpoken).toBe('midnight');
    expect(timeToEnglish(12, 0).naturalSpoken).toBe('noon');
    expect(timeToEnglish(3, 5).digitalSpoken).toBe('three oh five');
    expect(timeToEnglish(7, 15).naturalSpoken).toBe('quarter past seven');
    expect(timeToEnglish(14, 30).naturalSpoken).toBe('half past two');
    expect(timeToEnglish(16, 45).naturalSpoken).toBe('quarter to five');
  });

  it('formats US/UK dates and reads years in pairs', () => {
    const july4 = dateToEnglish(4, 7, 2026);
    expect(july4.displayUs).toBe('07/04/2026');
    expect(july4.displayUk).toBe('04/07/2026');
    expect(july4.ordinal).toBe('4th');
    expect(july4.yearSpoken).toBe('twenty twenty-six');

    expect(dateToEnglish(21, 10, 1985).yearSpoken).toBe('nineteen eighty-five');
    expect(dateToEnglish(1, 1, 2008).yearSpoken).toBe('two thousand eight');
  });

  it('spells email addresses with phonetic cues', () => {
    const spelled = spellTextToEnglish('a@b.c');
    expect(spelled.map((s) => s.spoken)).toEqual(['A', 'at', 'B', 'dot', 'C']);
    expect(spelled[0].phoneticPt).toBe('êi');
  });

  it('matches spoken transcripts tolerantly without confusing 13 and 30', () => {
    expect(checkEssentialSpokenMatch('Nineteen fifty!', ['nineteen fifty'], '$19.50')).toBe(true);
    expect(checkEssentialSpokenMatch('thirty', ['thirteen', '13'], '13')).toBe(false);
    expect(checkEssentialSpokenMatch('thirteen', ['thirteen', '13'], '13')).toBe(true);
  });

  it('generates requested number of reflex drills with valid answer inside options', () => {
    const mix = generateReflexDrills('mix', 10);
    expect(mix).toHaveLength(10);
    for (const item of mix) {
      expect(item.options).toContain(item.correctOption);
    }

    const timeOnly = generateReflexDrills('time', 6);
    expect(timeOnly).toHaveLength(6);
    expect(timeOnly.every((d) => d.blockId === 'time')).toBe(true);
  });
});
