import { useEffect, useState, type RefObject } from 'react';
import { Mic, MicOff, Send, Target } from 'lucide-react';
import { cn } from '@/lib/cn';

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface ConversationComposerProps {
  input: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  isListening: boolean;
  isTranscribing: boolean;
  isSending: boolean;
  micTarget: 'chat' | 'final';
  onChangeInput: (value: string) => void;
  onToggleMic: () => void;
  onSubmit: () => void;
}

/**
 * Barra de resposta moderna da Etapa 3 com destaque para a próxima ação
 * (falar no microfone quando vazio, ou enviar quando houver texto) e
 * controle manual do microfone com cronômetro e transcrição ao vivo.
 */
export function ConversationComposer({
  input,
  inputRef,
  isListening,
  isTranscribing,
  isSending,
  micTarget,
  onChangeInput,
  onToggleMic,
  onSubmit,
}: ConversationComposerProps) {
  const listeningChat = isListening && micTarget === 'chat';
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!listeningChat) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 500);
    return () => {
      window.clearInterval(id);
      setElapsedSec(0);
    };
  }, [listeningChat]);

  const hasInput = input.trim().length > 0;
  const spotlightMic = !listeningChat && !isTranscribing && !isSending && !hasInput;
  const spotlightSend = !isSending && hasInput && !listeningChat;

  const cueText = listeningChat
    ? `Microfone ligado (${formatElapsed(elapsedSec)}) — fale no seu ritmo; só desliga quando você tocar em "Parar gravação".`
    : isTranscribing
      ? 'Transcrevendo sua fala...'
      : hasInput
        ? 'Pronto! Toque no botão dourado de enviar para o Teacher IA avaliar.'
        : 'Sua vez: toque em "Falar resposta" para praticar falando ou digite abaixo.';

  return (
    <div className="border-t border-slate-200 dark:border-[var(--jvx-border-subtle)] bg-slate-50/90 dark:bg-[#091D34] p-3 sm:p-4 space-y-2.5">
      <div
        className={cn(
          'jvx-action-cue',
          listeningChat && '!border-rose-500/50 !bg-rose-500/12 !text-rose-700 dark:!text-rose-200',
          hasInput && !listeningChat && 'border-[#22C9A4]/45 bg-[#22C9A4]/10 text-[#0F6E58] dark:text-[#7CE8CE]'
        )}
      >
        <Target
          className={cn(
            'h-3.5 w-3.5 shrink-0',
            listeningChat ? 'text-rose-500 animate-pulse' : 'text-[#9A7B16] dark:text-[var(--jvx-gold)]'
          )}
          aria-hidden="true"
        />
        <span>{cueText}</span>
      </div>

      {/* Atalho de voz destacado no mobile para priorizar prática oral */}
      <div className="sm:hidden flex items-center justify-center">
        <button
          type="button"
          onClick={onToggleMic}
          disabled={isTranscribing}
          aria-pressed={listeningChat}
          className={cn(
            'w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 min-h-[48px] text-xs font-bold transition cursor-pointer',
            listeningChat
              ? 'bg-rose-600 border-rose-500 text-white animate-pulse shadow-sm'
              : spotlightMic
                ? 'border-[#F8E7A6] bg-gradient-to-r from-[#D4AF37] to-[#E5C158] text-[#0B1F3B] shadow-md jvx-spotlight-ring hover:brightness-105'
                : 'border-[var(--jvx-gold)]/60 bg-[var(--jvx-gold)]/12 text-[#9A7B16] dark:text-[var(--jvx-gold)] hover:bg-[var(--jvx-gold)]/20'
          )}
        >
          {listeningChat ? (
            <>
              <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Parar gravação ({formatElapsed(elapsedSec)}) • Toque ao terminar</span>
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isTranscribing ? 'Transcrevendo áudio...' : 'Falar resposta (Speaking)'}</span>
            </>
          )}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex items-center gap-2"
      >
        {/* Microfone destacado em telas >= sm */}
        <button
          type="button"
          onClick={onToggleMic}
          disabled={isTranscribing}
          aria-label={listeningChat ? 'Parar microfone' : 'Falar resposta no microfone'}
          aria-pressed={listeningChat}
          title={
            listeningChat
              ? `Parar gravação (${formatElapsed(elapsedSec)})`
              : 'Praticar Fala (Speaking)'
          }
          className={cn(
            'hidden sm:inline-flex h-11 items-center justify-center rounded-full border-2 transition shrink-0 cursor-pointer',
            listeningChat
              ? 'px-3 gap-1.5 bg-rose-600 border-rose-500 text-white animate-pulse shadow-md text-xs font-bold'
              : spotlightMic
                ? 'w-11 border-[#F8E7A6] bg-gradient-to-br from-[#D4AF37] to-[#E5C158] text-[#0B1F3B] shadow-md jvx-spotlight-ring hover:brightness-105'
                : 'w-11 border-[var(--jvx-gold)]/70 bg-[var(--jvx-gold)]/15 text-[#9A7B16] dark:text-[var(--jvx-gold)] hover:bg-[var(--jvx-gold)] hover:text-[var(--jvx-navy)]'
          )}
        >
          {listeningChat ? (
            <>
              <MicOff className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">{formatElapsed(elapsedSec)}</span>
            </>
          ) : (
            <Mic className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <label htmlFor="ai-tutor-chat-input" className="sr-only">
          Sua resposta para o Tutor IA
        </label>
        <input
          id="ai-tutor-chat-input"
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => onChangeInput(e.target.value)}
          placeholder={
            isTranscribing
              ? 'Transcrevendo sua fala...'
              : listeningChat
                ? 'Fale no seu ritmo — o texto aparece aqui...'
                : 'Fale no microfone ou escreva sua resposta...'
          }
          className="min-w-0 flex-1 rounded-xl border border-slate-300 dark:border-[var(--jvx-border-subtle)] bg-white dark:bg-[var(--jvx-bg)] px-3.5 py-2.5 min-h-[44px] text-sm text-slate-900 dark:text-[var(--jvx-text-primary)] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[var(--jvx-gold)] focus:outline-none focus:ring-2 focus:ring-[var(--jvx-gold)]/20 transition"
        />

        <button
          type="submit"
          disabled={isSending || !hasInput}
          aria-label="Enviar mensagem para o Tutor IA"
          className={cn(
            'jvx-btn-primary disabled:opacity-50 inline-flex h-11 w-11 sm:w-auto sm:px-4 items-center justify-center gap-1.5 shrink-0 cursor-pointer',
            spotlightSend && 'jvx-spotlight-ring shadow-md'
          )}
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden md:inline text-xs font-bold">Enviar</span>
        </button>
      </form>
    </div>
  );
}
