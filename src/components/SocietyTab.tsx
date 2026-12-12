import { useEffect, useState } from 'react';
import {
  Vault,
  TrendingUp,
  TrendingDown,
  Plus,
  UserCheck,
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

export function SocietyTab({ profile }: { profile: Profile }) {
  const isStudent = profile.role === 'student';
  return (
    <div className="space-y-4 px-4 pb-4">
      {!isStudent && <BudgetVault profile={profile} />}
      {isStudent && <StudentVaultNotice />}
      <LeaderAssign profile={profile} />
      {profile.role === 'supervisor' && <RemarksComposer />}
      <RemarksList />
      <LeadershipSection profile={profile} />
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
  const [filterKind, setFilterKind] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');
  const isLeader = profile.role === 'president' || profile.role === 'vice_president';

  useEffect(() => {
    supabase
      .from('budget_transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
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
    const { error } = await supabase.from('budget_transactions').delete().eq('id', id);
    if (error) {
      setError(error.message);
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
            <Vault size={14} /> Budget Vault
          </span>
          <div className="flex items-center gap-1.5">
            {txns.length > 0 && (
              <button
                type="button"
                onClick={exportLedgerCsv}
                title="Download Statement CSV"
                className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-white/20 active:scale-[0.98]"
              >
                <Download size={12} /> CSV
              </button>
            )}
            {isLeader && (
              <button
                type="button"
                onClick={() => setShowAdd(!showAdd)}
                className="flex items-center gap-1 rounded-xl bg-electric-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition active:scale-[0.98]"
              >
                <Plus size={13} /> {showAdd ? 'Close' : 'Add'}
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

        {/* Income vs Expense Ratio Bar */}
        {txns.length > 0 && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <PieChart size={11} /> Cashflow Split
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
              <TrendingUp size={12} /> Total Income
            </p>
            <p className="font-mono-cnic mt-1 text-[15px] font-bold text-white">{formatPKR(income)}</p>
          </div>
          <div className="rounded-2xl bg-red-400/10 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-red-300">
              <TrendingDown size={12} /> Total Expense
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

      {showAdd && isLeader && <AddTxn