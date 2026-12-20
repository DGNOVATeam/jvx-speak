import { useEffect, useState } from 'react';
import { Monitor, PlayCircle, Smartphone, X } from 'lucide-react';
import { useI18n, type UiLocale } from '@/lib/i18n';

interface HowItWorksModalProps {
  variant?: 'login' | 'sidebar' | 'header';
}

const MODAL_TEXT: Record<
  UiLocale,
  {
    trigger: string;
    triggerShort: string;
    title: string;
    subtitle: string;
    desktop: string;
    mobile: string;
    close: string;
  }
> = {
  'pt-BR': {
    trigger: 'Como funciona (Vídeo)',
    triggerShort: 'Como funciona',
    title: 'Como funciona o JVX SPEAK',
    subtitle: 'Veja o passo a passo completo: cadastro, diagnóstico, ajuste diário e as 4 etapas da aula.',
    desktop: 'Computador',
    mobile: 'Celular',
    close: 'Fechar',
  },
  es: {
    trigger: 'Cómo funciona (Video)',
    triggerShort: 'Cómo funciona',
    title: 'Cómo funciona JVX SPEAK',
    subtitle: 'Mira el paso a paso completo: registro, diagnóstico, ajuste diario y las 4 etapas de la clase.',
    desktop: 'Computadora',
    mobile: 'Celular',
    close: 'Cerrar',
  },
  en: {
    trigger: 'How it works (Video)',
    triggerShort: 'How it works',
    title: 'How JVX SPEAK works',
    subtitle: 'Watch the full walkthrough: sign-up, placement test, daily routine, and the 4 lesson stages.',
    desktop: 'Desktop',
    mobile: 'Mobile',
    close: 'Close',
  },
};

function getVideoUrl(lang: UiLocale, device: 'desktop' | 'mobile') {
  const code = lang === 'pt-BR' ? 'pt' : lang;
  return `/videos/jvx-speak-guia-${code}-${device}.mp4`;
}

export function HowItWorksModal({ variant = 'login' }: HowItWorksModalProps) {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [videoLang, setVideoLang] = useState<UiLocale>(locale);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    setVideoLang(locale);
  }, [locale]);

  useEffect(() => {
    if (open && typeof window !== 'undefined') {
      setDevice(window.innerWidth < 768 ? 'mobile' : 'desktop');
    }
  }, [open]);

  const copy = MODAL_TEXT[locale];
  const src = getVideoUrl(videoLang, device);

  return (
    <>
      {variant === 'login' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full mt-3 inline-flex items-center justify-center gap-2 rounded-xl border border-[#1F4E79] bg-[#06152B]/80 px-4 py-2.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#1F4E79]/30 transition"
        >
          <PlayCircle className="h-4 w-4 shrink-0" />
          <span>{copy.trigger}</span>
        </button>
      )}

      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#D4AF37] bg-[#D4AF37]/10 hover:bg-[#D4AF37]/20 transition"
        >
          <PlayCircle className="h-4 w-4 shrink-0" />
          <span>{copy.triggerShort}</span>
        </button>
      )}

      {variant === 'header' && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="p-1.5 rounded-lg text-[#D4AF37] hover:bg-[#1F4E79]/20 transition"
          aria-label={copy.trigger}
          title={copy.trigger}
        >
          <PlayCircle className="h-4 w-4" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={copy.title}
        >
          <div className="w-full max-w-4xl rounded-2xl border border-[#1F4E79]/60 bg-[#0B1F3B] text-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#1F4E79]/40">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <PlayCircle className="h-5 w-5 text-[#D4AF37] shrink-0" />
                  {copy.title}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">{copy.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-[#1F4E79]/40 hover:text-white transition"
                aria-label={copy.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Controles: Idioma + Dispositivo */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-[#06152B] border-b border-[#1F4E79]/30">
              <div className="inline-flex rounded-lg border border-[#1F4E79]/60 bg-[#0B1F3B] p-0.5 text-xs font-semibold">
                {(['pt-BR', 'es', 'en'] as UiLocale[]).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setVideoLang(loc)}
                    className={`px-3 py-1 rounded-md transition ${
                      videoLang === loc ? 'bg-[#D4AF37] text-[#0B1F3B]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {loc === 'pt-BR' ? 'Português' : loc === 'es' ? 'Español' : 'English'}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-lg border border-[#1F4E79]/60 bg-[#0B1F3B] p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setDevice('desktop')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md transition ${
                    device === 'desktop' ? 'bg-[#D4AF37] text-[#0B1F3B]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  {copy.desktop}
                </button>
                <button
                  type="button"
                  onClick={() => setDevice('mobile')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md transition ${
                    device === 'mobile' ? 'bg-[#D4AF37] text-[#0B1F3B]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  {copy.mobile}
                </button>
              </div>
            </div>

            {/* Player */}
            <div className="flex-1 overflow-auto bg-black/90 flex items-center justify-center p-3 sm:p-5">
              <video
                key={src}
                src={src}
                controls
                autoPlay
                playsInline
                className={
                  device === 'mobile'
                    ? 'max-h-[62vh] w-auto rounded-2xl border border-[#1F4E79]/60 shadow-2xl'
                    : 'w-full max-h-[62vh] rounded-xl border border-[#1F4E79]/40 shadow-2xl'
                }
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
