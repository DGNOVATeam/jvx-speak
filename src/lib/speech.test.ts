import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SPEECH_SPEED_OPTIONS,
  getPreferredSpeechSpeed,
  setPreferredSpeechSpeed,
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
