import { useState, useEffect } from 'react';
import { useAuth } from './shared/hooks/useAuth';
import { I18nProvider, useI18n } from './shared/i18n';
import AuthScreen from './features/auth/AuthScreen';
import StudentLayout from './features/student/StudentLayout';
import TutorLayout from './features/tutor/TutorLayout';
import AdminLayout from './features/admin/AdminLayout';

function AppContent() {
  const { user, loading, login, register, loginWithGoogle, logout, settings } = useAuth();
  const { language, setLanguage } = useI18n();
  const [page, setPage] = useState<string>('home');

  useEffect(() => { if (!user) setPage('home'); }, [user]);
  useEffect(() => { if (settings?.language) setLanguage(settings.language); }, [settings?.language, setLanguage]);

  const refCode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ref') || undefined : undefined;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen dark:bg-gray-950 bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="dark:text-gray-400 text-gray-500 text-sm font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <AuthScreen onLogin={login} onRegister={register} onGoogleLogin={loginWithGoogle} initialReferralCode={refCode} />;

  if (user.role === 'admin') return <AdminLayout user={user} onLogout={logout} page={page} onPageChange={setPage} />;
  if (user.role === 'teacher') return <TutorLayout user={user} onLogout={logout} page={page} onPageChange={setPage} />;
  return <StudentLayout user={user} onLogout={logout} page={page} onPageChange={setPage} />;
}

export default function App() {
  return (
    <I18nProvider initialLanguage="fr">
      <AppContent />
    </I18nProvider>
  );
}
