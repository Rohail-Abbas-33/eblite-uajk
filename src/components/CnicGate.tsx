import { useState } from 'react';
import { IdCard, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Field, TextField, PrimaryButton, ErrorBanner } from './ui';
import { formatCNIC, isValidCNIC } from '@/lib/format';

export function CnicGate({
  roleName,
  onSuccess,
}: {
  roleName: string;
  onSuccess: () => void;
}) {
  const [cnic, setCnic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!isValidCNIC(cnic)) {
      setError('CNIC must be in XXXXX-XXXXXXX-X format.');
      return;
    }
    setBusy(true);
    const { data, error: rpcError } = await supabase.rpc('verify_cnic', { p_cnic: cnic });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    if (!data) {
      setError('CNIC does not match our records. Verification failed.');
      return;
    }
    onSuccess();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-navy-900 via-navy-800 to-royal-700 px-6">
      <div className="fade-up w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl">
        <div className="mb-5 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-600 to-royal-700 text-white shadow-lg shadow-royal-700/30">
            <ShieldCheck size={26} />
          </span>
          <h2 className="font-display mt-4 text-xl font-extrabold text-navy-900">
            {roleName} Verification
          </h2>
          <p className="mt-1 text-[12px] text-slate-500">
            Confirm your registered CNIC to unlock your dashboard.
          </p>
        </div>
        <div className="flex flex-col gap-3.5">
          <ErrorBanner message={error} />
          <Field label="Registered CNIC" mono>
            <div className="relative">
              <IdCard size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <TextField
                value={cnic}
                onChange={(e) => setCnic(formatCNIC(e.target.value))}
                placeholder="XXXXX-XXXXXXX-X"
                inputMode="numeric"
                className="font-mono-cnic pl-11"
              />
            </div>
          </Field>
          <PrimaryButton onClick={submit} disabled={busy || !cnic}>
            {busy ? 'Verifying…' : 'Verify & Continue'}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
