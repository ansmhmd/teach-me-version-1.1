import { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import type { Notification, PaginatedResult } from '../types';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function poll() {
      try {
        const res = await api.get<PaginatedResult<Notification>>('/notifications');
        if (!mounted) return;
        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newOnes = res.data.filter(n => !existingIds.has(n.id));
          return [...newOnes, ...prev];
        });
        setLoading(false);
      } catch {
        if (mounted) setLoading(false);
      }
    }

    poll();
    const interval = setInterval(poll, 30000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const markRead = useCallback(async (id: string) => {
    await api.put(`/notifications/${id}/read`, {});
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(async () => {
    await api.put('/notifications/read-all', {});
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return { notifications, unreadCount, markRead, markAllRead, loading };
}
