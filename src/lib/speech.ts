import { supabase } from '@/lib/supabase';

// ============================================================================
// JVX Turbo Speech Engine
// - Cache em memória + Cache Storage persistente do navegador ('jvx-tts-v1')
// - Áudio canônico único ('normal') com playbackRate instantâneo + preservesPitch
// - Backend dual-provider com CDN Storage ('tts-cache')
// - Prefetch silencioso dos próximos cards para latência ~0ms
// ============================================================================
const CACHE_NAME = 'jvx-tts-v1';
const SPEECH_SPEED_STORAGE_KEY = 'jvx-speech-speed';
const SPEECH_SPEED_EVENT = 'jvx-speech-speed-change';
export const SPEECH_SPEED_OPTIONS = [0.7, 0.85, 1.0, 1.15] as const;

const memoryAudioCache = new Map<string, string>();
const inflightCache = new Map<string, Promise<string | null>>();
let currentAudio: HTMLAudioElement | null = null;
let playRequestSeq = 0;
let activeUserRequests = 0;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise<T | null>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, ms);
    promise
      .then((value) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      });
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clampSpeechSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1.0;
  return Math.min(1.35, Math.max(0.65, Number(speed.toFixed(2))));
}

export function getPreferredSpeechSpeed(): number {
  if (typeof window === 'undefined') return 1.0;
  try {
    const raw = window.localStorage.getItem(SPEECH_SPEED_STORAGE_KEY);
    if (!raw) return 1.0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampSpeechSpeed(parsed) : 1.0;
  } catch {
    return 1.0;
  }
}

export function setPreferredSpeechSpeed(speed: number): number {
  const clamped = clampSpeechSpeed(speed);
  if (currentAudio) {
    currentAudio.defaultPlaybackRate = clamped;
    currentAudio.playbackRate = clamped;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SPEECH_SPEED_STORAGE_KEY, String(clamped));
    } catch {
      // Modo privado / quota indisponível
    }
    try {
      window.dispatchEvent(new CustomEvent<number>(SPEECH_SPEED_EVENT, { detail: clamped }));
    } catch {
      // Ambientes sem CustomEvent
    }
  }
  return clamped;
}

export function subscribeSpeechSpeed(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onSpeedEvent = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === SPEECH_SPEED_STORAGE_KEY) listener();
  };
  window.addEventListener(SPEECH_SPEED_EVENT, onSpeedEvent);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SPEECH_SPEED_EVENT, onSpeedEvent);
    window.removeEventListener('storage', onStorage);
  };
}

function buildCacheKey(text: string, lang: string, speedKey: string): string {
  return `https://jvx-tts-cache.local/${encodeURIComponent(lang)}/${speedKey}/${encodeURIComponent(text.toLowerCase())}`;
}

function pcm16ToWavBlob(base64Pcm: string, sampleRate = 24000): Blob {
  const binary = atob(base64Pcm);
  const pcmBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    pcmBytes[i] = binary.charCodeAt(i);
  }

  // Se já vier com cabeçalho RIFF/WAV
  if (
    pcmBytes.length > 12 &&
    pcmBytes[0] === 0x52 &&
    pcmBytes[1] === 0x49 &&
    pcmBytes[2] === 0x46 &&
    pcmBytes[3] === 0x46
  ) {
    return new Blob([pcmBytes], { type: 'audio/wav' });
  }

  const wavBuffer = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(wavBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, pcmBytes.length, true);

  new Uint8Array(wavBuffer, 44).set(pcmBytes);
  return new Blob([wavBuffer], { type: 'audio/wav' });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  if (mimeType.includes('L16') || mimeType.includes('pcm')) {
    return pcm16ToWavBlob(base64, 24000);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/wav' });
}

async function readPersistentCache(cacheKey: string): Promise<string | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const res = await cache.match(cacheKey);
    if (!res) return null;
    const blob = await res.blob();
    if (!blob || blob.size < 100) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

async function writePersistentCache(cacheKey: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      cacheKey,
      new Response(blob, {
        headers: {
          'Content-Type': blob.type || 'audio/wav',
          'Cache-Control': 'max-age=31536000',
        },
      })
    );
  } catch {
    // Quota ou modo privado — segue sem quebrar
  }
}

async function resolveAudioUrl(text: string, lang: string): Promise<string | null> {
  const clean = text.trim();
  if (!clean) return null;
  // Usa sempre o áudio canônico ('normal') para reaproveitar cache em qualquer velocidade (~0ms)
  const cacheKey = buildCacheKey(clean, lang, 'normal');

  // 1) RAM cache
  const memUrl = memoryAudioCache.get(cacheKey);
  if (memUrl) return memUrl;

  // 2) Se já existe fetch em voo para o mesmo áudio, reaproveita
  const inflight = inflightCache.get(cacheKey);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      // 3) Cache Storage persistente do navegador
      const persistedUrl = await readPersistentCache(cacheKey);
      if (persistedUrl) {
        memoryAudioCache.set(cacheKey, persistedUrl);
        return persistedUrl;
      }

      // 4) Edge Function ai-tts (com CDN Storage 'tts-cache' e timeout máximo de 15s)
      const invokeResult = await withTimeout(
        supabase.functions.invoke('ai-tts', {
          body: { text: clean, lang, speed: 1.0 },
        }),
        15000
      );
      if (!invokeResult) throw new Error('TTS timeout');
      const { data, error } = invokeResult;
      if (error || !data) throw new Error(error?.message || 'TTS unavailable');

      let blob: Blob | null = null;
      if (typeof data.audioUrl === 'string' && data.audioUrl) {
        const res = await fetch(data.audioUrl);
        if (res.ok) {
          blob = await res.blob();
        }
      } else if (typeof data.audioBase64 === 'string' && data.audioBase64) {
        blob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');
      }

      if (!blob || blob.size < 100) return null;
      const objectUrl = URL.createObjectURL(blob);
      memoryAudioCache.set(cacheKey, objectUrl);
      void writePersistentCache(cacheKey, blob);
      return objectUrl;
    } catch {
      return null;
    } finally {
      inflightCache.delete(cacheKey);
    }
  })();

  inflightCache.set(cacheKey, task);
  return task;
}

function fallbackSpeak(text: string, lang = 'en-US', speed = 0.92): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = speed;
  window.speechSynthesis.speak(utterance);
}

export function stopCurrentAudio(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export async function speakText(
  text: string,
  lang = 'en-US',
  options?: { speed?: number }
): Promise<void> {
  const clean = text.trim();
  if (!clean) return;
  const speed = clampSpeechSpeed(options?.speed ?? getPreferredSpeechSpeed());
  const reqId = ++playRequestSeq;

  stopCurrentAudio();

  activeUserRequests += 1;
  let objectUrl: string | null = null;
  try {
    objectUrl = await withTimeout(resolveAudioUrl(clean, lang), 4500);
  } finally {
    activeUserRequests = Math.max(0, activeUserRequests - 1);
  }

  // Se o usuário já clicou em outro áudio enquanto este carregava, descarta silenciosamente
  if (reqId !== playRequestSeq) return;

  if (objectUrl) {
    try {
      const audio = new Audio(objectUrl);
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        mozPreservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchAudio.preservesPitch = true;
      pitchAudio.mozPreservesPitch = true;
      pitchAudio.webkitPreservesPitch = true;
      audio.defaultPlaybackRate = speed;
      audio.playbackRate = speed;
      audio.addEventListener(
        'loadedmetadata',
        () => {
          audio.playbackRate = speed;
        },
        { once: true }
      );
      currentAudio = audio;
      await audio.play();
      return;
    } catch {
      fallbackSpeak(clean, lang, speed);
      return;
    }
  }

  fallbackSpeak(clean, lang, speed);
}

export const speakEnglish = (text: string, speed?: number) =>
  speakText(text, 'en-US', speed !== undefined ? { speed } : undefined);

/**
 * Reproduz uma fala em sequência (ex.: Diálogos Reais JVX) aguardando o fim real
 * do áudio (ou cancelamento imediato via AbortSignal).
 * Retorna true se concluiu naturalmente e false se foi interrompida/pausada.
 */
export async function playAudioLineAndWait(
  text: string,
  lang = 'en-US',
  options?: { speed?: number; signal?: AbortSignal }
): Promise<boolean> {
  const clean = text.trim();
  if (!clean || options?.signal?.aborted) return false;
  const speed = clampSpeechSpeed(options?.speed ?? getPreferredSpeechSpeed());
  const signal = options?.signal;
  const reqId = ++playRequestSeq;

  stopCurrentAudio();

  activeUserRequests += 1;
  let objectUrl: string | null = null;
  try {
    objectUrl = await withTimeout(resolveAudioUrl(clean, lang), 5000);
  } finally {
    activeUserRequests = Math.max(0, activeUserRequests - 1);
  }

  if (signal?.aborted || reqId !== playRequestSeq) return false;

  if (objectUrl) {
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const audio = new Audio(objectUrl!);
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        mozPreservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchAudio.preservesPitch = true;
      pitchAudio.mozPreservesPitch = true;
      pitchAudio.webkitPreservesPitch = true;
      audio.defaultPlaybackRate = speed;
      audio.playbackRate = speed;
      audio.addEventListener(
        'loadedmetadata',
        () => {
          audio.playbackRate = speed;
        },
        { once: true }
      );
      currentAudio = audio;

      const finish = (completed: boolean) => {
        if (settled) return;
        settled = true;
        if (signal) signal.removeEventListener('abort', onAbort);
        if (currentAudio === audio) {
          audio.pause();
          currentAudio = null;
        }
        resolve(completed);
      };

      const onAbort = () => finish(false);
      if (signal) signal.addEventListener('abort', onAbort, { once: true });

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });
  }

  // Fallback nativo speechSynthesis aguardando onend
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  return new Promise<boolean>((resolve) => {
    let settled = false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = lang;
    utterance.rate = speed;

    const finish = (completed: boolean) => {
      if (settled) return;
      settled = true;
      if (signal) signal.removeEventListener('abort', onAbort);
      resolve(completed);
    };

    const onAbort = () => {
      window.speechSynthesis.cancel();
      finish(false);
    };

    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    window.speechSynthesis.speak(utterance);
  });
}

// Fila sequencial global de prefetch (1 worker por vez para não saturar RPM do TTS)
const prefetchQueue: Array<{ text: string; lang: string; cacheKey: string }> = [];
const prefetchQueuedKeys = new Set<string>();
let prefetchRunning = false;

async function drainPrefetchQueue(): Promise<void> {
  if (prefetchRunning) return;
  prefetchRunning = true;
  try {
    while (prefetchQueue.length > 0) {
      // Dá prioridade absoluta aos cliques do usuário
      while (activeUserRequests > 0) {
        await sleep(150);
      }

      const item = prefetchQueue.shift();
      if (!item) continue;
      prefetchQueuedKeys.delete(item.cacheKey);

      if (memoryAudioCache.has(item.cacheKey) || inflightCache.has(item.cacheKey)) {
        continue;
      }

      // Se já estiver no cache persistente do navegador, carrega sem esperar intervalo de rede
      const persisted = await readPersistentCache(item.cacheKey);
      if (persisted) {
        memoryAudioCache.set(item.cacheKey, persisted);
        continue;
      }

      await resolveAudioUrl(item.text, item.lang);
      await sleep(300);
    }
  } finally {
    prefetchRunning = false;
  }
}

/**
 * Pré-carrega silenciosamente em fila sequencial (1 por vez)
 * para evitar throttling no Google TTS e dar prioridade ao clique do aluno.
 */
export function prefetchAudio(
  items: Array<{ text: string; lang?: string; speed?: number }>
): void {
  const seen = new Set<string>();
  let coldEnqueued = 0;

  for (const item of items) {
    const clean = item.text?.trim();
    if (!clean) continue;
    const lang = item.lang ?? 'en-US';
    const dedupeKey = `${lang}|${clean.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const cacheKey = buildCacheKey(clean, lang, 'normal');
    if (
      memoryAudioCache.has(cacheKey) ||
      inflightCache.has(cacheKey) ||
      prefetchQueuedKeys.has(cacheKey)
    ) {
      continue;
    }

    if (coldEnqueued >= 12) break;
    prefetchQueuedKeys.add(cacheKey);
    prefetchQueue.push({ text: clean, lang, cacheKey });
    coldEnqueued += 1;
  }

  if (prefetchQueue.length > 0) {
    void drainPrefetchQueue();
  }
}

// ============================================================================
// Reconhecimento de Fala (Speaking Practice)
// - Modo 'manual' (padrão): mantém o microfone ligado até o aluno clicar em
//   "Parar" (com teto de segurança de 60s), ignora 'no-speech', reinicia
//   silenciosamente caso o Chrome/Android feche cedo e entrega transcrição
//   ao vivo via onInterim.
// - Modo 'utterance': aguarda o aluno começar sem fechar em 3s (teto 25s) e
//   encerra 2,5s após detectar fala (ou quando o aluno clicar em parar).
// - Fallback automático para MediaRecorder + Gemini (ai-stt) em iOS PWA ou
//   navegadores sem Web Speech API.
// ============================================================================
export interface SpeechRecognitionHandle {
  stop: () => void;
}

export interface StartSpeechRecognitionParams {
  lang: 'pt-BR' | 'en-US' | 'es-ES';
  mode?: 'manual' | 'utterance';
  maxDurationMs?: number;
  silenceAfterSpeechMs?: number;
  onInterim?: (liveTranscript: string) => void;
  onResult: (transcript: string) => void;
  onError: (msg: string) => void;
  onEnd: () => void;
  onTranscribing?: (busy: boolean) => void;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Une segmentos confirmados, final atual e parcial atual removendo espaços
 * duplicados e repetições consecutivas típicas do Chrome Android em continuous=true.
 */
export function mergeTranscriptSegments(
  committed: string[],
  currentFinal: string,
  currentInterim: string
): string {
  const parts: string[] = [];

  const pushUnique = (raw: string) => {
    const clean = normalizeText(raw);
    if (!clean) return;
    if (parts.length === 0) {
      parts.push(clean);
      return;
    }
    const prev = parts[parts.length - 1];
    const prevLower = prev.toLowerCase();
    const cleanLower = clean.toLowerCase();
    if (cleanLower === prevLower || prevLower.endsWith(cleanLower)) {
      return;
    }
    if (cleanLower.startsWith(prevLower)) {
      parts[parts.length - 1] = clean;
      return;
    }
    parts.push(clean);
  };

  for (const seg of committed) pushUnique(seg);
  pushUnique(currentFinal);
  pushUnique(currentInterim);

  return normalizeText(parts.join(' '));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Falha ao ler o áudio gravado.'));
    reader.readAsDataURL(blob);
  });
}

function startMediaRecorderFallback(
  params: StartSpeechRecognitionParams
): SpeechRecognitionHandle | null {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices?.getUserMedia ||
    typeof MediaRecorder === 'undefined'
  ) {
    params.onError('Seu navegador não suporta captura de áudio. Use Chrome, Edge ou Safari atualizado.');
    params.onEnd();
    return null;
  }

  const maxDurationMs = params.maxDurationMs ?? (params.mode === 'utterance' ? 25000 : 60000);
  let recorder: MediaRecorder | null = null;
  let stream: MediaStream | null = null;
  let stopped = false;
  let ended = false;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  const chunks: BlobPart[] = [];

  const clearMaxTimer = () => {
    if (maxTimer !== null) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  };

  const finishOnce = () => {
    if (ended) return;
    ended = true;
    clearMaxTimer();
    params.onEnd();
  };

  const cleanupStream = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  };

  const stopRecording = () => {
    stopped = true;
    clearMaxTimer();
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupStream();
      finishOnce();
    }
  };

  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((mediaStream) => {
      if (stopped) {
        mediaStream.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = mediaStream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
      recorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        cleanupStream();
        const finalType = recorder?.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: finalType });
        if (blob.size < 400) {
          finishOnce();
          return;
        }
        try {
          params.onTranscribing?.(true);
          const audioBase64 = await blobToBase64(blob);
          const { data, error } = await supabase.functions.invoke('ai-stt', {
            body: { audioBase64, mimeType: finalType, lang: params.lang },
          });
          if (error) throw new Error(error.message);
          const transcript = typeof data?.transcript === 'string' ? data.transcript.trim() : '';
          if (transcript) {
            params.onResult(transcript);
          } else {
            params.onError('Não foi possível entender a fala. Tente falar mais perto do microfone.');
          }
        } catch (err) {
          params.onError(err instanceof Error ? err.message : 'Erro ao transcrever o áudio.');
        } finally {
          params.onTranscribing?.(false);
          finishOnce();
        }
      };

      recorder.start();
      maxTimer = setTimeout(stopRecording, maxDurationMs);
    })
    .catch(() => {
      cleanupStream();
      params.onError('Permissão de microfone negada. Libere o microfone nas configurações do navegador.');
      finishOnce();
    });

  return {
    stop: stopRecording,
  };
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<{
    isFinal?: boolean;
    length: number;
    [index: number]: { transcript: string } | undefined;
  }>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function startSpeechRecognition(
  params: StartSpeechRecognitionParams
): SpeechRecognitionHandle | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };

  const isIosStandalone =
    typeof navigator !== 'undefined' &&
    /iPhone|iPad|iPod/i.test(navigator.userAgent) &&
    ((window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches);

  const RecognitionCtor = isIosStandalone
    ? undefined
    : win.SpeechRecognition || win.webkitSpeechRecognition;

  if (!RecognitionCtor) {
    return startMediaRecorderFallback(params);
  }

  const mode = params.mode ?? 'manual';
  const maxDurationMs = params.maxDurationMs ?? (mode === 'utterance' ? 25000 : 60000);
  const silenceAfterSpeechMs = params.silenceAfterSpeechMs ?? 2500;
  const startedAt = Date.now();

  let stoppedByUser = false;
  let finalized = false;
  let activeRecognition: BrowserSpeechRecognition | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;
  let stopFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const committedSegments: string[] = [];
  let sessionFinal = '';
  let sessionInterim = '';

  const clearTimers = () => {
    if (restartTimer !== null) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (maxTimer !== null) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (stopFallbackTimer !== null) {
      clearTimeout(stopFallbackTimer);
      stopFallbackTimer = null;
    }
  };

  const commitCurrentSession = () => {
    const mergedSession = mergeTranscriptSegments([], sessionFinal, sessionInterim);
    if (mergedSession) {
      const next = mergeTranscriptSegments(committedSegments, mergedSession, '');
      committedSegments.length = 0;
      if (next) committedSegments.push(next);
    }
    sessionFinal = '';
    sessionInterim = '';
  };

  const finalizeOnce = () => {
    if (finalized) return;
    finalized = true;
    stoppedByUser = true;
    clearTimers();
    commitCurrentSession();
    const finalText = mergeTranscriptSegments(committedSegments, '', '');
    if (finalText) {
      params.onResult(finalText);
    }
    params.onEnd();
  };

  const requestStop = () => {
    if (finalized) return;
    stoppedByUser = true;
    if (restartTimer !== null) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (maxTimer !== null) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch {
        finalizeOnce();
        return;
      }
      if (stopFallbackTimer === null) {
        stopFallbackTimer = setTimeout(finalizeOnce, 300);
      }
    } else {
      finalizeOnce();
    }
  };

  const startAttempt = () => {
    if (stoppedByUser || finalized) return;

    const recognition = new RecognitionCtor();
    activeRecognition = recognition;
    recognition.lang = params.lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      if (finalized) return;
      const finals: string[] = [];
      const interims: string[] = [];

      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const txt = res?.[0]?.transcript ?? '';
        if (!txt.trim()) continue;
        if (res.isFinal) {
          finals.push(txt);
        } else {
          interims.push(txt);
        }
      }

      sessionFinal = mergeTranscriptSegments(finals, '', '');
      sessionInterim = normalizeText(interims.join(' '));
      const combined = mergeTranscriptSegments(committedSegments, sessionFinal, sessionInterim);

      if (combined) {
        params.onInterim?.(combined);
        if (mode === 'utterance' && !stoppedByUser) {
          if (silenceTimer !== null) clearTimeout(silenceTimer);
          silenceTimer = setTimeout(requestStop, silenceAfterSpeechMs);
        }
      }
    };

    recognition.onerror = (event) => {
      if (finalized) return;
      if ((event.error === 'no-speech' || event.error === 'aborted') && !stoppedByUser) {
        return;
      }
      stoppedByUser = true;
      clearTimers();
      params.onError(
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'Permissão de microfone negada. Libere o microfone no navegador.'
          : event.error === 'audio-capture'
            ? 'Nenhum microfone detectado neste dispositivo.'
            : `Erro no microfone: ${event.error}`
      );
      finalizeOnce();
    };

    recognition.onend = () => {
      if (activeRecognition === recognition) {
        activeRecognition = null;
      }
      if (finalized) return;

      commitCurrentSession();
      const withinLimit = Date.now() - startedAt < maxDurationMs;

      if (!stoppedByUser && withinLimit) {
        restartTimer = setTimeout(startAttempt, 180);
        return;
      }

      finalizeOnce();
    };

    try {
      recognition.start();
    } catch {
      if (!stoppedByUser && Date.now() - startedAt < maxDurationMs) {
        restartTimer = setTimeout(startAttempt, 250);
      } else {
        finalizeOnce();
      }
    }
  };

  maxTimer = setTimeout(requestStop, maxDurationMs);
  startAttempt();

  return {
    stop: requestStop,
  };
}
