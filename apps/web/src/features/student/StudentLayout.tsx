import { useState, useEffect } from 'react';
import { Home, BookOpen, Calendar, Bell, LogOut, ChevronDown, User, Users, Video, Settings, UserCircle, Heart, Award, MessageSquare, ReceiptText, Gift, ShoppingCart } from 'lucide-react';
import { useNotifications } from '../../shared/hooks/useNotifications';
import { api } from '../../shared/api/client';
import ThemeToggle from '../../shared/components/ThemeToggle';
import ChatPage from '../chat/ChatPage';
import CartPage from '../cart/CartPage';
import StudentHome from './StudentHome';
import CourseList from './CourseList';
import CourseDetail from './CourseDetail';
import BookingFlow from './BookingFlow';
import WishlistPage from '../wishlist/WishlistPage';
import CertificatesPage from './CertificatesPage';
import PaymentsPage from './PaymentsPage';
import ReferralPage from '../referrals/ReferralPage';
import TutorList from './TutorList';
import LiveSession from './LiveSession';
import ProfilePage from '../profile/ProfilePage';
import SettingsPage from '../profile/SettingsPage';
import type { User as UserType } from '../../shared/types';

interface Props { user: UserType; onLogout: () => void; page: string; onPageChange: (p: string) => void; }

const nav = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tutors', label: 'Tutors', icon: Users },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'cart', label: 'Cart', icon: ShoppingCart },
  { id: 'bookings', label: 'My Bookings', icon: Calendar },
  { id: 'payments', label: 'Payments', icon: ReceiptText },
  { id: 'live', label: 'Live', icon: Video },
  { id: 'favorites', label: 'Favorites', icon: Heart },
  { id: 'referrals', label: 'Referrals', icon: Gift },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'chat', label: 'Messages', icon: MessageSquare },
];

export default function StudentLayout({ user, onLogout, page, onPageChange }: Props) {
  const [open, setOpen] = useState(false);
  const { notifications } = useNotifications();
  const [cartCount, setCartCount] = useState(0);
  const unread = notifications?.filter(n => !n.read).length ?? 0;

  useEffect(() => { refreshCartCount(); }, [page]);

  async function refreshCartCount() {
    try {
      const cart = await api.get<{ count: number }>('/cart');
      setCartCount(cart?.count ?? 0);
    } catch { /* demo/offline: keep 0 */ }
  }

  function handleCartClick() {
    refreshCartCount();
    onPageChange('cart');
  }

  function renderPage() {
    if (page?.startsWith('course-')) {
      const courseId = page.slice(7);
      return <CourseDetail courseId={courseId} onBack={() => onPageChange('courses')} onNavigate={onPageChange} />;
    }
    switch (page) {
      case 'tutors': return <TutorList />;
      case 'courses': return <CourseList onNavigate={onPageChange} />;
      case 'cart': return <CartPage onNavigate={onPageChange} />;
      case 'bookings': return <BookingFlow />;
      case 'payments': return <PaymentsPage />;
      case 'live': return <LiveSession />;
      case 'favorites': return <WishlistPage onNavigate={onPageChange} />;
      case 'certificates': return <CertificatesPage />;
      case 'referrals': return <ReferralPage user={user} />;
      case 'chat': return <ChatPage />;
      case 'profile': return <ProfilePage user={user} onNavigate={onPageChange} />;
      case 'settings': return <SettingsPage />;
      default: return <StudentHome />;
    }
  }

  return (
    <div className="relative min-h-screen app-bg">
      {/* Ambient floating gradient orbs */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl animate-float-slow" />
        <div className="absolute top-2/3 -left-32 w-96 h-96 bg-primary-400/20 rounded-full blur-3xl animate-float" />
      </div>

      <nav className="glass sticky top-0 z-50 border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <h1 className="text-xl font-extrabold tracking-tight text-gradient">Teach Me</h1>
            <div className="hidden md:flex items-center gap-1">
              {nav.map(item => (
                <button key={item.id} onClick={() => onPageChange(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 active:scale-[0.97] ${page === item.id ? 'bg-white/80 text-primary-700 shadow-md shadow-primary-500/15 scale-[1.03]' : 'text-gray-500 hover:text-gray-800 hover:bg-white/60 hover:-translate-y-0.5'}`}>
                  <item.icon className="w-4 h-4" /> {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <button onClick={handleCartClick} className="relative p-2 text-gray-400 hover:text-primary-600 hover:bg-white/70 dark:hover:bg-white/10 rounded-xl transition-all duration-300 hover:-translate-y-0.5" aria-label="Cart">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-gradient-to-br from-primary-500 to-violet-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md shadow-primary-500/40 animate-scale-in">{cartCount > 9 ? '9+' : cartCount}</span>}
            </button>
            <button className="relative p-2 text-gray-400 hover:text-primary-600 hover:bg-white/70 dark:hover:bg-white/10 rounded-xl transition-all duration-300 hover:-translate-y-0.5">
              <Bell className="w-5 h-5" />
              {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-br from-red-500 to-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md shadow-red-500/40 animate-pulse">{unread > 9 ? '9+' : unread}</span>}
            </button>
            <div className="relative">
              <button onClick={() => setOpen(!open)} className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-white/70 transition-all duration-300">
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-violet-500 rounded-full flex items-center justify-center ring-2 ring-white/70 shadow-md shadow-primary-500/25"><User className="w-4 h-4 text-white" /></div>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <><div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                  <div className="absolute right-0 mt-2 w-48 glass-strong rounded-2xl py-1 z-20 animate-scale-in origin-top-right">
                    <div className="px-4 py-2 border-b border-gray-200/60">
                      <p className="text-sm font-medium text-gray-900 truncate">{user.profile?.full_name || 'Student'}</p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    </div>
                    <button onClick={() => { onPageChange('profile'); setOpen(false); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-white/70 hover:pl-5 transition-all duration-200"><UserCircle className="w-4 h-4" /> Profile</button>
                    <button onClick={() => { onPageChange('settings'); setOpen(false); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-white/70 hover:pl-5 transition-all duration-200"><Settings className="w-4 h-4" /> Settings</button>
                    <div className="border-t border-gray-200/60 my-1" />
                    <button onClick={onLogout} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-500/10 hover:pl-5 transition-all duration-200"><LogOut className="w-4 h-4" /> Logout</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
      <main key={page} className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up">{renderPage()}</main>
    </div>
  );
}
