import { useState, useEffect } from 'react';
import { User, Settings, Save, X, Camera } from 'lucide-react';
import { useAuth } from '../../shared/hooks/useAuth';
import { Input } from '../../shared/components/ui';
import type { User as UserType } from '../../shared/types';

interface Props {
  user: UserType;
  onNavigate: (page: string) => void;
}

export default function ProfilePage({ user, onNavigate }: Props) {
  const { updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(user.profile?.full_name || '');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ bookings: 0, courses: 0 });

  useEffect(() => {
    if (user.role === 'student') {
      import('../../config/demo/api').then(m => {
        m.mockApiRequest<any>('GET', '/bookings', undefined, `Bearer demo_token_${user.id}`).then(r => {
          setStats({ bookings: r.data?.length || 0, courses: stats.courses });
        });
      });
    }
  }, [user]);

  async function handleSave() {
    if (!fullName.trim()) { setError('Name cannot be empty'); return; }
    setSaving(true);
    setError('');
    try {
      await updateProfile({ full_name: fullName });
      setSuccess(true);
      setEditing(false);
      setTimeout(() => setSuccess(false), 2000);
    } catch (e: any) {
      setError(e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setFullName(user.profile?.full_name || '');
    setEditing(false);
    setError('');
  }

  const roleLabels: Record<string, string> = { student: 'Étudiant', teacher: 'Enseignant', admin: 'Administrateur' };
  const joinedDate = user.profile?.created_at ? new Date(user.profile.created_at).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <User className="w-6 h-6 text-primary-600" />
        <h1 className="text-2xl font-bold text-gray-900">Mon Profil</h1>
      </div>

      {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">Profil mis à jour avec succès</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="relative">
            <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center overflow-hidden">
              {user.profile?.avatar_url ? (
                <img src={user.profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <User className="w-10 h-10 text-primary-600" />
              )}
            </div>
            {editing && (
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-primary-500 text-white rounded-full flex items-center justify-center shadow">
                <Camera className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-4 w-full">
            <div className="flex items-start justify-between gap-4">
              <div>
                {editing ? (
                  <Input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Full name"
                    className="!text-xl !font-bold !text-gray-900 sm:w-72"
                  />
                ) : (
                  <h2 className="text-xl font-bold text-gray-900">{user.profile?.full_name || 'User'}</h2>
                )}
                <p className="text-sm text-gray-500 mt-1">{user.email || ''}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                {editing ? (
                  <>
                    <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors disabled:opacity-50">
                      <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button onClick={handleCancel} className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                      <X className="w-4 h-4" /> Cancel
                    </button>
                  </>
                ) : (
                  <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors">
                    <Settings className="w-4 h-4" /> Edit
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Rôle</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">{roleLabels[user.role] || user.role}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Member Since</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">{joinedDate || 'N/A'}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Bookings</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">{stats.bookings}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Details</h3>
        <dl className="space-y-3">
          <div className="flex justify-between py-2 border-b border-gray-100">
            <dt className="text-sm text-gray-500">Email</dt>
            <dd className="text-sm font-medium text-gray-900">{user.email || '—'}</dd>
          </div>
          <div className="flex justify-between py-2 border-b border-gray-100">
            <dt className="text-sm text-gray-500">User ID</dt>
            <dd className="text-sm font-medium text-gray-500 font-mono">{user.id}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-sm text-gray-500">Password</dt>
            <dd>
              <button onClick={() => onNavigate('settings')} className="text-sm text-primary-600 hover:text-primary-700 font-medium">Change password →</button>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
