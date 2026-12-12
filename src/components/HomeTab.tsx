import { useEffect, useState } from 'react';
import { Trophy, Users, MapPin, CalendarDays, ChevronRight, Clock3, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent, EventRegistration } from '@/lib/types';
import { Countdown } from './Countdown';
import { QRPassCard } from './QRPassCard';
import { PrimaryButton, ErrorBanner } from './ui';

export function HomeTab({ profile }: { profile: Profile }) {
  const [flagship, setFlagship] = useState<SocietyEvent | null>(null);
  const [pending, setPending] = useState<SocietyEvent[]>([]);
  const [registration, setRegistration] = useState<EventRegistration | null>(null);
  const [totalReg, setTotalReg] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('events').select('*').order('event_date', { ascending: true }).then(({ data }) => {
      if (!data) return;
      setFlagship(data.find((e) => e.is_flagship) ?? null);
      setPending(data.filter((e) => !e.is_flagship && e.status === 'pending').slice(0, 3));
    });
  }, []);

  useEffect(() => {
    if (!flagship) return;
    supabase
      .from('event_registrations')
      .select('*')
      .eq('event_id', flagship.id)
      .then(({ data }) => {
        if (!data) return;
        setTotalReg(data.length);
        setRegistration(data.find((r) => r.user_id === profile.id) ?? null);
      });
  }, [flagship, profile.id]);

  async function register() {
    if (!flagship) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabase
      .from('event_registrations')
      .insert({ event_id: flagship.id })
      .select()
      .maybeSingle();
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setRegistration(data);
    setTotalReg((n) => n + 1);
  }

  if (!flagship) {
    return (
      <div className="px-5 pt-4">
        <div className="h-40 animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 pb-4">
      {error && <ErrorBanner message={error} />}

      {/* Flagship live event card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 shadow-xl shadow-navy-900/20">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/15 blur-2xl" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live
            </span>
            <span className="font-mono-cnic text-[10px] tracking-widest text-slate-300">14–16 DEC 2026</span>
          </div>

          <h3 className="font-display mt-3 text-xl font-extrabold leading-tight text-white">
            {flagship.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-slate-300">
            <MapPin size={12} /> Chella Ground, UAJK · 9:30 AM daily
          </p>

          {flagship.chief_guest_name && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/10 p-3">
              {flagship.chief_guest_photo ? (
                <img src={flagship.chief_guest_photo} alt={flagship.chief_guest_name} className="h-11 w-11 rounded-xl border-2 border-gold-400/60 object-cover" />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-500 text-navy-900">
                  <Crown size={18} />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-gold-400">Mehman-e-Khasoosi</p>
                <p className="truncate text-[13px] font-extrabold text-white">{flagship.chief_guest_name}</p>
                {flagship.chief_guest_title && <p className="truncate text-[10px] text-slate-300">{flagship.chief_guest_title}</p>}
              </div>
            </div>
          )}

          <div className="mt-4">
            <Countdown targetISO="2026-12-14T09:30:00+05:00" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="font-mono-cnic text-xl font-bold text-electric-400">{totalReg}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">Registered</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold text-gold-400">
                <Trophy size={16} /> Electrical · Biomedical
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">Departments</p>
            </div>
          </div>

          {registration ? (
            <div className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-center text-[13px] font-bold text-emerald-300">
              You are registered — pass below
            </div>
          ) : (
            <PrimaryButton onClick={register} disabled={busy} className="mt-4">
              {busy ? 'Registering…' : 'One-Tap Registration'}
            </PrimaryButton>
          )}
        </div>
      </div>

      {/* QR Entry Pass */}
      {registration && (
        <QRPassCard profile={profile} event={{ id: flagship.id, title: flagship.title }} />
      )}

      {/* Upcoming events preview */}
      <div>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h4 className="font-display text-[15px] font-extrabold text-navy-900">Coming Up</h4>
          <span className="text-[12px] font-semibold text-royal-700">See all</span>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {pending.map((e) => (
            <div key={e.id} className="w-56 shrink-0 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-royal-700">
                <Clock3 size={11} /> {e.event_date ? new Date(e.event_date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'TBA'}
              </div>
              <p className="font-display mt-1.5 line-clamp-2 text-[13px] font-bold text-navy-900">{e.title}</p>
              <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{e.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <StatChip icon={<Users size={14} />} label="Members" value="120+" />
        <StatChip icon={<CalendarDays size={14} />} label="Events" value={String(pending.length + 1)} />
        <StatChip icon={<Trophy size={14} />} label="Trophy" value="Chella" />
      </div>
    </div>
  );
}

function StatChip({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-white px-2 py-3 shadow-sm">
      <span className="text-royal-700">{icon}</span>
      <span className="font-display mt-1 text-[13px] font-extrabold text-navy-900">{value}</span>
      <span className="text-[10px] font-medium text-slate-500">{label}</span>
    </div>
  );
}
