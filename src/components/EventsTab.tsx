import { useEffect, useState } from 'react';
import {
  CalendarDays,
  MapPin,
  Copy,
  Check,
  Rocket,
  ScanLine,
  Download,
  CalendarClock,
  Crown,
  Flame,
  Zap,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { Sheet } from './Sheet';
import { ErrorBanner } from './ui';
import { EventScheduler } from './EventScheduler';
import { QRScanner } from './QRScanner';

interface EventsTabProps {
  profile: Profile;
  initialEventId?: string;
  onClearInitialEvent?: () => void;
}

export function EventsTab({ profile, initialEventId, onClearInitialEvent }: EventsTabProps) {
  const [events, setEvents] = useState<SocietyEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState<SocietyEvent | null>(null);
  const [scheduling, setScheduling] = useState<SocietyEvent | null>(null);
  const [detail, setDetail] = useState<SocietyEvent | null>(null);
  const [filter, setFilter] = useState<'all' | 'live' | 'upcoming' | 'pending'>('all');
  const [hypeMap, setHypeMap] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('eblite_event_hype') || '{}');
    } catch {
      return {};
    }
  });
  const [userHyped, setUserHyped] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(`eblite_user_hyped_${profile.id}`) || '{}');
    } catch {
      return {};
    }
  });

  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    load();
  }, []);

  // Auto-open the specific event clicked from HomeTab
  useEffect(() => {
    if (!initialEventId || events.length === 0) return;
    const match = events.find((e) => e.id === initialEventId);
    if (match) {
      setFilter('all');
      setDetail(match);
      onClearInitialEvent?.();
    }
  }, [initialEventId, events, onClearInitialEvent]);

  async function load() {
    const { data, error } = await supabase.from('events').select('*').order('event_date', { ascending: true });
    if (error) setError(error.message);
    if (data) setEvents(data);
  }

  function patch(id: string, p: Partial<SocietyEvent>) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...p } : e)));
  }

  function toggleHype(eventId: string) {
    const already = !!userHyped[eventId];
    const nextUser = { ...userHyped, [eventId]: !already };
    const currentCount = hypeMap[eventId] ?? 18;
    const nextCount = Math.max(0, currentCount + (already ? -1 : 1));
    const nextHype = { ...hypeMap, [eventId]: nextCount };

    setUserHyped(nextUser);
    setHypeMap(nextHype);
    localStorage.setItem(`eblite_user_hyped_${profile.id}`, JSON.stringify(nextUser));
    localStorage.setItem('eblite_event_hype', JSON.stringify(nextHype));
  }

  const filteredEvents = events.filter((e) => (filter === 'all' ? true : e.status === filter));
  const flagship = filteredEvents.find((e) => e.is_flagship);
  const rest = filteredEvents.filter((e) => !e.is_flagship);

  return (
    <div className="space-y-4 px-4 pb-4">
      <ErrorBanner message={error} />

      {isLeader && (
        <button
          onClick={() => {
            const target = flagship ?? events.find((e) => e.is_flagship) ?? events[0];
            if (target) setScanning(target);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-navy-900 to-navy-800 py-3.5 text-[14px] font-bold text-white shadow-lg shadow-navy-900/30 transition active:scale-[0.98]"
        >
          <ScanLine size={17} /> Scan QR Entry Pass
        </button>
      )}

      {/* Status Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'all', label: `All (${events.length})` },
            { id: 'live', label: 'Live' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'pending', label: 'Coming Soon' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
              filter === tab.id
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {flagship && (
        <EventCard
          event={flagship}
          profile={profile}
          hypeCount={hypeMap[flagship.id] ?? 24}
          hyped={!!userHyped[flagship.id]}
          onToggleHype={() => toggleHype(flagship.id)}
          onPatch={(p) => patch(flagship.id, p)}
          onSchedule={() => setScheduling(flagship)}
          onScan={() => setScanning(flagship)}
          onOpen={() => setDetail(flagship)}
        />
      )}
      {rest.map((e) => (
        <EventCard
          key={e.id}
          event={e}
          profile={profile}
          hypeCount={hypeMap[e.id] ?? 12}
          hyped={!!userHyped[e.id]}
          onToggleHype={() => toggleHype(e.id)}
          onPatch={(p) => patch(e.id, p)}
          onSchedule={() => setScheduling(e)}
          onScan={() => setScanning(e)}
          onOpen={() => setDetail(e)}
        />
      ))}

      {filteredEvents.length === 0 && (
        <div className="rounded-2xl bg-white p-6 text-center text-[13px] font-medium text-slate-500 shadow-sm">
          No events in this filter yet.
        </div>
      )}

      {scanning && (
        <QRScanner open onClose={() => setScanning(null)} eventId={scanning.id} />
      )}
      {scheduling && (
        <EventScheduler
          open
          onClose={() => setScheduling(null)}
          event={scheduling}
          profile={profile}
          onSaved={load}
        />
      )}
      {detail && (
        <EventDetailSheet
          open
          event={detail}
          hypeCount={hypeMap[detail.id] ?? 18}
          hyped={!!userHyped[detail.id]}
          onToggleHype={() => toggleHype(detail.id)}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}

function Banner({ event, onClick }: { event: SocietyEvent; onClick: () => void }) {
  const gradients: Record<string, string> = {
    sports: 'from-navy-900 via-royal-700 to-electric-500',
    workshop: 'from-navy-900 via-navy-800 to-royal-600',
    expo: 'from-gold-500 via-gold-400 to-royal-700',
    competition: 'from-red-600 via-royal-700 to-navy-900',
    seminar: 'from-royal-700 via-navy-800 to-navy-900',
    meetup: 'from-electric-500 via-royal-600 to-navy-900',
    social: 'from-gold-400 via-red-400 to-royal-700',
    general: 'from-navy-900 via-royal-700 to-navy-800',
  };
  return (
    <button onClick={onClick} className="relative block aspect-video w-full overflow-hidden">
      {event.banner_url || event.poster_url ? (
        <img
          src={(event.banner_url ?? event.poster_url)!}
          alt={`${event.title} banner`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${gradients[event.category] ?? gradients.general}`}>
          <span className="font-display px-6 text-center text-[15px] font-extrabold text-white/90">
            {event.title}
          </span>
        </div>
      )}
      {event.chief_guest_name && (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-gold-400/95 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-navy-900 shadow-lg">
          <Crown size={10} /> Chief Guest
        </span>
      )}
    </button>
  );
}

function ChiefGuestCard({ event }: { event: