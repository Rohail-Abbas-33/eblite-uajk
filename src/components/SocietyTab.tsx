import { useEffect, useState } from 'react';
import {
  Vault, TrendingUp, TrendingDown, Plus, UserCheck, MessageSquareQuote, ChevronDown, ChevronUp, Users2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, BudgetTransaction, LeaderMember, PublicProfile, SupervisorRemark } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { Field, TextField, PrimaryButton, ErrorBanner, OkBanner } from './ui';

export function SocietyTab({ profile }: { profile: Profile }) {
  const isStudent = profile.role === 'student';
  return (
    <div className="space-y-4 px-4 pb-4">
      {!isStudent && <BudgetVault profile={profile} />}
      {isStudent && <StudentVaultNotice />}
      <LeaderAssign profile={profile} />
      {profile.role === 'supervisor' && <RemarksComposer />}
      <RemarksList />
      <LeadershipHierarchy />
    </div>
  );
}

function StudentVaultNotice() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-700/10 text-royal-700">
        <Vault size={18} />
      </span>
      <div>
        <p className="font-display text-[14px] font-extrabold text-navy-900">Budget Vault</p>
        <p className="text-[11px] text-slate-500">Society finances are visible to leadership and the supervisor only.</p>
      </div>
    </div>
  );
}

function BudgetVault({ profile }: { profile: Profile }) {
  const [txns, setTxns] = useState<BudgetTransaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    supabase.from('budget_transactions').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) setError(error.message);
      if (data) setTxns(data);
    });
  }, []);

  const income = txns.filter((t) => t.kind === 'income').reduce((s, t) => s + Number(t.amount_pkr), 0);
  const expense = txns.filter((t) => t.kind === 'expense').reduce((s, t) => s + Number(t.amount_pkr), 0);

  async function remove(id: string) {
    const { error } = await supabase.from('budget_transactions').delete().eq('id', id);
    if (error) {
      setError(error.message);
      return;
    }
    setTxns((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
            <Vault size={14} /> Budget Vault
          </span>
          {isLeader && (
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-[0.98]"
            >
              <Plus size={13} /> Add
            </button>
          )}
        </div>
        <p className="font-mono-cnic mt-4 text-[2rem] font-bold tracking-tight text-white">
          {formatPKR(income - expense)}
        </p>
        <p className="text-[11px] font-medium text-slate-300">Available balance</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-emerald-400/10 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <TrendingUp size={12} /> Income
            </p>
            <p className="font-mono-cnic mt-1 text-[15px] font-bold text-white">{formatPKR(income)}</p>
          </div>
          <div className="rounded-2xl bg-red-400/10 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
              <TrendingDown size={12} /> Expense
            </p>
            <p className="font-mono-cnic mt-1 text-[15px] font-bold text-white">{formatPKR(expense)}</p>
          </div>
        </div>
        {!isLeader && (
          <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Read-only oversight view
          </p>
        )}
      </div>

      {showAdd && isLeader && <AddTxnForm onDone={() => setShowAdd(false)} setError={setError} setTxns={setTxns} />}

      <ErrorBanner message={error} />

      {txns.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {txns.map((t, i) => (
            <div key={t.id} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? 'border-t border-slate-100' : ''}`}>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-navy-900">{t.title}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.kind} · {t.category ?? 'general'}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className={`font-mono-cnic text-[13px] font-bold ${t.kind === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {t.kind === 'income' ? '+' : '−'}{formatPKR(Number(t.amount_pkr))}
                </span>
                {profile.role === 'president' && (
                  <button onClick={() => remove(t.id)} className="text-[11px] font-bold text-red-400">✕</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AddTxnForm({
  onDone,
  setError,
  setTxns,
}: {
  onDone: () => void;
  setError: (e: string | null) => void;
  setTxns: React.Dispatch<React.SetStateAction<BudgetTransaction[]>>;
}) {
  const [kind, setKind] = useState<'income' | 'expense'>('income');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    const { data: userData } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('budget_transactions')
      .insert({
        kind,
        title: title.trim(),
        amount_pkr: Number(amount),
        category: category.trim() || null,
        created_by: userData.user?.id,
      })
      .select()
      .maybeSingle();
    setBusy(false);
    if (error || !data) {
      setError(error?.message ?? 'Could not save the transaction.');
      return;
    }
    setTxns((prev) => [data, ...prev]);
    onDone();
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        {(['income', 'expense'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={`rounded-lg py-2 text-[12px] font-bold capitalize transition active:scale-[0.98] ${
              kind === k ? (k === 'income' ? 'bg-emerald-600 text-white' : 'bg-red-500 text-white') : 'text-slate-500'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Field label="Title">
          <TextField value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Registration fees collected" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (PKR)" mono>
            <TextField type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5000" className="font-mono-cnic" />
          </Field>
          <Field label="Category">
            <TextField value={category} onChange={(e) => setCategory(e.target.value)} placeholder="funds / prizes" />
          </Field>
        </div>
        <PrimaryButton onClick={submit} disabled={busy || !title || !amount || Number(amount) <= 0}>
          {busy ? 'Saving…' : 'Save Transaction'}
        </PrimaryButton>
      </div>
    </div>
  );
}

function LeaderAssign({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<PublicProfile[]>([]);
  const [cnic, setCnic] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const isPresident = profile.role === 'president';

  useEffect(() => {
    if (!isPresident || !open) return;
    supabase.from('public_profiles').select('*').eq('role', 'student').then(({ data }) => {
      if (data) setMembers(data);
    });
  }, [isPresident, open]);

  async function promote(userId: string) {
    setError(null);
    setOk(null);
    const { error } = await supabase.rpc('assign_vice_president', { p_user_id: userId, p_cnic: cnic });
    if (error) {
      setError(error.message);
      return;
    }
    setOk('Vice President assigned successfully.');
    setMembers((prev) => prev.filter((m) => m.id !== userId));
  }

  if (!isPresident) return null;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between">
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-400/15 text-electric-500">
            <UserCheck size={17} />
          </span>
          <span className="font-display text-[14px] font-extrabold text-navy-900">Assign Vice President</span>
        </span>
        {open ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
      </button>
      {open && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <ErrorBanner message={error} />
          <OkBanner message={ok} />
          <Field label="Confirm your CNIC to authorize" mono>
            <TextField value={cnic} onChange={(e) => setCnic(e.target.value)} placeholder="XXXXX-XXXXXXX-X" className="font-mono-cnic" />
          </Field>
          {members.length === 0 ? (
            <p className="text-[12px] text-slate-500">No eligible students found.</p>
          ) : (
            members.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-navy-900">{m.full_name}</p>
                  <p className="text-[10px] text-slate-500">{m.roll_number ?? m.email} · {m.department === 'ee' ? 'Electrical Engineering' : 'Biomedical Engineering Technology'}</p>
                </div>
                <button
                  onClick={() => promote(m.id)}
                  disabled={!cnic}
                  className="shrink-0 rounded-lg bg-royal-700 px-3 py-1.5 text-[11px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
                >
                  Assign
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function RemarksComposer() {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function post() {
    setBusy(true);
    setError(null);
    setOk(null);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('supervisor_remarks')
      .insert({ body: body.trim(), author_id: userData.user?.id });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setBody('');
    setOk('Remark posted. It is now visible to all members.');
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
        <MessageSquareQuote size={16} className="text-indigo-500" /> Post Supervisor Remark
      </p>
      <div className="mt-3 space-y-3">
        <ErrorBanner message={error} />
        <OkBanner message={ok} />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Official guidance or appreciation for the members…"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] outline-none transition focus:border-royal-600 focus:bg-white"
        />
        <PrimaryButton onClick={post} disabled={busy || !body.trim()}>
          {busy ? 'Posting…' : 'Post Remark'}
        </PrimaryButton>
      </div>
    </div>
  );
}

function RemarksList() {
  const [remarks, setRemarks] = useState<(SupervisorRemark & { author: PublicProfile | null })[]>([]);

  useEffect(() => {
    supabase
      .from('supervisor_remarks')
      .select('*, author:public_profiles!supervisor_remarks_author_id_fkey(*)')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setRemarks(data as typeof remarks);
      });
  }, []);

  if (remarks.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {remarks.map((r) => (
        <div key={r.id} className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
          <p className="text-[13px] leading-relaxed text-slate-700">{r.body}</p>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-indigo-500">
            — {r.author?.full_name ?? 'Faculty Supervisor'}
          </p>
        </div>
      ))}
    </div>
  );
}

function LeadershipHierarchy() {
  const [members, setMembers] = useState<LeaderMember[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('leader_members').select('*').order('sort_order').then(({ data, error }) => {
      if (error) setError(error.message);
      if (data) setMembers(data);
    });
  }, []);

  const tiers: { id: LeaderMember['tier']; label: string }[] = [
    { id: 'supervisor', label: 'Faculty Supervisor' },
    { id: 'core_2024', label: 'Main Core-Body (2024)' },
    { id: 'junior_2025', label: 'Junior Core (2025)' },
    { id: 'junior_2026', label: 'Junior Core (2026)' },
  ];

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
        <Users2 size={16} className="text-royal-700" /> Leadership Hierarchy
      </p>
      <ErrorBanner message={error} />
      <div className="mt-3 space-y-4">
        {tiers.map((tier) => {
          const rows = members.filter((m) => m.tier === tier.id);
          if (rows.length === 0) return null;
          return (
            <div key={tier.id}>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">{tier.label}</p>
              <div className="space-y-2">
                {rows.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-white text-[8px] font-bold uppercase text-slate-400">
                      Photo Soon
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-navy-900">{m.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {m.role_title}
                        {m.department ? ` · ${m.department}` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
