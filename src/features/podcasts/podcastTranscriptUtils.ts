export interface TranscriptSegment {
  start_sec: number;
  end_sec: number;
  speaker?: string;
  text_en: string;
  text_pt: string;
}

export function sanitizeTranscriptSegments(raw: unknown): TranscriptSegment[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: TranscriptSegment[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const textEn = String(obj.text_en ?? '').replace(/\s+/g, ' ').trim();
    const textPt = String(obj.text_pt ?? '').replace(/\s+/g, ' ').trim();
    const startRaw = Number(obj.start_sec);
    const endRaw = Number(obj.end_sec);
    if (!textEn || !Number.isFinite(startRaw)) continue;

    const startSec = Math.max(0, Number(startRaw.toFixed(2)));
    const endSec =
      Number.isFinite(endRaw) && endRaw > startSec
        ? Number(endRaw.toFixed(2))
        : Number((startSec + 6).toFixed(2));
    const speaker = typeof obj.speaker === 'string' ? obj.speaker.trim() : '';

    cleaned.push({
      start_sec: startSec,
      end_sec: endSec,
      ...(speaker ? { speaker } : {}),
      text_en: textEn,
      text_pt: textPt,
    });
  }

  return cleaned.sort((a, b) => a.start_sec - b.start_sec);
}

/**
 * Encontra o segmento ativo estilo Spotify para o tempo atual do player.
 * Usa tolerância de 0.35s para transições suaves entre falas.
 */
export function findActiveSegmentIndex(
  segments: TranscriptSegment[],
  currentTime: number
): number {
  if (!segments.length || !Number.isFinite(currentTime) || currentTime < 0) return -1;
  const t = currentTime + 0.35;

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (t >= seg.start_sec && t <= seg.end_sec) {
      return i;
    }
  }

  // Fallback para lacunas curtas entre frases: mantém o último segmento já iniciado
  let lastStarted = -1;
  for (let i = 0; i < segments.length; i += 1) {
    if (t >= segments[i].start_sec) {
      lastStarted = i;
    } else {
      break;
    }
  }
  return lastStarted;
}
