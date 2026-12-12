import { Bell, Megaphone, X } from 'lucide-react';
import { Sheet } from './Sheet';
import type { NotificationRow } from '@/lib/notifications';

export function NotificationsDrawer({
  open,
  onClose,
  notifications,
  onMarkRead,
}: {
  open: boolean;
  onClose: () => void;
  notifications: NotificationRow[];
  onMarkRead: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Notifications">
      {notifications.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-slate-400">No notifications yet.</p>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div key={n.id} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                {n.kind === 'announcement' ? <Megaphone size={16} /> : <Bell size={16} />}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-navy-900">{n.title}</p>
                {n.body && <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">{n.body}</p>}
                <p className="mt-1 font-mono-cnic text-[10px] text-slate-400">
                  {new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          <button
            onClick={onMarkRead}
            className="w-full rounded-2xl bg-royal-700/10 py-2.5 text-[12px] font-bold text-royal-700 transition active:scale-[0.98]"
          >
            Mark all as read
          </button>
        </div>
      )}
    </Sheet>
  );
}

export function SpotlightBanner({
  title,
  body,
  onDismiss,
}: {
  title: string;
  body: string;
  onDismiss: () => void;
}) {
  return (
    <div className="mx-4 mt-3 flex items-start gap-3 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-amber-50 p-4 shadow-sm">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow-md shadow-red-500/30">
        <Megaphone size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-red-500">New Event Live!</p>
        <p className="font-display text-[14px] font-extrabold text-navy-900">{title}</p>
        <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-600">{body}</p>
      </div>
      <button onClick={onDismiss} className="mt-0.5 text-slate-400 transition active:scale-[0.98]">
        <X size={16} />
      </button>
    </div>
  );
}
