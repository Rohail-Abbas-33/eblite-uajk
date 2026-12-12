import { useEffect, useState } from 'react';
import { Users2, Pencil, Camera, UserCog, UserMinus, ShieldCheck, UserPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, LeaderMember } from '@/lib/types';
import { Sheet } from './Sheet';
import { Field, TextField, PrimaryButton, ErrorBanner, OkBanner } from './ui';

const WINGS: { id: LeaderMember['tier']; label: string; capacity: number }[] = [
  { id: 'supervisor', label: 'Faculty Supervisor', capacity: 1 },
  { id: 'core_2024', label: 'Main Core-Body (2024)', capacity: 7 },
  { id: 'junior_2025', label: 'Junior Core (2025)', capacity: 3 },
  { id: 'junior_2026', label: 'Junior Core (2026)', capacity: 3 },
  { id: 'finance', label: 'Finance Team', capacity: 4 },
  { id: 'secretariat', label: 'General Secretariat', capacity: 3 },
  { id: 'production', label: 'Production Team', capacity: 6 },
];

type RegisteredUser = {
  id: string;
  full_name: string;
  department: string;
  roll_number: string;
  session: string;
  role: string;
};

export function LeadershipSection({ profile }: { profile: Profile }) {
  const [members, setMembers] = useState<LeaderMember[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [selectedVpUserId, setSelectedVpUserId] = useState<string>('');
  const [vpCnic, setVpCnic] = useState<string>('');
  const [busyVp, setBusyVp] = useState<boolean>(false);
  const [statusOk, setStatusOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LeaderMember | null>(null);
  const [removing, setRemoving] = useState<LeaderMember | null>(null);

  const isPresident = profile.role === 'president';
  const isVicePresident = profile.role === 'vice_president';
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  // CNIC is deliberately excluded from public_profiles. The authenticated
  // profile exposes only cnic_token, which is present after verification.
  const [vpCnicVerified, setVpCnicVerified] = useState(Boolean(profile.cnic_token));
  const needsVpCnic = isVicePresident && !vpCnicVerified;

  useEffect(() => {
    setVpCnicVerified(Boolean(profile.cnic_token));
  }, [profile.cnic_token]);

  useEffect(() => {
    loadAll();
  }, [profile.id]);

  async function loadAll() {
    setError(null);
    await Promise.all([loadLeaders(), loadRegisteredUsers()]);
  }

  async function loadLeaders() {
    const { data, error } = await supabase
      .from('leader_members')
      .select('*')
      .order('tier')
      .order('sort_order');
    if (error) setError(error.message);
    if (data) setMembers(data);
  }

  async function loadRegisteredUsers() {
    const { data, error } = await supabase
      .from('public_profiles')
      .select('id, full_name, department, roll_number, session, role')
      .order('full_name', { ascending: true });
    if (error) {
      setError(error.message);
      return;
    }
    const list = (data || []) as RegisteredUser[];
    setRegisteredUsers(list);
    if (!selectedVpUserId && list.length > 0) {
      setSelectedVpUserId(list[0].id);
    }
  }

  async function handleAssignVicePresident() {
    if (!selectedVpUserId) return;
    setBusyVp(true);
    setError(null);
    setStatusOk(null);

    const { error: rpcError } = await supabase.rpc('assign_vice_president', {
      p_target_user_id: selectedVpUserId,
    });

    setBusyVp(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    setStatusOk('Vice President assigned. They will now need to enter their CNIC.');
    await loadRegisteredUsers();
  }

  async function handleSaveVpCnic() {
    const digitsOnly = vpCnic.replace(/\D/g, '');
    if (digitsOnly.length !== 13) {
      setError('Please enter a valid 13-digit CNIC number.');
      return;
    }
    setBusyVp(true);
    setError(null);
    setStatusOk(null);

    const { error: rpcError } = await supabase.rpc('submit_vp_cnic', {
      p_cnic: digitsOnly,
    });

    setBusyVp(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    setVpCnic('');
    setVpCnicVerified(true);
    setStatusOk('Vice President CNIC verified and saved.');
    await loadRegisteredUsers();
  }

  return (
    <div className="space-y-4">
      {/* VP CNIC Prompt for Assigned Vice President */}
      {needsVpCnic && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <p className="font-display flex items-center gap-2 text-[13px] font-extrabold text-navy-900">
            <ShieldCheck size={16} className="text-amber-600" /> Vice President CNIC Required
          </p>
          <p className="mt-1 text-[12px] text-slate-600">
            Enter your 13-digit CNIC number to complete Vice President verification.
          </p>
          <div className="mt-3 flex gap-2">
            <TextField
              value={vpCnic}
              onChange={(e) => setVpCnic(e.target.value)}
              placeholder="e.g. 3520212345671"
            />
            <PrimaryButton onClick={handleSaveVpCnic} disabled={busyVp}>
              {busyVp ? 'Saving…' : 'Save CNIC'}
            </PrimaryButton>
          </div>
        </div>
      )}

      {/* President Direct Vice President Assignment */}
      {isPresident && (
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
            <UserPlus size={16} className="text-royal-700" /> Assign Vice President
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Select any registered user directly to make them Vice President.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <select
              value={selectedVpUserId}
              onChange={(e) => setSelectedVpUserId(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] font-semibold text-navy-900"
            >
              {registeredUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || 'Member'} ({u.roll_number || 'No Roll'} — {u.role})
                </option>
              ))}
            </select>
            <PrimaryButton onClick={handleAssignVicePresident} disabled={busyVp}>
              {busyVp ? 'Assigning…' : 'Make Vice President'}
            </PrimaryButton>
          </div>
        </div>
      )}

      <ErrorBanner message={error} />
      <OkBanner message={statusOk} />

      {/* Leadership & Society Wings */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
          <Users2 size={16} className="text-royal-700" /> Leadership &amp; Society Wings
        </p>
        <div className="mt-3 space-y-5">
          {WINGS.map((wing) => {
            const rows = members.filter((m) => m.tier === wing.id);
            if (rows.length === 0) return null;
            return (
              <div key={wing.id}>
                <p className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  <span>{wing.label}</span>
                  <span>{rows.length} slots</span>
                </p>
                <div className="space-y-2">
                  {rows.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                      {m.photo_url ? (
                        <img src={m.photo_url} alt={m.full_name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-white text-[7px] font-bold uppercase text-slate-400">
                          Photo Soon
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-[13px] font-bold ${m.full_name === 'Slot Open' ? 'text-slate-400' : 'text-navy-900'}`}>
                          {m.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500">{m.role_title}</p>
                      </div>
                      {isLeader && (
                        <div className="flex shrink-0 gap-1.5">
                          <button
                            onClick={() => setEditing(m)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-royal-700/10 text-royal-700 transition active:scale-[0.98]"
                          >
                            <Pencil size={13} />
                          </button>
                          {isPresident && m.full_name !== 'Slot Open' && (
                            <button
                              onClick={() => setRemoving(m)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-red-500 transition active:scale-[0.98]"
                            >
                              <UserMinus size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <LeaderEditSheet
          member={editing}
          onClose={() => setEditing(null)}
          uploaderId={profile.id}
          onSaved={loadAll}
        />

        <UnassignSheet
          member={removing}
          onClose={() => setRemoving(null)}
          onSaved={loadAll}
        />
      </div>

      {/* All Registered Users Visible to Everyone */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="font-display flex items-center justify-between text-[14px] font-extrabold text-navy-900">
          <span>Registered Users</span>
          <span className="text-[11px] font-bold text-slate-400">{registeredUsers.length}</span>
        </p>
        <div className="mt-3 space-y-2">
          {registeredUsers.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[12px]"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-navy-900">{u.full_name || 'Member'}</p>
                <p className="text-[11px] text-slate-500">
                  {(u.department || '').toUpperCase()} · {u.roll_number || 'N/A'} · {u.session || 'N/A'}
                </p>
              </div>
              <span className="ml-2 shrink-0 rounded-lg bg-royal-700/10 px-2 py-1 text-[10px] font-bold uppercase text-royal-700">
                {u.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UnassignSheet({
  member,
  onClose,
  onSaved,
}: {
  member: LeaderMember | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unassign() {
    if (!member) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase
      .from('leader_members')
      .update({ full_name: 'Slot Open', role_title: `${member.tier === 'finance' ? 'Finance Team' : member.tier === 'secretariat' ? 'General Secretariat' : member.tier === 'production' ? 'Production Team' : 'Member'}`, photo_url: null })
      .eq('id', member.id);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    onSaved();
    onClose();
  }

  return (
    <Sheet open={Boolean(member)} onClose={onClose} title="Remove from Slot">
      {member && (
        <div className="space-y-4">
          <ErrorBanner message={error} />
          <p className="text-[13px] leading-relaxed text-slate-600">
            Remove <span className="font-bold text-navy-900">{member.full_name}</span> from{' '}
            <span className="font-bold text-navy-900">{member.role_title}</span>? The slot
            resets to "Slot Open" so it can be re-assigned later.
          </p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-[13px] font-bold text-slate-600 transition active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              onClick={unassign}
              disabled={busy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-[13px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
            >
              <UserMinus size={14} /> {busy ? 'Removing…' : 'Remove'}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

function LeaderEditSheet({
  member,
  uploaderId,
  onClose,
  onSaved,
}: {
  member: LeaderMember | null;
  uploaderId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [fullName, setFullName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    if (member) {
      setFullName(member.full_name === 'Slot Open' ? '' : member.full_name);
      setRoleTitle(member.role_title);
      setPhotoUrl(member.photo_url ?? '');
      setError(null);
      setOk(null);
    }
  }, [member]);

  async function uploadPhoto(file: File) {
    if (!member) return;
    setError(null);
    // Storage policy permits a member to upload only inside avatars/{auth.uid}/.
    const path = `avatars/${uploaderId}/leaders/${member.id}-${Date.now()}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file, { upsert: false });
    if (upError) {
      setError(upError.message);
      return;
    }
    const { data } = await supabase.storage.from('media').createSignedUrl(path, 60 * 60 * 24 * 365);
    if (data?.signedUrl) setPhotoUrl(data.signedUrl);
  }

  async function save() {
    if (!member) return;
    setBusy(true);
    setError(null);
    setOk(null);
    const { error } = await supabase
      .from('leader_members')
      .update({
        full_name: fullName.trim() || 'Slot Open',
        role_title: roleTitle.trim(),
        photo_url: photoUrl || null,
      })
      .eq('id', member.id);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setOk('Saved.');
    onSaved();
    onClose();
  }

  return (
    <Sheet open={Boolean(member)} onClose={onClose} title="Edit Office Bearer">
      {member && (
        <div className="space-y-3.5">
          <div className="flex flex-col items-center">
            {photoUrl ? (
              <img src={photoUrl} alt="Preview" className="h-20 w-20 rounded-2xl object-cover shadow-lg" />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-[10px] font-bold uppercase text-slate-400">
                No Photo
              </span>
            )}
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-royal-700/10 px-3 py-2 text-[12px] font-bold text-royal-700">
              <Camera size={14} /> Upload Photo
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadPhoto(file);
                  event.currentTarget.value = '';
                }}
              />
            </label>
          </div>

          <ErrorBanner message={error} />
          <OkBanner message={ok} />

          <Field label="Full Name">
            <TextField
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Enter full name"
            />
          </Field>
          <Field label="Role / Designation">
            <TextField
              value={roleTitle}
              onChange={(event) => setRoleTitle(event.target.value)}
              placeholder="e.g. President, Finance Secretary"
            />
          </Field>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-[13px] font-bold text-slate-600 transition active:scale-[0.98] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy || !roleTitle.trim()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-royal-700 py-2.5 text-[13px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
            >
              <Pencil size={14} /> {busy ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
