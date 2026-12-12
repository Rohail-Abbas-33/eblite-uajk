import { useEffect, useState } from 'react';
import {
  CalendarDays, MapPin, Copy, Check, Rocket, Upload, ImageIcon, ChevronDown, Megaphone,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { PrimaryButton, ErrorBanner, OkBanner } from './ui';

export function EventsTab({ profile }: { profile: Profile }) {
  const [events, setEvents] = useState<SocietyEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('events').select('*').order('event_date', { ascending: true }).then(({ data, error }) => {
      if (error) setError(error.message);
      if (data) setEvents(data);
    });
  }, []);

  const flagship = events.find((e) => e.is_flagship);
  const rest = events.filter((e) => !e.is_flagship);

  function refresh(id: string, patch: Partial<SocietyEvent>) {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  return (
    <div className="space-y-4 px-4 pb-4">
      <ErrorBanner message={error} />
      {flagship && <FlagshipCard event={flagship} profile={profile} onPatch={(p) => refresh(flagship.id, p)} />}
      {rest.map((e) => (
        <EventCard key={e.id} event={e} profile={profile} onPatch={(p) => refresh(e.id, p)} />
      ))}
    </div>
  );
}

function FlagshipCard({
  event,
  onPatch,
}: {
  event: SocietyEvent;
  profile: Profile;
  onPatch: (p: Partial<SocietyEvent>) => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 shadow-xl">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Flagship
      </span>
      <h3 className="font-display mt-3 text-xl font-extrabold text-white">{event.title}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-300">
        <MapPin size={12} /> Chella Ground, UAJK
      </p>
      <MatchSchedule />
    </div>
  );
}

function MatchSchedule() {
  const days = [
    { date: 'Mon 14 Dec', label: 'Opening + Group Stage', detail: 'Inauguration at 9:30 AM, followed by 6 group matches.' },
    { date: 'Tue 15 Dec', label: 'Semi Finals', detail: 'EE sessions clash 9:30 AM; BMET sessions clash 2:00 PM.' },
    { date: 'Wed 16 Dec', label: 'Grand Final + Prize Ceremony', detail: 'Final at 9:30 AM, trophy and awards at 1:00 PM.' },
  ];
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-4 rounded-2xl bg-white/10 p-3.5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between">
        <span className="flex items-center gap-2 text-[12px] font-bold text-white">
          <CalendarDays size={14} /> 3-Day Match Schedule
        </span>
        <ChevronDown size={16} className={`text-slate-300 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
          {days.map((d) => (
            <div key={d.date} className="flex gap-3">
              <span className="font-mono-cnic w-[72px] shrink-0 text-[10px] font-semibold leading-tight text-electric-400">{d.date}</span>
              <div>
                <p className="text-[12px] font-bold text-white">{d.label}</p>
                <p className="text-[11px] text-slate-300">{d.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EventCard({
  event,
  profile,
  onPatch,
}: {
  event: SocietyEvent;
  profile: Profile;
  onPatch: (p: Partial<SocietyEvent>) => void;
}) {
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  function whatsappText(): string {
    return [
      `*${event.title}* — EBLITE (EE & BMET Joint Society, UAJK)`,
      event.description ?? '',
      event.event_date ? `Date: ${formatDate(event.event_date)}` : '',
      event.event_time ? `Time: ${event.event_time}` : '',
      event.venue ? `Venue: ${event.venue}` : '',
      '',
      'All EE & BMET students are requested to join. — EBLITE Leadership',
    ].filter(Boolean).join('\n');
  }

  async function launch() {
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from('events')
      .update({ status: 'live', whatsapp_text: whatsappText() })
      .eq('id', event.id);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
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

  async function uploadPoster(file: File) {
    setBusy(true);
    setError(null);
    const path = `posters/${profile.id}/${event.id}-${Date.now()}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file);
    if (upError) {
      setBusy(false);
      setError(upError.message);
      return;
    }
    const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 365);
    const posterUrl = data?.signedUrl ?? null;
    const { error: dbError } = await supabase.from('events').update({ poster_url: posterUrl }).eq('id', event.id);
    setBusy(false);
    if (dbError) {
      setError(dbError.message);
      return;
    }
    onPatch({ poster_url: posterUrl });
    setShowUpload(false);
  }

  const statusStyle =
    event.status === 'live'
      ? 'bg-red-500/10 text-red-600 border-red-200'
      : event.status === 'completed'
        ? 'bg-emerald-500/10 text-emerald-700 border-emerald-200'
        : 'bg-amber-500/10 text-amber-700 border-amber-200';

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      {event.poster_url && (
        <img src={event.poster_url} alt={`${event.title} poster`} className="h-36 w-full object-cover" />
      )}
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
        {event.description && <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{event.description}</p>}
        {event.venue && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
            <MapPin size={11} /> {event.venue}
          </p>
        )}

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
              onClick={() => setShowUpload(!showUpload)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12px] font-bold text-slate-600 transition active:scale-[0.98]"
            >
              <ImageIcon size={13} /> {event.poster_url ? 'Change Poster' : 'Upload Poster'}
            </button>
            <button
              onClick={copyWA}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] font-bold text-emerald-700 transition active:scale-[0.98]"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied!' : 'Copy WhatsApp Announcement'}
            </button>
          </div>
        )}

        {isLeader && showUpload && (
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-4 text-[12px] font-semibold text-slate-500">
            <Upload size={14} /> Choose image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadPoster(e.target.files[0])}
            />
          </label>
        )}
      </div>
    </div>
  );
}
