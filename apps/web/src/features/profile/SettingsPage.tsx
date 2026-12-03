import { useState } from 'react';
import { Settings, Moon, Bell, Globe, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../shared/hooks/useAuth';
import { useI18n } from '../../shared/i18n';
import { Input } from '../../shared/components/ui';
import type { Language } from '../../shared/types';

const languages: { value: Language; label: string; flag: string }[] = [
  { value: 'ar', label: 'العربية', flag: '🇩🇿' },
  { value: 'fr', label: 'Français', flag: '🇫🇷' },
  { value: 'en', label: 'English', flag: '🇬🇧' },
];

export default function SettingsPage() {
  const { settings, updateSettings, changePassword } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    setPwSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError(t('settings.allFieldsRequired'));
      return;
    }
    if (newPassword.length < 6) {
      setPwError(t('settings.passwordTooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError(t('settings.passwordMismatch'));
      return;
    }

    setPwSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPwSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (e: any) {
      setPwError(e?.message || t('settings.passwordUpdated'));
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-6 h-6 text-primary-600" />
        <h1 className="text-2xl font-bold text-gray-900">{t('common.settings')}</h1>
      </div>

      {/* Appearance */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Moon className="w-5 h-5 text-gray-400" /> {t('settings.appearance')}
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900">{t('settings.darkMode')}</p>
              <p className="text-xs text-gray-500">{t('settings.darkModeDesc')}</p>
            </div>
            <button
              onClick={() => updateSettings({ dark_mode: !settings.dark_mode })}
              className={`relative w-11 h-6 rounded-full transition-colors ${settings.dark_mode ? 'bg-primary-500' : 'bg-gray-300'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.dark_mode ? 'translate-x-5' : ''}`} />
            </button>
          </div>

            <div>
              <p className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-2"><Globe className="w-4 h-4 text-gray-400" /> {t('common.language')}</p>
              <div className="flex gap-2">
                {languages.map(lang => (
                  <button
                    key={lang.value}
                    onClick={() => { setLanguage(lang.value); updateSettings({ language: lang.value }); }}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${language === lang.value ? 'bg-primary-50 border-primary-200 text-primary-700' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                  >
                    <span>{lang.flag}</span> {lang.label}
                  </button>
                ))}
              </div>
            </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-gray-400" /> {t('common.notifications')}
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">{t('settings.pushNotifications')}</p>
            <p className="text-xs text-gray-500">{t('settings.pushNotificationsDesc')}</p>
          </div>
          <button
            onClick={() => updateSettings({ notifications_enabled: !settings.notifications_enabled })}
            className={`relative w-11 h-6 rounded-full transition-colors ${settings.notifications_enabled ? 'bg-primary-500' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.notifications_enabled ? 'translate-x-5' : ''}`} />
          </button>
        </div>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5 text-gray-400" /> {t('settings.changePassword')}
        </h3>

        {pwSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm mb-4">{t('settings.passwordUpdated')}</div>}
        {pwError && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">{pwError}</div>}

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="max-w-xs">
            <Input
              type={showPw ? 'text' : 'password'}
              label={t('settings.currentPassword')}
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="max-w-xs">
            <Input
              type={showPw ? 'text' : 'password'}
              label={t('settings.newPassword')}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
          </div>
          <div className="max-w-xs relative">
            <Input
              type={showPw ? 'text' : 'password'}
              label={t('settings.confirmPassword')}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="pr-10"
            />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 transition-colors">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <button type="submit" disabled={pwSaving} className="px-5 py-2 bg-primary-500 text-white rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors disabled:opacity-50">
            {pwSaving ? t('settings.updatePassword') : t('settings.updatePassword')}
          </button>
        </form>
      </div>
    </div>
  );
}