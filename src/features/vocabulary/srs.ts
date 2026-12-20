// ============================================================================
// Motor SM-2 (Repetição Espaçada) + Cobertura Paul Nation (0% -> 95%)
// + Matcher tolerante para prática de pronúncia (Speaking)
// ============================================================================

export type VocabStatus = 'unknown' | 'passive' | 'active';

export interface SrsState {
  status: VocabStatus;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  due_at: string;
}

export type ReviewQuality = 0 | 2 | 3 | 4; // 0=Errei (✗), 2=Difícil (■), 3=Bom, 4=Domino (✓)

export function calculateNextReview(
  current: Partial<SrsState> | null | undefined,
  quality: ReviewQuality,
  now = new Date()
): SrsState {
  const prevEase = Number(current?.ease_factor ?? 2.5);
  const prevInterval = Number(current?.interval_days ?? 0);
  const prevReps = Number(current?.repetitions ?? 0);

  let ease = prevEase;
  let interval = 1;
  let reps = prevReps;
  let status: VocabStatus = 'unknown';

  if (quality === 0) {
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
    status = 'unknown';
  } else if (quality === 2) {
    reps = Math.max(1, prevReps);
    interval = prevInterval <= 1 ? 2 : Math.round(prevInterval * 1.2);
    ease = Math.max(1.3, Number((prevEase - 0.1).toFixed(2)));
    status = 'passive';
  } else if (quality === 3) {
    reps = prevReps + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 4;
    else interval = Math.max(4, Math.round(Math.max(1, prevInterval) * prevEase));
    status = reps >= 2 ? 'active' : 'passive';
  } else {
    // quality === 4 (Domino ✓)
    reps = Math.max(2, prevReps + 1);
    if (prevInterval < 3) interval = 7;
    else interval = Math.min(180, Math.round(prevInterval * Math.max(2.1, prevEase)));
    ease = Math.min(3.2, Number((prevEase + 0.1).toFixed(2)));
    status = 'active';
  }

  const due = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    status,
    interval_days: interval,
    ease_factor: ease,
    repetitions: reps,
    due_at: due.toISOString(),
  };
}

/**
 * Estima a cobertura aproximada do inglês falado com base na curva
 * de frequência de Paul Nation (2.000 palavras ≈ 95% da fala cotidiana).
 */
export function estimateCoveragePct(activeCount: number, passiveCount = 0): number {
  const effective = Math.max(0, Math.min(2000, activeCount + passiveCount * 0.65));
  if (effective === 0) return 0;
  // Curva logarítmica calibrada: 0 -> 0%, 250 -> ~58%, 500 -> ~70%, 1000 -> ~82%, 2000 -> 95%
  const ratio = effective / 2000;
  const pct = 95 * Math.pow(ratio, 0.28);
  return Math.min(95, Math.max(1, Math.round(pct)));
}

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] =
        b[i - 1] === a[j - 1]
          ? matrix[i - 1][j - 1]
          : Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
    }
  }
  return matrix[b.length][a.length];
}

export function checkSpokenMatch(expected: string, transcript: string): { matched: boolean; score: number } {
  const exp = normalizeForMatch(expected);
  const tr = normalizeForMatch(transcript);
  if (!exp || !tr) return { matched: false, score: 0 };
  if (tr === exp || tr.includes(exp)) return { matched: true, score: 100 };

  // Compara por palavra / distância tolerante
  const expWords = exp.split(' ');
  const trWords = tr.split(' ');
  if (expWords.length === 1) {
    let best = 0;
    for (const tw of trWords) {
      const dist = levenshtein(exp, tw);
      const maxLen = Math.max(exp.length, tw.length);
      const sim = Math.round((1 - dist / maxLen) * 100);
      if (sim > best) best = sim;
    }
    return { matched: best >= 72, score: best };
  }

  let hits = 0;
  for (const ew of expWords) {
    if (trWords.some((tw) => tw === ew || levenshtein(ew, tw) <= 1)) {
      hits++;
    }
  }
  const score = Math.round((hits / expWords.length) * 100);
  return { matched: score >= 70, score };
}
