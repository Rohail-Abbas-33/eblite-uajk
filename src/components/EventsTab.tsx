import { useEffect, useState } from 'react';
import {
  CalendarDays, MapPin, Copy, Check, Rocket, Upload, ChevronDown, ScanLine,
  Download, CalendarClock, Crown,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { Sheet } from './Sheet';
import { ErrorBanner } from './ui';
import { EventScheduler } from './EventScheduler';
import { QRScanner } from './QRScanner';

export function EventsTab({ profile }: { profile: Profile }) {
  const [events, setEvents] = useState<SocietyEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState<SocietyEvent | null>(null);
  const [scheduling, setScheduling] = useState<SocietyEvent | null>(null);
  const [detail, setDetail] = useState<SocietyEvent | null>(null);

  const isLeader = profile.role === 'president' || profile.role === 'vice_president';
  const canExport = isLeader || profile.role === 'supervisor';

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data, error } = await supabase.from('events').select('*').order('event_date', { ascending: true });
    if (error) setError(error.message);
    if (data) setEvents(data);
  }

  function patch(id: string, p: Partial<SocietyEvent>) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...p } : e)));
  }

  const flagship = events.find((e) => e.is_flagship);
  const rest = events.filter((e) => !e.is_flagship);

  return (
    <div className="space-y-4 px-4 pb-4">
      <ErrorBanner message={error} />

      {isLeader && (
        <button
          onClick={() => flagship && setScanning(flagship)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-navy-900 to-navy-800 py-3.5 text-[14px] font-bold text-white shadow-lg shadow-navy-900/30 transition active:scale-[0.98]"
        >
          <ScanLine size={17} /> Scan QR Entry Pass
        </button>
      )}

      {flagship && (
        <EventCard
          event={flagship}
          profile={profile}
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
          onPatch={(p) => patch(e.id, p)}
          onSchedule={() => setScheduling(e)}
          onScan={() => setScanning(e)}
          onOpen={() => setDetail(e)}
        />
      ))}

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

function ChiefGuestCard({ event }: { event: SocietyEvent }) {
  if (!event.chief_guest_name) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gold-400/50 bg-gradient-to-r from-gold-400/15 via-gold-400/5 to-transparent p-3.5">
      {event.chief_guest_photo ? (
        <img src={event.chief_guest_photo} alt={event.chief_guest_name} className="h-12 w-12 shrink-0 rounded-xl border-2 border-gold-400/60 object-cover" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-500 text-navy-900">
          <Crown size={20} />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-gold-500">
          Mehman-e-Khasoosi
        </p>
        <p className="truncate text-[14px] font-extrabold text-navy-900">{event.chief_guest_name}</p>
        {event.chief_guest_title && <p className="truncate text-[11px] text-slate-500">{event.chief_guest_title}</p>}
      </div>
    </div>
  );
}

function EventCard({
  event,
  profile,
  onPatch,
  onSchedule,
  onScan,
  onOpen,
}: {
  event: SocietyEvent;
  profile: Profile;
  onPatch: (p: Partial<SocietyEvent>) => void;
  onSchedule: () => void;
  onScan: () => void;
  onOpen: () => void;
}) {
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';
  const canExport = isLeader || profile.role === 'supervisor';
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function whatsappText(): string {
    return [
      `*${event.title}* — EBLITE (Electrical & Biomedical Engineering Joint Society, UAJK)`,
      event.description ?? '',
      event.event_date ? `Date: ${formatDate(event.event_date)}` : '',
      event.event_time ? `Time: ${event.event_time}` : '',
      event.venue ? `Venue: ${event.venue}` : '',
      event.chief_guest_name ? `Chief Guest (Mehman-e-Khasoosi): ${event.chief_guest_name}${event.chief_guest_title ? ` — ${event.chief_guest_title}` : ''}` : '',
      '',
      'All Electrical & Biomedical Engineering students are requested to join. — EBLITE Leadership',
    ].filter(Boolean).join('\n');
  }

  async function launch() {
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from('events')
      .update({ status: 'live', whatsapp_text: whatsappText() })
      .eq('id', event.id);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    await supabase.from('notifications').insert({
      kind: 'event_live',
      title: `${event.title} is LIVE now!`,
      body: [event.event_date, event.event_time, event.venue].filter(Boolean).join(' · ') || 'Join in and show your QR Entry Pass.',
      event_id: event.id,
      created_by: profile.id,
    });
    setBusy(false);
    onPatch({ status: 'live' });
  }

  async function copyWA() {
    try {
      await navigator.clipboard.writeText(whatsappText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not access the clipboard.');
    }
  }

  async function uploadBanner(file: File) {
    setBusy(true);
    setError(null);
    const path = `posters/${profile.id}/${event.id}-banner-${Date.now()}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file, { upsert: true });
    if (upError) {
      setBusy(false);
      setError(upError.message);
      return;
    }
    const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 365);
    const bannerUrl = data?.signedUrl ?? null;
    const { error: dbError } = await supabase.from('events').update({ banner_url: bannerUrl }).eq('id', event.id);
    setBusy(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    onPatch({ banner_url: bannerUrl });
  }

  async function exportCsv() {
    setError(null);
    const { data: regs, error } = await supabase
      .from('event_registrations')
      .select('*, profile:public_profiles!event_registrations_user_id_fkey(full_name, roll_number, session, department, email)')
      .eq('event_id', event.id);
    if (error || !regs) {
      setError(error?.message ?? 'Could not load the list.');
      return;
    }
    const rows = [
      ['Full Name', 'Roll Number', 'Session', 'Department', 'Email'],
      ...(regs as unknown as { profile: { full_name: string; roll_number: string | null; session: string | null; department: string; email: string } }[]).map((r) => [
        r.profile.full_name,
        r.profile.roll_number ?? '',
        r.profile.session ?? '',
        r.profile.department === 'bmet' ? 'Biomedical Engineering Technology' : 'Electrical Engineering',
        r.profile.email,
      ]),
    ];
    const csv = rows.map((row) => row.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-registered.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const statusStyle =
    event.status === 'live'
      ? 'bg-red-500/10 text-red-600 border-red-200'
      : event.status === 'upcoming'
        ? 'bg-electric-400/10 text-cyan-700 border-cyan-200'
        : event.status === 'completed'
          ? 'bg-emerald-500/10 text-emerald-700 border-emerald-200'
          : 'bg-amber-500/10 text-amber-700 border-amber-200';

  return (
    <div className="group overflow-hidden rounded-2xl bg-white shadow-sm">
      <Banner event={event} onClick={onOpen} />
      <div className="p-4">
        <div className="flex items-center justify-between">
          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusStyle}`}>
            {event.status}
          </span>
          <span className="font-mono-cnic text-[10px] tracking-wider text-slate-400">
            {event.event_date ? formatDate(event.event_date) : 'Date TBA'}
          </span>
        </div>

        <h4 className="font-display mt-2 text-[15px] font-extrabold text-navy-900">{event.title}</h4>
        {event.description && <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-slate-500">{event.description}</p>}
        {event.venue && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
            <MapPin size={11} /> {event.venue}
          </p>
        )}

        <ChiefGuestCard event={event} />
        <ErrorBanner message={error} />

        {isLeader && (
          <div className="mt-3 flex flex-wrap gap-2">
            {event.status === 'pending' && (
              <button
                onClick={launch}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-royal-600 to-royal-700 px-3.5 py-2 text-[12px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
              >
                <Rocket size={13} /> Launch Event
              </button>
            )}
            <button
              onClick={onSchedule}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12px] font-bold text-slate-600 transition active:scale-[0.98]"
            >
              <CalendarClock size={13} /> Edit / Schedule
            </button>
            <button
              onClick={onScan}
              className="flex items-center gap-1.5 rounded-xl border border-navy-900/20 bg-navy-900 px-3.5 py-2 text-[12px] font-bold text-white transition active:scale-[0.98]"
            >
              <ScanLine size={13} /> Scan QR
            </button>
            {canExport && (
              <button
                onClick={exportCsv}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-bold text-emerald-700 transition active:scale-[0.98]"
              >
                <Download size={13} /> Download CSV
              </button>
            )}
            <button
              onClick={copyWA}
              className="flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3.5 py-2 text-[12px] font-bold text-cyan-700 transition active:scale-[0.98]"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied!' : 'WhatsApp'}
            </button>
          </div>
        )}

        {!isLeader && canExport && (
          <button
            onClick={exportCsv}
            className="mt-3 flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-bold text-emerald-700 transition active:scale-[0.98]"
          >
            <Download size={13} /> Download Registered List (CSV)
          </button>
        )}
      </div>
    </div>
  );
}

function EventDetailSheet({
  open,
  event,
  onClose,
}: {
  open: boolean;
  event: SocietyEvent;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={event.title} side="bottom">
      <div className="space-y-3.5">
        <Banner event={event} onClick={() => {}} />
        <div className="flex flex-wrap gap-2">
          {event.event_date && (
            <span className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600">
              <CalendarDays size={13} /> {formatDate(event.event_date)}
              {event.event_time ? ` · ${event.event_time}` : ''}
            </span>
          )}
          {event.venue && (
            <span className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600">
              <MapPin size={13} /> {event.venue}
            </span>
          )}
        </div>
        {event.description && (
          <p className="text-[13px] leading-relaxed text-slate-600">{event.description}</p>
        )}
        <ChiefGuestCard event={event} />
      </div>
    </Sheet>
  );
}
