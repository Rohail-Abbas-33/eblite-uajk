import { useState } from 'react';
import { Upload, Save, Trash2, AlertTriangle, IdCard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, Department } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/types';
import { Sheet } from './Sheet';
import { Field, TextField, DeptPicker, PrimaryButton, ErrorBanner, OkBanner } from './ui';
import { formatCNICMasked } from './profileUtils';

export function ProfileDrawer({
  open,
  onClose,
  profile,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [rollNumber, setRollNumber] = useState(profile.roll_number ?? '');
  const [session, setSession] = useState(profile.session ?? '');
  const [department, setDepartment] = useState<Department>(profile.department);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function uploadPhoto(file: File) {
    setError(null);
    setOk(null);
    const path = `avatars/${profile.id}/${Date.now()}-${file.name}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file, { upsert: true });
    if (upError) {
      setError(upError.message);
      return;
    }
    const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 365);
    if (data?.signedUrl) setAvatarUrl(data.signedUrl);
  }

  async function save() {
    setBusy(true);
    setError(null);
    setOk(null);
    const { error } = await supabase.rpc('update_own_profile', {
      p_full_name: fullName.trim(),
      p_roll_number: rollNumber.trim(),
      p_session: session.trim(),
      p_department: department,
      p_avatar_url: avatarUrl,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setOk('Profile updated.');
    onSaved();
  }

  const initials = profile.full_name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <Sheet open={open} onClose={onClose} title="My Profile">
      <div className="flex flex-col items-center pb-2">
        {avatarUrl ? (
          <img src={avatarUrl} alt="Profile" className="h-20 w-20 rounded-2xl object-cover shadow-lg" />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-royal-600 to-royal-700 text-2xl font-extrabold text-white shadow-lg">
            {initials}
          </span>
        )}
        <label className="mt-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-[11px] font-bold text-slate-600 transition active:scale-[0.98]">
          <Upload size={12} /> Change Photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
        </label>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <span className="rounded-full border border-royal-700/20 bg-royal-700/5 px-2.5 py-0.5 text-[10px] font-bold text-royal-700">
            {ROLE_LABELS[profile.role]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500">
            <IdCard size={10} /> {profile.email}
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3.5">
        <ErrorBanner message={error} />
        <OkBanner message={ok} />
        <Field label="Full Name">
          <TextField value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field label="Department">
          <DeptPicker value={department} onChange={setDepartment} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Roll Number">
            <TextField value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="e.g. 24-EE-021" />
          </Field>
          <Field label="Session">
            <TextField value={session} onChange={(e) => setSession(e.target.value)} placeholder="e.g. 2024–2028" />
          </Field>
        </div>
        {profile.role !== 'student' && (
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <p className="text-[11px] font-semibold text-slate-500">CNIC (verified, hidden)</p>
            <p className="font-mono-cnic mt-0.5 text-[13px] font-bold text-slate-700">{formatCNICMasked()}</p>
          </div>
        )}
        <PrimaryButton onClick={save} disabled={busy || !fullName.trim()}>
          <span className="flex items-center justify-center gap-2">
            <Save size={16} /> {busy ? 'Saving…' : 'Save Changes'}
          </span>
        </PrimaryButton>
      </div>

      <DangerZone onDeleted={() => window.location.reload()} />
    </Sheet>
  );
}

function DangerZone({ onDeleted }: { onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteAccount() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc('delete_own_account');
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    await supabase.auth.signOut();
    onDeleted();
  }

  return (
    <div className="mt-8 rounded-2xl border border-red-200 bg-red-50/60 p-4">
      <p className="flex items-center gap-2 text-[13px] font-extrabold text-red-600">
        <AlertTriangle size={15} /> Danger Zone
      </p>
      {confirming ? (
        <div className="mt-3 space-y-3">
          <p className="text-[12px] leading-relaxed text-red-600">
            This permanently deletes your account, your event registrations and your
            profile. Society records you authored are kept. This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setConfirming(false)}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-[13px] font-bold text-slate-600 transition active:scale-[0.98]"
            >
              Keep My Account
            </button>
            <button
              onClick={deleteAccount}
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-[13px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
            >
              <Trash2 size={14} /> {busy ? 'Deleting…' : 'Delete Forever'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white py-2.5 text-[13px] font-bold text-red-600 transition active:scale-[0.98]"
        >
          <Trash2 size={14} /> Delete My Account
        </button>
      )}
    </div>
  );
}
