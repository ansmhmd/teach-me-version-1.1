import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../config/supabase';
import { api } from '../api/client';
import { logger } from '../logger';
import type { User, UserSettings, Profile } from '../types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('teachme_settings');
    return saved ? JSON.parse(saved) : { language: 'fr', notifications_enabled: true, dark_mode: false };
  });

  useEffect(() => {
    supabase.auth.getSession().then((res: any) => {
      const session = res?.data?.session;
      if (session) {
        api.setToken(session.access_token);
        fetchUser();
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } }: any = supabase.auth.onAuthStateChange(async (event: any, session: any) => {
      if (session) {
        api.setToken(session.access_token);
        fetchUser();
      } else {
        setUser(null);
        api.setToken(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem('teachme_settings', JSON.stringify(settings));
    if (settings.dark_mode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  async function fetchUser() {
    try {
      const profile = await api.get<any>('/users/profile');
      setUser({ id: profile.user_id, role: profile.role, profile });
    } catch (err) {
      logger.error('Failed to fetch user profile', { error: String(err) });
      setUser(null);
      api.setToken(null);
    } finally {
      setLoading(false);
    }
  }

  const updateProfile = useCallback(async (data: Partial<Profile>) => {
    const updated = await api.put<any>('/users/profile', data);
    setUser(prev => prev ? { ...prev, profile: { ...prev.profile!, ...updated } } : null);
    return updated;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const result = await api.post<any>('/auth/change-password', { currentPassword, newPassword });
    return result;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.post<any>('/auth/login', { email, password });
    if (result.session?.access_token) {
      api.setToken(result.session.access_token);
    }
    return result;
  }, []);

  const register = useCallback(async (email: string, password: string, fullName: string, referralCode?: string) => {
    const result = await api.post<any>('/auth/register', { email, password, fullName, ...(referralCode ? { referralCode } : {}) });
    if (result.session?.access_token) {
      api.setToken(result.session.access_token);
    }
    return result;
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google' });
    if (error) throw error;
    return data;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    api.setToken(null);
  }, []);

  const updateSettings = useCallback((partial: Partial<UserSettings>) => {
    setSettings(prev => ({ ...prev, ...partial }));
  }, []);

  return { user, loading, settings, login, register, loginWithGoogle, logout, updateProfile, changePassword, updateSettings };
}
