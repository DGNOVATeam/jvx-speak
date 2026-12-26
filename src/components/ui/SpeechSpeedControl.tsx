import { useSyncExternalStore } from 'react';
import { Gauge } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  SPEECH_SPEED_OPTIONS,
  getPreferredSpeechSpeed,
  setPreferredSpeechSpeed,
  subscribeSpeechSpeed,
} from '@/lib/speech';

export interface SpeechSpeedControlProps {
  compact?: boolean;
  className?: string;
}

export function SpeechSpeedControl({ compact = false, className }: SpeechSpeedControlProps) {
  const currentSpeed = useSyncExternalStore(
    subscribeSpeechSpeed,
    getPreferredSpeechSpeed,
    () => 1.0
  );

  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-100/90 dark:bg-[#06152B] p-1',
        className
      )}
      role="group"
      aria-label="Velocidade da voz"
    >
      <span
        className={cn(
          'inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300',
          compact ? 'pl-1.5 pr-0.5' : 'pl-2 pr-1'
        )}
      >
        <Gauge className="h-3 w-3 text-[#D4AF37] shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {compact ? 'Vel.' : 'Velocidade'}
        </span>
      </span>
      {SPEECH_SPEED_OPTIONS.map((sp) => {
        const active = Math.abs(currentSpeed - sp) < 0.01;
        const label = sp === 1 ? '1x' : `${sp}x`;
        return (
          <button
            key={sp}
            type="button"
            aria-pressed={active}
            onClick={() => setPreferredSpeechSpeed(sp)}
            className={cn(
              'rounded-lg font-bold transition cursor-pointer tabular-nums',
              compact ? 'px-2 py-1 text-[10px] sm:text-[11px]' : 'px-2.5 py-1 text-[11px]',
              active
                ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-[#1F4E79]/40'
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
