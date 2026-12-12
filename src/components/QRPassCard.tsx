import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ScanLine, Download } from 'lucide-react';
import type { Profile } from '@/lib/types';
import type { SocietyEvent } from '@/lib/types';

export function QRPassCard({
  profile,
  event,
}: {
  profile: Profile;
  event: Pick<SocietyEvent, 'id' | 'title'>;
}) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    QRCode.toDataURL(
      JSON.stringify({ app: 'EBLITE', event: event.id, user: profile.id, roll: profile.roll_number }),
      { width: 400, margin: 1, color: { dark: '#09152E', light: '#FFFFFF' } }
    ).then(setQr);
  }, [event.id, profile.id, profile.roll_number]);

  const payload = qr ? { qr, name: profile.full_name, roll: profile.roll_number, dept: profile.department, event: event.title } : null;
  return (
    <div>
      {payload ? <HoloPass {...payload} /> : (
        <div className="holo-shimmer h-56 animate-pulse rounded-3xl bg-white/10" />
      )}
    </div>
  );
}

function HoloPass({
  qr,
  name,
  roll,
  dept,
  event,
}: {
  qr: string;
  name: string;
  roll: string | null;
  dept: string;
  event: string;
}) {
  function download() {
    const link = document.createElement('a');
    link.href = qr;
    link.download = 'eblite-entry-pass.png';
    link.click();
  }

  return (
    <div className="holo-shimmer relative rounded-3xl border border-white/20 bg-gradient-to-br from-navy-800 via-navy-900 to-royal-700 p-5 shadow-2xl shadow-navy-950/40">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-electric-400">Entry Pass</p>
          <h3 className="font-display mt-0.5 max-w-[170px] text-[15px] font-extrabold leading-tight text-white">
            {event}
          </h3>
        </div>
        <ScanLine size={22} className="text-electric-400" />
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="rounded-2xl bg-white p-2 shadow-lg">
          {qr && <img src={qr} alt="Entry QR code" className="h-28 w-28" />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-slate-400">Name</p>
            <p className="truncate text-[13px] font-bold text-white">{name}</p>
          </div>
          <div className="flex gap-3">
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-wider text-slate-400">Roll No</p>
              <p className="font-mono-cnic truncate text-[12px] font-semibold text-white">{roll || '—'}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-slate-400">Department</p>
              <p className="text-[10px] font-semibold leading-tight text-electric-400">
                {dept === 'ee' ? 'Electrical Engineering' : 'Biomedical Engineering Technology'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
        <p className="font-mono-cnic text-[10px] tracking-widest text-slate-400">
          EBLITE · UAJK · 2026
        </p>
        <button
          onClick={download}
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white transition active:scale-[0.98]"
        >
          <Download size={12} /> Save
        </button>
      </div>
    </div>
  );
}
