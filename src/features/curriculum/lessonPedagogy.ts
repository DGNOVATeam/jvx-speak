import {
  ENGLISH_LESSON_PEDAGOGY,
  SPANISH_LESSON_PEDAGOGY,
  type LessonPedagogyEntry,
} from './lessonPedagogyData';

export interface WordItem {
  en: string;
  pt: string;
}

export interface GlossaryGroup {
  category: string;
  items: Array<{ term: string; pt: string; example?: string }>;
}

export interface GrammarRule {
  title: string;
  explanation: string;
  dontSay: string;
  sayInstead: string;
  audioExample: string;
}

export interface LessonPedagogy {
  quickWords: WordItem[];
  glossary: GlossaryGroup[];
  grammarRules: GrammarRule[];
}

export interface FixationChallenge {
  id: string;
  type: 'order' | 'listen' | 'cloze';
  promptPt: string;
  targetText: string;
  audioText?: string;
  tokens?: string[];
  options?: Array<{ label: string; isCorrect: boolean }>;
  clozeSentence?: string;
}

function getNativeInterferenceRules(
  targetLang: 'en' | 'es-ES',
  nativeLang: 'pt-BR' | 'es' | 'en'
): GrammarRule[] {
  if (targetLang === 'en' && nativeLang === 'es') {
    return [
      {
        title: 'Dica para Hispanofalantes: Sujeito obrigatório ("It is")',
        explanation:
          'En español puedes omitir el sujeto ("Es importante" / "Está lloviendo"), pero en inglés SIEMPRE debes incluir "It" antes del verbo.',
        dontSay: 'Is very important. / Is raining.',
        sayInstead: 'It is very important. / It is raining.',
        audioExample: 'It is very important to start on time.',
      },
      {
        title: 'Dica para Hispanofalantes: "I agree" e "People are"',
        explanation:
          'Evita traducir literal del español: en inglés "agree" es verbo (no lleva "am") y "people" siempre es plural ("are", no "is").',
        dontSay: 'I am agree. / People is busy.',
        sayInstead: 'I agree. / People are busy.',
        audioExample: 'I agree with you, people are very busy today.',
      },
    ];
  }

  if (targetLang === 'es-ES' && nativeLang === 'pt-BR') {
    return [
      {
        title: 'Alerta de Portunhol: Falsos Cognatos (Oficina / Exquisito)',
        explanation:
          'Para brasileiros: "oficina" em espanhol significa ESCRITÓRIO (não oficina mecânica), e "exquisito" significa DELICIOSO (não estranho).',
        dontSay: 'Trabajo en un escritório. / La comida está deliciosa (estranha).',
        sayInstead: 'Trabajo en una oficina. / La comida está exquisita.',
        audioExample: 'Trabajo en una oficina en el centro de Madrid.',
      },
    ];
  }

  if (targetLang === 'es-ES' && nativeLang === 'en') {
    return [
      {
        title: 'Tip for English Speakers: SER (identity) vs. ESTAR (state)',
        explanation:
          'Use SER for permanent traits, profession, and origin ("Soy fundador"), and ESTAR for location or temporary states ("Estoy en Madrid").',
        dontSay: 'Estoy ingeniero. / Soy en la oficina.',
        sayInstead: 'Soy ingeniero. / Estoy en la oficina.',
        audioExample: 'Soy ingeniero y hoy estoy en la oficina.',
      },
    ];
  }

  return [];
}

export function getLessonPedagogy(
  lessonTitle: string,
  targetLang: 'en' | 'es-ES',
  nativeLang: 'pt-BR' | 'es' | 'en' = 'pt-BR'
): LessonPedagogy {
  const base = getBaseLessonPedagogy(lessonTitle, targetLang);
  const extraRules = getNativeInterferenceRules(targetLang, nativeLang);
  return {
    ...base,
    grammarRules: [...extraRules, ...base.grammarRules],
  };
}

function normalizeLessonTitle(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolvePedagogyEntry(
  lessonTitle: string,
  entries: LessonPedagogyEntry[]
): LessonPedagogyEntry | null {
  const normalized = normalizeLessonTitle(lessonTitle);

  // 1) Correspondência exata normalizada (prioridade máxima)
  const exact = entries.find((entry) => normalizeLessonTitle(entry.exactTitle) === normalized);
  if (exact) return exact;

  // 2) Correspondência por palavras-chave específicas na ordem do catálogo
  // (lições mais específicas como "agenda" e "empresa" vêm antes de fallbacks)
  const ordered = [...entries].sort((a, b) => b.exactTitle.length - a.exactTitle.length);
  for (const entry of ordered) {
    if (entry.keywords.some((kw) => normalized.includes(normalizeLessonTitle(kw)))) {
      return entry;
    }
  }

  return null;
}

function getBaseLessonPedagogy(
  lessonTitle: string,
  targetLang: 'en' | 'es-ES'
): LessonPedagogy {
  const entries = targetLang === 'es-ES' ? SPANISH_LESSON_PEDAGOGY : ENGLISH_LESSON_PEDAGOGY;
  const matched = resolvePedagogyEntry(lessonTitle, entries);
  if (matched) return matched.data;

  // Fallback seguro para futuras lições ainda sem entrada dedicada no catálogo
  return targetLang === 'es-ES'
    ? SPANISH_LESSON_PEDAGOGY[2].data
    : ENGLISH_LESSON_PEDAGOGY[2].data;
}

function cleanSentenceWords(raw: string): string[] {
  return raw
    .replace(/[.,!?;:"“”()]/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

function rotateDeterministic<T>(items: T[], seed: number): T[] {
  if (items.length <= 1) return [...items];
  const offset = ((seed % items.length) + items.length) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let s = (seed + 1) * 9301 + 49297;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildFixationChallenges(
  chunks: Array<{ chunk: string; pt: string }>,
  quickWords: WordItem[],
  options?: {
    glossary?: GlossaryGroup[];
    grammarRules?: GrammarRule[];
    roundSeed?: number;
  }
): FixationChallenge[] {
  const roundSeed = Math.max(0, Math.floor(options?.roundSeed ?? 0));
  const seen = new Set<string>();
  const pool: Array<{ en: string; pt: string }> = [];

  const pushUnique = (enRaw?: string, ptRaw?: string) => {
    const en = (enRaw ?? '').trim();
    const pt = (ptRaw ?? '').trim();
    if (!en || !pt) return;
    const key = en.toLowerCase().replace(/[.,!?]/g, '').trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    pool.push({ en, pt });
  };

  for (const c of chunks) {
    pushUnique(c.chunk, c.pt);
  }
  for (const group of options?.glossary ?? []) {
    for (const item of group.items) {
      pushUnique(item.example || item.term, item.pt);
    }
  }
  for (const rule of options?.grammarRules ?? []) {
    pushUnique(rule.audioExample, rule.title);
  }

  if (pool.length === 0) return [];

  // Rodada 0 prioriza os chunks principais; rodadas seguintes rotacionam todo o pool
  const rotatedPool =
    roundSeed === 0 ? pool : rotateDeterministic(pool, (roundSeed * 3) % pool.length);

  const sentencePool = rotatedPool.filter((p) => cleanSentenceWords(p.en).length >= 3);
  const safeSentencePool = sentencePool.length > 0 ? sentencePool : rotatedPool;

  const pickItem = (list: Array<{ en: string; pt: string }>, idx: number) =>
    list[idx % list.length];

  const makeOrder = (item: { en: string; pt: string }, id: string, salt: number): FixationChallenge => {
    const cleanWords = cleanSentenceWords(item.en);
    let shuffled = deterministicShuffle(cleanWords, roundSeed + salt);
    if (shuffled.length > 1 && shuffled.join(' ').toLowerCase() === cleanWords.join(' ').toLowerCase()) {
      shuffled = [...cleanWords].reverse();
    }
    return {
      id,
      type: 'order',
      promptPt: `Monte a frase que significa: "${item.pt}"`,
      targetText: cleanWords.join(' '),
      audioText: item.en,
      tokens: shuffled,
    };
  };

  const makeListen = (item: { en: string; pt: string }, id: string, salt: number): FixationChallenge => {
    const distractorCandidates = rotateDeterministic(pool, roundSeed + salt + 1)
      .filter((p) => p.pt.toLowerCase() !== item.pt.toLowerCase())
      .map((p) => p.pt);

    const distractors: Array<{ label: string; isCorrect: boolean }> = [];
    for (const label of distractorCandidates) {
      if (distractors.length >= 2) break;
      if (!distractors.some((d) => d.label.toLowerCase() === label.toLowerCase())) {
        distractors.push({ label, isCorrect: false });
      }
    }
    for (const w of quickWords) {
      if (distractors.length >= 2) break;
      if (
        w.pt.toLowerCase() !== item.pt.toLowerCase() &&
        !distractors.some((d) => d.label.toLowerCase() === w.pt.toLowerCase())
      ) {
        distractors.push({ label: w.pt, isCorrect: false });
      }
    }

    const opts = deterministicShuffle(
      [{ label: item.pt, isCorrect: true }, ...distractors],
      roundSeed + salt + 5
    );
    return {
      id,
      type: 'listen',
      promptPt: 'Ouça o áudio e escolha a tradução correta:',
      targetText: item.pt,
      audioText: item.en,
      options: opts,
    };
  };

  const makeCloze = (item: { en: string; pt: string }, id: string, salt: number): FixationChallenge => {
    const words = cleanSentenceWords(item.en);
    const usableCount = Math.max(1, words.length);
    const targetIdx =
      words.length <= 2
        ? words.length - 1
        : 1 + ((Math.floor(words.length / 2) + roundSeed + salt) % Math.max(1, usableCount - 1));
    const missing = words[targetIdx] ?? words[0];
    const clozeSentence = words.map((w, i) => (i === targetIdx ? '_____' : w)).join(' ');

    const extraCandidates = rotateDeterministic(quickWords, roundSeed + salt)
      .map((w) => w.en.split(' ')[0].replace(/[.,!?]/g, ''))
      .filter((w) => w && w.toLowerCase() !== missing.toLowerCase());

    const extras: string[] = [];
    for (const candidate of extraCandidates) {
      if (extras.length >= 2) break;
      if (!extras.some((e) => e.toLowerCase() === candidate.toLowerCase())) {
        extras.push(candidate);
      }
    }

    const clozeOptions = deterministicShuffle(
      [
        { label: missing, isCorrect: true },
        ...extras.map((w) => ({ label: w, isCorrect: false })),
      ],
      roundSeed + salt + 9
    );

    return {
      id,
      type: 'cloze',
      promptPt: `Complete a lacuna (${item.pt}):`,
      targetText: missing,
      audioText: item.en,
      clozeSentence,
      options: clozeOptions,
    };
  };

  const challenges: FixationChallenge[] = [
    makeOrder(pickItem(safeSentencePool, 0), `order-${roundSeed}-1`, 1),
    makeListen(pickItem(rotatedPool, 1), `listen-${roundSeed}-2`, 2),
    makeCloze(pickItem(safeSentencePool, 2), `cloze-${roundSeed}-3`, 3),
  ];

  // 4º desafio rotativo quando há variedade suficiente no pool
  if (rotatedPool.length >= 4) {
    const fourthType = roundSeed % 3 === 0 ? 'listen' : roundSeed % 3 === 1 ? 'order' : 'cloze';
    if (fourthType === 'listen') {
      challenges.push(makeListen(pickItem(rotatedPool, 3), `listen-${roundSeed}-4`, 4));
    } else if (fourthType === 'order') {
      challenges.push(makeOrder(pickItem(safeSentencePool, 3), `order-${roundSeed}-4`, 4));
    } else {
      challenges.push(makeCloze(pickItem(safeSentencePool, 3), `cloze-${roundSeed}-4`, 4));
    }
  }

  return challenges;
}
