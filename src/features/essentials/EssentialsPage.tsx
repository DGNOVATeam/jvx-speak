import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FlaskConical,
  Headphones,
  Mic,
  MicOff,
  RotateCcw,
  Shuffle,
  SpellCheck,
  Trophy,
  Volume2,
  Zap,
  Compass,
  AlertTriangle,
} from 'lucide-react';
import {
  ContentCard,
  PageContainer,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SpeechSpeedControl,
  SpotlightAudioButton,
} from '@/components/ui';
import {
  prefetchAudio,
  speakEnglish,
  startSpeechRecognition,
  type SpeechRecognitionHandle,
} from '@/lib/speech';
import { ESSENTIAL_BLOCKS, type EssentialBlockData } from './essentialsData';
import {
  checkEssentialSpokenMatch,
  dateToEnglish,
  generateReflexDrills,
  moneyToEnglish,
  numberToEnglish,
  spellTextToEnglish,
  timeToEnglish,
  type CurrencyCode,
  type EssentialBlockId,
  type ReflexDrillItem,
} from './essentialsEngine';

const STORAGE_KEY = 'jvx-essentials-done-v1';

function loadDoneBlocks(): EssentialBlockId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EssentialBlockId[]) : [];
  } catch {
    return [];
  }
}

function getBlockIcon(id: EssentialBlockId) {
  switch (id) {
    case 'numbers':
      return Calculator;
    case 'money':
      return DollarSign;
    case 'time':
      return Clock;
    case 'dates':
      return Calendar;
    case 'spelling':
      return SpellCheck;
    case 'realworld':
      return Compass;
  }
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function EssentialsPage() {
  const [doneIds, setDoneIds] = useState<EssentialBlockId[]>(() => loadDoneBlocks());
  const [activeBlockId, setActiveBlockId] = useState<EssentialBlockId | null>(null);
  const [tab, setTab] = useState<'guide' | 'lab' | 'drill'>('guide');
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  // Desafio Mix (global)
  const [mixActive, setMixActive] = useState(false);

  // Lab states
  const [labNum, setLabNum] = useState('1500.5');
  const [labMoney, setLabMoney] = useState('19.99');
  const [labCurrency, setLabCurrency] = useState<CurrencyCode>('USD');
  const [labTime, setLabTime] = useState('14:45');
  const [labDate, setLabDate] = useState('2026-07-04');
  const [labSpell, setLabSpell] = useState('valter@gmail.com');
  const [labTempF, setLabTempF] = useState('77');
  const [labRoom, setLabRoom] = useState('402');

  // Drill states
  const [drillMode, setDrillMode] = useState<'listen' | 'speak' | 'challenge'>('listen');
  const [drills, setDrills] = useState<ReflexDrillItem[]>([]);
  const [drillIdx, setDrillIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [heardDrillAudio, setHeardDrillAudio] = useState(false);
  const [score, setScore] = useState(0);
  const [drillDone, setDrillDone] = useState(false);
  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [spokenResult, setSpokenResult] = useState<'correct' | 'wrong' | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionHandle | null>(null);

  const activeBlock: EssentialBlockData | null = activeBlockId
    ? ESSENTIAL_BLOCKS.find((b) => b.id === activeBlockId) ?? null
    : null;

  useEffect(() => {
    if (!activeBlock) return;
    prefetchAudio([
      ...activeBlock.examples.map((ex) => ({ text: ex.spokenEn, lang: 'en-US' })),
      ...activeBlock.brTraps.map((t) => ({ text: t.audioEn, lang: 'en-US' })),
    ]);
  }, [activeBlock]);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  const stopMic = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const toggleDone = (id: EssentialBlockId, forceDone = false) => {
    setDoneIds((prev) => {
      const exists = prev.includes(id);
      if (forceDone && exists) return prev;
      const next = forceDone
        ? [...prev, id]
        : exists
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // noop
      }
      return next;
    });
  };

  const playAudio = async (text: string, key: string) => {
    if (!text.trim()) return;
    setPlayingKey(key);
    try {
      await speakEnglish(text);
    } finally {
      window.setTimeout(() => setPlayingKey((k) => (k === key ? null : k)), 450);
    }
  };

  const startDrills = (
    scope: EssentialBlockId | 'mix',
    mode: 'listen' | 'speak' | 'challenge'
  ) => {
    stopMic();
    const count = mode === 'challenge' ? 10 : 6;
    const list = generateReflexDrills(scope, count);
    setDrillMode(mode);
    setDrills(list);
    setDrillIdx(0);
    setSelectedOpt(null);
    setHeardDrillAudio(false);
    setScore(0);
    setDrillDone(false);
    setSpokenText('');
    setSpokenResult(null);
    setMicError(null);
  };

  const openBlock = (id: EssentialBlockId) => {
    stopMic();
    setMixActive(false);
    setActiveBlockId(id);
    setTab('guide');
    setDrills([]);
    setDrillDone(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openMixChallenge = () => {
    stopMic();
    setActiveBlockId(null);
    setMixActive(true);
    startDrills('mix', 'challenge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBackToHub = () => {
    stopMic();
    setActiveBlockId(null);
    setMixActive(false);
    setDrills([]);
    setDrillDone(false);
  };

  const currentDrill = drills[drillIdx] ?? null;

  const handleSelectOption = (opt: string) => {
    if (!currentDrill || selectedOpt !== null) return;
    setSelectedOpt(opt);
    if (opt === currentDrill.correctOption) {
      setScore((s) => s + 1);
    }
  };

  const handleNextDrill = () => {
    stopMic();
    setSelectedOpt(null);
    setHeardDrillAudio(false);
    setSpokenText('');
    setSpokenResult(null);
    setMicError(null);
    if (drillIdx + 1 >= drills.length) {
      setDrillDone(true);
      const finalPct = Math.round((score / Math.max(1, drills.length)) * 100);
      if (activeBlockId && finalPct >= 80) {
        toggleDone(activeBlockId, true);
      }
      return;
    }
    setDrillIdx((i) => i + 1);
  };

  const handleToggleSpeak = () => {
    if (!currentDrill) return;
    if (listening) {
      stopMic();
      return;
    }
    setMicError(null);
    setSpokenText('');
    setSpokenResult(null);
    setListening(true);
    recRef.current = startSpeechRecognition({
      lang: 'en-US',
      mode: 'utterance',
      maxDurationMs: 25000,
      silenceAfterSpeechMs: 2500,
      onInterim: (liveTranscript) => {
        setSpokenText(liveTranscript);
      },
      onResult: (transcript) => {
        setSpokenText(transcript);
        const ok = checkEssentialSpokenMatch(
          transcript,
          currentDrill.acceptedSpoken,
          currentDrill.visualTarget
        );
        setSpokenResult(ok ? 'correct' : 'wrong');
        if (ok) setScore((s) => s + 1);
      },
      onError: (msg) => {
        setMicError(msg);
      },
      onEnd: () => {
        setListening(false);
        recRef.current = null;
      },
    });
  };

  const renderDrillArea = (scope: EssentialBlockId | 'mix') => {
    const pct = Math.round((score / Math.max(1, drills.length)) * 100);

    if (drills.length === 0) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => startDrills(scope, 'listen')}
            className="rounded-2xl border border-[#22C9A4]/50 bg-[#22C9A4]/10 p-4 text-left space-y-2 hover:border-[#22C9A4] transition cursor-pointer"
          >
            <Headphones className="h-5 w-5 text-[#22C9A4]" />
            <h4 className="text-sm font-bold text-[#0B1F3B] dark:text-white">Ouvido (Ditado)</h4>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              Ouça valores e armadilhas e escolha a resposta certa (6 rodadas).
            </p>
          </button>
          <button
            type="button"
            onClick={() => startDrills(scope, 'speak')}
            className="rounded-2xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-4 text-left space-y-2 hover:border-[#D4AF37] transition cursor-pointer"
          >
            <Mic className="h-5 w-5 text-[#D4AF37]" />
            <h4 className="text-sm font-bold text-[#0B1F3B] dark:text-white">Fala (Microfone)</h4>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              Veja o número, preço ou hora e fale em voz alta (6 rodadas).
            </p>
          </button>
          <button
            type="button"
            onClick={() => startDrills(scope, 'challenge')}
            className="rounded-2xl border border-indigo-400/50 bg-indigo-500/10 p-4 text-left space-y-2 hover:border-indigo-400 transition cursor-pointer"
          >
            <Zap className="h-5 w-5 text-indigo-400" />
            <h4 className="text-sm font-bold text-[#0B1F3B] dark:text-white">Desafio 10 Rodadas</h4>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              Reflexo rápido: acerte ≥ 80% para marcar o bloco como dominado!
            </p>
          </button>
        </div>
      );
    }

    if (drillDone) {
      return (
        <ContentCard variant="highlight" padding="md" className="text-center space-y-4">
          <Trophy className={`mx-auto h-10 w-10 ${pct >= 80 ? 'text-emerald-500' : 'text-[#D4AF37]'}`} />
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-[#0B1F3B] dark:text-white">
              Resultado: {score}/{drills.length} ({pct}%)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {pct >= 80
                ? 'Excelente reflexo! Seu cérebro já está reconhecendo sem traduzir.'
                : 'Bom treino! Repita em velocidade 0.85x para destravar as armadilhas.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <PrimaryButton onClick={() => startDrills(scope, drillMode)}>
              <RotateCcw className="h-4 w-4" /> Treinar novamente
            </PrimaryButton>
            <SecondaryButton onClick={() => setDrills([])}>Trocar modo</SecondaryButton>
          </div>
        </ContentCard>
      );
    }

    if (!currentDrill) return null;

    return (
      <ContentCard variant="default" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="rounded-lg bg-[#D4AF37]/15 px-2.5 py-1 font-bold text-[#9A7B16] dark:text-[#D4AF37]">
            Rodada {drillIdx + 1} de {drills.length}
          </span>
          <span className="font-bold text-emerald-500">Acertos: {score}</span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#06152B] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#22C9A4] transition-all"
            style={{ width: `${Math.round(((drillIdx + 1) / drills.length) * 100)}%` }}
          />
        </div>

        {drillMode === 'speak' ? (
          <div className="space-y-4 text-center py-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">
              Fale em inglês o valor abaixo:
            </p>
            <p className="text-4xl font-extrabold text-[#0B1F3B] dark:text-white tracking-tight">
              {currentDrill.visualTarget}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleSpeak}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition cursor-pointer ${
                  listening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'jvx-btn-primary'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {listening ? 'Parar e conferir' : 'Falar agora'}
              </button>
              <SecondaryButton onClick={() => void playAudio(currentDrill.audioText, `d-${currentDrill.id}`)}>
                <Volume2 className="h-4 w-4" /> Ouvir modelo
              </SecondaryButton>
            </div>
            {micError && <p className="text-xs text-rose-500">{micError}</p>}
            {spokenText && (
              <div
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  spokenResult === 'correct'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                }`}
              >
                <p>
                  Você disse: <strong>“{spokenText}”</strong>
                </p>
                <p>
                  {spokenResult === 'correct'
                    ? '✅ Pronúncia reconhecida!'
                    : `Modelo esperado: "${currentDrill.audioText}". ${currentDrill.explanationPt}`}
                </p>
              </div>
            )}
            {spokenResult && (
              <PrimaryButton onClick={handleNextDrill}>
                {drillIdx + 1 >= drills.length ? 'Ver resultado' : 'Próxima rodada'}{' '}
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className={`jvx-action-cue ${
                heardDrillAudio && selectedOpt === null
                  ? '!border-[#22C9A4]/45 !bg-[#22C9A4]/12 !text-[#0F6E58] dark:!text-[#7CE8CE]'
                  : ''
              }`}
            >
              <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {selectedOpt !== null
                  ? 'Confira a explicação abaixo e avance para a próxima rodada.'
                  : heardDrillAudio
                    ? 'Passo 2 de 2: Agora escolha a resposta correta abaixo.'
                    : 'Passo 1 de 2: Toque em "Ouça o áudio" em destaque para escutar.'}
              </span>
            </div>

            <p className="text-sm font-bold text-[#0B1F3B] dark:text-white text-center">
              {currentDrill.promptPt}
            </p>

            <div className="flex flex-col items-center py-1">
              <SpotlightAudioButton
                size="lg"
                highlighted={!heardDrillAudio && selectedOpt === null}
                heard={heardDrillAudio}
                isPlaying={playingKey === `d-${currentDrill.id}`}
                label={heardDrillAudio ? 'Ouvir novamente' : 'Ouça o áudio'}
                sublabel={heardDrillAudio ? 'Toque para repetir' : 'Toque aqui para escutar'}
                onClick={() => {
                  setHeardDrillAudio(true);
                  void playAudio(currentDrill.audioText, `d-${currentDrill.id}`);
                }}
              />
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity duration-200 ${
                !heardDrillAudio && selectedOpt === null ? 'opacity-75' : 'opacity-100'
              }`}
            >
              {currentDrill.options.map((opt) => {
                const isSelected = selectedOpt === opt;
                const isCorrect = opt === currentDrill.correctOption;
                let style =
                  'border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] hover:border-[#D4AF37]';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    style = 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                  } else if (isSelected) {
                    style = 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300';
                  } else {
                    style = 'border-slate-200 dark:border-[#1F4E79]/30 opacity-60';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleSelectOption(opt)}
                    className={`rounded-xl border px-4 py-3 text-sm font-bold text-left transition cursor-pointer ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-3.5 space-y-2">
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  <strong>{selectedOpt === currentDrill.correctOption ? '✅ Certo!' : '💡 Atenção:'}</strong>{' '}
                  {currentDrill.explanationPt} (Áudio: <em>“{currentDrill.audioText}”</em>)
                </p>
                <div className="flex flex-wrap gap-2">
                  <PrimaryButton
                    size="sm"
                    onClick={handleNextDrill}
                    className="jvx-spotlight-ring"
                  >
                    {drillIdx + 1 >= drills.length ? 'Ver resultado' : 'Próxima rodada'}{' '}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </PrimaryButton>
                  <SecondaryButton
                    size="sm"
                    onClick={() => void playAudio(currentDrill.audioText, `r-${currentDrill.id}`)}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Ouvir de novo
                  </SecondaryButton>
                </div>
              </div>
            )}
          </div>
        )}
      </ContentCard>
    );
  };

  const renderLab = (blockId: EssentialBlockId) => {
    if (blockId === 'numbers') {
      const parsed = Number(labNum.replace(',', '.'));
      const spoken = numberToEnglish(Number.isFinite(parsed) ? parsed : 0);
      return (
        <ContentCard variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              Laboratório de Números
            </h3>
            <SecondaryButton
              size="sm"
              onClick={() => setLabNum(String(pickRandom([13, 30, 14, 40, 15, 50, 1200, 1500.5, 4890, 250000])))}
            >
              <Shuffle className="h-3.5 w-3.5" /> Sortear
            </SecondaryButton>
          </div>
          <input
            type="text"
            value={labNum}
            onChange={(e) => setLabNum(e.target.value)}
            placeholder="Ex: 1500.5"
            className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-3.5 py-2.5 text-base font-bold"
          />
          <div className="flex flex-wrap gap-1.5">
            {['13', '30', '14', '40', '15', '50', '1200', '1500.5'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setLabNum(v)}
                className="rounded-lg border border-slate-200 dark:border-[#1F4E79]/50 px-2.5 py-1 text-xs font-semibold hover:border-[#D4AF37] cursor-pointer"
              >
                {v}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-base font-bold text-[#0B1F3B] dark:text-white">{spoken}</p>
            <PrimaryButton size="sm" onClick={() => void playAudio(spoken, 'lab-num')}>
              <Volume2 className="h-4 w-4" /> Ouvir
            </PrimaryButton>
          </div>
        </ContentCard>
      );
    }

    if (blockId === 'money') {
      const parsed = Number(labMoney.replace(',', '.'));
      const res = moneyToEnglish(Number.isFinite(parsed) ? parsed : 0, labCurrency);
      return (
        <ContentCard variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              Laboratório de Preços & Dinheiro
            </h3>
            <SecondaryButton
              size="sm"
              onClick={() => setLabMoney(pickRandom(['2.50', '14.05', '14.50', '19.99', '40.50', '125.00', '1500.80']))}
            >
              <Shuffle className="h-3.5 w-3.5" /> Sortear
            </SecondaryButton>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={labMoney}
              onChange={(e) => setLabMoney(e.target.value)}
              className="flex-1 min-w-[140px] rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-3.5 py-2.5 text-base font-bold"
            />
            {(['USD', 'EUR', 'GBP'] as CurrencyCode[]).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setLabCurrency(cur)}
                className={`rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer ${
                  labCurrency === cur
                    ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0B1F3B]'
                    : 'border-slate-300 dark:border-[#1F4E79]/60'
                }`}
              >
                {cur}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#22C9A4]/40 bg-[#22C9A4]/10 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-[#0F8B6D] dark:text-[#22C9A4]">
                Fala natural ({res.display})
              </p>
              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">{res.natural}</p>
              <PrimaryButton size="sm" onClick={() => void playAudio(res.natural, 'lab-mon-nat')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir natural
              </PrimaryButton>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-slate-400">Forma formal</p>
              <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">{res.formal}</p>
              <SecondaryButton size="sm" onClick={() => void playAudio(res.formal, 'lab-mon-for')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir formal
              </SecondaryButton>
            </div>
          </div>
        </ContentCard>
      );
    }

    if (blockId === 'time') {
      const [hStr, mStr] = labTime.split(':');
      const res = timeToEnglish(Number(hStr || 0), Number(mStr || 0));
      return (
        <ContentCard variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              Laboratório de Horas (AM / PM)
            </h3>
            <SecondaryButton
              size="sm"
              onClick={() => setLabTime(pickRandom(['00:00', '03:05', '07:15', '12:00', '14:30', '16:45', '21:50']))}
            >
              <Shuffle className="h-3.5 w-3.5" /> Sortear
            </SecondaryButton>
          </div>
          <input
            type="time"
            value={labTime}
            onChange={(e) => setLabTime(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-4 py-2.5 text-lg font-bold"
          />
          <p className="text-xs font-semibold text-[#9A7B16] dark:text-[#D4AF37]">
            {res.display12} • {res.periodNotePt}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#22C9A4]/40 bg-[#22C9A4]/10 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-[#0F8B6D] dark:text-[#22C9A4]">Digital (rápido)</p>
              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">{res.digitalSpoken}</p>
              <PrimaryButton size="sm" onClick={() => void playAudio(res.digitalSpoken, 'lab-t-dig')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir
              </PrimaryButton>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-[#9A7B16] dark:text-[#D4AF37]">Natural (past/to)</p>
              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">{res.naturalSpoken}</p>
              <SecondaryButton size="sm" onClick={() => void playAudio(res.naturalSpoken, 'lab-t-nat')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir
              </SecondaryButton>
            </div>
          </div>
        </ContentCard>
      );
    }

    if (blockId === 'dates') {
      const [yStr, moStr, dStr] = labDate.split('-');
      const res = dateToEnglish(Number(dStr || 1), Number(moStr || 1), Number(yStr || 2026));
      return (
        <ContentCard variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              Laboratório de Datas & Anos
            </h3>
            <SecondaryButton
              size="sm"
              onClick={() => setLabDate(pickRandom(['1985-10-21', '2008-01-01', '2026-07-04', '2026-12-25', '1999-03-03']))}
            >
              <Shuffle className="h-3.5 w-3.5" /> Sortear
            </SecondaryButton>
          </div>
          <input
            type="date"
            value={labDate}
            onChange={(e) => setLabDate(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-4 py-2.5 text-sm font-bold"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#22C9A4]/40 bg-[#22C9A4]/10 p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-[#0F8B6D] dark:text-[#22C9A4]">
                🇺🇸 EUA ({res.displayUs})
              </p>
              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">{res.usSpoken}</p>
              <PrimaryButton size="sm" onClick={() => void playAudio(res.usSpoken, 'lab-d-us')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir
              </PrimaryButton>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] p-3.5 space-y-2">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                🇬🇧 UK ({res.displayUk})
              </p>
              <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">{res.ukSpoken}</p>
              <SecondaryButton size="sm" onClick={() => void playAudio(res.ukSpoken, 'lab-d-uk')}>
                <Volume2 className="h-3.5 w-3.5" /> Ouvir
              </SecondaryButton>
            </div>
          </div>
        </ContentCard>
      );
    }

    if (blockId === 'spelling') {
      const items = spellTextToEnglish(labSpell);
      const audioPhrase = items.map((i) => i.spoken).join(', ');
      return (
        <ContentCard variant="default" padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              Soletrador de Nome, E-mail & Telefone
            </h3>
            <SecondaryButton
              size="sm"
              onClick={() => setLabSpell(pickRandom(['valter@gmail.com', 'jvx_speak-br', '+55-11-905']))}
            >
              <Shuffle className="h-3.5 w-3.5" /> Sortear
            </SecondaryButton>
          </div>
          <input
            type="text"
            value={labSpell}
            onChange={(e) => setLabSpell(e.target.value)}
            placeholder="Digite seu nome, e-mail ou telefone..."
            className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-slate-50 dark:bg-[#06152B] px-3.5 py-2.5 text-sm font-bold"
          />
          <div className="flex flex-wrap gap-1.5">
            {items.map((item, idx) => (
              <div
                key={`${item.char}-${idx}`}
                className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] px-2.5 py-1.5 text-center min-w-[46px]"
              >
                <span className="block text-sm font-extrabold text-[#D4AF37]">{item.char}</span>
                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-300">
                  {item.phoneticPt}
                </span>
              </div>
            ))}
          </div>
          <PrimaryButton size="sm" onClick={() => void playAudio(audioPhrase, 'lab-spell')}>
            <Volume2 className="h-4 w-4" /> Ouvir soletrado
          </PrimaryButton>
        </ContentCard>
      );
    }

    // realworld
    const fVal = Number(labTempF);
    const cApprox = Number.isFinite(fVal) ? Math.round(((fVal - 32) * 5) / 9) : 25;
    const roomSpoken = `Room ${labRoom
      .trim()
      .split('')
      .map((d) => (d === '0' ? 'oh' : numberToEnglish(Number(d))))
      .join(' ')}`;
    return (
      <ContentCard variant="default" padding="md" className="space-y-4">
        <h3 className="text-sm font-bold text-[#0B1F3B] dark:text-white">
          Laboratório da Vida Real (°F → °C e Quartos/Códigos)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3.5 space-y-2">
            <p className="text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37]">Temperatura (°F → °C)</p>
            <input
              type="number"
              value={labTempF}
              onChange={(e) => setLabTempF(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#06152B] px-3 py-2 text-sm font-bold"
            />
            <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
              {labTempF}°F ≈ {cApprox}°C
            </p>
            <SecondaryButton
              size="sm"
              onClick={() => void playAudio(`${labTempF} degrees Fahrenheit`, 'lab-temp')}
            >
              <Volume2 className="h-3.5 w-3.5" /> Ouvir
            </SecondaryButton>
          </div>
          <div className="rounded-xl border border-[#22C9A4]/40 bg-[#22C9A4]/10 p-3.5 space-y-2">
            <p className="text-xs font-bold text-[#0F8B6D] dark:text-[#22C9A4]">Quarto / Código</p>
            <input
              type="text"
              value={labRoom}
              onChange={(e) => setLabRoom(e.target.value.replace(/[^0-9A-Za-z]/g, '').slice(0, 6))}
              className="w-full rounded-lg border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#06152B] px-3 py-2 text-sm font-bold"
            />
            <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">{roomSpoken}</p>
            <SecondaryButton size="sm" onClick={() => void playAudio(roomSpoken, 'lab-room')}>
              <Volume2 className="h-3.5 w-3.5" /> Ouvir
            </SecondaryButton>
          </div>
        </div>
      </ContentCard>
    );
  };

  if (mixActive) {
    return (
      <PageContainer className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBackToHub}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar aos Fundamentos
          </button>
          <SpeechSpeedControl compact />
        </div>
        <PageHeader
          eyebrow="Treino de Reflexo"
          title="⚡ Desafio Geral (10 Rodadas)"
          subtitle="Misture números, preços, horas, datas e soletração para responder sem traduzir."
        />
        {renderDrillArea('mix')}
      </PageContainer>
    );
  }

  if (activeBlock) {
    const isDone = doneIds.includes(activeBlock.id);
    return (
      <PageContainer className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBackToHub}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar aos Fundamentos
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <SpeechSpeedControl compact />
            <button
              type="button"
              onClick={() => toggleDone(activeBlock.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                isDone
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-600 dark:text-slate-300 hover:border-[#D4AF37]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isDone ? 'Dominado ✓' : 'Marcar dominado'}
            </button>
          </div>
        </div>

        <PageHeader
          eyebrow={`Bloco ${activeBlock.order} de 6 · ${activeBlock.badge}`}
          title={activeBlock.title}
          subtitle={activeBlock.subtitle}
        />

        {/* Tabs */}
        <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#0B1F3B] p-1 gap-1">
          {[
            { id: 'guide', label: '① Guia & Armadilhas BR', icon: AlertTriangle },
            { id: 'lab', label: '② Laboratório', icon: FlaskConical },
            { id: 'drill', label: '③ Treino de Reflexo', icon: Zap },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopMic();
                  setTab(item.id as 'guide' | 'lab' | 'drill');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#0B1F3B]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'guide' && (
          <div className="space-y-4">
            <ContentCard variant="highlight" padding="md">
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {activeBlock.summaryPt}
              </p>
            </ContentCard>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {activeBlock.keyRules.map((rule) => (
                <ContentCard key={rule.title} padding="md" className="space-y-2 flex flex-col justify-between">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-[#9A7B16] dark:text-[#D4AF37]">
                      {rule.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rule.detailPt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playAudio(rule.exampleEn, `rule-${rule.title}`)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22C9A4] hover:underline cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> {rule.exampleEn}
                  </button>
                </ContentCard>
              ))}
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-500">
                Armadilhas comuns de brasileiros
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeBlock.brTraps.map((trap) => (
                  <ContentCard key={trap.wrong} padding="md" className="space-y-2">
                    <p className="text-xs text-rose-500 line-through">✗ {trap.wrong}</p>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      ✓ {trap.right}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">{trap.whyPt}</p>
                    <SecondaryButton
                      size="sm"
                      onClick={() => void playAudio(trap.audioEn, `trap-${trap.wrong}`)}
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Ouvir contraste
                    </SecondaryButton>
                  </ContentCard>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                Exemplos práticos (clique para ouvir)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeBlock.examples.map((ex) => (
                  <button
                    key={ex.display}
                    type="button"
                    onClick={() => void playAudio(ex.spokenEn, `ex-${ex.display}`)}
                    className={`rounded-xl border p-3.5 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      playingKey === `ex-${ex.display}`
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                        : 'border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#0B1F3B] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0B1F3B] dark:text-white">
                        {ex.display}
                      </p>
                      <p className="text-xs font-semibold text-[#22C9A4] truncate">{ex.spokenEn}</p>
                      <p className="text-[11px] text-slate-400">{ex.pt}</p>
                    </div>
                    <Volume2 className="h-4 w-4 text-[#D4AF37] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'lab' && renderLab(activeBlock.id)}
        {tab === 'drill' && renderDrillArea(activeBlock.id)}
      </PageContainer>
    );
  }

  const donePct = Math.round((doneIds.length / ESSENTIAL_BLOCKS.length) * 100);

  return (
    <PageContainer className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          eyebrow="Treino de Reflexo · Vida Real"
          title="Fundamentos Práticos"
          subtitle="Números, dinheiro, horas (AM/PM), datas, soletração e códigos — do jeito que nativos realmente falam."
        />
        <SpeechSpeedControl compact />
      </div>

      {/* Progresso */}
      <ContentCard padding="md" className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[#0B1F3B] dark:text-white">
            Progresso nos Fundamentos: {doneIds.length} de {ESSENTIAL_BLOCKS.length} blocos
          </span>
          <span className="text-[#22C9A4]">{donePct}%</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#06152B] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-[#22C9A4] transition-all"
            style={{ width: `${donePct}%` }}
          />
        </div>
      </ContentCard>

      {/* Desafio Mix Geral */}
      <div className="rounded-2xl border border-[#D4AF37]/60 bg-gradient-to-r from-[#0B1F3B] to-[#122D54] p-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-lg">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
            <Zap className="h-3.5 w-3.5" /> Treino Rápido (3 min)
          </span>
          <h2 className="text-lg font-bold">⚡ Desafio Reflexo (10 Rodadas — Mix Geral)</h2>
          <p className="text-xs text-slate-300">
            Mistura 13 vs 30, preços, AM/PM, datas EUA e soletração para destravar seu ouvido.
          </p>
        </div>
        <PrimaryButton size="lg" onClick={openMixChallenge} className="shrink-0">
          Iniciar Desafio <ArrowRight className="h-4 w-4" />
        </PrimaryButton>
      </div>

      {/* 6 Blocos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ESSENTIAL_BLOCKS.map((block) => {
          const Icon = getBlockIcon(block.id);
          const isDone = doneIds.includes(block.id);
          return (
            <button
              key={block.id}
              type="button"
              onClick={() => openBlock(block.id)}
              className={`group rounded-2xl border p-5 text-left flex flex-col justify-between gap-3 transition cursor-pointer ${
                isDone
                  ? 'border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500'
                  : 'border-slate-200 dark:border-[#1F4E79]/50 bg-white dark:bg-[#0B1F3B] hover:border-[#D4AF37]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  {isDone ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Dominado
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">
                      {block.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#0B1F3B] dark:text-white group-hover:text-[#D4AF37] transition">
                  {block.order}. {block.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-300 leading-snug">
                  {block.subtitle}
                </p>
                <p className="text-[11px] font-mono text-[#22C9A4] bg-[#22C9A4]/10 rounded-lg px-2 py-1 inline-block">
                  {block.trapPreview}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9A7B16] dark:text-[#D4AF37] group-hover:translate-x-0.5 transition">
                Estudar e Treinar <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </PageContainer>
  );
}
