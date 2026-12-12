import { useEffect, useState } from 'react';
import { Users2, Pencil, Camera, UserCog, UserMinus } from 'lucide-react';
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

export function LeadershipSection({ profile }: { profile: Profile }) {
  const [members, setMembers] = useState<LeaderMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LeaderMember | null>(null);
  const [removing, setRemoving] = useState<LeaderMember | null>(null);
  const isPresident = profile.role === 'president';
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data, error } = await supabase
      .from('leader_members')
      .select('*')
      .order('tier')
      .order('sort_order');
    if (error) setError(error.message);
    if (data) setMembers(data);
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
        <Users2 size={16} className="text-royal-700" /> Leadership &amp; Society Wings
      </p>
      <ErrorBanner message={error} />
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
        onSaved={load}
      />

      <UnassignSheet
        member={removing}
        onClose={() => setRemoving(null)}
        onSaved={load}
      />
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
  onClose,
  onSaved,
}: {
  member: LeaderMember | null;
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
    const path = `avatars/leaders/${member.id}-${Date.now()}`;
    const { error: upError } = await supabase.storage.from('media').upload(path, file, { upsert: true });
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
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-100 text-[9px] font-bold uppercase text-slate-400">
                Photo Soon
              </span>
            )}
            <label className="mt-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-[11px] font-bold text-slate-600 transition active:scale-[0.98]">
              <Camera size={12} /> Upload Photo
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
            </label>
          </div>
          <ErrorBanner message={error} />
          <OkBanner message={ok} />
          <Field label="Full Name">
            <TextField value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Office bearer's full name" />
          </Field>
          <Field label="Designation">
            <TextField value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. Treasurer, Finance Team Member" />
          </Field>
          <PrimaryButton onClick={save} disabled={busy}>
            <span className="flex items-center justify-center gap-2">
              <UserCog size={16} /> {busy ? 'Saving…' : 'Save Office Bearer'}
            </span>
          </PrimaryButton>
        </div>
      )}
    </Sheet>
  );
}
