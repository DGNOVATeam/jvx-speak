export type TenseGroup = 'present' | 'past' | 'future' | 'conditional';

export interface VerbTenseEntry {
  order: number;
  key: string;
  name: string;
  group: TenseGroup;
  essential: boolean;
  affirmative_en: string;
  affirmative_highlight: string;
  affirmative_pt: string;
  negative_en: string;
  negative_highlight: string;
  negative_pt: string;
  question_en: string;
  question_highlight: string;
  question_pt: string;
  usage_tip_pt: string;
}

export interface VerbMatrixData {
  word_id: string;
  base_form: string;
  past_simple: string;
  past_participle: string;
  gerund: string;
  is_irregular: boolean;
  ipa: string;
  translation_pt: string;
  anchor_phrase_pt: string;
  tenses: VerbTenseEntry[];
}

export const IRREGULAR_VERBS = new Set([
  'be', 'beat', 'become', 'begin', 'bend', 'bet', 'bite', 'bleed', 'blow', 'break',
  'bring', 'broadcast', 'build', 'burn', 'burst', 'buy', 'catch', 'choose', 'come',
  'cost', 'cut', 'deal', 'dig', 'do', 'draw', 'dream', 'drink', 'drive', 'eat',
  'fall', 'feed', 'feel', 'fight', 'find', 'fly', 'forbid', 'forget', 'forgive',
  'freeze', 'get', 'give', 'go', 'grow', 'hang', 'have', 'hear', 'hide', 'hit',
  'hold', 'hurt', 'keep', 'know', 'lay', 'lead', 'learn', 'leave', 'lend', 'let',
  'lie', 'light', 'lose', 'make', 'mean', 'meet', 'pay', 'put', 'quit', 'read',
  'ride', 'ring', 'rise', 'run', 'say', 'see', 'seek', 'sell', 'send', 'set',
  'shake', 'shine', 'shoot', 'show', 'shrink', 'shut', 'sing', 'sink', 'sit',
  'sleep', 'slide', 'smell', 'speak', 'spell', 'spend', 'spill', 'split', 'spoil',
  'spread', 'stand', 'steal', 'stick', 'sting', 'strike', 'swear', 'sweep', 'swim',
  'swing', 'take', 'teach', 'tear', 'tell', 'think', 'throw', 'understand', 'wake',
  'wear', 'weep', 'win', 'write',
]);

export const CONJUGATED_SKIP_SET = new Set([
  'am', 'is', 'are', 'was', 'were', 'been', 'being',
  'has', 'had', 'does', 'did', 'done',
  'went', 'gone', 'got', 'gotten', 'made', 'said', 'saw', 'seen',
  'took', 'taken', 'came', 'gave', 'given', 'found', 'thought',
  'told', 'felt', 'left', 'brought', 'kept', 'began', 'held',
  'wrote', 'written',
]);

export function isMatrixVerb(word: { word: string; part_of_speech: string }): boolean {
  const pos = (word.part_of_speech || '').toLowerCase();
  if (pos !== 'verb' && pos !== 'phrasal_verb') return false;
  const norm = word.word.trim().toLowerCase();
  if (!norm) return false;
  return !CONJUGATED_SKIP_SET.has(norm);
}

export function isIrregularVerb(word: string): boolean {
  const firstToken = word.trim().toLowerCase().split(/\s+/)[0] ?? '';
  return IRREGULAR_VERBS.has(firstToken);
}

export function splitHighlight(
  sentence: string,
  highlight: string
): Array<{ text: string; highlighted: boolean }> {
  const safeSentence = sentence ?? '';
  const safeHighlight = (highlight ?? '').trim();
  if (!safeSentence || !safeHighlight) {
    return [{ text: safeSentence, highlighted: false }];
  }

  const lowerSentence = safeSentence.toLowerCase();
  const lowerHighlight = safeHighlight.toLowerCase();
  const idx = lowerSentence.indexOf(lowerHighlight);

  if (idx === -1) {
    return [{ text: safeSentence, highlighted: false }];
  }

  const parts: Array<{ text: string; highlighted: boolean }> = [];
  if (idx > 0) {
    parts.push({ text: safeSentence.slice(0, idx), highlighted: false });
  }
  parts.push({
    text: safeSentence.slice(idx, idx + safeHighlight.length),
    highlighted: true,
  });
  const afterIdx = idx + safeHighlight.length;
  if (afterIdx < safeSentence.length) {
    parts.push({ text: safeSentence.slice(afterIdx), highlighted: false });
  }
  return parts;
}
