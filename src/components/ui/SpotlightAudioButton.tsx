import { CheckCircle2, Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SpotlightAudioButtonProps {
  label?: string;
  sublabel?: string;
  isPlaying?: boolean;
  highlighted?: boolean;
  heard?: boolean;
  size?: 'md' | 'lg';
  onClick: () => void;
  className?: string;
  disabled?: boolean;
}

function SoundWaveIcon({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[3px] h-4', className)} aria-hidden="true">
      <span className="jvx-wave-bar jvx-wave-bar-1 block w-[3px] h-3.5 rounded-full bg-current" />
      <span className="jvx-wave-bar jvx-wave-bar-2 block w-[3px] h-4 rounded-full bg-current" />
      <span className="jvx-wave-bar jvx-wave-bar-3 block w-[3px] h-2.5 rounded-full bg-current" />
    </span>
  );
}

/**
 * Botão de áudio de alto contraste para guiar o olhar do aluno até a próxima ação
 * em desafios de escuta (Etapa 2, Vocabulário 2000 e Fundamentos).
 */
export function SpotlightAudioButton({
  label,
  sublabel,
  isPlaying = false,
  highlighted = false,
  heard = false,
  size = 'lg',
  onClick,
  className,
  disabled = false,
}: SpotlightAudioButtonProps) {
  const isHero = highlighted && !heard;
  const resolvedLabel =
    label ??
    (isPlaying
      ? 'Ouvindo áudio...'
      : heard
        ? 'Ouvir novamente'
        : 'Ouça o áudio');
  const resolvedSublabel =
    sublabel ??
    (isPlaying
      ? 'Preste atenção na pronúncia'
      : isHero
        ? 'Toque aqui primeiro'
        : undefined);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={isPlaying}
      className={cn(
        'inline-flex items-center justify-center gap-3 rounded-2xl font-bold transition cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
        isHero
          ? 'bg-gradient-to-r from-[#D4AF37] via-[#E5C158] to-[#22C9A4] text-[#0B1F3B] shadow-[0_10px_28px_-6px_rgba(212,175,55,0.55)] jvx-spotlight-ring hover:brightness-105 active:scale-[0.98]'
          : heard
            ? 'border border-[#22C9A4]/50 bg-[#22C9A4]/12 text-[#0F6E58] dark:text-[#7CE8CE] hover:bg-[#22C9A4]/20 active:scale-[0.99]'
            : 'border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#0B1F3B] dark:text-[#F8E7A6] hover:bg-[#D4AF37]/25 active:scale-[0.99]',
        isHero && size === 'lg'
          ? 'w-full sm:w-auto sm:min-w-[260px] min-h-[60px] px-6 py-3.5 text-base'
          : isHero && size === 'md'
            ? 'min-h-[48px] px-5 py-2.5 text-sm'
            : size === 'lg'
              ? 'w-full sm:w-auto sm:min-w-[220px] min-h-[48px] px-5 py-2.5 text-sm'
              : 'min-h-[44px] px-4 py-2 text-xs sm:text-sm',
        className
      )}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full shrink-0',
          isHero
            ? 'h-10 w-10 bg-[#0B1F3B]/15 text-[#0B1F3B]'
            : heard
              ? 'h-8 w-8 bg-[#22C9A4]/20 text-[#0F6E58] dark:text-[#7CE8CE]'
              : 'h-8 w-8 bg-[#D4AF37]/20 text-[#9A7B16] dark:text-[#D4AF37]'
        )}
      >
        {isPlaying || isHero ? (
          <SoundWaveIcon />
        ) : (
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        )}
      </span>

      <span className="flex flex-col items-start text-left leading-tight">
        <span className="flex items-center gap-1.5">
          <span>{isPlaying ? 'Ouvindo áudio...' : resolvedLabel}</span>
          {heard && !isPlaying && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#22C9A4]/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0F6E58] dark:text-[#7CE8CE]">
              <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
              Ouvido
            </span>
          )}
        </span>
        {resolvedSublabel && !heard && (
          <span
            className={cn(
              'text-[11px] font-semibold',
              isHero ? 'text-[#0B1F3B]/80' : 'text-slate-500 dark:text-slate-300'
            )}
          >
            {resolvedSublabel}
          </span>
        )}
        {heard && sublabel && !isPlaying && (
          <span className="text-[11px] font-medium text-[#0F6E58]/80 dark:text-[#7CE8CE]/80">
            {sublabel}
          </span>
        )}
      </span>
    </button>
  );
}
