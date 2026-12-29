import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FastForward,
  Flame,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Table2,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { prefetchAudio, speakEnglish, startSpeechRecognition, type SpeechRecognitionHandle } from '@/lib/speech';
import {
  ContentCard,
  PrimaryButton,
  SecondaryButton,
  SpotlightAudioButton,
  StatusBadge,
} from '@/components/ui';
import {
  calculateNextReview,
  checkSpokenMatch,
  type ReviewQuality,
} from './srs';
import { VerbMatrixModal } from './VerbMatrixModal';
import { isMatrixVerb } from './verbMatrixUtils';
import type { SentenceEvaluation, VocabProgressRow, VocabWord } from './types';

interface DailySessionViewProps {
  studentId: string;
  sessionWords: VocabWord[];
  allWordsPool: VocabWord[];
  progressMap: Map<string, VocabProgressRow>;
  cefrLevel: string;
  onWordUpdated: (word: VocabWord) => void;
  onProgressSaved: (wordId: string, row: VocabProgressRow) => void;
  onFinishSession: () => void;
}

type ChallengeMode = 'listening' | 'context' | 'speaking';

export function DailySessionView({
  studentId,
  sessionWords,
  allWordsPool,
  progressMap,
  cefrLevel,
  onWordUpdated,
  onProgressSaved,
  onFinishSession,
}: DailySessionViewProps) {
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'study' | 'challenge' | 'sentence' | 'done'>('study');
  const [showTranslation, setShowTranslation] = useState(false);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [enriching, setEnriching] = useState(false);

  // Challenge state
  const [challengeResult, setChallengeResult] = useState<'correct' | 'wrong' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [heardListenAudio, setHeardListenAudio] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionHandle | null>(null);

  // "1 Frase, 3 Palavras" state
  const [sentenceInput, setSentenceInput] = useState('');
  const [evalLoading, setEvalLoading] = useState(false);
  const [sentenceEval, setSentenceEval] = useState<SentenceEvaluation | null>(null);
  const [sentenceError, setSentenceError] = useState<string | null>(null);
  const [savingSrs, setSavingSrs] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);

  const currentWord = sessionWords[idx];
  const challengeMode: ChallengeMode = (['listening', 'context', 'speaking'] as const)[idx % 3];

  const targetThreeWords = useMemo(() => {
    const picked = sessionWords.slice(0, 3).map((w) => w.word);
    return picked;
  }, [sessionWords]);

  // Enriquecer palavras da sessão em background (1x permanente no banco)
  useEffect(() => {
    const unenriched = sessionWords.filter((w) => !w.is_enriched).map((w) => w.id);
    if (!unenriched.length) return;
    let cancelled = false;
    setEnriching(true);
    supabase.functions
      .invoke('ai-vocab-tools', {
        body: { action: 'ensure_enriched', wordIds: unenriched.slice(0, 15) },
      })
      .then(({ data }) => {
        if (cancelled || !Array.isArray(data?.enriched)) return;
        for (const item of data.enriched) {
          const base = sessionWords.find((w) => w.id === item.id);
          if (base) {
            onWordUpdated({
              ...base,
              ipa: item.ipa ?? base.ipa,
              translation_pt: item.translation_pt || base.translation_pt,
              secondary_meanings_pt: item.secondary_meanings_pt ?? '',
              example_en: item.example_en ?? '',
              example_pt: item.example_pt ?? '',
              business_example_en: item.business_example_en ?? '',
              business_example_pt: item.business_example_pt ?? '',
              is_enriched: true,
            });
          }
        }
      })
      .finally(() => {
        if (!cancelled) setEnriching(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionWords.map((w) => w.id).join(',')]);

  // JVX Turbo Prefetch: pré-carrega os próximos 3 cards em background
  useEffect(() => {
    const nextSlice = sessionWords.slice(idx, idx + 3);
    const items: Array<{ text: string; speed?: number }> = [];
    for (const w of nextSlice) {
      items.push({ text: w.word, speed: 1.0 });
      if (w.example_en) items.push({ text: w.example_en, speed: 1.0 });
    }
    prefetchAudio(items);
  }, [idx, sessionWords]);

  const choices = useMemo(() => {
    if (!currentWord) return [];
    const distractors = allWordsPool
      .filter((w) => w.id !== currentWord.id && w.translation_pt !== currentWord.translation_pt)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    return [currentWord, ...distractors].sort(() => 0.5 - Math.random());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWord?.id]);

  const clozeSentence = useMemo(() => {
    if (!currentWord?.example_en) return '';
    const escaped = currentWord.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\w*\\b`, 'i');
    return re.test(currentWord.example_en)
      ? currentWord.example_en.replace(re, '______')
      : `${currentWord.example_en.replace(/\.$/, '')} (______).`;
  }, [currentWord]);

  const playAudio = async (text: string, key: string, speed?: number) => {
    if (!text.trim()) return;
    setPlayingKey(key);
    try {
      await speakEnglish(text, speed);
    } finally {
      window.setTimeout(() => setPlayingKey((k) => (k === key ? null : k)), 450);
    }
  };

  const resetCardState = () => {
    setShowTranslation(false);
    setChallengeResult(null);
    setSelectedChoice(null);
    setHeardListenAudio(false);
    setSpokenText('');
    setMicError(null);
  };

  const goToPrevWord = () => {
    if (idx <= 0) return;
    resetCardState();
    setIdx((i) => i - 1);
    setPhase('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const skipToNextWord = () => {
    resetCardState();
    if (idx + 1 >= sessionWords.length) {
      setPhase(targetThreeWords.length >= 2 ? 'sentence' : 'done');
    } else {
      setIdx((i) => i + 1);
      setPhase('study');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const registerChallengeResult = (ok: boolean) => {
    setChallengeResult(ok ? 'correct' : 'wrong');
    if (ok) {
      setStreak((s) => s + 1);
      setXp((x) => x + 20 + (streak >= 2 ? 10 : 0));
    } else {
      setStreak(0);
    }
  };

  const sentenceBaseRef = useRef('');

  const handleToggleMic = (mode: 'speaking' | 'sentence') => {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    setMicError(null);
    if (mode === 'sentence') {
      sentenceBaseRef.current = sentenceInput.trim();
    }
    setRecording(true);
    recRef.current = startSpeechRecognition({
      lang: 'en-US',
      mode: mode === 'sentence' ? 'manual' : 'utterance',
      maxDurationMs: mode === 'sentence' ? 60000 : 25000,
      silenceAfterSpeechMs: 2500,
      onTranscribing: (busy) => setTranscribing(busy),
      onInterim: (liveTranscript) => {
        if (mode === 'sentence') {
          const base = sentenceBaseRef.current;
          setSentenceInput(base ? `${base} ${liveTranscript}`.trim() : liveTranscript);
        } else {
          setSpokenText(liveTranscript);
        }
      },
      onResult: (transcript) => {
        if (mode === 'sentence') {
          const base = sentenceBaseRef.current;
          setSentenceInput(base ? `${base} ${transcript}`.trim() : transcript);
          return;
        }
        setSpokenText(transcript);
        if (currentWord) {
          const match = checkSpokenMatch(currentWord.word, transcript);
          registerChallengeResult(match.matched);
        }
      },
      onError: (msg) => {
        setMicError(msg);
      },
      onEnd: () => {
        setRecording(false);
        recRef.current = null;
      },
    });
  };

  const handleSaveSrs = async (quality: ReviewQuality) => {
    if (!currentWord || savingSrs) return;
    setSavingSrs(true);
    const prev = progressMap.get(currentWord.id);
    const next = calculateNextReview(prev, quality);
    const nowIso = new Date().toISOString();
    const row: VocabProgressRow = {
      word_id: currentWord.id,
      status: next.status,
      due_at: next.due_at,
      interval_days: next.interval_days,
      ease_factor: next.ease_factor,
      repetitions: next.repetitions,
      listening_hits: (prev?.listening_hits ?? 0) + (challengeMode === 'listening' && challengeResult === 'correct' ? 1 : 0),
      speaking_hits: (prev?.speaking_hits ?? 0) + (challengeMode === 'speaking' && challengeResult === 'correct' ? 1 : 0),
      context_hits: (prev?.context_hits ?? 0) + (challengeMode === 'context' && challengeResult === 'correct' ? 1 : 0),
      last_reviewed_at: nowIso,
    };

    try {
      await supabase
        .schema('core_learning')
        .from('vocabulary_progress')
        .upsert(
          {
            student_id: studentId,
            ...row,
            updated_at: nowIso,
          },
          { onConflict: 'student_id,word_id' }
        );
      onProgressSaved(currentWord.id, row);
      setXp((x) => x + (quality >= 3 ? 15 : 5));
    } finally {
      setSavingSrs(false);
    }

    resetCardState();
    if (idx + 1 >= sessionWords.length) {
      setPhase(targetThreeWords.length >= 2 ? 'sentence' : 'done');
    } else {
      setIdx((i) => i + 1);
      setPhase('study');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEvaluateSentence = async () => {
    if (!sentenceInput.trim() || evalLoading) return;
    setEvalLoading(true);
    setSentenceError(null);
    try {
      const { data, error } = await supabase.functions.invoke('ai-vocab-tools', {
        body: {
          action: 'evaluate_sentence',
          targetWords: targetThreeWords,
          studentSentence: sentenceInput.trim(),
          cefrLevel,
        },
      });
      if (error || !data?.evaluation) throw new Error(error?.message || 'Erro ao avaliar frase.');
      setSentenceEval(data.evaluation);
      if (data.evaluation.score_0_100 >= 60) {
        setXp((x) => x + 50);
      }
    } catch (e) {
      setSentenceError(e instanceof Error ? e.message : 'Falha na avaliação.');
    } finally {
      setEvalLoading(false);
    }
  };

  if (!sessionWords.length) {
    return (
      <ContentCard className="p-8 text-center space-y-4">
        <CheckCircle2 className="h-10 w-10 text-[#22C9A4] mx-auto" />
        <p className="text-base font-bold text-[#0B1F3B] dark:text-white">
          Tudo em dia por aqui!
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Não há palavras pendentes neste filtro. Escolha uma das 25 categorias para iniciar novas palavras.
        </p>
        <SecondaryButton onClick={onFinishSession}>Ver categorias</SecondaryButton>
      </ContentCard>
    );
  }

  if (phase === 'done') {
    return (
      <ContentCard variant="highlight" className="p-8 text-center space-y-5">
        <div className="h-16 w-16 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center mx-auto">
          <Trophy className="h-8 w-8 text-[#D4AF37]" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            Sessão Concluída
          </p>
          <h3 className="jvx-heading text-2xl font-bold text-[#0B1F3B] dark:text-white mt-1">
            Excelente trabalho! +{xp} XP
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Você praticou <strong>{sessionWords.length}</strong> palavras com Listening, Contexto, Speaking e Repetição Espaçada.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <PrimaryButton onClick={onFinishSession}>Concluir e atualizar painel</PrimaryButton>
          <SecondaryButton
            onClick={() => {
              setIdx(0);
              setPhase('study');
              setSentenceEval(null);
              setSentenceInput('');
              resetCardState();
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Praticar novamente
          </SecondaryButton>
        </div>
      </ContentCard>
    );
  }

  if (phase === 'sentence') {
    return (
      <ContentCard variant="elevated" className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <StatusBadge tone="gold" label="Desafio Final — Regra ④" />
            <h3 className="jvx-heading text-xl font-bold text-[#0B1F3B] dark:text-white mt-2">
              1 Frase, 3 Palavras Novas
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Fale ou escreva uma frase própria em inglês usando as 3 palavras abaixo. Ao acertar, elas sobem automaticamente para <strong>Domínio Ativo (✓)</strong>!
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-bold text-[#D4AF37]">
            <Sparkles className="h-3.5 w-3.5" /> +50 XP
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {targetThreeWords.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => void playAudio(w, `t-${w}`)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-2 text-sm font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20 transition"
            >
              <Volume2 className="h-4 w-4" />
              {w}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <textarea
            value={sentenceInput}
            onChange={(e) => setSentenceInput(e.target.value)}
            rows={3}
            placeholder="Ex: Yesterday I decided to..."
            className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79] bg-white dark:bg-[#06152B] px-4 py-3 text-sm text-[#0B1F3B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <SecondaryButton onClick={() => handleToggleMic('sentence')}>
              {recording ? <MicOff className="h-4 w-4 text-rose-400" /> : <Mic className="h-4 w-4 text-[#D4AF37]" />}
              {recording ? 'Parar gravação' : transcribing ? 'Transcrevendo...' : 'Falar por microfone'}
            </SecondaryButton>
            <PrimaryButton onClick={() => void handleEvaluateSentence()} disabled={evalLoading || !sentenceInput.trim()}>
              {evalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Avaliar com Professor IA
            </PrimaryButton>
            <button
              type="button"
              onClick={() => setPhase('done')}
              className="text-xs font-medium text-slate-400 hover:text-slate-200 ml-auto"
            >
              Pular por hoje →
            </button>
          </div>
          {(micError || sentenceError) && (
            <p className="text-xs text-rose-400">{micError || sentenceError}</p>
          )}
        </div>

        {sentenceEval && (
          <div className="rounded-xl border border-[#22C9A4]/40 bg-[#22C9A4]/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#22C9A4]">
                Nota: {Math.round(sentenceEval.score_0_100)}/100
              </span>
              <span className="text-xs text-slate-300">
                Usadas: {sentenceEval.used_words.join(', ') || 'nenhuma'}
              </span>
            </div>
            <p className="text-sm text-[#0B1F3B] dark:text-slate-100">{sentenceEval.feedback_pt}</p>
            <div className="rounded-lg bg-white/70 dark:bg-[#06152B] p-3 text-sm space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Versão corrigida</p>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#0B1F3B] dark:text-white">{sentenceEval.corrected_sentence}</p>
                <button
                  type="button"
                  onClick={() => void playAudio(sentenceEval.corrected_sentence, 'corr')}
                  className="p-1.5 rounded-lg text-[#D4AF37] hover:bg-[#D4AF37]/15"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              {sentenceEval.natural_upgrade_en && (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37] pt-1">
                    Como um nativo diria
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[#0B1F3B] dark:text-slate-200">{sentenceEval.natural_upgrade_en}</p>
                    <button
                      type="button"
                      onClick={() => void playAudio(sentenceEval.natural_upgrade_en, 'nat')}
                      className="p-1.5 rounded-lg text-[#D4AF37] hover:bg-[#D4AF37]/15"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
            <PrimaryButton onClick={() => setPhase('done')}>Ver resumo da sessão →</PrimaryButton>
          </div>
        )}
      </ContentCard>
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de status da sessão */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
            Palavra {idx + 1} de {sessionWords.length}
          </span>
          <StatusBadge tone="info" label={currentWord.cefr_level} />
          {enriching && (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin" /> Enriquecendo exemplos...
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1 text-amber-400">
            <Flame className="h-4 w-4" /> {streak} streak
          </span>
          <span className="inline-flex items-center gap-1 text-[#D4AF37]">
            <Sparkles className="h-4 w-4" /> {xp} XP
          </span>
        </div>
      </div>

      {/* Progresso linear + indicador 2 etapas */}
      <div className="space-y-2">
        <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0B1F3B] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#D4AF37] to-[#22C9A4] transition-all duration-300"
            style={{ width: `${Math.round(((idx + 1) / sessionWords.length) * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-center gap-2 text-[11px] font-semibold">
          <span
            className={
              phase === 'study'
                ? 'text-[#D4AF37]'
                : 'text-slate-400'
            }
          >
            1. Estudar cartão
          </span>
          <span className="text-slate-400">→</span>
          <span
            className={
              phase === 'challenge'
                ? 'text-[#22C9A4]'
                : 'text-slate-400'
            }
          >
            2. Praticar e avançar
          </span>
        </div>
      </div>

      {idx === 0 && phase === 'study' && (
        <div className="rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-2 text-xs text-[#0B1F3B] dark:text-slate-200 leading-relaxed">
          <strong className="text-[#D4AF37]">Como usar:</strong> ouça a palavra, revele o significado se precisar e toque em <strong>Praticar e avançar</strong> (ou <strong>Próxima</strong> para ir direto à segunda).
        </div>
      )}

      {phase === 'study' && (
        <ContentCard variant="elevated" className="p-4 sm:p-7 space-y-4 sm:space-y-5">
          <div className="text-center space-y-1.5 sm:space-y-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
              {currentWord.part_of_speech.replace('_', ' ')} · Rank #{currentWord.frequency_rank}
            </span>
            <h2 className="jvx-heading text-3xl sm:text-5xl font-extrabold text-[#0B1F3B] dark:text-white tracking-tight">
              {currentWord.word}
            </h2>
            {currentWord.ipa && (
              <p className="text-sm font-mono text-slate-400">{currentWord.ipa}</p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <PrimaryButton
                size="sm"
                onClick={() => void playAudio(currentWord.word, `w-${currentWord.id}`, 1.0)}
              >
                <Volume2 className={`h-4 w-4 ${playingKey === `w-${currentWord.id}` ? 'animate-pulse' : ''}`} />
                Ouvir 1.0x
              </PrimaryButton>
              <SecondaryButton
                size="sm"
                onClick={() => void playAudio(currentWord.word, `ws-${currentWord.id}`, 0.75)}
              >
                <Headphones className="h-4 w-4" />
                Lento 0.75x
              </SecondaryButton>
              {isMatrixVerb(currentWord) && (
                <button
                  type="button"
                  onClick={() => setMatrixOpen(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-3 py-2 text-xs font-bold text-[#D4AF37] hover:bg-[#D4AF37]/20 transition"
                >
                  <Table2 className="h-3.5 w-3.5" />
                  13 Tempos
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] p-3.5 sm:p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Significado em Português
              </span>
              <button
                type="button"
                onClick={() => setShowTranslation((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37]"
              >
                {showTranslation ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showTranslation ? 'Ocultar' : 'Revelar'}
              </button>
            </div>
            {showTranslation ? (
              <div>
                <p className="text-lg font-bold text-[#0B1F3B] dark:text-white">
                  {currentWord.translation_pt}
                </p>
                {currentWord.secondary_meanings_pt && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Outros usos: {currentWord.secondary_meanings_pt}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">
                Tente lembrar o significado antes de clicar em &ldquo;Revelar&rdquo;.
              </p>
            )}
          </div>

          {currentWord.example_en && (
            <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 p-3.5 sm:p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#22C9A4]">
                  Frase de contexto
                </span>
                <button
                  type="button"
                  onClick={() => void playAudio(currentWord.example_en, `ex-${currentWord.id}`)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4AF37]"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Ouvir frase
                </button>
              </div>
              <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                {currentWord.example_en}
              </p>
              {showTranslation && currentWord.example_pt && (
                <p className="text-xs text-slate-500 dark:text-slate-300">{currentWord.example_pt}</p>
              )}
              {currentWord.business_example_en && (
                <div className="pt-2 mt-2 border-t border-slate-200 dark:border-[#1F4E79]/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400">Uso profissional</span>
                    <button
                      type="button"
                      onClick={() => void playAudio(currentWord.business_example_en, `bx-${currentWord.id}`)}
                      className="text-[11px] font-semibold text-[#D4AF37]"
                    >
                      Ouvir
                    </button>
                  </div>
                  <p className="text-xs text-[#0B1F3B] dark:text-slate-200 mt-0.5">
                    {currentWord.business_example_en}
                  </p>
                  {showTranslation && currentWord.business_example_pt && (
                    <p className="text-[11px] text-slate-400">{currentWord.business_example_pt}</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <PrimaryButton
              className="w-full justify-center"
              onClick={() => {
                setPhase('challenge');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                if (challengeMode === 'listening') {
                  void playAudio(currentWord.word, `ls-${currentWord.id}`, 1.0);
                }
              }}
            >
              {idx + 1 >= sessionWords.length
                ? 'Praticar e finalizar'
                : `Praticar e avançar (${idx + 1}/${sessionWords.length})`}
              <ChevronRight className="h-4 w-4" />
            </PrimaryButton>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={goToPrevWord}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-[#D4AF37] transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </button>
              <button
                type="button"
                disabled={savingSrs}
                onClick={() => void handleSaveSrs(4)}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#22C9A4]/50 bg-[#22C9A4]/15 px-2.5 py-2 text-xs font-bold text-[#22C9A4] disabled:opacity-50 hover:bg-[#22C9A4]/25 transition"
              >
                Já domino ✓
              </button>
              <button
                type="button"
                onClick={skipToNextWord}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-[#D4AF37] transition"
              >
                Próxima
                <FastForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </ContentCard>
      )}

      {phase === 'challenge' && (
        <ContentCard variant="elevated" className="p-4 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <StatusBadge
              tone={challengeMode === 'speaking' ? 'gold' : challengeMode === 'listening' ? 'info' : 'success'}
              label={
                challengeMode === 'listening'
                  ? 'Listening Sprint (Ouvido puro)'
                  : challengeMode === 'speaking'
                    ? 'Radar de Pronúncia (Speaking)'
                    : 'Contexto Real (Entendimento)'
              }
            />
            <div className="flex items-center gap-3">
              {idx > 0 && (
                <button
                  type="button"
                  onClick={goToPrevWord}
                  className="text-xs font-medium text-slate-400 hover:text-white"
                >
                  ← Anterior
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhase('study')}
                className="text-xs font-medium text-slate-400 hover:text-white"
              >
                ← Voltar ao cartão
              </button>
            </div>
          </div>

          {challengeMode === 'listening' && (
            <div className="space-y-4">
              <div className="text-center space-y-3 py-2">
                <p className="text-sm text-slate-500 dark:text-slate-300">
                  Ouça o áudio sem olhar a palavra e escolha o significado correto:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <SpotlightAudioButton
                    size="md"
                    highlighted={!challengeResult && !heardListenAudio}
                    heard={heardListenAudio}
                    isPlaying={playingKey === 'l-play'}
                    label="Ouça a palavra (1.0x)"
                    sublabel="Toque para ouvir"
                    onClick={() => {
                      setHeardListenAudio(true);
                      void playAudio(currentWord.word, 'l-play', 1.0);
                    }}
                  />
                  <SecondaryButton
                    onClick={() => {
                      setHeardListenAudio(true);
                      void playAudio(currentWord.word, 'l-slow', 0.75);
                    }}
                  >
                    <Headphones className="h-4 w-4" /> Lento 0.75x
                  </SecondaryButton>
                </div>
              </div>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-3 transition-opacity duration-200 ${
                  !heardListenAudio && !challengeResult ? 'opacity-75' : 'opacity-100'
                }`}
              >
                {choices.map((opt) => {
                  const isCorrectOpt = opt.id === currentWord.id;
                  const picked = selectedChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={challengeResult !== null}
                      onClick={() => {
                        setSelectedChoice(opt.id);
                        registerChallengeResult(isCorrectOpt);
                      }}
                      className={`rounded-xl border px-4 py-3 text-sm font-semibold text-left transition ${
                        challengeResult
                          ? isCorrectOpt
                            ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                            : picked
                              ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                              : 'border-slate-200 dark:border-[#1F4E79]/40 opacity-60'
                          : 'border-slate-300 dark:border-[#1F4E79]/60 hover:border-[#D4AF37] text-[#0B1F3B] dark:text-white'
                      }`}
                    >
                      {opt.translation_pt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {challengeMode === 'context' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Qual palavra completa corretamente o sentido abaixo?
              </p>
              <div className="rounded-xl bg-slate-100 dark:bg-[#06152B] p-4 text-center space-y-1">
                <p className="text-base font-bold text-[#0B1F3B] dark:text-white">
                  {currentWord.example_en ? clozeSentence : `Qual palavra significa "${currentWord.translation_pt}"?`}
                </p>
                {currentWord.example_pt && (
                  <p className="text-xs text-slate-400">{currentWord.example_pt}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {choices.map((opt) => {
                  const isCorrectOpt = opt.id === currentWord.id;
                  const picked = selectedChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={challengeResult !== null}
                      onClick={() => {
                        setSelectedChoice(opt.id);
                        registerChallengeResult(isCorrectOpt);
                      }}
                      className={`rounded-xl border px-4 py-3 text-sm font-bold transition ${
                        challengeResult
                          ? isCorrectOpt
                            ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                            : picked
                              ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                              : 'border-slate-200 dark:border-[#1F4E79]/40 opacity-60'
                          : 'border-slate-300 dark:border-[#1F4E79]/60 hover:border-[#D4AF37] text-[#0B1F3B] dark:text-white'
                      }`}
                    >
                      {opt.word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {challengeMode === 'speaking' && (
            <div className="text-center space-y-4 py-2">
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Clique no microfone e pronuncie claramente em inglês:
              </p>
              <p className="jvx-heading text-3xl font-extrabold text-[#D4AF37]">{currentWord.word}</p>
              {currentWord.ipa && <p className="text-xs font-mono text-slate-400">{currentWord.ipa}</p>}
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <SecondaryButton onClick={() => void playAudio(currentWord.word, 'sp-ref')}>
                  <Volume2 className="h-4 w-4" /> Ouvir referência
                </SecondaryButton>
                <PrimaryButton onClick={() => handleToggleMic('speaking')}>
                  {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {recording ? 'Ouvindo... (parar)' : transcribing ? 'Analisando...' : 'Falar agora'}
                </PrimaryButton>
              </div>
              {spokenText && (
                <p className="text-xs text-slate-300">
                  Você disse: <strong>&ldquo;{spokenText}&rdquo;</strong>
                </p>
              )}
              {micError && <p className="text-xs text-rose-400">{micError}</p>}
            </div>
          )}

          {challengeResult && (
            <div
              className={`rounded-xl border p-3 flex items-center gap-2 text-sm font-semibold ${
                challengeResult === 'correct'
                  ? 'border-[#22C9A4]/50 bg-[#22C9A4]/15 text-[#22C9A4]'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
              }`}
            >
              {challengeResult === 'correct' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Acertou! Palavra: <strong>{currentWord.word}</strong> ({currentWord.translation_pt})</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>Quase! Resposta correta: <strong>{currentWord.word}</strong> — {currentWord.translation_pt}</span>
                </>
              )}
            </div>
          )}

          {/* Botão explícito de avançar + avaliação SRS */}
          <div className="pt-4 border-t border-slate-200 dark:border-[#1F4E79]/40 space-y-3">
            <PrimaryButton
              className="w-full justify-center"
              disabled={savingSrs}
              onClick={() =>
                void handleSaveSrs(
                  challengeResult === 'correct' ? 3 : challengeResult === 'wrong' ? 0 : 2
                )
              }
            >
              {idx + 1 >= sessionWords.length ? 'Ir para o desafio final' : 'Próxima palavra'}
              <ChevronRight className="h-4 w-4" />
            </PrimaryButton>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 text-center">
              Ou escolha como foi sua memória (salva e avança):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={savingSrs}
                onClick={() => void handleSaveSrs(0)}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 py-2.5 px-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20 transition"
              >
                ✗ Errei (1d)
              </button>
              <button
                type="button"
                disabled={savingSrs}
                onClick={() => void handleSaveSrs(2)}
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 px-2 text-xs font-bold text-amber-400 hover:bg-amber-500/20 transition"
              >
                ■ Difícil (2d)
              </button>
              <button
                type="button"
                disabled={savingSrs}
                onClick={() => void handleSaveSrs(3)}
                className="rounded-xl border border-blue-500/40 bg-blue-500/10 py-2.5 px-2 text-xs font-bold text-blue-400 hover:bg-blue-500/20 transition"
              >
                Bom (4d+)
              </button>
              <button
                type="button"
                disabled={savingSrs}
                onClick={() => void handleSaveSrs(4)}
                className="rounded-xl border border-[#22C9A4]/50 bg-[#22C9A4]/15 py-2.5 px-2 text-xs font-bold text-[#22C9A4] hover:bg-[#22C9A4]/25 transition"
              >
                ✓ Domino (7d+)
              </button>
            </div>
          </div>
        </ContentCard>
      )}

      <VerbMatrixModal
        word={matrixOpen ? currentWord : null}
        onClose={() => setMatrixOpen(false)}
      />
    </div>
  );
}
