import { useState, lazy, Suspense } from 'react';
import { LayoutDashboard, Users, BookOpen, CreditCard, GraduationCap, FileText, LogOut, Menu, ChevronLeft, User as UserIcon, Settings, Star, MessageSquare, ToggleLeft, ScrollText, Calendar, Package } from 'lucide-react';
import { LoadingSpinner } from '../../shared/components/ui';
import ProfilePage from '../profile/ProfilePage';
import SettingsPage from '../profile/SettingsPage';
import ThemeToggle from '../../shared/components/ThemeToggle';
import type { User as UserType } from '../../shared/types';

const AdminDashboard = lazy(() => import('./AdminDashboard'));
const TutorManager = lazy(() => import('./TutorManager'));
const CourseManager = lazy(() => import('./CourseManager'));
const PaymentVerification = lazy(() => import('./PaymentVerification'));
const UserManager = lazy(() => import('./UserManager'));
const BookingManager = lazy(() => import('./BookingManager'));
const ReviewManager = lazy(() => import('./ReviewManager'));
const TicketManager = lazy(() => import('./TicketManager'));
const FeatureFlagManager = lazy(() => import('./FeatureFlagManager'));
const AuditLogViewer = lazy(() => import('./AuditLogViewer'));
const ResourceManager = lazy(() => import('./ResourceManager'));
const ReleaseManager = lazy(() => import('./ReleaseManager'));

interface AdminLayoutProps {
  user: UserType;
  onLogout: () => void;
  page: string;
  onPageChange: (page: string) => void;
}

const sidebarItems = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'users', label: 'Users', icon: Users },
  { key: 'tutors', label: 'Tutors', icon: GraduationCap },
  { key: 'courses', label: 'Courses', icon: BookOpen },
  { key: 'bookings', label: 'Bookings', icon: Calendar },
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'reviews', label: 'Reviews', icon: Star },
  { key: 'tickets', label: 'Support', icon: MessageSquare },
  { key: 'resources', label: 'Resources', icon: FileText },
  { key: 'releases', label: 'Releases', icon: Package },
  { key: 'feature-flags', label: 'Feature Flags', icon: ToggleLeft },
  { key: 'audit-log', label: 'Audit Log', icon: ScrollText },
  { key: 'profile', label: 'Profile', icon: UserIcon },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ user, onLogout, page, onPageChange }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const content = () => {
    switch (page) {
      case 'dashboard': return <AdminDashboard />;
      case 'users': return <UserManager />;
      case 'tutors': return <TutorManager />;
      case 'courses': return <CourseManager />;
      case 'bookings': return <BookingManager />;
      case 'payments': return <PaymentVerification />;
      case 'reviews': return <ReviewManager />;
      case 'tickets': return <TicketManager />;
      case 'feature-flags': return <FeatureFlagManager />;
      case 'resources': return <ResourceManager />;
      case 'releases': return <ReleaseManager />;
      case 'audit-log': return <AuditLogViewer />;
      case 'profile': return <ProfilePage user={user} onNavigate={onPageChange} />;
      case 'settings': return <SettingsPage />;
      default: return <div className="p-6 text-gray-500 text-center mt-20 animate-fade-in">Page "{page}" — coming soon</div>;
    }
  };

  return (
    <div className="relative min-h-screen app-bg flex">
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 right-1/4 w-96 h-96 bg-violet-400/15 rounded-full blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 -left-32 w-96 h-96 bg-primary-400/15 rounded-full blur-3xl animate-float" />
      </div>

      <aside className={`glass border-y-0 border-l-0 flex flex-col transition-all duration-300 relative z-10 ${sidebarOpen ? 'w-60' : 'w-16'}`}>
        <div className="flex items-center justify-between h-16 px-4 border-b border-white/40">
          {sidebarOpen && <span className="text-lg font-bold text-gradient">Admin</span>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 rounded-lg text-gray-400 hover:bg-white/70 hover:text-primary-600 transition-all duration-300"><ChevronLeft className={`w-5 h-5 transition-transform duration-300 ${!sidebarOpen && 'rotate-180'}`} /></button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {sidebarItems.map(item => (
            <button key={item.key} onClick={() => onPageChange(item.key)} className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 active:scale-[0.97] ${page === item.key ? 'bg-gradient-to-r from-primary-600 to-violet-500 text-white shadow-lg shadow-primary-500/30' : 'text-gray-600 hover:bg-white/70 hover:translate-x-1'}`} title={!sidebarOpen ? item.label : undefined}>
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/40">
          <button onClick={onLogout} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-red-500/10 hover:text-red-600 transition-all duration-300">
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="glass border-x-0 border-t-0 h-16 flex items-center justify-between px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="md:hidden p-1.5 rounded-lg text-gray-500 hover:bg-white/70 transition-all duration-300"><Menu className="w-5 h-5" /></button>
            <h1 className="text-lg font-semibold text-gray-900 capitalize">{page?.replace(/-/g, ' ')}</h1>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="text-sm text-gray-500">{user.profile?.full_name}</span>
          </div>
        </header>
        <main key={page} className="flex-1 overflow-auto animate-fade-in-up">
          <Suspense fallback={<div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>}>{content()}</Suspense>
        </main>
      </div>
    </div>
  );
}
