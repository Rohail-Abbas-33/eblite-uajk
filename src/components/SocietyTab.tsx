import { useEffect, useState } from 'react';
import {
  Vault,
  TrendingUp,
  TrendingDown,
  Plus,
  UserCheck,
  Users,
  MessageSquareQuote,
  ChevronDown,
  ChevronUp,
  Download,
  Search,
  PieChart,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Profile, BudgetTransaction, PublicProfile, SupervisorRemark } from '@/lib/types';
import { formatPKR } from '@/lib/format';
import { Field, TextField, PrimaryButton, ErrorBanner, OkBanner } from './ui';
import { LeadershipSection } from './LeadershipSection';

type StudentDirectoryItem = Omit<PublicProfile, 'email'>;

export function SocietyTab({ profile }: { profile: Profile }) {
  const isStudent = profile.role === 'student';
  return (
    <div className="space-y-4 px-4 pb-4">
      {!isStudent && <BudgetVault profile="{profile}"/>}
      {isStudent && <StudentVaultNotice/>}
      <LeaderAssign profile="{profile}"/>
      <RegisteredUsersCard/>
      {profile.role === 'supervisor' && <RemarksComposer/>}
      <RemarksList/>
      <LeadershipSection profile="{profile}"/>
    </div>
  );
}

function RegisteredUsersCard() {
  const [users, setUsers] = useState<StudentDirectoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('public_profiles')
      .select('id, full_name, role, department, roll_number, session, avatar_url')
      .order('full_name', { ascending: true })
      .then(({ data, error: loadErr }) => {
        if (loadErr) {
          setError(loadErr.message);
          return;
        }
        if (data) setUsers(data as StudentDirectoryItem[]);
      });
  }, []);

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.full_name ?? '').toLowerCase().includes(q) ||
      (u.roll_number ?? '').toLowerCase().includes(q) ||
      (u.department ?? '').toLowerCase().includes(q) ||
      (u.session ?? '').toLowerCase().includes(q) ||
      (u.role ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
          <Users className="text-royal-700" size="{16}"/> Registered Users
        </p>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
          {users.length}
        </span>
      </div>

      <ErrorBanner message="{error}"/>

      {users.length > 0 && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
          <Search className="text-slate-400" size="{14}"/>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registered users..."
            className="w-full bg-transparent text-[12px] font-medium text-navy-900 outline-none placeholder:text-slate-400"
          />
        </div>
      )}

      <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="text-[12px] text-slate-500">No registered users found.</p>
        ) : (
          filtered.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
            >
              <div className="min-w-0 pr-2">
                <p className="truncate text-[13px] font-bold text-navy-900">
                  {u.full_name || 'Member'}
                </p>
                <p className="truncate text-[10px] text-slate-500">
                  {u.roll_number || 'Roll # N/A'}
                  {u.session ? ` · ${u.session}` : ''} ·{' '}
                  {u.department === 'ee' ? 'Electrical Eng.' : 'Biomedical Tech.'}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-royal-700/10 px-2.5 py-1 text-[10px] font-bold uppercase text-royal-700">
                {u.role || 'student'}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function StudentVaultNotice() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-700/10 text-royal-700">
        <Vault size="{18}"/>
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
  const [filterKind, setFilterKind] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    supabase
      .from('budget_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: fetchErr }) => {
        if (fetchErr) setError(fetchErr.message);
        if (data) setTxns(data);
      });
  }, []);

  const income = txns.filter((t) => t.kind === 'income').reduce((s, t) => s + Number(t.amount_pkr), 0);
  const expense = txns.filter((t) => t.kind === 'expense').reduce((s, t) => s + Number(t.amount_pkr), 0);
  const balance = income - expense;
  const totalVolume = income + expense || 1;
  const incomeRatio = Math.round((income / totalVolume) * 100);
  const expenseRatio = 100 - incomeRatio;

  const filteredTxns = txns.filter((t) => {
    const matchesKind = filterKind === 'all' ? true : t.kind === filterKind;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.title.toLowerCase().includes(q) ||
      (t.category ?? '').toLowerCase().includes(q);
    return matchesKind && matchesQuery;
  });

  async function remove(id: string) {
    const { error: delErr } = await supabase.from('budget_transactions').delete().eq('id', id);
    if (delErr) {
      setError(delErr.message);
      return;
    }
    setTxns((prev) => prev.filter((t) => t.id !== id));
  }

  function exportLedgerCsv() {
    const rows = [
      ['Date', 'Type', 'Title', 'Category', 'Amount (PKR)'],
      ...txns.map((t) => [
        t.created_at ? new Date(t.created_at).toLocaleDateString('en-GB') : '',
        t.kind.toUpperCase(),
        t.title,
        t.category ?? 'General',
        String(t.amount_pkr),
      ]),
      ['', '', 'TOTAL INCOME', '', String(income)],
      ['', '', 'TOTAL EXPENSE', '', String(expense)],
      ['', '', 'NET AVAILABLE BALANCE', '', String(balance)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `eblite-budget-statement-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 p-5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
            <Vault size="{14}"/> Budget Vault
          </span>
          <div className="flex items-center gap-1.5">
            {txns.length > 0 && (
              <button
                type="button"
                onClick={exportLedgerCsv}
                title="Download Statement CSV"
                className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-white/20 active:scale-[0.98]"
              >
                <Download size="{12}"/> CSV
              </button>
            )}
            {isLeader && (
              <button
                type="button"
                onClick={() => setShowAdd(!showAdd)}
                className="flex items-center gap-1 rounded-xl bg-electric-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.98]"
              >
                <Plus size="{13}"/> {showAdd ? 'Close' : 'Add'}
              </button>
            )}
          </div>
        </div>

        <p className="font-mono-cnic mt-4 text-[2rem] font-bold tracking-tight text-white">
          {formatPKR(balance)}
        </p>
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium text-slate-300">Available society balance</p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
              balance >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/20 text-red-300'
            }`}
          >
            {balance >= 0 ? 'Healthy Reserve' : 'Deficit'}
          </span>
        </div>

        {txns.length > 0 && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <PieChart size="{11}"/> Cashflow Split
              </span>
              <span>
                {incomeRatio}% In · {expenseRatio}% Out
              </span>
            </div>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div style={{ width: `${incomeRatio}%` }} className="bg-emerald-400 transition-all duration-500" />
              <div style={{ width: `${expenseRatio}%` }} className="bg-red-400 transition-all duration-500" />
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-emerald-400/10 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <TrendingUp size="{12}"/> Total Income
            </p>
            <p className="font-mono-cnic mt-1 text-[15px] font-bold text-white">{formatPKR(income)}</p>
          </div>
          <div className="rounded-2xl bg-red-400/10 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
              <TrendingDown size="{12}"/> Total Expense
            </p>
            <p className="font-mono-cnic mt-1 text-[15px] font-bold text-white">{formatPKR(expense)}</p>
          </div>
        </div>

        {!isLeader && (
          <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Supervisor read-only audit view
          </p>
        )}
      </div>

      {showAdd && isLeader && (
        <AddTxnForm onDone="{()"> setShowAdd(false)} setError={setError} setTxns={setTxns} />
      )}

      <ErrorBanner message="{error}"/>

      {txns.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
            <Search className="text-slate-400" size="{14}"/>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or category..."
              className="w-full bg-transparent text-[12px] font-medium text-navy-900 outline-none placeholder:text-slate-400"
            />
          </div>
          <div className="flex gap-1.5">
            {(['all', 'income', 'expense'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKind(k)}
                className={`flex-1 rounded-xl py-1.5 text-[11px] font-bold capitalize transition ${
                  filterKind === k ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredTxns.length > 0 && (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {filteredTxns.map((t, i) => (
            <div
              key={t.id}
              className={`flex items-center justify-between px-4 py-3 ${i > 0 ? 'border-t border-slate-100' : ''}`}
            >
              <div className="min-w-0 pr-2">
                <p className="truncate text-[13px] font-bold text-navy-900">{t.title}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.kind} · {t.category ?? 'general'}
                  {t.created_at
                    ? ` · ${new Date(t.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                    : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <span
                  className={`font-mono-cnic text-[13px] font-bold ${
                    t.kind === 'income' ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {t.kind === 'income' ? '+' : '-'}
                  {formatPKR(Number(t.amount_pkr))}
                </span>
                {profile.role === 'president' && (
                  <button
                    type="button"
                    onClick={() => remove(t.id)}
                    className="rounded-lg bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-500 hover:bg-red-100"
                  >
                    x
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const QUICK_CATEGORIES = ['Registration Fees', 'Sponsorship', 'Event Logistics', 'Prizes & Shields', 'Printing'];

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
    const { data, error: insErr } = await supabase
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
    if (insErr || !data) {
      setError(insErr?.message ?? 'Could not save the transaction.');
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
            type="button"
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
          <TextField onChange="{(e)" value="{title}"> setTitle(e.target.value)} placeholder="e.g. Registration fees collected" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (PKR)" mono>
            <TextField onChange="{(e)" type="number" value="{amount}"> setAmount(e.target.value)}
              placeholder="5000"
              className="font-mono-cnic"
            />
          </Field>
          <Field label="Category">
            <TextField onChange="{(e)" value="{category}"> setCategory(e.target.value)} placeholder="Select or type" />
          </Field>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                category === cat
                  ? 'border-royal-700 bg-royal-700 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <PrimaryButton onClick={submit} disabled={busy || !title || !amount || Number(amount) <= 0}>
          {busy ? 'Saving...' : 'Save Transaction'}
        </PrimaryButton>
      </div>
    </div>
  );
}

function LeaderAssign({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(true);
  const [members, setMembers] = useState<StudentDirectoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [presidentCnic, setPresidentCnic] = useState('');
  const [vpCnic, setVpCnic] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const isPresident = profile.role === 'president';

  useEffect(() => {
    if (!isPresident || !open) return;

    supabase
      .from('public_profiles')
      .select('id, full_name, role, department, roll_number, session, avatar_url')
      .neq('id', profile.id)
      .order('full_name', { ascending: true })
      .then(({ data, error: loadErr }) => {
        if (loadErr) {
          setError(loadErr.message);
          return;
        }
        if (data) setMembers(data as StudentDirectoryItem[]);
      });
  }, [isPresident, open, profile.id]);

  async function promote(student: StudentDirectoryItem) {
    setError(null);
    setOk(null);

    const cleanPres = presidentCnic.replace(/[^0-9]/g, '');
    const cleanVp = vpCnic.replace(/[^0-9]/g, '');

    if (cleanPres.length !== 13) {
      setError('Please enter your valid 13-digit President CNIC.');
      return;
    }
    if (cleanVp.length !== 13) {
      setError(`Please enter ${student.full_name}'s 13-digit CNIC (mandatory for Vice President).`);
      return;
    }
    if (cleanPres === cleanVp) {
      setError('Vice President CNIC cannot be the same as President CNIC.');
      return;
    }

    setBusyId(student.id);

    const { error: rpcErr } = await supabase.rpc('assign_vice_president', {
      p_user_id: student.id,
      p_cnic: presidentCnic.trim(),
    });

    if (rpcErr) {
      setBusyId(null);
      setError(rpcErr.message);
      return;
    }

    await supabase
      .from('profiles')
      .update({ role: 'vice_president', cnic: cleanVp })
      .eq('id', student.id);

    await supabase
      .from('public_profiles')
      .update({ role: 'vice_president' })
      .eq('id', student.id);

    setBusyId(null);
    setOk(`${student.full_name} assigned as Vice President with CNIC verified.`);
    setMembers((prev) =>
      prev.map((m) => (m.id === student.id ? { ...m, role: 'vice_president' } : m))
    );
    setSelectedId(null);
    setVpCnic('');
  }

  if (!isPresident) return null;

  const filteredMembers = members.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.full_name ?? '').toLowerCase().includes(q) ||
      (m.roll_number ?? '').toLowerCase().includes(q) ||
      (m.department ?? '').toLowerCase().includes(q) ||
      (m.session ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between">
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-400/15 text-electric-500">
            <UserCheck size="{17}"/>
          </span>
          <span className="font-display text-[14px] font-extrabold text-navy-900">
            Assign Vice President ({members.length})
          </span>
        </span>
        {open ? <ChevronUp className="text-slate-400" size="{16}"/> : <ChevronDown className="text-slate-400" size="{16}"/>}
      </button>

      {open && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <ErrorBanner message="{error}"/>
          <OkBanner message="{ok}"/>

          <Field label="1. Confirm your President CNIC" mono>
            <TextField onChange="{(e)" value="{presidentCnic}"> setPresidentCnic(e.target.value)}
              placeholder="XXXXX-XXXXXXX-X"
              className="font-mono-cnic"
            />
          </Field>

          {members.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2">
              <Search className="text-slate-400" size="{14}"/>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user by name, roll no, or dept..."
                className="w-full bg-transparent text-[12px] font-medium text-navy-900 outline-none placeholder:text-slate-400"
              />
            </div>
          )}

          {filteredMembers.length === 0 ? (
            <p className="text-[12px] text-slate-500">No eligible users found.</p>
          ) : (
            filteredMembers.map((m) => {
              const isSelected = selectedId === m.id;
              return (
                <div key={m.id} className="rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-navy-900">
                        {m.full_name} · <span className="text-[10px] uppercase text-royal-700">{m.role}</span>
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {m.roll_number ?? 'Roll # N/A'}
                        {m.session ? ` · ${m.session}` : ''} ·{' '}
                        {m.department === 'ee' ? 'Electrical Engineering' : 'Biomedical Engineering Technology'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(isSelected ? null : m.id);
                        setVpCnic('');
                        setError(null);
                      }}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold transition active:scale-[0.98] ${
                        isSelected ? 'bg-slate-200 text-slate-700' : 'bg-royal-700 text-white'
                      }`}
                    >
                      {isSelected ? 'Cancel' : 'Make VP'}
                    </button>
                  </div>

                  {isSelected && (
                    <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3">
                      <Field ${m.full_name}'s (Required)`} 13-digit CNIC Enter label="{`2." mono>
                        <TextField onChange="{(e)" value="{vpCnic}"> setVpCnic(e.target.value)}
                          placeholder="XXXXX-XXXXXXX-X"
                          className="font-mono-cnic bg-white"
                        />
                      </Field>
                      <button
                        type="button"
                        onClick={() => promote(m)}
                        disabled={
                          busyId === m.id ||
                          presidentCnic.replace(/[^0-9]/g, '').length !== 13 ||
                          vpCnic.replace(/[^0-9]/g, '').length !== 13
                        }
                        className="w-full rounded-xl bg-royal-700 py-2 text-[12px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
                      >
                        {busyId === m.id ? 'Assigning...' : `Assign ${m.full_name} as VP`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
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
    const { error: insErr } = await supabase
      .from('supervisor_remarks')
      .insert({ body: body.trim(), author_id: userData.user?.id });
    setBusy(false);
    if (insErr) {
      setError(insErr.message);
      return;
    }
    setBody('');
    setOk('Remark posted. It is now visible to all members.');
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="font-display flex items-center gap-2 text-[14px] font-extrabold text-navy-900">
        <MessageSquareQuote className="text-indigo-500" size="{16}"/> Post Supervisor Remark
      </p>
      <div className="mt-3 space-y-3">
        <ErrorBanner message="{error}"/>
        <OkBanner message="{ok}"/>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Official guidance or appreciation for the members..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] outline-none transition focus:border-royal-600 focus:bg-white"
        />
        <PrimaryButton !body.trim()} disabled="{busy" onClick="{post}" ||>
          {busy ? 'Posting...' : 'Post Remark'}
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
            - {r.author?.full_name ?? 'Faculty Supervisor'}
          </p>
        </div>
      ))}
    </div>
  );
}