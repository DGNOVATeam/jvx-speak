import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useMatch } from 'react-router-dom';
import {
  BookOpen,
  BookOpenCheck,
  Bot,
  Calculator,
  Calendar,
  ChevronRight,
  Gem,
  Headphones,
  Home,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { InstallAppPrompt } from '@/components/pwa/InstallAppPrompt';
import { HowItWorksModal } from '@/components/ui/HowItWorksModal';
import { LocaleSelector, useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { StudentSupportWidget } from '@/components/support/StudentSupportWidget';

const STUDY_NAV_ITEMS = [
  { to: '/', labelKey: 'nav_home', iconName: 'home' },
  { to: '/courses', labelKey: 'nav_courses', iconName: 'courses' },
];

const TRACKING_NAV_ITEMS = [
  { to: '/skills', labelKey: 'nav_skills', iconName: 'progress' },
  { to: '/schedule', labelKey: 'nav_schedule', iconName: 'calendar' },
  { to: '/settings', labelKey: 'nav_settings', iconName: 'settings' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const [dark, setDark] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lessonMatch = useMatch('/lessons/:lessonId');
  const activeLessonId = lessonMatch?.params?.lessonId ?? null;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const sendHeartbeat = async (seconds: number) => {
      if (cancelled || document.visibilityState !== 'visible') return;
      await supabase
        .schema('core_learning')
        .rpc('record_study_heartbeat', {
          p_lesson_id: activeLessonId,
          p_seconds: seconds,
        })
        .then(() => undefined, () => undefined);
    };

    void sendHeartbeat(15);
    const interval = window.setInterval(() => {
      void sendHeartbeat(60);
    }, 60_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [user, activeLessonId]);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex bg-[#F4F6FA] dark:bg-[#06152B] text-[#0B1F3B] dark:text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-200 dark:border-[#1F4E79]/40 bg-white dark:bg-[#0B1F3B]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F4E79]/40">
          <img
            src={
              dark
                ? '/JVX_SPEAK_Brand_Kit/logos/horizontal-dark.svg'
                : '/JVX_SPEAK_Brand_Kit/logos/horizontal-light.svg'
            }
            alt="JVX SPEAK"
            className="h-10 w-auto"
          />
        </div>

        <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          <div className="space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Estudo Diário
            </p>
            {STUDY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                      : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <img
                      src={`/JVX_SPEAK_Brand_Kit/icons/${item.iconName}-${
                        isActive ? 'navy' : dark ? 'gold' : 'navy'
                      }.svg`}
                      alt=""
                      className="h-4 w-4 shrink-0"
                    />
                    <span>{t(item.labelKey)}</span>
                  </>
                )}
              </NavLink>
            ))}

            <NavLink
              to="/vocabulary"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <BookOpenCheck className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B1F3B]' : 'text-[#22C9A4]'}`} />
                  <span>{t('nav_vocabulary')}</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/podcasts"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Headphones className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B1F3B]' : 'text-[#D4AF37]'}`} />
                  <span>{t('nav_podcasts')}</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/grammar"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Lightbulb className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B1F3B]' : 'text-amber-400'}`} />
                  <span>Gramática & Regras</span>
                </>
              )}
            </NavLink>

            <NavLink
              to="/essentials"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Calculator className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0B1F3B]' : 'text-sky-400'}`} />
                  <span>Fundamentos (Números & Horas)</span>
                </>
              )}
            </NavLink>
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-[#1F4E79]/40">
            <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Acompanhamento
            </p>
            {TRACKING_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                      : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <img
                      src={`/JVX_SPEAK_Brand_Kit/icons/${item.iconName}-${
                        isActive ? 'navy' : dark ? 'gold' : 'navy'
                      }.svg`}
                      alt=""
                      className="h-4 w-4 shrink-0"
                    />
                    <span>{t(item.labelKey)}</span>
                  </>
                )}
              </NavLink>
            ))}

            <NavLink
              to="/goals"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              <Target className="h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>Metas</span>
            </NavLink>

            <NavLink
              to="/achievements"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                    : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                }`
              }
            >
              <Gem className="h-4 w-4 shrink-0 text-[#D4AF37]" />
              <span>Conquistas</span>
            </NavLink>

            {profile?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#0B1F3B] shadow-sm'
                      : 'text-[#D4AF37] hover:bg-[#F4F6FA] dark:hover:bg-[#1F4E79]/40'
                  }`
                }
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span>{t('nav_admin')}</span>
              </NavLink>
            )}
          </div>

          {/* Card Tutor IA na Sidebar */}
          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-[#1F4E79]/40">
            <div className="rounded-2xl border border-[#1F4E79]/50 bg-[#06152B] p-3.5 text-white space-y-3 shadow-inner">
              <div className="flex items-center gap-3">
                <img
                  src="/media/tutors/ai-robot-tutor.png"
                  alt="Tutor IA"
                  className="h-14 w-14 rounded-xl object-cover shrink-0 border border-[#1F4E79]/60"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight">Tutor IA</p>
                  <p className="text-[11px] text-slate-300 leading-snug mt-1">
                    Pratique conversação em tempo real com IA.
                  </p>
                </div>
              </div>
              <NavLink
                to="/tutor"
                className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C158] px-3 py-2 text-xs font-bold text-[#0B1F3B] hover:brightness-105 transition shadow"
              >
                <span>Conversar agora</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </NavLink>
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-[#1F4E79]/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <LocaleSelector compact />
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1F4E79]/50 text-[#D4AF37]"
              title="Alternar tema"
              aria-label="Alternar tema claro e escuro"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <HowItWorksModal variant="sidebar" />
          <InstallAppPrompt variant="sidebar" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-300 truncate">
              {profile?.full_name || t('student_default')}
            </span>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40"
          >
            <LogOut className="h-4 w-4" />
            {t('nav_signout')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 w-full flex flex-col pb-20 md:pb-0">
        <header className="md:hidden sticky top-0 z-40 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-200 dark:border-[#1F4E79]/40 bg-white/95 dark:bg-[#0B1F3B]/95 backdrop-blur min-w-0">
          <img
            src={
              dark
                ? '/JVX_SPEAK_Brand_Kit/logos/horizontal-dark.svg'
                : '/JVX_SPEAK_Brand_Kit/logos/horizontal-light.svg'
            }
            alt="JVX SPEAK"
            className="h-7 w-auto"
          />
          <div className="flex items-center gap-1.5">
            <LocaleSelector compact />
            <HowItWorksModal variant="header" />
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="p-1.5 rounded-lg text-[#D4AF37]"
              aria-label="Alternar tema claro e escuro"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#1F4E79]/50 text-[#0B1F3B] dark:text-slate-100"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Secondary Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#0B1F3B] border-l border-slate-200 dark:border-[#1F4E79]/40 p-4 flex flex-col gap-4 overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F4E79]/40 pb-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                    Mais opções
                  </p>
                  <p className="text-sm font-semibold text-[#0B1F3B] dark:text-white truncate">
                    {profile?.full_name || t('student_default')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40"
                  aria-label="Fechar menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1 flex-1">
                <NavLink
                  to="/grammar"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <Lightbulb className="h-4 w-4 text-amber-400" />
                  <span>Gramática & Regras</span>
                </NavLink>
                <NavLink
                  to="/essentials"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <Calculator className="h-4 w-4 text-sky-400" />
                  <span>Fundamentos (Números & Horas)</span>
                </NavLink>
                <NavLink
                  to="/skills"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <TrendingUp className="h-4 w-4 text-[#D4AF37]" />
                  <span>{t('nav_skills')}</span>
                </NavLink>
                <NavLink
                  to="/schedule"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <Calendar className="h-4 w-4 text-[#D4AF37]" />
                  <span>{t('nav_schedule')}</span>
                </NavLink>
                <NavLink
                  to="/goals"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <Target className="h-4 w-4 text-[#D4AF37]" />
                  <span>Metas & Desafios</span>
                </NavLink>
                <NavLink
                  to="/achievements"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <Gem className="h-4 w-4 text-[#D4AF37]" />
                  <span>Conquistas</span>
                </NavLink>
                <NavLink
                  to="/settings"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#D4AF37] text-[#0B1F3B]'
                        : 'text-[#0B1F3B]/80 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                    }`
                  }
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#D4AF37]" />
                  <span>{t('nav_settings')}</span>
                </NavLink>
                {profile?.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-[#D4AF37] text-[#0B1F3B]'
                          : 'text-[#D4AF37] hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40'
                      }`
                    }
                  >
                    <Shield className="h-4 w-4" />
                    <span>{t('nav_admin')}</span>
                  </NavLink>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-[#1F4E79]/40 space-y-2.5">
                <InstallAppPrompt variant="sidebar" />
                <button
                  type="button"
                  onClick={signOut}
                  className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1F4E79]/40"
                >
                  <LogOut className="h-4 w-4" />
                  {t('nav_signout')}
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Nav — 5 tabs limpas */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t border-slate-200 dark:border-[#1F4E79]/40 bg-white/95 dark:bg-[#0B1F3B]/95 backdrop-blur grid grid-cols-5 py-2 z-40">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-semibold ${
              isActive ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-slate-300'
            }`
          }
        >
          <Home className="h-4 w-4" />
          <span>Início</span>
        </NavLink>
        <NavLink
          to="/courses"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-semibold ${
              isActive ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-slate-300'
            }`
          }
        >
          <BookOpen className="h-4 w-4" />
          <span>Aulas</span>
        </NavLink>
        <NavLink
          to="/vocabulary"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-semibold ${
              isActive ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-slate-300'
            }`
          }
        >
          <BookOpenCheck className="h-4 w-4" />
          <span>Palavras</span>
        </NavLink>
        <NavLink
          to="/podcasts"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-semibold ${
              isActive ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-slate-300'
            }`
          }
        >
          <Headphones className="h-4 w-4" />
          <span>Podcasts</span>
        </NavLink>
        <NavLink
          to="/tutor"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 text-[10px] font-semibold ${
              isActive ? 'text-[#D4AF37]' : 'text-[#D4AF37]/85'
            }`
          }
        >
          <Bot className="h-4 w-4" />
          <span>Tutor IA</span>
        </NavLink>
      </nav>
      <StudentSupportWidget />
    </div>
  );
}
