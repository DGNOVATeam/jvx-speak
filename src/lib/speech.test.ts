import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SPEECH_SPEED_OPTIONS,
  getPreferredSpeechSpeed,
  mergeTranscriptSegments,
  setPreferredSpeechSpeed,
  startSpeechRecognition,
  subscribeSpeechSpeed,
} from './speech';

function createStorageMock() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
  };
}

describe('global speech speed preference', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const target = new EventTarget();
    const localStorage = createStorageMock();
    const mockWindow = Object.assign(target, { localStorage });
    vi.stubGlobal('window', mockWindow);
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      vi.unstubAllGlobals();
    } else {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('exposes the expected speed options', () => {
    expect(SPEECH_SPEED_OPTIONS).toEqual([0.7, 0.85, 1.0, 1.15]);
  });

  it('defaults to 1.0 when nothing is stored', () => {
    expect(getPreferredSpeechSpeed()).toBe(1.0);
  });

  it('persists preferred speed and notifies subscribers', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSpeechSpeed(listener);

    const saved = setPreferredSpeechSpeed(0.7);
    expect(saved).toBe(0.7);
    expect(getPreferredSpeechSpeed()).toBe(0.7);
    expect(listener).toHaveBeenCalledTimes(1);

    setPreferredSpeechSpeed(0.85);
    expect(getPreferredSpeechSpeed()).toBe(0.85);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    setPreferredSpeechSpeed(1.15);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('clamps speed safely between 0.65 and 1.35', () => {
    expect(setPreferredSpeechSpeed(0.2)).toBe(0.65);
    expect(getPreferredSpeechSpeed()).toBe(0.65);

    expect(setPreferredSpeechSpeed(2.5)).toBe(1.35);
    expect(getPreferredSpeechSpeed()).toBe(1.35);

    expect(setPreferredSpeechSpeed(Number.NaN)).toBe(1.0);
    expect(getPreferredSpeechSpeed()).toBe(1.0);
  });
});

interface MockResultItem {
  isFinal: boolean;
  length: number;
  0: { transcript: string };
}

class MockSpeechRecognition {
  static instances: MockSpeechRecognition[] = [];
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: { results: MockResultItem[] }) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => {
    this.onend?.();
  });

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }
}

describe('mergeTranscriptSegments', () => {
  it('merges committed, final, and interim cleanly without extra spaces', () => {
    expect(mergeTranscriptSegments(['Hi my name'], 'is Walter', 'and I work')).toBe(
      'Hi my name is Walter and I work'
    );
  });

  it('deduplicates repeated prefixes emitted by Android Chrome continuous mode', () => {
    expect(
      mergeTranscriptSegments(['my company is'], 'my company is based in Brazil', '')
    ).toBe('my company is based in Brazil');
    expect(
      mergeTranscriptSegments(['hello world'], 'hello world', '')
    ).toBe('hello world');
  });
});

describe('startSpeechRecognition', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    vi.useFakeTimers();
    MockSpeechRecognition.instances = [];
    const target = new EventTarget();
    const mockWindow = Object.assign(target, {
      localStorage: createStorageMock(),
      SpeechRecognition: MockSpeechRecognition,
    });
    vi.stubGlobal('window', mockWindow);
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalWindow === undefined) {
      vi.unstubAllGlobals();
    } else {
      vi.stubGlobal('window', originalWindow);
    }
  });

  it('manual mode stays open on no-speech, restarts on premature onend, and emits final only on stop()', () => {
    const onInterim = vi.fn();
    const onResult = vi.fn();
    const onError = vi.fn();
    const onEnd = vi.fn();

    const handle = startSpeechRecognition({
      lang: 'en-US',
      mode: 'manual',
      maxDurationMs: 60000,
      onInterim,
      onResult,
      onError,
      onEnd,
    });

    expect(MockSpeechRecognition.instances).toHaveLength(1);
    const first = MockSpeechRecognition.instances[0];
    expect(first.continuous).toBe(true);
    expect(first.interimResults).toBe(true);

    // Simula silêncio inicial no Android
    first.onerror?.({ error: 'no-speech' });
    expect(onError).not.toHaveBeenCalled();

    // Primeira fala parcial e final antes do navegador encerrar sozinho
    first.onresult?.({
      results: [{ isFinal: true, length: 1, 0: { transcript: 'My company' } }],
    });
    expect(onInterim).toHaveBeenLastCalledWith('My company');

    first.onend?.();
    expect(onResult).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();

    // Deve reiniciar automaticamente após 180ms
    vi.advanceTimersByTime(200);
    expect(MockSpeechRecognition.instances).toHaveLength(2);

    const second = MockSpeechRecognition.instances[1];
    second.onresult?.({
      results: [{ isFinal: false, length: 1, 0: { transcript: 'is based in Brazil' } }],
    });
    expect(onInterim).toHaveBeenLastCalledWith('My company is based in Brazil');

    // Usuário toca em Parar
    handle?.stop();
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith('My company is based in Brazil');
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('utterance mode waits through initial no-speech and stops after silence following speech', () => {
    const onResult = vi.fn();
    const onError = vi.fn();
    const onEnd = vi.fn();

    startSpeechRecognition({
      lang: 'en-US',
      mode: 'utterance',
      maxDurationMs: 25000,
      silenceAfterSpeechMs: 2500,
      onResult,
      onError,
      onEnd,
    });

    const rec = MockSpeechRecognition.instances[0];
    rec.onerror?.({ error: 'no-speech' });
    expect(onError).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();

    // Usuário começa a falar e faz pausa curta
    rec.onresult?.({
      results: [{ isFinal: true, length: 1, 0: { transcript: 'thirteen' } }],
    });
    vi.advanceTimersByTime(2000);
    expect(onEnd).not.toHaveBeenCalled();

    vi.advanceTimersByTime(600);
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith('thirteen');
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('supports pt-BR language for Professor IA voice help', () => {
    const onResult = vi.fn();
    const onEnd = vi.fn();

    const handle = startSpeechRecognition({
      lang: 'pt-BR',
      mode: 'manual',
      onResult,
      onError: vi.fn(),
      onEnd,
    });

    const rec = MockSpeechRecognition.instances[0];
    expect(rec.lang).toBe('pt-BR');
    rec.onresult?.({
      results: [{ isFinal: true, length: 1, 0: { transcript: 'Me explica a regra do ON' } }],
    });

    handle?.stop();
    expect(onResult).toHaveBeenCalledWith('Me explica a regra do ON');
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
