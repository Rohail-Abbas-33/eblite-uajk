import { useEffect, useState } from 'react';
import { CalendarClock, Upload, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent } from '@/lib/types';
import { Sheet } from './Sheet';
import { Field, TextField, PrimaryButton, ErrorBanner } from './ui';

const STATUSES: { id: SocietyEvent['status']; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'live', label: 'Live' },
  { id: 'completed', label: 'Completed' },
];

export function EventScheduler({
  open,
  onClose,
  event,
  profile,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  event: SocietyEvent | null;
  profile: Profile;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<SocietyEvent['status']>('pending');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [venue, setVenue] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestTitle, setGuestTitle] = useState('');
  const [guestPhoto, setGuestPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (event) {
      setStatus(event.status);
      setDate(event.event_date ?? '');
      setTime(event.event_time ?? '');
      setVenue(event.venue ?? '');
      setBannerUrl(event.banner_url ?? '');
      setGuestName(event.chief_guest_name ?? '');
      setGuestTitle(event.chief_guest_title ?? '');
      setGuestPhoto(event.chief_guest_photo ?? '');
      setError(null);
    }
  }, [event]);

  async function uploadImage(file: File, kind: 'banner' | 'guest') {
    if (!event) return;
    setError(null);
    const path = `posters/${profile.id}/${event.id}-${kind}-${Date.now()}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file, { upsert: true });
    if (upError) {
      setError(upError.message);
      return;
    }
    const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 365);
    if (!data?.signedUrl) return;
    if (kind === 'banner') setBannerUrl(data.signedUrl);
    else setGuestPhoto(data.signedUrl);
  }

  async function save() {
    if (!event) return;
    setBusy(true);
    setError(null);
    const wasPending = event.status === 'pending';
    const { error } = await supabase
      .from('events')
      .update({
        status,
        event_date: date || null,
        event_time: time || null,
        venue: venue.trim() || null,
        banner_url: bannerUrl || null,
        chief_guest_name: guestName.trim() || null,
        chief_guest_title: guestTitle.trim() || null,
        chief_guest_photo: guestPhoto || null,
      })
      .eq('id', event.id);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    // Auto-notify the society when an event goes live or is newly published
    if (status === 'live' && event.status !== 'live') {
      await supabase.from('notifications').insert({
        kind: 'event_live',
        title: `${event.title} is LIVE now!`,
        body: [date, time, venue].filter(Boolean).join(' · ') || 'Join in and show your QR Entry Pass.',
        event_id: event.id,
        created_by: profile.id,
      });
    } else if (wasPending && status === 'upcoming') {
      await supabase.from('notifications').insert({
        kind: 'event_new',
        title: `New event scheduled: ${event.title}`,
        body: [date, time, venue].filter(Boolean).join(' · '),
        event_id: event.id,
        created_by: profile.id,
      });
    }
    setBusy(false);
    onSaved();
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Edit / Schedule Event">
      {event && (
        <div className="space-y-3.5">
          <ErrorBanner message={error} />

          <Field label="Status">
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1">
              {STATUSES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatus(s.id)}
                  className={`rounded-xl py-2 text-[11px] font-bold transition active:scale-[0.98] ${
                    status === s.id ? 'bg-royal-700 text-white shadow' : 'text-slate-500'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Event Date">
              <TextField type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Time">
              <TextField type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Venue">
            <TextField value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="e.g. EE Lab 1, UAJK" />
          </Field>

          <Field label="Event Banner (16:9)">
            {bannerUrl && <img src={bannerUrl} alt="Banner preview" className="mb-2 aspect-video w-full rounded-xl object-cover" />}
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-3.5 text-[12px] font-bold text-slate-500 transition active:scale-[0.98]">
              <Upload size={14} /> {bannerUrl ? 'Change Banner' : 'Upload Banner'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'banner')} />
            </label>
          </Field>

          <div className="rounded-2xl border border-gold-400/40 bg-gold-400/5 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gold-500">
              Mehman-e-Khasoosi (Chief Guest)
            </p>
            <div className="mt-3 space-y-3">
              <Field label="Guest Name">
                <TextField value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="e.g. Prof. Dr. Muhammad Saleem" />
              </Field>
              <Field label="Designation / Title">
                <TextField value={guestTitle} onChange={(e) => setGuestTitle(e.target.value)} placeholder="e.g. Dean, Faculty of Engineering" />
              </Field>
              {guestPhoto && <img src={guestPhoto} alt="Chief guest" className="h-16 w-16 rounded-xl object-cover" />}
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gold-400/50 bg-white py-3 text-[12px] font-bold text-gold-500 transition active:scale-[0.98]">
                <Upload size={14} /> {guestPhoto ? 'Change Photo' : 'Upload Photo'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'guest')} />
              </label>
            </div>
          </div>

          <PrimaryButton onClick={save} disabled={busy}>
            <span className="flex items-center justify-center gap-2">
              <CalendarClock size={16} /> {busy ? 'Saving…' : 'Save Schedule'}
            </span>
          </PrimaryButton>
        </div>
      )}
    </Sheet>
  );
}
