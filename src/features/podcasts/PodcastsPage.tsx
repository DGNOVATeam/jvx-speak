import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookmarkPlus,
  Bot,
  CheckCircle2,
  ExternalLink,
  Headphones,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';
import { prefetchAudio, speakEnglish } from '@/lib/speech';
import {
  ContentCard,
  PageContainer,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '@/components/ui';
import {
  findActiveSegmentIndex,
  sanitizeTranscriptSegments,
  type TranscriptSegment,
} from './podcastTranscriptUtils';
import { JVX_DIALOGUE_SERIES, type JvxDialogueSeries } from './jvxDialoguesData';
import { JvxDialoguePlayer } from './JvxDialoguePlayer';

interface PodcastRow {
  id: string;
  slug: string;
  title: string;
  cefr_level: string;
  accent: string;
  category_tag: string;
  description_pt: string;
  rss_url: string;
  website_url: string;
  transcript_url: string;
  cover_url: string;
  avg_duration_min: number;
  order_index: number;
}

interface EpisodeRow {
  id: string;
  podcast_id: string;
  guid: string;
  title: string;
  description: string;
  audio_url: string;
  duration_seconds: number;
  published_at: string | null;
  image_url: string;
  transcript_url: string;
  transcript_text: string | null;
  transcript_segments?: TranscriptSegment[] | null;
  study_guide: StudyGuide | null;
}

interface StudyGuide {
  summary_pt: string;
  warmup_vocab: Array<{ word: string; translation_pt: string; context_en: string }>;
  quiz: Array<{
    question_en: string;
    options: string[];
    correct_index: number;
    explanation_pt: string;
  }>;
  discussion_prompt: string;
}

interface PodcastProgressRow {
  episode_id: string;
  position_seconds: number;
  duration_seconds: number;
  completed: boolean;
  quiz_score: number | null;
  notes: string;
  saved_words: string[];
}

interface WordLookup {
  word: string;
  translation_pt: string;
  ipa?: string;
  part_of_speech?: string;
  example_en?: string;
  example_pt?: string;
  vocabWordId?: string | null;
  source?: string;
}

const LEVELS = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const SPEEDS = [0.75, 0.85, 1.0, 1.15, 1.25] as const;

function normalizeAudioUrl(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/proto\/http\//i, '/proto/https/');
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PodcastsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [levelFilter, setLevelFilter] = useState<(typeof LEVELS)[number]>('ALL');
  const [accentFilter, setAccentFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [selectedPodcast, setSelectedPodcast] = useState<PodcastRow | null>(null);
  const [selectedJvxSeries, setSelectedJvxSeries] = useState<JvxDialogueSeries | null>(null);
  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [episodesError, setEpisodesError] = useState<string | null>(null);

  const [activeEpisode, setActiveEpisode] = useState<EpisodeRow | null>(null);
  const [studyTab, setStudyTab] = useState<'captions' | 'warmup' | 'text' | 'quiz'>('captions');
  const [studyGuide, setStudyGuide] = useState<StudyGuide | null>(null);
  const [transcriptText, setTranscriptText] = useState<string | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [transcriptError, setTranscriptError] = useState<string | null>(null);
  const [transcriptPartial, setTranscriptPartial] = useState(false);
  const [captionMode, setCaptionMode] = useState<'bilingual' | 'en' | 'hidden'>('bilingual');
  const [autoScrollCaptions, setAutoScrollCaptions] = useState(true);
  const [loadingGuide, setLoadingGuide] = useState(false);

  const activeEpisodeIdRef = useRef<string | null>(null);
  const captionsContainerRef = useRef<HTMLDivElement | null>(null);
  const activeSegRef = useRef<HTMLDivElement | null>(null);

  // JVX Turbo Prefetch: aquece áudio das 5 expressões-chave assim que o guia carregar
  useEffect(() => {
    if (!studyGuide?.warmup_vocab?.length) return;
    prefetchAudio(studyGuide.warmup_vocab.map((v) => ({ text: v.word, lang: 'en-US' })));
  }, [studyGuide]);

  // Player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);
  const lastSavedPosRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<number>(1.0);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);

  // Quiz & Notes & Lookup
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [lookup, setLookup] = useState<WordLookup | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const { data: enrollment } = useQuery({
    queryKey: ['podcasts-enrollment', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('enrollments')
        .select('estimated_cefr_level')
        .eq('student_id', user!.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const { data: podcasts = [], isLoading: loadingPodcasts } = useQuery({
    queryKey: ['podcasts-catalog'],
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_curriculum')
        .from('podcasts')
        .select('*')
        .eq('is_active', true)
        .order('order_index', { ascending: true });
      return (data ?? []) as PodcastRow[];
    },
    staleTime: 10 * 60 * 1000,
  });

  const { data: progressRows = [] } = useQuery({
    queryKey: ['podcast-progress', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .schema('core_learning')
        .from('podcast_progress')
        .select('*')
        .eq('student_id', user!.id);
      return (data ?? []) as PodcastProgressRow[];
    },
  });

  const progressMap = useMemo(() => {
    const m = new Map<string, PodcastProgressRow>();
    for (const r of progressRows) m.set(r.episode_id, r);
    return m;
  }, [progressRows]);

  const studentLevel = enrollment?.estimated_cefr_level ?? 'A2';

  const accents = useMemo(() => {
    const set = new Set(podcasts.map((p) => p.accent));
    return ['ALL', ...Array.from(set)];
  }, [podcasts]);

  const filteredPodcasts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return podcasts.filter((p) => {
      if (levelFilter !== 'ALL' && p.cefr_level !== levelFilter) return false;
      if (accentFilter !== 'ALL' && p.accent !== accentFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.description_pt.toLowerCase().includes(q) &&
        !p.category_tag.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [podcasts, levelFilter, accentFilter, search]);

  const recommendedForLevel = useMemo(
    () => podcasts.filter((p) => p.cefr_level === studentLevel),
    [podcasts, studentLevel]
  );

  const loadEpisodes = async (pod: PodcastRow, forceRefresh = false) => {
    setSelectedPodcast(pod);
    setActiveEpisode(null);
    setStudyGuide(null);
    setTranscriptText(null);
    setEpisodes([]);
    setEpisodesError(null);
    setLoadingEpisodes(true);
    try {
      const { data, error } = await supabase.functions.invoke('podcast-feed', {
        body: { podcastId: pod.id, forceRefresh },
      });
      if (error) throw new Error(error.message);
      const list = (data?.episodes ?? []) as EpisodeRow[];
      setEpisodes(list);
      if (list.length > 0) {
        openEpisode(list[0]);
      }
    } catch (e) {
      setEpisodesError(e instanceof Error ? e.message : 'Erro ao carregar feed RSS.');
    } finally {
      setLoadingEpisodes(false);
    }
  };

  const loadTranscript = async (episodeId: string, force = false) => {
    setLoadingTranscript(true);
    setTranscriptError(null);
    try {
      const { data, error } = await supabase.functions.invoke('podcast-transcript', {
        body: { episodeId, force },
      });
      if (activeEpisodeIdRef.current !== episodeId) return;
      if (error || !data) {
        let msg = error?.message || 'Não foi possível gerar a legenda sincronizada.';
        if (error && 'context' in error && error.context instanceof Response) {
          try {
            const json = await error.context.json();
            if (json?.error) msg = json.error;
          } catch {
            // noop
          }
        }
        throw new Error(msg);
      }

      const cleaned = sanitizeTranscriptSegments(data.segments);
      if (cleaned.length === 0) {
        throw new Error('A IA não encontrou falas claras para sincronizar neste episódio.');
      }

      setSegments(cleaned);
      setTranscriptPartial(Boolean(data.partial));
      if (typeof data.transcriptText === 'string' && data.transcriptText.trim()) {
        setTranscriptText(data.transcriptText);
      }
      setEpisodes((prev) =>
        prev.map((x) =>
          x.id === episodeId
            ? {
                ...x,
                transcript_segments: cleaned,
                transcript_text: data.transcriptText ?? x.transcript_text,
              }
            : x
        )
      );
    } catch (err) {
      if (activeEpisodeIdRef.current !== episodeId) return;
      setTranscriptError(err instanceof Error ? err.message : 'Erro ao gerar legenda.');
    } finally {
      if (activeEpisodeIdRef.current === episodeId) {
        setLoadingTranscript(false);
      }
    }
  };

  const openEpisode = (ep: EpisodeRow, shouldScroll = false) => {
    activeEpisodeIdRef.current = ep.id;
    setActiveEpisode(ep);
    setStudyTab('captions');
    setStudyGuide(ep.study_guide ?? null);
    setTranscriptText(ep.transcript_text ?? null);
    const cachedSegs = sanitizeTranscriptSegments(ep.transcript_segments);
    setSegments(cachedSegs);
    setTranscriptError(null);
    setTranscriptPartial(false);
    setLoadingTranscript(false);
    setQuizAnswers({});
    setLookup(null);
    setLoopA(null);
    setLoopB(null);
    setIsPlaying(false);
    setAudioLoading(false);
    setAudioError(null);
    const saved = progressMap.get(ep.id);
    setNotes(saved?.notes ?? '');
    lastSavedPosRef.current = saved?.position_seconds ?? 0;
    setCurrentTime(saved?.position_seconds ?? 0);
    setDuration(ep.duration_seconds || saved?.duration_seconds || 0);
    if (shouldScroll) {
      window.setTimeout(() => {
        playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }

    // Legenda sincronizada estilo Spotify (instantânea se já em cache; gera 1x se não existir)
    if (cachedSegs.length === 0) {
      void loadTranscript(ep.id);
    }

    // Carregar/gerar guia de estudo IA em background se ainda não existir
    if (!ep.study_guide) {
      setLoadingGuide(true);
      supabase.functions
        .invoke('podcast-study-guide', { body: { episodeId: ep.id } })
        .then(({ data }) => {
          if (activeEpisodeIdRef.current !== ep.id) return;
          if (data?.studyGuide) {
            setStudyGuide(data.studyGuide);
            if (data.transcriptText) setTranscriptText(data.transcriptText);
            setEpisodes((prev) =>
              prev.map((x) =>
                x.id === ep.id
                  ? { ...x, study_guide: data.studyGuide, transcript_text: data.transcriptText ?? x.transcript_text }
                  : x
              )
            );
          }
        })
        .finally(() => {
          if (activeEpisodeIdRef.current === ep.id) setLoadingGuide(false);
        });
    }
  };

  const persistProgress = async (
    ep: EpisodeRow,
    posSeconds: number,
    durSeconds: number,
    extra?: Partial<PodcastProgressRow>
  ) => {
    if (!user) return;
    const prev = progressMap.get(ep.id);
    const completed =
      extra?.completed ??
      Boolean(prev?.completed || (durSeconds > 60 && posSeconds >= durSeconds * 0.85));

    const payload = {
      student_id: user.id,
      episode_id: ep.id,
      position_seconds: Math.floor(posSeconds),
      duration_seconds: Math.floor(durSeconds),
      completed,
      quiz_score: extra?.quiz_score ?? prev?.quiz_score ?? null,
      notes: extra?.notes ?? notes ?? prev?.notes ?? '',
      saved_words: extra?.saved_words ?? prev?.saved_words ?? [],
      updated_at: new Date().toISOString(),
    };

    await supabase
      .schema('core_learning')
      .from('podcast_progress')
      .upsert(payload, { onConflict: 'student_id,episode_id' });
    void queryClient.invalidateQueries({ queryKey: ['podcast-progress', user.id] });
  };

  // Aplicar playbackRate sempre que speed mudar
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Enviar heartbeat de estudo a cada 60s enquanto ouve podcast
  useEffect(() => {
    if (!isPlaying || !user) return;
    const timer = window.setInterval(() => {
      void supabase
        .schema('core_learning')
        .rpc('record_study_heartbeat', { p_lesson_id: null, p_seconds: 60 })
        .then(() => undefined, () => undefined);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isPlaying, user]);

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el || !activeEpisode) return;
    const t = el.currentTime;
    setCurrentTime(t);

    // Loop A-B para Shadowing
    if (loopA !== null && loopB !== null && loopB > loopA && t >= loopB) {
      el.currentTime = loopA;
      return;
    }

    if (Math.abs(t - lastSavedPosRef.current) >= 15) {
      lastSavedPosRef.current = t;
      void persistProgress(activeEpisode, t, el.duration || duration);
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      setAudioError(null);
      setAudioLoading(true);
      void el
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioLoading(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAudioLoading(false);
          setAudioError(
            'Seu navegador bloqueou ou não conseguiu reproduzir este áudio. Tente novamente ou abra o áudio direto.'
          );
        });
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const seekRelative = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || duration, el.currentTime + delta));
    setCurrentTime(el.currentTime);
  };

  const handleWordClick = async (rawToken: string, contextText: string) => {
    const clean = rawToken.replace(/[.,!?;:"'()[\]{}—–]/g, '').trim();
    if (!clean || clean.length < 2) return;
    setLookupLoading(true);
    setLookup({ word: clean, translation_pt: 'Traduzindo...' });
    try {
      const { data, error } = await supabase.functions.invoke('ai-vocab-tools', {
        body: { action: 'quick_translate', word: clean, contextSentence: contextText.slice(0, 220) },
      });
      if (error || !data) throw new Error('Falha na tradução.');
      setLookup(data as WordLookup);
    } catch {
      setLookup({ word: clean, translation_pt: 'Não foi possível traduzir agora.' });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSaveWordToSrs = async (wordStr: string) => {
    if (!user || !activeEpisode) return;
    const norm = wordStr.replace(/[.,!?;:"'()[\]{}]/g, '').trim().toLowerCase();
    if (!norm) return;

    const { data: match } = await supabase
      .schema('core_curriculum')
      .from('vocabulary_words')
      .select('id')
      .eq('normalized_word', norm)
      .maybeSingle();

    if (match?.id) {
      await supabase
        .schema('core_learning')
        .from('vocabulary_progress')
        .upsert(
          {
            student_id: user.id,
            word_id: match.id,
            status: 'unknown',
            due_at: new Date().toISOString(),
            interval_days: 0,
            ease_factor: 2.5,
            repetitions: 0,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'student_id,word_id' }
        );
    }

    const prev = progressMap.get(activeEpisode.id);
    const savedList = Array.from(new Set([...(prev?.saved_words ?? []), norm]));
    await persistProgress(activeEpisode, currentTime, duration, { saved_words: savedList });
    setSavedNotice(
      match?.id
        ? `"${wordStr}" adicionada à sua fila de revisão SRS!`
        : `"${wordStr}" salva nas anotações deste episódio!`
    );
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSaveNotes = async () => {
    if (!activeEpisode) return;
    setSavingNotes(true);
    try {
      await persistProgress(activeEpisode, currentTime, duration, { notes });
      setSavedNotice('Anotações salvas!');
      window.setTimeout(() => setSavedNotice(null), 2000);
    } finally {
      setSavingNotes(false);
    }
  };

  const interactiveText = transcriptText || activeEpisode?.description || '';
  const safeAudioUrl = activeEpisode ? normalizeAudioUrl(activeEpisode.audio_url) : '';
  const isCompleted = activeEpisode ? Boolean(progressMap.get(activeEpisode.id)?.completed) : false;
  const activeSegIdx = useMemo(
    () => findActiveSegmentIndex(segments, currentTime),
    [segments, currentTime]
  );

  // Auto-scroll suave somente DENTRO do container de legenda (não move a página inteira)
  useEffect(() => {
    if (!autoScrollCaptions || !isPlaying || activeSegIdx < 0 || studyTab !== 'captions') return;
    const container = captionsContainerRef.current;
    const activeEl = activeSegRef.current;
    if (!container || !activeEl) return;
    const targetTop =
      activeEl.offsetTop - container.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2;
    container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [activeSegIdx, autoScrollCaptions, isPlaying, studyTab]);

  const jumpToSegment = (seg: TranscriptSegment, shouldPlay = true) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = seg.start_sec;
    setCurrentTime(seg.start_sec);
    if (shouldPlay && el.paused) {
      void el.play().then(() => setIsPlaying(true)).catch(() => undefined);
    }
  };

  const loopSegment = (seg: TranscriptSegment) => {
    setLoopA(seg.start_sec);
    setLoopB(seg.end_sec);
    jumpToSegment(seg, true);
    setSavedNotice(`Loop Shadowing ativo (${formatTime(seg.start_sec)} – ${formatTime(seg.end_sec)})`);
    window.setTimeout(() => setSavedNotice(null), 2500);
  };

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        eyebrow="100% Gratuito & RSS Aberto · A1 → C2"
        title="Podcast Studio — Legenda Sincronizada"
        subtitle={`${podcasts.length || 23} podcasts reais por nível CEFR com legenda bilíngue estilo Spotify, auto-scroll, loop por frase e tradução ao toque.`}
        icon={<Headphones className="h-6 w-6 text-[#D4AF37]" />}
      />

      {selectedJvxSeries ? (
        <JvxDialoguePlayer
          series={selectedJvxSeries}
          onBack={() => setSelectedJvxSeries(null)}
        />
      ) : !selectedPodcast ? (
        <div className="space-y-6">
          {/* JVX Originals — Diálogos Reais em Inglês Americano (Zero Propaganda + Legenda Instantânea) */}
          <ContentCard variant="highlight" className="p-4 sm:p-5 space-y-4 border-2 border-[#22C9A4]/50">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#22C9A4]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#22C9A4]">
                  🇺🇸 Inglês Americano • 0% Propagandas • Legenda Instantânea
                </span>
                <h2 className="jvx-heading text-lg sm:text-xl font-bold text-[#0B1F3B] dark:text-white">
                  Diálogos Reais JVX (A1 → B1)
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Conversas curtas prontas para o seu nível, com legenda bilíngue estilo Spotify <strong>dentro do app</strong> (abaixo do player), loop por frase e tradução ao toque.
                </p>
              </div>
              <StatusBadge tone="success" label="18 episódios" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {JVX_DIALOGUE_SERIES.map((series) => {
                const isStudentLevel = series.cefr_level === studentLevel;
                return (
                  <button
                    key={series.id}
                    type="button"
                    onClick={() => setSelectedJvxSeries(series)}
                    className={`text-left rounded-2xl border p-4 transition flex flex-col justify-between gap-3 cursor-pointer ${
                      isStudentLevel
                        ? 'border-2 border-[#D4AF37] bg-[#D4AF37]/10 dark:bg-[#133256] shadow-md'
                        : 'border-[#22C9A4]/40 bg-white dark:bg-[#06152B] hover:border-[#D4AF37]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="rounded bg-[#D4AF37] px-2 py-0.5 text-[10px] font-extrabold text-[#0B1F3B]">
                            {series.cefr_level}
                          </span>
                          <span className="text-[10px] font-bold text-[#22C9A4]">
                            {series.episodes.length} diálogos
                          </span>
                        </span>
                        {isStudentLevel && (
                          <span className="rounded-full bg-[#D4AF37] px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#0B1F3B]">
                            Seu nível
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-[#0B1F3B] dark:text-white leading-snug">
                        {series.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#9A7B16] dark:text-[#D4AF37]">
                        {series.subtitle_pt}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {series.description_pt}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22C9A4]">
                      <Play className="h-3.5 w-3.5 fill-current" /> Ouvir com legenda agora →
                    </span>
                  </button>
                );
              })}
            </div>
          </ContentCard>

          {/* Recomendados RSS para o nível CEFR do aluno */}
          {recommendedForLevel.length > 0 && (
            <ContentCard variant="highlight" className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                    Recomendado pelo seu nível CEFR
                  </span>
                  <h2 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                    Ideal para o seu nível ({studentLevel})
                  </h2>
                </div>
                <StatusBadge tone="success" label="Sem login externo" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recommendedForLevel.map((pod) => (
                  <button
                    key={pod.id}
                    type="button"
                    onClick={() => void loadEpisodes(pod)}
                    className="text-left rounded-2xl border border-[#D4AF37]/40 bg-white dark:bg-[#06152B] p-3 hover:border-[#D4AF37] transition flex flex-col gap-2.5"
                  >
                    <div className="flex items-center gap-3">
                      {pod.cover_url ? (
                        <img
                          src={pod.cover_url}
                          alt={pod.title}
                          className="h-14 w-14 rounded-xl object-cover shrink-0 bg-slate-800"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                          <Headphones className="h-6 w-6 text-[#D4AF37]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-[#D4AF37]">
                          {pod.cefr_level} · {pod.accent}
                        </span>
                        <p className="font-bold text-sm text-[#0B1F3B] dark:text-white leading-tight line-clamp-2">
                          {pod.title}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-300 line-clamp-2">
                      {pod.description_pt}
                    </p>
                  </button>
                ))}
              </div>
            </ContentCard>
          )}

          {/* Filtros */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar podcast por nome, tema ou estilo..."
                className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#0B1F3B] pl-9 pr-3 py-2 text-sm text-[#0B1F3B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevelFilter(lv)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                    levelFilter === lv
                      ? 'bg-[#D4AF37] text-[#0B1F3B]'
                      : 'bg-slate-200 dark:bg-[#0B1F3B] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lv === 'ALL' ? 'Todos' : lv}
                </button>
              ))}
            </div>
            <select
              value={accentFilter}
              onChange={(e) => setAccentFilter(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#0B1F3B] px-3 py-2 text-xs font-semibold text-[#0B1F3B] dark:text-white"
            >
              {accents.map((a) => (
                <option key={a} value={a}>
                  {a === 'ALL' ? 'Todos os sotaques' : a}
                </option>
              ))}
            </select>
          </div>

          {/* Grid completo */}
          {loadingPodcasts ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#D4AF37]" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPodcasts.map((pod) => (
                <ContentCard key={pod.id} className="p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      {pod.cover_url ? (
                        <img
                          src={pod.cover_url}
                          alt={pod.title}
                          className="h-16 w-16 rounded-xl object-cover shrink-0 bg-slate-800"
                        />
                      ) : (
                        <div className="h-16 w-16 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
                          <Headphones className="h-7 w-7 text-[#D4AF37]" />
                        </div>
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#D4AF37] text-[#0B1F3B]">
                            {pod.cefr_level}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#06152B] text-slate-500 dark:text-slate-300">
                            {pod.accent.toLowerCase().includes('amer')
                              ? '🇺🇸 '
                              : pod.accent.toLowerCase().includes('brit')
                                ? '🇬🇧 '
                                : pod.accent.toLowerCase().includes('canad')
                                  ? '🇨🇦 '
                                  : '🌐 '}
                            {pod.accent}
                          </span>
                          <span className="text-[10px] text-slate-400">~{pod.avg_duration_min} min</span>
                        </div>
                        <h3 className="font-bold text-sm text-[#0B1F3B] dark:text-white leading-snug">
                          {pod.title}
                        </h3>
                        <p className="text-[11px] font-semibold text-[#22C9A4]">{pod.category_tag}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {pod.description_pt}
                    </p>
                  </div>
                  <PrimaryButton size="sm" fullWidth onClick={() => void loadEpisodes(pod)}>
                    <Play className="h-3.5 w-3.5" /> Abrir episódios
                  </PrimaryButton>
                </ContentCard>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ESTÚDIO DO PODCAST */
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.pause();
                  setIsPlaying(false);
                  setSelectedPodcast(null);
                  setActiveEpisode(null);
                }}
                className="p-2 rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 hover:bg-slate-200 dark:hover:bg-[#1F4E79]/30"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              {selectedPodcast.cover_url && (
                <img
                  src={selectedPodcast.cover_url}
                  alt={selectedPodcast.title}
                  className="h-12 w-12 rounded-xl object-cover shrink-0"
                />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#D4AF37] text-[#0B1F3B]">
                    {selectedPodcast.cefr_level}
                  </span>
                  <span className="text-xs text-slate-400">{selectedPodcast.accent}</span>
                </div>
                <h2 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                  {selectedPodcast.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SecondaryButton size="sm" onClick={() => void loadEpisodes(selectedPodcast, true)}>
                <RefreshCw className="h-3.5 w-3.5" /> Atualizar RSS
              </SecondaryButton>
              {selectedPodcast.transcript_url && (
                <a
                  href={selectedPodcast.transcript_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-[#1F4E79] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  Site / Transcrição <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {savedNotice && (
            <div className="rounded-xl border border-[#22C9A4]/50 bg-[#22C9A4]/15 px-4 py-2.5 text-xs font-bold text-[#22C9A4] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> {savedNotice}
            </div>
          )}

          {loadingEpisodes ? (
            <ContentCard className="p-10 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-[#D4AF37]" />
              Buscando episódios diretamente do feed RSS oficial...
            </ContentCard>
          ) : episodesError ? (
            <ContentCard className="p-6 text-center space-y-3">
              <p className="text-sm text-rose-400">{episodesError}</p>
              <SecondaryButton size="sm" onClick={() => void loadEpisodes(selectedPodcast, true)}>
                Tentar novamente
              </SecondaryButton>
            </ContentCard>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Lista de episódios (no mobile fica abaixo do player) */}
              <div className="order-2 lg:order-1 lg:col-span-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                  Episódios ({episodes.length})
                </p>
                <div className="space-y-2 max-h-72 lg:max-h-[680px] overflow-y-auto pr-1">
                {episodes.map((ep) => {
                  const prog = progressMap.get(ep.id);
                  const active = activeEpisode?.id === ep.id;
                  const hasSyncedCaptions =
                    Array.isArray(ep.transcript_segments) && ep.transcript_segments.length > 0;
                  const shortDesc = ep.study_guide?.summary_pt || ep.description;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => openEpisode(ep, true)}
                      className={`w-full text-left rounded-xl border p-3 transition space-y-1.5 cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                          : 'border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B] hover:border-[#1F4E79]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>
                          {ep.published_at ? new Date(ep.published_at).toLocaleDateString('pt-BR') : 'Recente'}
                        </span>
                        <span className="flex items-center gap-1.5">
                          {hasSyncedCaptions && (
                            <span className="rounded bg-[#22C9A4]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#22C9A4]">
                              Legenda ✓
                            </span>
                          )}
                          {prog?.completed && <CheckCircle2 className="h-3 w-3 text-[#22C9A4]" />}
                          {ep.duration_seconds > 0 ? formatTime(ep.duration_seconds) : `${selectedPodcast.avg_duration_min}m`}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#0B1F3B] dark:text-white line-clamp-2">
                        {ep.title}
                      </p>
                      {shortDesc && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {shortDesc}
                        </p>
                      )}
                      {prog && prog.position_seconds > 10 && !prog.completed && (
                        <p className="text-[10px] text-[#D4AF37]">Continuar em {formatTime(prog.position_seconds)}</p>
                      )}
                    </button>
                  );
                })}
                </div>
              </div>

              {/* Player + Companheiro IA (no mobile aparece primeiro) */}
              <div ref={playerRef} className="order-1 lg:order-2 lg:col-span-8 space-y-4 scroll-mt-4">
                {activeEpisode && (
                  <>
                    <ContentCard variant="highlight" className="p-4 sm:p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
                            Player Nativo JVX SPEAK
                          </span>
                          <h3 className="jvx-heading text-lg font-bold text-[#0B1F3B] dark:text-white">
                            {activeEpisode.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Áudio direto do feed RSS oficial ({selectedPodcast.accent}). A legenda sincronizada aparece logo abaixo, dentro do app.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void persistProgress(activeEpisode, currentTime, duration, {
                              completed: !isCompleted,
                            })
                          }
                          className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                            isCompleted
                              ? 'border-[#22C9A4]/60 bg-[#22C9A4]/20 text-[#22C9A4] hover:bg-[#22C9A4]/30'
                              : 'border-slate-300 dark:border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] text-slate-600 dark:text-slate-300 hover:border-[#22C9A4] hover:text-[#22C9A4]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isCompleted ? 'Ouvido' : 'Marcar ouvido'}
                        </button>
                      </div>

                      <audio
                        key={activeEpisode.id}
                        ref={audioRef}
                        src={safeAudioUrl}
                        playsInline
                        preload="metadata"
                        onLoadedMetadata={(e) => {
                          const el = e.currentTarget;
                          setDuration(el.duration || activeEpisode.duration_seconds || 0);
                          el.playbackRate = speed;
                          const savedPos = progressMap.get(activeEpisode.id)?.position_seconds ?? 0;
                          if (savedPos > 5 && savedPos < (el.duration || 0) - 10) {
                            el.currentTime = savedPos;
                          }
                        }}
                        onPlaying={() => {
                          setIsPlaying(true);
                          setAudioLoading(false);
                          setAudioError(null);
                        }}
                        onPause={() => setIsPlaying(false)}
                        onWaiting={() => setAudioLoading(true)}
                        onCanPlay={() => setAudioLoading(false)}
                        onError={() => {
                          setIsPlaying(false);
                          setAudioLoading(false);
                          setAudioError(
                            'Não foi possível carregar o áudio diretamente. Tente novamente ou abra o link direto.'
                          );
                        }}
                        onTimeUpdate={handleTimeUpdate}
                        onEnded={() => {
                          setIsPlaying(false);
                          void persistProgress(activeEpisode, duration, duration, { completed: true });
                        }}
                      />

                      {/* Barra de progresso */}
                      <div className="space-y-1">
                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, duration)}
                          value={Math.min(currentTime, Math.max(1, duration))}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (audioRef.current) audioRef.current.currentTime = val;
                            setCurrentTime(val);
                          }}
                          className="w-full accent-[#D4AF37]"
                        />
                        <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                          <span>{formatTime(currentTime)}</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>

                      {/* Controles principais */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <SecondaryButton size="sm" onClick={() => seekRelative(-10)} aria-label="Voltar 10s">
                            <RotateCcw className="h-4 w-4" /> -10s
                          </SecondaryButton>
                          <PrimaryButton onClick={togglePlay}>
                            {audioLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : isPlaying ? (
                              <Pause className="h-4 w-4" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                            {audioLoading ? 'Carregando...' : isPlaying ? 'Pausar' : 'Ouvir episódio'}
                          </PrimaryButton>
                          <SecondaryButton size="sm" onClick={() => seekRelative(10)} aria-label="Avançar 10s">
                            +10s <RotateCw className="h-4 w-4" />
                          </SecondaryButton>
                        </div>

                        <div className="flex items-center gap-1 flex-wrap">
                          {SPEEDS.map((sp) => (
                            <button
                              key={sp}
                              type="button"
                              onClick={() => setSpeed(sp)}
                              className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                speed === sp
                                  ? 'bg-[#D4AF37] text-[#0B1F3B]'
                                  : 'bg-slate-200 dark:bg-[#06152B] text-slate-500 dark:text-slate-300'
                              }`}
                            >
                              {sp}x
                            </button>
                          ))}
                        </div>
                      </div>

                      {audioError && (
                        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-2">
                          <span>{audioError}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setAudioError(null);
                                audioRef.current?.load();
                                togglePlay();
                              }}
                              className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-bold text-rose-200 hover:bg-rose-500/30"
                            >
                              Tentar novamente
                            </button>
                            <a
                              href={safeAudioUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/50 px-2.5 py-1 font-bold text-[#D4AF37] hover:bg-[#D4AF37]/10"
                            >
                              Abrir áudio direto <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      )}

                      {/* Loop A-B para Shadowing */}
                      <div className="pt-2 border-t border-slate-200 dark:border-[#1F4E79]/40 flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-400">
                          <Repeat className="h-3.5 w-3.5 text-[#D4AF37]" /> Shadowing Loop A-B:
                        </span>
                        <button
                          type="button"
                          onClick={() => setLoopA(currentTime)}
                          className={`rounded-lg px-2.5 py-1 font-bold border ${
                            loopA !== null
                              ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                              : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-400'
                          }`}
                        >
                          A: {loopA !== null ? formatTime(loopA) : 'Marcar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoopB(currentTime > (loopA ?? 0) ? currentTime : currentTime + 10)}
                          className={`rounded-lg px-2.5 py-1 font-bold border ${
                            loopB !== null
                              ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                              : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-400'
                          }`}
                        >
                          B: {loopB !== null ? formatTime(loopB) : 'Marcar'}
                        </button>
                        {(loopA !== null || loopB !== null) && (
                          <button
                            type="button"
                            onClick={() => {
                              setLoopA(null);
                              setLoopB(null);
                            }}
                            className="text-rose-400 font-semibold hover:underline"
                          >
                            Limpar loop
                          </button>
                        )}
                      </div>
                    </ContentCard>

                    {/* Painel Legenda Sincronizada + IA */}
                    <ContentCard className="p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-[#1F4E79]/40 pb-2.5">
                        {(
                          [
                            ['captions', 'Legenda Sincronizada'],
                            ['warmup', 'Warm-up'],
                            ['text', 'Anotações'],
                            ['quiz', 'Quiz & Debate IA'],
                          ] as const
                        ).map(([k, label]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setStudyTab(k)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                              studyTab === k
                                ? 'bg-[#D4AF37] text-[#0B1F3B]'
                                : 'text-slate-500 dark:text-slate-300 hover:bg-[#1F4E79]/30'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      {studyTab === 'captions' && (
                        <div className="space-y-3">
                          {/* Controles da Legenda estilo Spotify */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-[#1F4E79]/60 bg-slate-100 dark:bg-[#06152B] p-0.5">
                              {(
                                [
                                  ['bilingual', 'EN + PT'],
                                  ['en', 'Só Inglês'],
                                  ['hidden', 'Ocultar'],
                                ] as const
                              ).map(([mode, label]) => (
                                <button
                                  key={mode}
                                  type="button"
                                  onClick={() => setCaptionMode(mode)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                                    captionMode === mode
                                      ? 'bg-[#D4AF37] text-[#0B1F3B]'
                                      : 'text-slate-500 dark:text-slate-300'
                                  }`}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() => setAutoScrollCaptions((s) => !s)}
                                className={`rounded-lg border px-2.5 py-1 font-semibold transition cursor-pointer ${
                                  autoScrollCaptions
                                    ? 'border-[#22C9A4]/60 bg-[#22C9A4]/15 text-[#22C9A4]'
                                    : 'border-slate-300 dark:border-[#1F4E79]/60 text-slate-400'
                                }`}
                              >
                                {autoScrollCaptions ? 'Auto-rolar: ON' : 'Auto-rolar: OFF'}
                              </button>
                              {!loadingTranscript && (
                                <button
                                  type="button"
                                  onClick={() => void loadTranscript(activeEpisode.id, true)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-[#1F4E79]/60 px-2.5 py-1 font-semibold text-slate-500 dark:text-slate-300 hover:border-[#D4AF37] cursor-pointer"
                                  title="Gerar novamente a legenda"
                                >
                                  <RefreshCw className="h-3 w-3" /> Reprocessar
                                </button>
                              )}
                            </div>
                          </div>

                          {loadingTranscript ? (
                            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-5 text-center space-y-2">
                              <Loader2 className="h-6 w-6 animate-spin text-[#D4AF37] mx-auto" />
                              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                                Sincronizando legenda estilo Spotify...
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300">
                                Você já pode tocar o episódio acima enquanto a IA gera o texto com tempo exato. Depois fica salvo permanentemente!
                              </p>
                            </div>
                          ) : transcriptError ? (
                            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center space-y-2.5">
                              <p className="text-xs text-rose-400">{transcriptError}</p>
                              <SecondaryButton
                                size="sm"
                                onClick={() => void loadTranscript(activeEpisode.id, true)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Tentar gerar legenda novamente
                              </SecondaryButton>
                            </div>
                          ) : captionMode === 'hidden' ? (
                            <div className="rounded-2xl border border-slate-200 dark:border-[#1F4E79]/50 bg-slate-50 dark:bg-[#06152B] p-6 text-center space-y-2">
                              <Headphones className="h-6 w-6 text-[#D4AF37] mx-auto" />
                              <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                                Modo Desafio (Ouvido Puro)
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Tente entender sem ler. Quando quiser conferir, toque em <strong>EN + PT</strong> ou <strong>Só Inglês</strong> acima.
                              </p>
                            </div>
                          ) : (
                            <>
                              {transcriptPartial && (
                                <p className="text-[11px] text-amber-500 font-medium">
                                  Episódio longo: legenda sincronizada para os primeiros minutos do áudio.
                                </p>
                              )}
                              <div
                                ref={captionsContainerRef}
                                className="space-y-2 max-h-[380px] sm:max-h-[430px] overflow-y-auto pr-1 scroll-smooth"
                              >
                                {segments.map((seg, segIdx) => {
                                  const isActive = segIdx === activeSegIdx;
                                  const isLooping = loopA === seg.start_sec && loopB === seg.end_sec;
                                  return (
                                    <div
                                      key={`${seg.start_sec}-${segIdx}`}
                                      ref={isActive ? activeSegRef : null}
                                      onClick={() => jumpToSegment(seg, true)}
                                      className={`rounded-xl border p-3 transition cursor-pointer space-y-1 ${
                                        isActive
                                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 dark:bg-[#173963] shadow-sm'
                                          : 'border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B]/85 hover:border-[#D4AF37]/50'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 text-[10px]">
                                        <span className="flex items-center gap-2 font-mono font-bold text-[#9A7B16] dark:text-[#D4AF37]">
                                          <span>{formatTime(seg.start_sec)}</span>
                                          {seg.speaker && (
                                            <span className="font-sans uppercase tracking-wider text-slate-400">
                                              {seg.speaker}
                                            </span>
                                          )}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            loopSegment(seg);
                                          }}
                                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold transition cursor-pointer ${
                                            isLooping
                                              ? 'bg-[#22C9A4] text-[#0B1F3B]'
                                              : 'bg-white/60 dark:bg-[#0B1F3B] text-slate-500 dark:text-slate-300 hover:text-[#22C9A4]'
                                          }`}
                                          title="Repetir esta frase em loop (Shadowing)"
                                        >
                                          <Repeat className="h-3 w-3" /> Loop
                                        </button>
                                      </div>

                                      <p
                                        className={`leading-relaxed ${
                                          isActive
                                            ? 'text-sm sm:text-[15px] font-bold text-[#0B1F3B] dark:text-white'
                                            : 'text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200'
                                        }`}
                                      >
                                        {seg.text_en.split(/\s+/).map((tok, ti) => (
                                          <button
                                            key={`${segIdx}-${ti}-${tok}`}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              void handleWordClick(tok, seg.text_en);
                                            }}
                                            className="mr-1 inline hover:bg-[#D4AF37]/30 hover:text-[#D4AF37] rounded px-0.5 transition text-left"
                                          >
                                            {tok}
                                          </button>
                                        ))}
                                      </p>

                                      {captionMode === 'bilingual' && seg.text_pt && (
                                        <p className="text-xs text-slate-500 dark:text-slate-300 leading-snug">
                                          {seg.text_pt}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}

                          {lookup && (
                            <div className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-3.5 flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-[#D4AF37]">{lookup.word}</span>
                                  {lookup.ipa && <span className="text-[11px] font-mono text-slate-400">{lookup.ipa}</span>}
                                  {lookupLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />}
                                </div>
                                <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                                  {lookup.translation_pt}
                                </p>
                                {lookup.example_en && (
                                  <p className="text-xs text-slate-400">{lookup.example_en}</p>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => void speakEnglish(lookup.word)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] cursor-pointer"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" /> Ouvir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveWordToSrs(lookup.word)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#22C9A4] cursor-pointer"
                                  >
                                    <BookmarkPlus className="h-3.5 w-3.5" /> + Salvar nas 2.000
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setLookup(null)}
                                className="text-slate-400 hover:text-white cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {loadingGuide && (
                        <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                          <Loader2 className="h-4 w-4 animate-spin" /> Preparando guia de estudo IA do episódio...
                        </div>
                      )}

                      {studyTab === 'warmup' && (
                        <div className="space-y-4">
                          {studyGuide?.summary_pt ? (
                            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                              {studyGuide.summary_pt}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-400">
                              {activeEpisode.description || 'Resumo sendo preparado pela IA...'}
                            </p>
                          )}

                          {studyGuide?.warmup_vocab && studyGuide.warmup_vocab.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-xs font-bold uppercase tracking-wider text-[#22C9A4]">
                                5 Expressões-chave antes de ouvir
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {studyGuide.warmup_vocab.map((v) => (
                                  <div
                                    key={v.word}
                                    className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-3 space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-sm text-[#0B1F3B] dark:text-white">
                                        {v.word}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => void speakEnglish(v.word)}
                                          className="p-1 text-[#D4AF37] hover:bg-[#D4AF37]/15 rounded"
                                          aria-label={`Ouvir ${v.word}`}
                                        >
                                          <Volume2 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => void handleSaveWordToSrs(v.word)}
                                          className="p-1 text-[#22C9A4] hover:bg-[#22C9A4]/15 rounded"
                                          title="Salvar no Vocabulário SRS"
                                        >
                                          <BookmarkPlus className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                    <p className="text-xs font-semibold text-[#D4AF37]">{v.translation_pt}</p>
                                    <p className="text-[11px] text-slate-400">{v.context_en}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {studyTab === 'text' && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-[#D4AF37]">
                              {transcriptText
                                ? 'Transcrição do episódio — clique em qualquer palavra para traduzir:'
                                : 'Descrição do episódio — clique em qualquer palavra para traduzir instantaneamente:'}
                            </p>
                            <div className="rounded-xl border border-slate-200 dark:border-[#1F4E79]/40 bg-slate-50 dark:bg-[#06152B] p-4 text-sm leading-7 max-h-60 overflow-y-auto">
                              {interactiveText ? (
                                interactiveText.split(/\s+/).map((tok, i) => (
                                  <button
                                    key={`${tok}-${i}`}
                                    type="button"
                                    onClick={() => void handleWordClick(tok, interactiveText)}
                                    className="mr-1.5 inline hover:bg-[#D4AF37]/25 hover:text-[#D4AF37] rounded px-0.5 transition text-[#0B1F3B] dark:text-slate-200"
                                  >
                                    {tok}
                                  </button>
                                ))
                              ) : (
                                <span className="text-slate-400 text-xs">Sem texto disponível para este episódio.</span>
                              )}
                            </div>
                          </div>

                          {lookup && (
                            <div className="rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 p-3.5 flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-sm text-[#D4AF37]">{lookup.word}</span>
                                  {lookup.ipa && <span className="text-[11px] font-mono text-slate-400">{lookup.ipa}</span>}
                                  {lookupLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4AF37]" />}
                                </div>
                                <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white">
                                  {lookup.translation_pt}
                                </p>
                                {lookup.example_en && (
                                  <p className="text-xs text-slate-400">{lookup.example_en}</p>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => void speakEnglish(lookup.word)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37]"
                                  >
                                    <Volume2 className="h-3.5 w-3.5" /> Ouvir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleSaveWordToSrs(lookup.word)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#22C9A4]"
                                  >
                                    <BookmarkPlus className="h-3.5 w-3.5" /> + Salvar no SRS
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setLookup(null)}
                                className="text-slate-400 hover:text-white"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          )}

                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-slate-400">Suas anotações deste episódio</p>
                            <textarea
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              rows={3}
                              placeholder="Anote expressões novas, frases que curtiu ou dúvidas..."
                              className="w-full rounded-xl border border-slate-300 dark:border-[#1F4E79]/60 bg-white dark:bg-[#06152B] px-3 py-2 text-sm text-[#0B1F3B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                            />
                            <SecondaryButton size="sm" onClick={() => void handleSaveNotes()} disabled={savingNotes}>
                              {savingNotes ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />}
                              Salvar anotações
                            </SecondaryButton>
                          </div>
                        </div>
                      )}

                      {studyTab === 'quiz' && (
                        <div className="space-y-5">
                          {(studyGuide?.quiz ?? []).map((q, qi) => {
                            const picked = quizAnswers[qi];
                            const answered = picked !== undefined;
                            return (
                              <div key={qi} className="space-y-2">
                                <p className="text-sm font-bold text-[#0B1F3B] dark:text-white">
                                  {qi + 1}. {q.question_en}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {q.options.map((opt, oi) => {
                                    const isCorrect = oi === q.correct_index;
                                    const isPicked = picked === oi;
                                    return (
                                      <button
                                        key={oi}
                                        type="button"
                                        onClick={() => {
                                          const next = { ...quizAnswers, [qi]: oi };
                                          setQuizAnswers(next);
                                          if (Object.keys(next).length === (studyGuide?.quiz.length ?? 0)) {
                                            const hits = (studyGuide?.quiz ?? []).filter(
                                              (qq, idx) => next[idx] === qq.correct_index
                                            ).length;
                                            const pct = Math.round(
                                              (hits / Math.max(1, studyGuide?.quiz.length ?? 1)) * 100
                                            );
                                            void persistProgress(activeEpisode, currentTime, duration, {
                                              quiz_score: pct,
                                            });
                                          }
                                        }}
                                        className={`rounded-xl border px-3 py-2 text-xs font-semibold text-left transition ${
                                          answered
                                            ? isCorrect
                                              ? 'border-[#22C9A4] bg-[#22C9A4]/15 text-[#22C9A4]'
                                              : isPicked
                                                ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                                                : 'border-slate-200 dark:border-[#1F4E79]/40 opacity-60'
                                            : 'border-slate-300 dark:border-[#1F4E79]/60 hover:border-[#D4AF37] text-[#0B1F3B] dark:text-white'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                                {answered && (
                                  <p className="text-xs text-slate-400">{q.explanation_pt}</p>
                                )}
                              </div>
                            );
                          })}

                          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
                              <MessageSquare className="h-4 w-4" /> Prática de Speaking Pós-Podcast
                            </div>
                            <p className="text-sm text-[#0B1F3B] dark:text-slate-100">
                              {studyGuide?.discussion_prompt ||
                                `What did you think about "${activeEpisode.title}"?`}
                            </p>
                            <PrimaryButton
                              onClick={() => {
                                const topic = `Podcast Discussion: ${selectedPodcast.title} — ${activeEpisode.title}`;
                                navigate(`/tutor?topic=${encodeURIComponent(topic)}`);
                              }}
                            >
                              <Bot className="h-4 w-4" />
                              Debater este episódio com o Tutor IA →
                            </PrimaryButton>
                          </div>
                        </div>
                      )}
                    </ContentCard>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
