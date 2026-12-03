import { useState } from 'react';
import { Mail, Lock, User, Eye, EyeOff, Globe, Loader2, Gift } from 'lucide-react';
import { Input } from '../../shared/components/ui';

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<any>;
  onRegister: (email: string, password: string, fullName: string, referralCode?: string) => Promise<any>;
  onGoogleLogin: () => Promise<any>;
  initialReferralCode?: string;
}

export default function AuthScreen({ onLogin, onRegister, onGoogleLogin, initialReferralCode }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode || '');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isLogin) await onLogin(email, password);
      else await onRegister(email, password, fullName, referralCode.trim() || undefined);
    } catch (err: any) {
      setError(err?.message || 'Une erreur est survenue');
    } finally { setSubmitting(false); }
  }

  async function handleGoogle() {
    try { await onGoogleLogin(); }
    catch (err: any) { setError(err?.message || 'Erreur Google Auth'); }
  }

  const inputClass = 'w-full pl-10 pr-4 py-3 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-400 focus:bg-white/75 focus:shadow-lg focus:shadow-primary-500/10 transition-all duration-300 placeholder:text-gray-400';

  return (
    <div className="relative min-h-screen app-bg flex items-center justify-center p-4 overflow-hidden">
      {/* Ambient floating gradient orbs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-400/30 rounded-full blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-28 w-80 h-80 bg-violet-400/25 rounded-full blur-3xl animate-float-slow" />
        <div className="absolute -bottom-28 left-1/3 w-96 h-96 bg-sky-400/25 rounded-full blur-3xl animate-float" style={{ animationDelay: '2.5s' }} />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8 animate-fade-in-up">
          <h1 className="text-5xl font-extrabold tracking-tight text-gradient">Teach Me</h1>
          <p className="text-gray-500 mt-3 text-sm">Plateforme de cours en ligne</p>
        </div>

        <div className="glass-strong rounded-3xl p-8 animate-scale-in stagger-2">
          <div className="flex mb-6 bg-white/40 backdrop-blur-md border border-white/50 rounded-xl p-1 shadow-inner">
            <button onClick={() => setIsLogin(true)} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-300 ${isLogin ? 'bg-white shadow-md shadow-primary-500/10 text-primary-600 scale-[1.02]' : 'text-gray-500 hover:text-gray-700'}`}>Connexion</button>
            <button onClick={() => setIsLogin(false)} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-300 ${!isLogin ? 'bg-white shadow-md shadow-primary-500/10 text-primary-600 scale-[1.02]' : 'text-gray-500 hover:text-gray-700'}`}>Inscription</button>
          </div>

          {error && <div className="bg-red-500/10 backdrop-blur-sm ring-1 ring-red-500/20 text-red-600 text-sm p-3 rounded-xl mb-4 animate-fade-in">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="animate-fade-in-up">
                <Input
                  type="text"
                  placeholder="Nom complet"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  icon={<User className="w-5 h-5" />}
                />
              </div>
            )}
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              icon={<Mail className="w-5 h-5" />}
            />
            <div className="relative">
              <Input
                type={showPw ? 'text' : 'password'}
                placeholder="Mot de passe"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={8}
                icon={<Lock className="w-5 h-5" />}
                className="pr-12"
              />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600 transition-colors duration-200 z-10">
                {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {!isLogin && (
              <div className="animate-fade-in-up">
                <Input
                  type="text"
                  placeholder="Code de parrainage (optionnel)"
                  value={referralCode}
                  onChange={e => setReferralCode(e.target.value)}
                  maxLength={20}
                  icon={<Gift className="w-5 h-5" />}
                />
              </div>
            )}
            <button type="submit" disabled={submitting} className="w-full py-3 bg-gradient-to-r from-primary-600 via-primary-500 to-violet-500 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 transition-all duration-300 text-sm flex items-center justify-center gap-2">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Chargement...' : isLogin ? 'Se connecter' : 'Créer un compte'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200/70" /></div>
            <div className="relative flex justify-center"><span className="bg-white/60 backdrop-blur-sm rounded-full px-3 text-xs text-gray-400">ou</span></div>
          </div>

          <button onClick={handleGoogle} className="w-full py-3 bg-white/50 backdrop-blur-md border border-white/60 text-gray-700 font-medium rounded-xl shadow-sm hover:bg-white/85 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 text-sm">
            <Globe className="w-5 h-5" /> Continuer avec Google
          </button>
        </div>
      </div>
    </div>
  );
}
