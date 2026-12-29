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

describe('getLessonPedagogy uniqueness across all 20 lessons', () => {
  const englishTitles = [
    'Primeiro contato profissional',
    'Falando da sua empresa e cidade',
    'Minha rotina de trabalho',
    'Agenda semanal e compromissos',
    'Check-in no hotel e reservas',
    'No aeroporto e transporte',
    'Alinhando prazos e entregas',
    'Pedindo esclarecimentos em calls',
    'O que fizemos ontem e na semana passada',
    'Confirmando reuniões por mensagem',
  ];

  const spanishTitles = [
    'Encantado de conocerte',
    'Hablando de tu empresa y ciudad',
    'Mi jornada laboral',
    'Agenda semanal y compromisos',
    'Pidiendo en un bar en Madrid',
    'En el aeropuerto y transporte',
    'Quedar para una reunión',
    'Pedir aclaraciones en videollamadas',
    'Lo que hemos hecho esta semana',
    'Confirmando reuniones por mensaje',
  ];

  it('returns unique grammar rules and quickWords for all 10 English lessons', () => {
    const ruleTitles = new Set<string>();
    const vocabSignatures = new Set<string>();

    for (const title of englishTitles) {
      const ped = getLessonPedagogy(title, 'en', 'pt-BR');
      expect(ped.grammarRules).toHaveLength(2);
      expect(ped.quickWords.length).toBeGreaterThanOrEqual(6);
      for (const rule of ped.grammarRules) {
        expect(ruleTitles.has(rule.title), `Duplicate EN rule: ${rule.title}`).toBe(false);
        ruleTitles.add(rule.title);
      }
      const sig = ped.quickWords.map((w) => w.en).sort().join('|');
      expect(vocabSignatures.has(sig), `Duplicate EN vocab for: ${title}`).toBe(false);
      vocabSignatures.add(sig);
    }

    expect(ruleTitles.size).toBe(20);
  });

  it('returns unique grammar rules and quickWords for all 10 Spanish lessons', () => {
    const ruleTitles = new Set<string>();
    const vocabSignatures = new Set<string>();

    for (const title of spanishTitles) {
      const ped = getLessonPedagogy(title, 'es-ES', 'pt-BR');
      expect(ped.grammarRules).toHaveLength(3); // 1 alerta portunhol + 2 regras exclusivas
      expect(ped.quickWords.length).toBeGreaterThanOrEqual(6);
      for (const rule of ped.grammarRules.slice(1)) {
        expect(ruleTitles.has(rule.title), `Duplicate ES rule: ${rule.title}`).toBe(false);
        ruleTitles.add(rule.title);
      }
      const sig = ped.quickWords.map((w) => w.en).sort().join('|');
      expect(vocabSignatures.has(sig), `Duplicate ES vocab for: ${title}`).toBe(false);
      vocabSignatures.add(sig);
    }

    expect(ruleTitles.size).toBe(20);
  });
});
