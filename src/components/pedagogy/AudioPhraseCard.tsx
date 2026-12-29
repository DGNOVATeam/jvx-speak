import { AudioLines, CheckCircle2, Play, Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AudioPhraseCardProps } from './types';

/**
 * Cartão de frase/chunk estrutural com área inteira tocável no celular (>= 44px),
 * indicador de sequência ("Ouça agora") e confirmação visual ("Ouvido").
 */
export function AudioPhraseCard({
  phrase,
  translation,
  isPlaying = false,
  isHighlighted = false,
  isHeard = false,
  stepNumber,
  actionLabel = 'Ouça agora',
  onPlay,
}: AudioPhraseCardProps) {
  return (
    <button
      type="button"
      onClick={() => onPlay(phrase)}
      aria-label={`Ouvir pronúncia de: ${phrase}`}
      aria-pressed={isPlaying}
      className={cn(
        'w-full text-left rounded-xl border p-3 sm:p-3.5 flex items-center justify-between gap-3 transition cursor-pointer',
        isPlaying
          ? 'border-2 border-[var(--jvx-gold)] bg-[var(--jvx-gold)]/15 dark:bg-[var(--jvx-surface-elevated)] shadow-md'
          : isHighlighted
            ? 'border-2 border-[var(--jvx-gold)] bg-[var(--jvx-gold)]/12 dark:bg-[#133256] shadow-[0_0_24px_-6px_rgba(212,175,55,0.45)] jvx-spotlight-ring'
            : isHeard
              ? 'border-[#22C9A4]/45 bg-[#22C9A4]/[0.06] dark:bg-[var(--jvx-bg)]/80 hover:border-[#22C9A4]'
              : 'border-slate-200 dark:border-[var(--jvx-border-subtle)] bg-slate-50 dark:bg-[var(--jvx-bg)]/80 hover:border-[var(--jvx-gold)]/60'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-12 w-12 items-center justify-center rounded-full border transition shrink-0',
          isPlaying
            ? 'border-[var(--jvx-gold)] bg-[var(--jvx-gold)] text-[var(--jvx-navy)] shadow-sm animate-pulse'
            : isHighlighted
              ? 'border-[#F8E7A6] bg-gradient-to-br from-[#D4AF37] to-[#E5C158] text-[#0B1F3B] shadow-md'
              : isHeard
                ? 'border-[#22C9A4]/50 bg-[#22C9A4]/15 text-[#0F6E58] dark:text-[#22C9A4]'
                : 'border-[var(--jvx-gold)]/40 bg-[var(--jvx-gold)]/15 text-[var(--jvx-gold)]'
        )}
      >
        {isHighlighted && !isPlaying && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#D4AF37] opacity-60 animate-ping"
          />
        )}
        {isPlaying ? (
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Play className="h-5 w-5 fill-current ml-0.5" aria-hidden="true" />
        )}
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        {(isHighlighted || (isHeard && !isPlaying)) && (
          <div className="flex items-center gap-1.5">
            {isHighlighted && !isPlaying ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0B1F3B]">
                ▶ {actionLabel}
              </span>
            ) : isHeard && !isPlaying ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#22C9A4]/18 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0F6E58] dark:text-[#22C9A4]">
                <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                Ouvido
              </span>
            ) : null}
          </div>
        )}
        <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-[var(--jvx-text-primary)] leading-snug">
          {stepNumber !== undefined && (
            <span className="mr-1.5 text-xs font-bold text-[#9A7B16] dark:text-[var(--jvx-gold)]">
              {stepNumber}.
            </span>
          )}
          {phrase}
        </p>
        <p className="text-xs text-slate-500 dark:text-[var(--jvx-text-secondary)] leading-relaxed">
          {translation}
        </p>
      </div>

      <span
        aria-hidden="true"
        className={cn(
          'shrink-0 transition-colors',
          isPlaying || isHighlighted
            ? 'text-[var(--jvx-gold)] animate-pulse'
            : isHeard
              ? 'text-[#22C9A4]/70'
              : 'text-slate-400/70 dark:text-[var(--jvx-text-secondary)]/50'
        )}
      >
        <AudioLines className="h-4 w-4" />
      </span>
    </button>
  );
}
