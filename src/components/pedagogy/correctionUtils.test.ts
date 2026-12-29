import { describe, expect, it } from 'vitest';
import { isMeaningfulCorrection, normalizeCorrectionText } from './correctionUtils';

describe('correctionUtils', () => {
  it('normalizes casing and punctuation', () => {
    expect(
      normalizeCorrectionText('my company is based in Joinville Santa Catarina.')
    ).toBe('my company is based in joinville santa catarina');
    expect(
      normalizeCorrectionText('My company is based in Joinville, Santa Catarina.')
    ).toBe('my company is based in joinville santa catarina');
  });

  it('rejects capitalization and punctuation-only corrections from voice dictation', () => {
    expect(
      isMeaningfulCorrection({
        original: 'my company is based in Joinville Santa Catarina.',
        corrected: 'My company is based in Joinville, Santa Catarina.',
        reason_pt: 'Faltou vírgula e letra maiúscula.',
      })
    ).toBe(false);

    expect(
      isMeaningfulCorrection({
        original: 'hello nice to meet you',
        corrected: 'Hello! Nice to meet you.',
      })
    ).toBe(false);

    expect(
      isMeaningfulCorrection({
        original: 'my name is walter',
        corrected: '   ',
      })
    ).toBe(false);
  });

  it('keeps genuine grammar, vocabulary, and preposition corrections', () => {
    expect(
      isMeaningfulCorrection({
        original: 'I workshop with software',
        corrected: 'I work with software',
      })
    ).toBe(true);

    expect(
      isMeaningfulCorrection({
        original: 'I am live in Brazil',
        corrected: 'I live in Brazil',
      })
    ).toBe(true);

    expect(
      isMeaningfulCorrection({
        original: 'I based on Sao Paulo',
        corrected: 'I am based in Sao Paulo',
      })
    ).toBe(true);
  });
});
