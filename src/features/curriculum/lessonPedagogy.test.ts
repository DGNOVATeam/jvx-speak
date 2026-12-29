import { describe, expect, it } from 'vitest';
import { buildFixationChallenges, getLessonPedagogy } from './lessonPedagogy';

const chunks = [
  { chunk: 'My company is based in Brazil.', pt: 'Minha empresa fica no Brasil.' },
  { chunk: 'We help clients with software.', pt: 'Nós ajudamos clientes com software.' },
  { chunk: 'Where are you from?', pt: 'De onde você é?' },
];

describe('buildFixationChallenges', () => {
  it('remains compatible with 2 arguments and builds valid options', () => {
    const ped = getLessonPedagogy('Falando da sua empresa e cidade', 'en', 'pt-BR');
    const round = buildFixationChallenges(chunks, ped.quickWords);
    expect(round.length).toBeGreaterThanOrEqual(3);
    for (const ch of round) {
      if (ch.type === 'order') {
        expect(ch.tokens?.length).toBeGreaterThan(1);
        expect(ch.tokens?.join(' ').toLowerCase()).not.toBe(ch.targetText.toLowerCase());
      } else {
        expect(ch.options?.filter((o) => o.isCorrect)).toHaveLength(1);
      }
    }
  });

  it('produces fresh challenges on replay rounds using glossary and grammar examples', () => {
    const ped = getLessonPedagogy('Falando da sua empresa e cidade', 'en', 'pt-BR');
    const r0 = buildFixationChallenges(chunks, ped.quickWords, {
      glossary: ped.glossary,
      grammarRules: ped.grammarRules,
      roundSeed: 0,
    });
    const r1 = buildFixationChallenges(chunks, ped.quickWords, {
      glossary: ped.glossary,
      grammarRules: ped.grammarRules,
      roundSeed: 1,
    });

    expect(r0.length).toBe(4);
    expect(r1.length).toBe(4);
    expect(r0.map((c) => c.id)).not.toEqual(r1.map((c) => c.id));
    expect(r0.map((c) => c.audioText)).not.toEqual(r1.map((c) => c.audioText));
  });
});
