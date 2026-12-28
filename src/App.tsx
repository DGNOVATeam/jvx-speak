import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { OnboardingPage } from '@/features/onboarding/OnboardingPage';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CoursesPage } from '@/features/courses/CoursesPage';
import { LessonPage } from '@/features/curriculum/LessonPage';
import { SkillsPage } from '@/features/skills/SkillsPage';
import { SchedulePage } from '@/features/schedule/SchedulePage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { AdminPage } from '@/features/admin/AdminPage';
import { TutorLivePage } from '@/features/tutor/TutorLivePage';
import { VocabularyPage } from '@/features/vocabulary/VocabularyPage';
import { PodcastsPage } from '@/features/podcasts/PodcastsPage';
import { GrammarGuidePage } from '@/features/grammar/GrammarGuidePage';
import { EssentialsPage } from '@/features/essentials/EssentialsPage';
import { GoalsPage } from '@/components/gamification/GoalsAndAchievementsPanel';
import { I18nProvider } from '@/lib/i18n';

const queryClient = new QueryClient();

function ProtectedRoutes() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300 text-sm">
        Carregando jvxspeak...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (profile && !profile.onboarding_completed) {
    return (
      <Routes>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="*" element={<Navigate to="/onboarding" replace />} />
      </Routes>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/lessons/:lessonId" element={<LessonPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/achievements" element={<GoalsPage />} />
        <Route path="/tutor" element={<TutorLivePage />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/podcasts" element={<PodcastsPage />} />
        <Route path="/grammar" element={<GrammarGuidePage />} />
        <Route path="/essentials" element={<EssentialsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <BrowserRouter>
            <ProtectedRoutes />
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
