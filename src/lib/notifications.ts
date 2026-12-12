import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import type { Profile } from './types';

export interface NotificationRow {
  id: string;
  kind: 'event_live' | 'event_new' | 'announcement';
  title: string;
  body: string | null;
  event_id: string | null;
  created_at: string;
}

export function useNotifications(profile: Profile | null) {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!data) return;
    setNotifications(data);

    const { data: reads } = await supabase
      .from('notification_reads')
      .select('notification_id')
      .eq('user_id', profile.id);
    const readSet = new Set((reads ?? []).map((r) => r.notification_id));
    setUnread(data.filter((n) => !readSet.has(n.id)).length);
  }, [profile]);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = useCallback(async () => {
    if (!profile || notifications.length === 0) return;
    await supabase.from('notification_reads').insert(
      notifications.map((n) => ({ notification_id: n.id, user_id: profile.id }))
    );
    setUnread(0);
  }, [notifications, profile]);

  return { notifications, unread, markAllRead, reload: load };
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

export function showNativeAlert(title: string, body: string) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, icon: '/favicon.svg' });
  }
}
