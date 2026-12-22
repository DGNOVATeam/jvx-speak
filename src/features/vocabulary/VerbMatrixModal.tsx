import { X } from 'lucide-react';
import { VerbMatrixView } from './VerbMatrixView';
import type { VocabWord } from './types';

interface VerbMatrixModalProps {
  word: Pick<VocabWord, 'id' | 'word' | 'translation_pt' | 'part_of_speech' | 'cefr_level' | 'ipa'> | null;
  onClose: () => void;
}

export function VerbMatrixModal({ word, onClose }: VerbMatrixModalProps) {
  if (!word) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Matriz de 13 tempos do verbo ${word.word}`}
    >
      <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/50 bg-[#F4F6FA] dark:bg-[#06152B] shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#0B1F3B] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
              Matriz Visual · 13 Tempos Verbais
            </p>
            <p className="text-sm font-bold text-[#0B1F3B] dark:text-white truncate">
              {word.word} — {word.translation_pt}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:text-[#D4AF37] hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40 transition shrink-0"
            aria-label="Fechar matriz verbal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          <VerbMatrixView word={word} />
        </div>
      </div>
    </div>
  );
}
