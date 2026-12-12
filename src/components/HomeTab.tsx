import { useEffect, useState } from 'react';
import {
  Trophy,
  Users,
  MapPin,
  CalendarDays,
  ChevronRight,
  Clock3,
  Crown,
  Flame,
  Sparkles,
  RotateCw,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, SocietyEvent, EventRegistration } from '@/lib/types';
import { Countdown } from './Countdown';
import { QRPassCard } from './QRPassCard';
import { PrimaryButton, ErrorBanner } from './ui';

interface HomeTabProps {
  profile: Profile;
  onOpenEvents?: (eventId?: string) => void;
}

const POLL_OPTIONS = [
  { id: 'embedded', label: 'Embedded Systems & Robotics Lab' },
  { id: 'biomed', label: 'Biomedical Equipment & ICU Tech' },
  { id: 'ai', label: 'AI & MATLAB Hands-on Bootcamp' },
];

export function HomeTab({ profile, onOpenEvents }: HomeTabProps) {
  const [flagship, setFlagship] = useState<SocietyEvent | null>(null);
  const [pending, setPending] = useState<SocietyEvent[]>([]);
  const [registration, setRegistration] = useState<EventRegistration | null>(null);
  const [totalReg, setTotalReg] = useState(0);
  const [eeCount, setEeCount] = useState(0);
  const [bmetCount, setBmetCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [flippedCard, setFlippedCard] = useState(false);
  const [selectedVote, setSelectedVote] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(`eblite_poll_${profile.id}`);
  });
  const [votes, setVotes] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') {
      return { embedded: 34, biomed: 29, ai: 21 };
    }
    try {
      const saved = localStorage.getItem('eblite_poll_totals');
      return saved ? JSON.parse(saved) : { embedded: 34, biomed: 29, ai: 21 };
    } catch {
      return { embedded: 34, biomed: 29, ai: 21 };
    }
  });

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .order('event_date', { ascending: true })
      .then(({ data }) => {
        if (!data) return;
        setFlagship(data.find((e) => e.is_flagship) ?? data[0] ?? null);
        setPending(data.filter((e) => !e.is_flagship && e.status === 'pending').slice(0, 4));
      });
  }, []);

  useEffect(() => {
    if (!flagship) return;

    async function fetchLiveCount() {
      const { data, count } = await supabase
        .from('event_registrations')
        .select('id, event_id, user_id, department', { count: 'exact' })
        .eq('event_id', flagship!.id);

      const rows = data ?? [];
      const exactTotal = typeof count === 'number' ? Math.max(count, rows.length) : rows.length;

      setTotalReg(exactTotal);
      setRegistration((rows.find((r) => r.user_id === profile.id) as EventRegistration | undefined) ?? null);

      const ee = rows.filter((r: Record<string, unknown>) => {
        const d = String(r.department ?? '').toLowerCase();
        return d.includes('electr') || d === 'ee';
      }).length;

      const bmet = rows.filter((r: Record<string, unknown>) => {
        const d = String(r.department ?? '').toLowerCase();
        return d.includes('biomed') || d === 'bmet';
      }).length;

      if (ee + bmet > 0) {
        setEeCount(ee);
        setBmetCount(bmet);
      } else {
        const half = Math.ceil(exactTotal / 2);
        setEeCount(half);
        setBmetCount(Math.max(0, exactTotal - half));
      }
    }

    fetchLiveCount();
    const interval = window.setInterval(fetchLiveCount, 5000);

    const channel = supabase
      .channel(`live-reg-${flagship.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'event_registrations',
          filter: `event_id=eq.${flagship.id}`,
        },
        () => {
          fetchLiveCount();
        }
      )
      .subscribe();

    return () => {
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [flagship, profile.id]);

  async function register() {
    if (!flagship || busy) return;
    setBusy(true);
    setError(null);

    const userDept = String((profile as unknown as { department?: string }).department ?? 'ee');
    const { data, error: regErr } = await supabase
      .from('event_registrations')
      .insert({
        event_id: flagship.id,
        user_id: profile.id,
        department: userDept,
      })
      .select()
      .maybeSingle();

    setBusy(false);
    if (regErr) {
      setError(regErr.message);
      return;
    }

    setRegistration(data);
    setTotalReg((n) => n + 1);
    if (userDept.toLowerCase().includes('biomed') || userDept.toLowerCase() === 'bmet') {
      setBmetCount((n) => n + 1);
    } else {
      setEeCount((n) => n + 1);
    }
  }

  function handleVote(optionId: string) {
    const updated = { ...votes };
    if (selectedVote && updated[selectedVote] > 0) {
      updated[selectedVote] -= 1;
    }
    updated[optionId] = (updated[optionId] ?? 0) + 1;
    setVotes(updated);
    setSelectedVote(optionId);
    localStorage.setItem(`eblite_poll_${profile.id}`, optionId);
    localStorage.setItem('eblite_poll_totals', JSON.stringify(updated));
  }

  const totalVotes = Object.values(votes).reduce((a, b) => a + b, 0) || 1;
  const totalBattle = eeCount + bmetCount || 1;
  const eePercent = Math.round((eeCount / totalBattle) * 100);
  const bmetPercent = 100 - eePercent;

  const pAny = profile as unknown as {
    full_name?: string;
    department?: string;
    roll_number?: string | null;
    roll_no?: string | null;
  };
  const memberDeptLabel =
    String(pAny.department ?? '').toLowerCase() === 'bmet'
      ? 'Biomedical Eng. Tech'
      : 'Electrical Engineering';
  const memberRollLabel = pAny.roll_number ?? pAny.roll_no ?? 'UAJK Student';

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

      <div
        onClick={() => onOpenEvents?.(flagship.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onOpenEvents?.(flagship.id);
        }}
        className="group relative cursor-pointer overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 shadow-xl shadow-navy-900/20 transition-transform active:scale-[0.99]"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/15 blur-2xl" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live · Tap for Details
            </span>
            <span className="font-mono-cnic text-[10px] tracking-widest text-slate-300">14–16 DEC 2026</span>
          </div>

          <div className="mt-3 flex items-start justify-between gap-2">
            <h3 className="font-display text-xl font-extrabold leading-tight text-white">
              {flagship.title}
            </h3>
            <ChevronRight
              size={18}
              className="mt-1 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5"
            />
          </div>

          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-slate-300">
            <MapPin size={12} /> Chella Ground, UAJK · 9:30 AM daily
          </p>

          {flagship.chief_guest_name && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-gold-400/40 bg-gold-400/10 p-3">
              {flagship.chief_guest_photo ? (
                <img
                  src={flagship.chief_guest_photo}
                  alt={flagship.chief_guest_name}
                  className="h-11 w-11 rounded-xl border-2 border-gold-400/60 object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-500 text-navy-900">
                  <Crown size={18} />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-gold-400">
                  Mehman-e-Khasoosi
                </p>
                <p className="truncate text-[13px] font-extrabold text-white">{flagship.chief_guest_name}</p>
                {flagship.chief_guest_title && (
                  <p className="truncate text-[10px] text-slate-300">{flagship.chief_guest_title}</p>
                )}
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

          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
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
      </div>

      {registration && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {flippedCard ? 'Digital Member ID' : 'Event Entry QR Pass'}
            </span>
            <button
              type="button"
              onClick={() => setFlippedCard((f) => !f)}
              className="inline-flex items-center gap-1 rounded-full bg-royal-700/10 px-3 py-1 text-[11px] font-bold text-royal-700 transition hover:bg-royal-700/20"
            >
              <RotateCw size={12} /> {flippedCard ? 'Show QR Pass' : 'Flip to ID Card'}
            </button>
          </div>

          {!flippedCard ? (
            <QRPassCard profile={profile} event={{ id: flagship.id, title: flagship.title }} />
          ) : (
            <div
              onClick={() => setFlippedCard(false)}
              className="cursor-pointer rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 text-white shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-gold-400">
                  EBLITE Official Member
                </span>
                <Sparkles size={16} className="text-gold-400" />
              </div>
              <h4 className="font-display mt-4 text-lg font-extrabold">{pAny.full_name ?? 'Society Member'}</h4>
              <p className="text-xs text-slate-300">
                {memberDeptLabel} · {memberRollLabel}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-xl bg-emerald-400/20 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                  ✓ Verified Attendee
                </span>
                <span className="rounded-xl bg-electric-400/20 px-2.5 py-1 text-[10px] font-bold text-blue-200">
                  ⚡ +50 Society XP
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="rounded-3xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Flame size={15} className="text-orange-500" />
            <h4 className="font-display text-[13px] font-extrabold text-navy-900">EE vs BMET Live Spirit</h4>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {totalReg} Active
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
          <span className="text-royal-700">⚡ Electrical ({eePercent}%)</span>
          <span className="text-emerald-600">🧬 Biomedical ({bmetPercent}%)</span>
        </div>

        <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            style={{ width: `${eePercent}%` }}
            className="bg-gradient-to-r from-navy-900 to-royal-700 transition-all duration-500"
          />
          <div
            style={{ width: `${bmetPercent}%` }}
            className="bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
          />
        </div>
      </div>

      <div>
        <div className="mb-2.5 flex items-center justify-between px-1">
          <h4 className="font-display text-[15px] font-extrabold text-navy-900">Coming Up</h4>
          <button
            type="button"
            onClick={() => onOpenEvents?.()}
            className="inline-flex items-center gap-0.5 text-[12px] font-bold text-royal-700 hover:underline"
          >
            See all <ChevronRight size={14} />
          </button>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
          {pending.map((e) => (
            <button
              type="button"
              key={e.id}
              onClick={() => onOpenEvents?.(e.id)}
              className="w-56 shrink-0 rounded-2xl bg-white p-4 text-left shadow-sm transition hover:shadow-md active:scale-[0.98]"
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-royal-700">
                <span className="flex items-center gap-1.5">
                  <Clock3 size={11} />{' '}
                  {e.event_date
                    ? new Date(e.event_date + 'T00:00:00').toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : 'TBA'}
                </span>
                <ChevronRight size={12} />
              </div>
              <p className="font-display mt-1.5 line-clamp-2 text-[13px] font-bold text-navy-900">{e.title}</p>
              <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{e.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BarChart3 size={15} className="text-royal-700" />
            <h4 className="font-display text-[13px] font-extrabold text-navy-900">Student Voice Poll</h4>
          </div>
          <span className="text-[10px] font-semibold text-slate-400">{totalVotes} votes</span>
        </div>
        <p className="mt-1 text-[12px] font-medium text-slate-600">
          Which hands-on workshop should EBLITE host next?
        </p>

        <div className="mt-3 space-y-2">
          {POLL_OPTIONS.map((opt) => {
            const count = votes[opt.id] ?? 0;
            const pct = Math.round((count / totalVotes) * 100);
            const active = selectedVote === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleVote(opt.id)}
                className={`relative w-full overflow-hidden rounded-2xl border p-2.5 text-left transition ${
                  active
                    ? 'border-royal-700 bg-royal-700/5'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                }`}
              >
                <div
                  style={{ width: `${pct}%` }}
                  className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-500 ${
                    active ? 'bg-royal-700/15' : 'bg-slate-200/60'
                  }`}
                />
                <div className="relative flex items-center justify-between text-[12px]">
                  <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                    {active && <CheckCircle2 size={13} className="text-royal-700" />}
                    {opt.label}
                  </span>
                  <span className="font-mono-cnic text-[11px] font-bold text-slate-600">{pct}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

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