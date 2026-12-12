import { useEffect, useState } from 'react';
import { Moon, Sun, Bell, LogOut, Zap, Activity } from 'lucide-react';
import type { Profile } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/types';
import { roleTheme } from '@/lib/format';

export function HeaderCard({
  profile,
  dark,
  onToggleDark,
  onSignOut,
}: {
  profile: Profile;
  dark: boolean;
  onToggleDark: () => void;
  onSignOut: () => void;
}) {
  const theme = roleTheme(profile.role);
  const isEE = profile.department === 'ee';

  return (
    <div className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-b from-navy-950 via-navy-900 to-royal-700 px-5 pb-14 pt-5">
      <div className="pointer-events-none absolute inset-0 ebl-grid opacity-60" />
      <div className="pointer-events-none absolute -top-16 right-[-2rem] h-48 w-48 rounded-full bg-electric-400/25 blur-3xl animate-aurora-2" />
      <div className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-electric-400">
              <Zap size={16} strokeWidth={2.4} />
            </span>
            <span className="font-display text-[15px] font-extrabold tracking-wide text-white">EBLITE</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleDark}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition active:scale-[0.98]"
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition active:scale-[0.98]">
              <Bell size={16} />
            </button>
            <button
              onClick={onSignOut}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition active:scale-[0.98]"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3.5">
          <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-lg ${isEE ? 'bg-gradient-to-br from-electric-500 to-royal-700' : 'bg-gradient-to-br from-gold-400 to-royal-600'}`}>
            {profile.full_name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display truncate text-lg font-extrabold text-white">{profile.full_name}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white">
                {isEE ? <Zap size={10} /> : <Activity size={10} />}
                {isEE ? 'Electrical Engineering' : 'Biomedical Engineering Technology'}
              </span>
              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${theme.badge}`}>
                {ROLE_LABELS[profile.role]}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function useDarkMode() {
  const [dark, setDark] = useState(() => localStorage.getItem('eblite-theme') === 'dark');
  useEffect(() => {
    localStorage.setItem('eblite-theme', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  return { dark, toggle: () => setDark(!dark) };
}
