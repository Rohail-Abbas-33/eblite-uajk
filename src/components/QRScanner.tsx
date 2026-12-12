import { useEffect, useRef, useState } from 'react';
import { ScanLine, Keyboard, CheckCircle2, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Sheet } from './Sheet';
import { PrimaryButton, TextField, ErrorBanner } from './ui';
import type { PublicProfile } from '@/lib/types';

interface ScanResult {
  ok: boolean;
  name: string;
  roll: string;
  dept: string;
  time: string;
  reason?: string;
}

type Html5QrcodeLike = {
  start: (
    cameraId: string,
    config: { fps: number; qrbox: number },
    onSuccess: (text: string) => void,
    onError: () => void
  ) => Promise<void>;
  stop: () => Promise<void>;
  clear: () => void;
};

export function QRScanner({
  open,
  onClose,
  eventId,
}: {
  open: boolean;
  onClose: () => void;
  eventId: string;
}) {
  const [manual, setManual] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const scannerRef = useRef<Html5QrcodeLike | null>(null);
  const divRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
      return;
    }
    setResult(null);
    setError(null);
    let cancelled = false;

    (async () => {
      try {
        const mod = await import('html5-qrcode');
        if (cancelled || !divRef.current) return;
        const scanner = new mod.Html5Qrcode('qr-reader') as unknown as Html5QrcodeLike;
        scannerRef.current = scanner;
        await scanner.start(
          JSON.parse('{"facingMode":"environment"}') as never,
          { fps: 10, qrbox: 220 } as never,
          (text) => {
            verify(text);
          },
          () => {}
        );
        setCameraReady(true);
      } catch {
        setError('Camera not available — use manual code entry below.');
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function verify(payload: string) {
    setError(null);
    let parsed: { event?: string; user?: string };
    try {
      parsed = JSON.parse(payload);
    } catch {
      setResult({ ok: false, name: 'Unknown', roll: '—', dept: '—', time: nowTime(), reason: 'Not a valid EBLITE pass.' });
      return;
    }
    if (parsed.event !== eventId || !parsed.user) {
      setResult({ ok: false, name: 'Unknown', roll: '—', dept: '—', time: nowTime(), reason: 'Pass is for a different event.' });
      return;
    }

    const { data: existing } = await supabase
      .from('event_checkins')
      .select('id')
      .eq('event_id', eventId)
      .eq('user_id', parsed.user)
      .maybeSingle();
    if (existing) {
      setResult({ ok: false, name: 'Duplicate', roll: '—', dept: '—', time: nowTime(), reason: 'Already used / checked in.' });
      return;
    }

    const { data: reg } = await supabase
      .from('event_registrations')
      .select('id')
      .eq('event_id', eventId)
      .eq('user_id', parsed.user)
      .maybeSingle();
    if (!reg) {
      setResult({ ok: false, name: 'Unknown', roll: '—', dept: '—', time: nowTime(), reason: 'Not registered for this event.' });
      return;
    }

    const { data: prof } = await supabase
      .from('public_profiles')
      .select('*')
      .eq('id', parsed.user)
      .maybeSingle();
    const person = prof as PublicProfile | null;

    const { error: insError } = await supabase
      .from('event_checkins')
      .insert({ event_id: eventId, user_id: parsed.user });
    if (insError) {
      setError(insError.message);
      return;
    }
    setResult({
      ok: true,
      name: person?.full_name ?? 'Registered member',
      roll: person?.roll_number ?? '—',
      dept: person?.department === 'bmet' ? 'Biomedical Engineering Technology' : 'Electrical Engineering',
      time: nowTime(),
    });
  }

  return (
    <Sheet open={open} onClose={onClose} title="Scan QR Entry Pass">
      <div className="space-y-4">
        <div id="qr-reader" ref={divRef} className="overflow-hidden rounded-2xl bg-navy-950" />
        {!cameraReady && !error && (
          <p className="text-center text-[12px] text-slate-400">Starting camera…</p>
        )}

        <ErrorBanner message={error} />

        {result && (
          <div
            className={`rounded-2xl border p-4 text-center ${
              result.ok
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-red-200 bg-red-50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              {result.ok ? (
                <CheckCircle2 size={20} className="text-emerald-600" />
              ) : (
                <XCircle size={20} className="text-red-500" />
              )}
              <p className={`font-display text-[16px] font-extrabold ${result.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {result.ok ? 'VERIFIED ENTRY' : 'INVALID / ALREADY USED'}
              </p>
            </div>
            {result.ok && (
              <div className="mt-2 space-y-0.5">
                <p className="text-[14px] font-bold text-navy-900">{result.name}</p>
                <p className="font-mono-cnic text-[12px] text-slate-600">
                  {result.roll} · {result.dept}
                </p>
                <p className="font-mono-cnic text-[11px] text-slate-400">Checked in at {result.time}</p>
              </div>
            )}
            {!result.ok && result.reason && (
              <p className="mt-1 text-[12px] text-red-500">{result.reason}</p>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-dashed border-slate-200 p-4">
          <p className="flex items-center gap-2 text-[12px] font-bold text-slate-600">
            <Keyboard size={14} /> Manual code entry
          </p>
          <div className="mt-2.5 flex gap-2">
            <TextField
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Paste pass code…"
              className="flex-1"
            />
            <button
              onClick={() => verify(manual.trim())}
              disabled={!manual.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-royal-700 px-4 text-[13px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
            >
              <ScanLine size={15} /> Verify
            </button>
          </div>
        </div>

        <PrimaryButton
          onClick={() => {
            setResult(null);
            setManual('');
          }}
        >
          Scan Next Pass
        </PrimaryButton>
      </div>
    </Sheet>
  );
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
