import { useEffect, useState } from 'react';
import { EBLITELogo } from './EBLITELogo';

export function Splash({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFading(true), 1100);
    const t2 = setTimeout(onDone, 1500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-navy-900 transition-opacity duration-400 ${fading ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(30,64,175,0.5),transparent_60%)]" />
      <div className="splash-pop relative flex flex-col items-center">
        <EBLITELogo size={110} />
        <h1 className="font-display mt-6 text-3xl font-extrabold tracking-wide text-white">
          EBLITE
        </h1>
        <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.28em] text-electric-400">
          EE × BMET Joint Society
        </p>
        <p className="mt-1 text-center text-[10px] uppercase tracking-[0.2em] text-slate-400">
          Electrical & Biomedical Engineering · UAJK
        </p>
      </div>
      <div className="absolute bottom-12 flex items-center gap-1.5">
        <span className="h-1.5 w-6 rounded-full bg-electric-400/80" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
      </div>
    </div>
  );
}
