import { useEffect, useState } from 'react';

export function Countdown({ targetISO }: { targetISO: string }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const diff = Math.max(0, new Date(targetISO).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  const units: [string, number][] = [
    ['Days', days],
    ['Hrs', hours],
    ['Min', mins],
    ['Sec', secs],
  ];

  return (
    <div className="flex items-center gap-2">
      {units.map(([label, value]) => (
        <div key={label} className="flex min-w-[3.4rem] flex-col items-center rounded-xl bg-white/10 px-2 py-1.5">
          <span className="font-mono-cnic text-lg font-bold leading-none text-white">
            {String(value).padStart(2, '0')}
          </span>
          <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-300">{label}</span>
        </div>
      ))}
    </div>
  );
}
