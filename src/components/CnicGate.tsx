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
    const digitsOnly = cnic.replace(/\D/g, '');
    if (!isValidCNIC(cnic) && digitsOnly.length !== 13) {
      setError('CNIC must be in XXXXX-XXXXXXX-X format (13 digits).');
      return;
    }

    setBusy(true);
    const normalizedRole = roleName.toLowerCase();
    const isVicePresident =
      normalizedRole.includes('vice president') || normalizedRole.includes('vice_president');

    // 1. Try verifying existing CNIC first
    const { data, error: rpcError } = await supabase.rpc('verify_cnic', { p_cnic: cnic });

    if (!rpcError && data) {
      setBusy(false);
      onSuccess();
      return;
    }

    // 2. If assigned as Vice President and no prior CNIC matches, save & verify VP CNIC
    if (isVicePresident) {
      const { error: vpErr } = await supabase.rpc('submit_vp_cnic', { p_cnic: digitsOnly });
      if (vpErr) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData.user) {
          const { error: updErr } = await supabase
            .from('profiles')
            .update({ cnic: digitsOnly, role: 'vice_president' })
            .eq('id', authData.user.id);

          await supabase
            .from('public_profiles')
            .update({ role: 'vice_president' })
            .eq('id', authData.user.id);

          setBusy(false);
          if (updErr) {
            setError(updErr.message || vpErr.message);
            return;
          }
          onSuccess();
          return;
        }
        setBusy(false);
        setError(vpErr.message);
        return;
      }

      setBusy(false);
      onSuccess();
      return;
    }

    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setError('CNIC does not match our records. Verification failed.');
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
            Enter and confirm your 13-digit CNIC to unlock your dashboard.
          </p>
        </div>
        <div className="flex flex-col gap-3.5">
          <ErrorBanner message={error} />
          <Field label="CNIC Number" mono>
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