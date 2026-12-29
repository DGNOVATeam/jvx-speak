export interface CorrectionCandidate {
  original: string;
  corrected: string;
  reason_pt?: string;
}

/**
 * Normaliza texto para comparar conteúdo real (ignorando maiúsculas/minúsculas,
 * vírgulas, pontos e espaços extras gerados por ditado de voz no celular).
 */
export function normalizeCorrectionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Retorna true apenas quando a correção altera palavras, gramática,
 * preposição ou ordem — descartando ajustes cosméticos de caixa/pontuação.
 */
export function isMeaningfulCorrection(corr: CorrectionCandidate): boolean {
  const corrected = corr.corrected?.trim() ?? '';
  if (!corrected) return false;
  return normalizeCorrectionText(corr.original ?? '') !== normalizeCorrectionText(corrected);
}
