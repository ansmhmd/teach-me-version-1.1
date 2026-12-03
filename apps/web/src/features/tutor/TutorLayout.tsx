import { useState } from 'react';
import { LayoutDashboard, Calendar, BookOpen, LogOut, Menu, X, GraduationCap, Video, User as UserIcon, Settings, Sun, Moon, MessageSquare, Gift } from 'lucide-react';
import TutorDashboard from './TutorDashboard';
import SessionRoom from './SessionRoom';
import ProfilePage from '../profile/ProfilePage';
import SettingsPage from '../profile/SettingsPage';
import ThemeToggle from '../../shared/components/ThemeToggle';
import ChatPage from '../chat/ChatPage';
import ReferralPage from '../referrals/ReferralPage';
import type { User as UserType } from '../../shared/types';

interface TutorLayoutProps {
  user: UserType;
  onLogout: () => void;
  page: string;
  onPageChange: (page: string) => void;
}

const navItems = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'session', label: 'Live Session', icon: Video },
  { key: 'schedule', label: 'Schedule', icon: Calendar },
  { key: 'bookings', label: 'Bookings', icon: BookOpen },
  { key: 'profile', label: 'Profile', icon: UserIcon },
  { key: 'chat', label: 'Messages', icon: MessageSquare },
  { key: 'referrals', label: 'Referrals', icon: Gift },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export default function TutorLayout({ user, onLogout, page, onPageChange }: TutorLayoutProps) {
  const [open, setOpen] = useState(false);

  const content = () => {
    switch (page) {
      case 'dashboard': return <TutorDashboard />;
      case 'session': return <SessionRoom />;
      case 'profile': return <ProfilePage user={user} onNavigate={onPageChange} />;
      case 'chat': return <ChatPage />;
      case 'referrals': return <ReferralPage user={user} />;
      case 'settings': return <SettingsPage />;
      default: return <div className="p-6 text-gray-500 text-center mt-20 animate-fade-in">Page "{page}" — coming soon</div>;
    }
  };

  return (
    <div className="relative min-h-screen app-bg">
      {/* Ambient floating gradient orbs */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 w-96 h-96 bg-primary-400/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-0 -right-32 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl animate-float-slow" />
      </div>

      <nav className="glass sticky top-0 z-30 border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-gradient-to-br from-primary-500 to-violet-500 shadow-md shadow-primary-500/25">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold text-gradient">Teach Me</span>
            </div>
            <div className="hidden md:flex items-center gap-1">
              {navItems.map(item => (
                <button key={item.key} onClick={() => onPageChange(item.key)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 active:scale-[0.97] ${page === item.key ? 'bg-white/80 text-primary-700 shadow-md shadow-primary-500/15 scale-[1.03]' : 'text-gray-600 hover:text-gray-900 hover:bg-white/60 hover:-translate-y-0.5'}`}>
                  <item.icon className="w-4 h-4" /> {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <span className="hidden sm:block text-sm text-gray-500">{user.profile?.full_name}</span>
              <button onClick={onLogout} className="p-2 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-all duration-300" title="Logout"><LogOut className="w-5 h-5" /></button>
              <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-xl text-gray-500 hover:bg-white/70 transition-all duration-300"><Menu className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
      </nav>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="fixed inset-0 bg-gray-900/30 backdrop-blur-sm animate-fade-in" onClick={() => setOpen(false)} />
          <div className="fixed top-16 right-0 w-64 glass-strong rounded-bl-2xl p-4 animate-slide-in-right">
            <div className="flex justify-end mb-2"><button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/70 transition-all duration-200 hover:rotate-90"><X className="w-5 h-5 text-gray-500" /></button></div>
            {navItems.map((item, i) => (
              <button key={item.key} onClick={() => { onPageChange(item.key); setOpen(false); }} style={{ animationDelay: `${i * 0.05}s` }} className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 animate-fade-in-up ${page === item.key ? 'bg-white/80 text-primary-700 shadow-md shadow-primary-500/15' : 'text-gray-600 hover:bg-white/70 hover:pl-4'}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <main key={page} className="relative animate-fade-in-up">{content()}</main>
    </div>
  );
}
