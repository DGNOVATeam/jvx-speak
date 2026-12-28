export type EssentialBlockId =
  | 'numbers'
  | 'money'
  | 'time'
  | 'dates'
  | 'spelling'
  | 'realworld';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP';

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

const ORDINAL_MAP: Record<number, string> = {
  1: 'first',
  2: 'second',
  3: 'third',
  4: 'fourth',
  5: 'fifth',
  6: 'sixth',
  7: 'seventh',
  8: 'eighth',
  9: 'ninth',
  10: 'tenth',
  11: 'eleventh',
  12: 'twelfth',
  13: 'thirteenth',
  14: 'fourteenth',
  15: 'fifteenth',
  16: 'sixteenth',
  17: 'seventeenth',
  18: 'eighteenth',
  19: 'nineteenth',
  20: 'twentieth',
  21: 'twenty-first',
  22: 'twenty-second',
  23: 'twenty-third',
  24: 'twenty-fourth',
  25: 'twenty-fifth',
  26: 'twenty-sixth',
  27: 'twenty-seventh',
  28: 'twenty-eighth',
  29: 'twenty-ninth',
  30: 'thirtieth',
  31: 'thirty-first',
};

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SPELL_MAP: Record<string, { spoken: string; phoneticPt: string }> = {
  A: { spoken: 'A', phoneticPt: 'êi' },
  B: { spoken: 'B', phoneticPt: 'bí' },
  C: { spoken: 'C', phoneticPt: 'cí' },
  D: { spoken: 'D', phoneticPt: 'dí' },
  E: { spoken: 'E', phoneticPt: 'í' },
  F: { spoken: 'F', phoneticPt: 'éf' },
  G: { spoken: 'G', phoneticPt: 'djí' },
  H: { spoken: 'H', phoneticPt: 'êitch' },
  I: { spoken: 'I', phoneticPt: 'ái' },
  J: { spoken: 'J', phoneticPt: 'djêi' },
  K: { spoken: 'K', phoneticPt: 'kêi' },
  L: { spoken: 'L', phoneticPt: 'él' },
  M: { spoken: 'M', phoneticPt: 'êm' },
  N: { spoken: 'N', phoneticPt: 'ên' },
  O: { spoken: 'O', phoneticPt: 'ôu' },
  P: { spoken: 'P', phoneticPt: 'pí' },
  Q: { spoken: 'Q', phoneticPt: 'kiú' },
  R: { spoken: 'R', phoneticPt: 'ár' },
  S: { spoken: 'S', phoneticPt: 'és' },
  T: { spoken: 'T', phoneticPt: 'tí' },
  U: { spoken: 'U', phoneticPt: 'iú' },
  V: { spoken: 'V', phoneticPt: 'ví' },
  W: { spoken: 'W', phoneticPt: 'dâbliu' },
  X: { spoken: 'X', phoneticPt: 'éks' },
  Y: { spoken: 'Y', phoneticPt: 'uái' },
  Z: { spoken: 'Z', phoneticPt: 'zí / zéd' },
  '0': { spoken: 'oh', phoneticPt: 'ôu (ou zero)' },
  '1': { spoken: 'one', phoneticPt: 'uân' },
  '2': { spoken: 'two', phoneticPt: 'tú' },
  '3': { spoken: 'three', phoneticPt: 'thrí' },
  '4': { spoken: 'four', phoneticPt: 'fór' },
  '5': { spoken: 'five', phoneticPt: 'fáiv' },
  '6': { spoken: 'six', phoneticPt: 'síks' },
  '7': { spoken: 'seven', phoneticPt: 'séven' },
  '8': { spoken: 'eight', phoneticPt: 'êit' },
  '9': { spoken: 'nine', phoneticPt: 'náin' },
  '@': { spoken: 'at', phoneticPt: 'ét (arroba)' },
  '.': { spoken: 'dot', phoneticPt: 'dót (ponto)' },
  _: { spoken: 'underscore', phoneticPt: 'ânderscór' },
  '-': { spoken: 'dash', phoneticPt: 'désh (traço)' },
  '+': { spoken: 'plus', phoneticPt: 'plâs (mais)' },
  '/': { spoken: 'slash', phoneticPt: 'slésh (barra)' },
};

function intBelow100(n: number): string {
  if (n < 20) return ONES[n];
  const ten = Math.floor(n / 10);
  const rem = n % 10;
  return rem === 0 ? TENS[ten] : `${TENS[ten]}-${ONES[rem]}`;
}

function intBelow1000(n: number): string {
  if (n < 100) return intBelow100(n);
  const hundred = Math.floor(n / 100);
  const rem = n % 100;
  return rem === 0
    ? `${ONES[hundred]} hundred`
    : `${ONES[hundred]} hundred ${intBelow100(rem)}`;
}

function intToEnglish(n: number): string {
  if (n === 0) return 'zero';
  if (n < 1000) return intBelow1000(n);
  if (n < 1_000_000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    const head = `${intBelow1000(thousands)} thousand`;
    return rem === 0 ? head : `${head} ${intBelow1000(rem)}`;
  }
  const millions = Math.floor(n / 1_000_000);
  const rem = n % 1_000_000;
  const head = `${intBelow1000(millions)} million`;
  return rem === 0 ? head : `${head} ${intToEnglish(rem)}`;
}

export function numberToEnglish(value: number): string {
  if (!Number.isFinite(value)) return 'zero';
  const sign = value < 0 ? 'minus ' : '';
  const abs = Math.abs(value);
  const str = String(abs);
  if (!str.includes('.')) {
    return `${sign}${intToEnglish(Math.round(abs))}`;
  }
  const [intPart, decPart] = str.split('.');
  const intWords = intToEnglish(Number(intPart || '0'));
  const decWords = decPart
    .split('')
    .map((digit) => ONES[Number(digit)] ?? digit)
    .join(' ');
  return `${sign}${intWords} point ${decWords}`;
}

export function moneyToEnglish(
  amount: number,
  currency: CurrencyCode = 'USD'
): { display: string; natural: string; formal: string } {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const totalCents = Math.round(safe * 100);
  const whole = Math.floor(totalCents / 100);
  const cents = totalCents % 100;

  const meta =
    currency === 'EUR'
      ? { symbol: '€', singular: 'euro', plural: 'euros', centSingular: 'cent', centPlural: 'cents' }
      : currency === 'GBP'
      ? { symbol: '£', singular: 'pound', plural: 'pounds', centSingular: 'penny', centPlural: 'pence' }
      : { symbol: '$', singular: 'dollar', plural: 'dollars', centSingular: 'cent', centPlural: 'cents' };

  const formattedWhole = whole.toLocaleString('en-US');
  const display = `${meta.symbol}${formattedWhole}.${String(cents).padStart(2, '0')}`;
  const unitLabel = whole === 1 ? meta.singular : meta.plural;
  const centLabel = cents === 1 ? meta.centSingular : meta.centPlural;

  if (cents === 0) {
    const exact = `${intToEnglish(whole)} ${unitLabel}`;
    return { display, natural: exact, formal: exact };
  }

  if (whole === 0) {
    const onlyCents = `${intToEnglish(cents)} ${centLabel}`;
    return { display, natural: onlyCents, formal: onlyCents };
  }

  const centsNatural = cents < 10 ? `oh ${ONES[cents]}` : intBelow100(cents);
  const natural =
    whole < 100 ? `${intBelow100(whole)} ${centsNatural}` : `${intToEnglish(whole)} ${unitLabel} ${centsNatural}`;
  const formal = `${intToEnglish(whole)} ${unitLabel} and ${intToEnglish(cents)} ${centLabel}`;

  return { display, natural, formal };
}

export function timeToEnglish(
  hour24: number,
  minute: number
): {
  display24: string;
  display12: string;
  digitalSpoken: string;
  naturalSpoken: string;
  periodNotePt: string;
} {
  const h24 = ((Math.floor(hour24) % 24) + 24) % 24;
  const m = ((Math.floor(minute) % 60) + 60) % 60;
  const isPm = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const nextH12 = (h12 % 12) + 1;
  const suffix = isPm ? 'PM' : 'AM';

  const display24 = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const display12 = `${h12}:${String(m).padStart(2, '0')} ${suffix}`;

  const hWord = intBelow100(h12);
  const nextHWord = intBelow100(nextH12);

  let digitalSpoken = '';
  let naturalSpoken = '';

  if (h24 === 0 && m === 0) {
    digitalSpoken = 'twelve AM';
    naturalSpoken = 'midnight';
  } else if (h24 === 12 && m === 0) {
    digitalSpoken = 'twelve PM';
    naturalSpoken = 'noon';
  } else if (m === 0) {
    digitalSpoken = `${hWord} o'clock`;
    naturalSpoken = `${hWord} o'clock ${suffix}`;
  } else {
    const mDigital = m < 10 ? `oh ${ONES[m]}` : intBelow100(m);
    digitalSpoken = `${hWord} ${mDigital}`;

    if (m === 15) {
      naturalSpoken = `quarter past ${hWord}`;
    } else if (m === 30) {
      naturalSpoken = `half past ${hWord}`;
    } else if (m === 45) {
      naturalSpoken = `quarter to ${nextHWord}`;
    } else if (m < 30) {
      naturalSpoken = `${intBelow100(m)} past ${hWord}`;
    } else {
      naturalSpoken = `${intBelow100(60 - m)} to ${nextHWord}`;
    }
  }

  let periodNotePt = isPm ? 'PM = tarde / noite (12:00 às 23:59)' : 'AM = madrugada / manhã (00:00 às 11:59)';
  if (h24 === 0 && m === 0) periodNotePt = 'Armadilha: 12:00 AM é MEIA-NOITE (midnight).';
  if (h24 === 12 && m === 0) periodNotePt = 'Armadilha: 12:00 PM é MEIO-DIA (noon).';

  return { display24, display12, digitalSpoken, naturalSpoken, periodNotePt };
}

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function yearToEnglish(year: number): string {
  const y = Math.floor(year);
  if (y === 2000) return 'two thousand';
  if (y > 2000 && y < 2010) return `two thousand ${ONES[y - 2000]}`;
  if (y >= 2010 && y < 2020) return `twenty ${ONES[y - 2000]}`;
  if (y >= 1900 && y < 2100) {
    const century = Math.floor(y / 100);
    const tail = y % 100;
    if (tail === 0) return `${intBelow100(century)} hundred`;
    if (tail < 10) return `${intBelow100(century)} oh ${ONES[tail]}`;
    return `${intBelow100(century)} ${intBelow100(tail)}`;
  }
  return intToEnglish(y);
}

export function dateToEnglish(
  day: number,
  month: number,
  year: number
): {
  displayUs: string;
  displayUk: string;
  usSpoken: string;
  ukSpoken: string;
  yearSpoken: string;
  ordinal: string;
} {
  const safeMonth = Math.min(12, Math.max(1, Math.floor(month)));
  const safeDay = Math.min(31, Math.max(1, Math.floor(day)));
  const safeYear = Math.min(2099, Math.max(1900, Math.floor(year)));

  const monthName = MONTHS_EN[safeMonth - 1];
  const ordinal = getOrdinalSuffix(safeDay);
  const ordinalWord = ORDINAL_MAP[safeDay] ?? ordinal;
  const yearSpoken = yearToEnglish(safeYear);

  return {
    displayUs: `${String(safeMonth).padStart(2, '0')}/${String(safeDay).padStart(2, '0')}/${safeYear}`,
    displayUk: `${String(safeDay).padStart(2, '0')}/${String(safeMonth).padStart(2, '0')}/${safeYear}`,
    usSpoken: `${monthName} ${ordinalWord}, ${yearSpoken}`,
    ukSpoken: `the ${ordinalWord} of ${monthName}, ${yearSpoken}`,
    yearSpoken,
    ordinal,
  };
}

export function spellTextToEnglish(
  raw: string
): Array<{ char: string; spoken: string; phoneticPt: string }> {
  return raw
    .trim()
    .slice(0, 32)
    .split('')
    .filter((ch) => ch !== ' ')
    .map((ch) => {
      const upper = ch.toUpperCase();
      const hit = SPELL_MAP[upper];
      return hit
        ? { char: ch, spoken: hit.spoken, phoneticPt: hit.phoneticPt }
        : { char: ch, spoken: ch, phoneticPt: ch };
    });
}

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[-–—]/g, ' ')
    .replace(/[$€£,.:;!?'"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkEssentialSpokenMatch(
  transcript: string,
  acceptedPhrases: string[],
  expectedDisplay?: string
): boolean {
  const normTranscript = normalizeText(transcript);
  if (!normTranscript) return false;

  const candidates = [...acceptedPhrases];
  if (expectedDisplay) candidates.push(expectedDisplay);

  const paddedTranscript = ` ${normTranscript} `;
  for (const rawCandidate of candidates) {
    const normCand = normalizeText(rawCandidate);
    if (!normCand) continue;
    if (normTranscript === normCand) return true;
    // Word-boundary match evita que "thirteen" dê match em "thirty" ou "13" em "30"
    if (paddedTranscript.includes(` ${normCand} `)) return true;
  }

  return false;
}

export interface ReflexDrillItem {
  id: string;
  blockId: EssentialBlockId;
  promptPt: string;
  visualTarget: string;
  audioText: string;
  acceptedSpoken: string[];
  options: string[];
  correctOption: string;
  explanationPt: string;
}

const DRILL_BANK: ReflexDrillItem[] = [
  // NUMBERS
  {
    id: 'num-13',
    blockId: 'numbers',
    promptPt: 'Qual número você ouviu?',
    visualTarget: '13',
    audioText: 'thirteen',
    acceptedSpoken: ['thirteen', '13'],
    options: ['13', '30', '14', '33'],
    correctOption: '13',
    explanationPt: 'thirTEEN (13) tem a sílaba forte no final; THIRty (30) tem força no começo.',
  },
  {
    id: 'num-30',
    blockId: 'numbers',
    promptPt: 'Qual número você ouviu?',
    visualTarget: '30',
    audioText: 'thirty',
    acceptedSpoken: ['thirty', '30'],
    options: ['13', '30', '40', '15'],
    correctOption: '30',
    explanationPt: 'THIRty (30) termina com som curto de "-ty" (muitas vezes soa como "thírdi").',
  },
  {
    id: 'num-14',
    blockId: 'numbers',
    promptPt: 'Qual número você ouviu?',
    visualTarget: '14',
    audioText: 'fourteen',
    acceptedSpoken: ['fourteen', '14'],
    options: ['14', '40', '15', '44'],
    correctOption: '14',
    explanationPt: 'fourTEEN (14) estica o final "-teen".',
  },
  {
    id: 'num-50',
    blockId: 'numbers',
    promptPt: 'Qual número você ouviu?',
    visualTarget: '50',
    audioText: 'fifty',
    acceptedSpoken: ['fifty', '50'],
    options: ['15', '50', '60', '55'],
    correctOption: '50',
    explanationPt: 'FIFty (50) tem força no início e final rápido.',
  },
  {
    id: 'num-1500',
    blockId: 'numbers',
    promptPt: 'Qual número foi falado?',
    visualTarget: '1,500',
    audioText: 'fifteen hundred',
    acceptedSpoken: ['fifteen hundred', 'one thousand five hundred', '1500', '1 500'],
    options: ['1,500', '150', '5,100', '15,000'],
    correctOption: '1,500',
    explanationPt: 'Nativos adoram agrupar em centenas: 1,500 = "fifteen hundred".',
  },
  {
    id: 'num-1200',
    blockId: 'numbers',
    promptPt: 'Qual valor foi falado?',
    visualTarget: '1,200',
    audioText: 'twelve hundred',
    acceptedSpoken: ['twelve hundred', 'one thousand two hundred', '1200', '1 200'],
    options: ['120', '1,200', '2,100', '12,000'],
    correctOption: '1,200',
    explanationPt: '"Twelve hundred" = 12 centenas = 1,200.',
  },
  // MONEY
  {
    id: 'mon-1999',
    blockId: 'money',
    promptPt: 'Qual preço você ouviu?',
    visualTarget: '$19.99',
    audioText: 'nineteen ninety-nine',
    acceptedSpoken: ['nineteen ninety nine', 'nineteen dollars and ninety nine cents', '19 99', '1999'],
    options: ['$19.99', '$90.99', '$19.19', '$9.99'],
    correctOption: '$19.99',
    explanationPt: 'No caixa raramente falam "dollars and cents": dizem "nineteen ninety-nine".',
  },
  {
    id: 'mon-1450',
    blockId: 'money',
    promptPt: 'Qual preço você ouviu?',
    visualTarget: '$14.50',
    audioText: 'fourteen fifty',
    acceptedSpoken: ['fourteen fifty', 'fourteen dollars and fifty cents', '14 50'],
    options: ['$14.50', '$40.50', '$14.15', '$40.15'],
    correctOption: '$14.50',
    explanationPt: 'fourTEEN (14) + fifty (50) = $14.50.',
  },
  {
    id: 'mon-4050',
    blockId: 'money',
    promptPt: 'Qual preço você ouviu?',
    visualTarget: '$40.50',
    audioText: 'forty fifty',
    acceptedSpoken: ['forty fifty', 'forty dollars and fifty cents', '40 50'],
    options: ['$14.50', '$40.50', '$45.00', '$40.15'],
    correctOption: '$40.50',
    explanationPt: 'FORty (40) + fifty (50) = $40.50.',
  },
  {
    id: 'mon-250',
    blockId: 'money',
    promptPt: 'Quanto custa o café?',
    visualTarget: '$2.50',
    audioText: 'two fifty',
    acceptedSpoken: ['two fifty', 'two dollars and fifty cents', '2 50'],
    options: ['$2.15', '$2.50', '$12.50', '$2.05'],
    correctOption: '$2.50',
    explanationPt: '$2.50 na vida real é simplesmente "two fifty".',
  },
  {
    id: 'mon-1405',
    blockId: 'money',
    promptPt: 'Qual preço você ouviu?',
    visualTarget: '$14.05',
    audioText: 'fourteen oh five',
    acceptedSpoken: ['fourteen oh five', 'fourteen dollars and five cents', '14 05'],
    options: ['$14.50', '$14.05', '$40.05', '$14.15'],
    correctOption: '$14.05',
    explanationPt: 'O zero antes do 5 é lido como "oh": "fourteen oh five".',
  },
  // TIME
  {
    id: 'time-315',
    blockId: 'time',
    promptPt: 'Que horas você ouviu?',
    visualTarget: '3:15',
    audioText: 'quarter past three',
    acceptedSpoken: ['quarter past three', 'three fifteen', '3 15'],
    options: ['3:15', '3:45', '3:50', '2:45'],
    correctOption: '3:15',
    explanationPt: '"Quarter past three" = um quarto de hora (15 min) depois das 3 = 3:15.',
  },
  {
    id: 'time-345',
    blockId: 'time',
    promptPt: 'Que horas você ouviu?',
    visualTarget: '3:45',
    audioText: 'quarter to four',
    acceptedSpoken: ['quarter to four', 'three forty five', '3 45'],
    options: ['4:15', '3:45', '4:45', '3:15'],
    correctOption: '3:45',
    explanationPt: '"Quarter to four" = 15 minutos PARA as 4 = 3:45.',
  },
  {
    id: 'time-730',
    blockId: 'time',
    promptPt: 'Que horas é a reunião?',
    visualTarget: '7:30',
    audioText: 'half past seven',
    acceptedSpoken: ['half past seven', 'seven thirty', '7 30'],
    options: ['7:30', '6:30', '7:15', '7:45'],
    correctOption: '7:30',
    explanationPt: '"Half past seven" = meia hora depois das 7 = 7:30.',
  },
  {
    id: 'time-12pm',
    blockId: 'time',
    promptPt: 'Quando é "twelve PM"?',
    visualTarget: '12:00 PM',
    audioText: 'twelve PM, noon',
    acceptedSpoken: ['twelve pm', 'noon', 'twelve o clock pm', '12 pm'],
    options: ['Meio-dia (12:00)', 'Meia-noite (00:00)', '02:00', '22:00'],
    correctOption: 'Meio-dia (12:00)',
    explanationPt: 'Armadilha clássica: 12:00 PM = meio-dia (noon). 12:00 AM = meia-noite (midnight).',
  },
  {
    id: 'time-305',
    blockId: 'time',
    promptPt: 'Que horas você ouviu?',
    visualTarget: '3:05',
    audioText: 'three oh five',
    acceptedSpoken: ['three oh five', 'five past three', '3 05'],
    options: ['3:50', '3:05', '3:15', '5:03'],
    correctOption: '3:05',
    explanationPt: 'Minutos abaixo de 10 levam "oh": 3:05 = "three oh five".',
  },
  // DATES
  {
    id: 'date-1985',
    blockId: 'dates',
    promptPt: 'Qual ano você ouviu?',
    visualTarget: '1985',
    audioText: 'nineteen eighty-five',
    acceptedSpoken: ['nineteen eighty five', '1985'],
    options: ['1985', '1958', '1895', '1995'],
    correctOption: '1985',
    explanationPt: 'Anos são divididos em 2 pares: 19 (nineteen) + 85 (eighty-five).',
  },
  {
    id: 'date-2026',
    blockId: 'dates',
    promptPt: 'Qual ano você ouviu?',
    visualTarget: '2026',
    audioText: 'twenty twenty-six',
    acceptedSpoken: ['twenty twenty six', 'two thousand twenty six', '2026'],
    options: ['2026', '2016', '2020', '2062'],
    correctOption: '2026',
    explanationPt: 'O jeito mais comum hoje é dividir ao meio: "twenty twenty-six".',
  },
  {
    id: 'date-us',
    blockId: 'dates',
    promptPt: 'No formato dos EUA, que data é 04/07?',
    visualTarget: '04/07 (EUA)',
    audioText: 'April seventh',
    acceptedSpoken: ['april seventh', 'april 7th', 'april seven'],
    options: ['7 de abril', '4 de julho', '7 de julho', '4 de abril'],
    correctOption: '7 de abril',
    explanationPt: 'Nos EUA vem MÊS/DIA: 04/07 significa April 7th (7 de abril)!',
  },
  {
    id: 'date-21st',
    blockId: 'dates',
    promptPt: 'Qual dia ordinal você ouviu?',
    visualTarget: '21st',
    audioText: 'the twenty-first',
    acceptedSpoken: ['twenty first', 'the twenty first', '21st'],
    options: ['21st', '22nd', '23rd', '12th'],
    correctOption: '21st',
    explanationPt: 'Dias de data usam ordinais: 21st = twenty-first, 22nd = twenty-second, 23rd = twenty-third.',
  },
  // SPELLING
  {
    id: 'sp-email',
    blockId: 'spelling',
    promptPt: 'Como se lê o símbolo "@" em um e-mail?',
    visualTarget: '@',
    audioText: 'at',
    acceptedSpoken: ['at'],
    options: ['at', 'dot', 'dash', 'underscore'],
    correctOption: 'at',
    explanationPt: 'E-mail em inglês: @ = "at", . = "dot", _ = "underscore", - = "dash".',
  },
  {
    id: 'sp-gj',
    blockId: 'spelling',
    promptPt: 'Qual letra você ouviu?',
    visualTarget: 'G',
    audioText: 'G, as in George',
    acceptedSpoken: ['g', 'gee'],
    options: ['G (djí)', 'J (djêi)', 'E (í)', 'C (cí)'],
    correctOption: 'G (djí)',
    explanationPt: 'Armadilha clássica: G = "djí" e J = "djêi".',
  },
  {
    id: 'sp-aei',
    blockId: 'spelling',
    promptPt: 'Qual letra você ouviu?',
    visualTarget: 'E',
    audioText: 'E, as in email',
    acceptedSpoken: ['e', 'ee'],
    options: ['A (êi)', 'E (í)', 'I (ái)', 'Y (uái)'],
    correctOption: 'E (í)',
    explanationPt: 'A = "êi", E = "í", I = "ái". Trocar essas três é o erro nº 1 ao soletrar!',
  },
  {
    id: 'sp-phone',
    blockId: 'spelling',
    promptPt: 'Qual número de telefone foi falado?',
    visualTarget: '550-29',
    audioText: 'double five oh, two nine',
    acceptedSpoken: ['double five oh two nine', 'five five zero two nine', '55029', '550 29'],
    options: ['550-29', '505-29', '550-92', '150-29'],
    correctOption: '550-29',
    explanationPt: 'Em telefones, 55 vira "double five" e 0 vira "oh".',
  },
  // REALWORLD
  {
    id: 'rw-room402',
    blockId: 'realworld',
    promptPt: 'Qual é o número do quarto do hotel?',
    visualTarget: 'Room 402',
    audioText: 'Room four oh two',
    acceptedSpoken: ['room four oh two', 'four oh two', '402'],
    options: ['Room 402', 'Room 420', 'Room 204', 'Room 142'],
    correctOption: 'Room 402',
    explanationPt: 'Quartos, voos e portões se leem dígito a dígito: 402 = "four oh two".',
  },
  {
    id: 'rw-15pct',
    blockId: 'realworld',
    promptPt: 'Qual desconto foi anunciado?',
    visualTarget: '15% off',
    audioText: 'fifteen percent off',
    acceptedSpoken: ['fifteen percent off', '15 percent off', 'fifteen percent'],
    options: ['15% off', '50% off', '14% off', '5% off'],
    correctOption: '15% off',
    explanationPt: '"fifTEEN percent off" = 15% de desconto (não confundir com 50% = FIFty).',
  },
  {
    id: 'rw-half',
    blockId: 'realworld',
    promptPt: 'Quanto é "three quarters"?',
    visualTarget: '3/4',
    audioText: 'three quarters',
    acceptedSpoken: ['three quarters', 'three fourths'],
    options: ['3/4 (75%)', '1/4 (25%)', '1/2 (50%)', '1/3 (33%)'],
    correctOption: '3/4 (75%)',
    explanationPt: '1/2 = half · 1/4 = a quarter · 3/4 = three quarters.',
  },
  {
    id: 'rw-decimal',
    blockId: 'realworld',
    promptPt: 'Em inglês, o que significa o valor escrito "1,500.50"?',
    visualTarget: '1,500.50',
    audioText: 'one thousand five hundred point five zero',
    acceptedSpoken: ['one thousand five hundred point five zero', 'fifteen hundred point fifty'],
    options: ['Mil e quinhentos e meio', 'Um vírgula cinco', 'Quinze reais', 'Cem mil'],
    correctOption: 'Mil e quinhentos e meio',
    explanationPt: 'No inglês, vírgula (,) separa milhares e ponto (.) separa decimais — o oposto do Brasil!',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateReflexDrills(
  scope: EssentialBlockId | 'mix',
  count = 10
): ReflexDrillItem[] {
  const basePool =
    scope === 'mix' ? DRILL_BANK : DRILL_BANK.filter((item) => item.blockId === scope);
  if (basePool.length === 0) return [];

  const result: ReflexDrillItem[] = [];
  let bag = shuffleArray(basePool);
  while (result.length < count) {
    if (bag.length === 0) {
      bag = shuffleArray(basePool);
    }
    const next = bag.shift()!;
    result.push({
      ...next,
      id: `${next.id}-${result.length}`,
      options: shuffleArray(next.options),
    });
  }

  return result;
}
