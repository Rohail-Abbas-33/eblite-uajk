import { useEffect, useState } from 'react';
import {
  Shield,
  Landmark,
  Lock,
  LogIn,
  UserPlus,
  ArrowLeft,
  Eye,
  EyeOff,
  BadgeCheck,
  IdCard,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EBLITELogo } from './EBLITELogo';
import { DualWave } from './DualWave';
import { Field, TextField, DeptPicker, PrimaryButton, ErrorBanner, friendlyAuthError } from './ui';
import { formatCNIC, isValidCNIC } from '@/lib/format';
import type { Department } from '@/lib/types';

type Panel = 'menu' | 'signin' | 'signup' | 'president' | 'supervisor';

export function EntryScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [panel, setPanel] = useState<Panel>('menu');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [presidentLocked, setPresidentLocked] = useState<boolean | null>(null);

  useEffect(() => {
    supabase
      .rpc('is_president_claimed')
      .then(({ data }) => setPresidentLocked(Boolean(data)));
  }, []);

  function openPanel(nextPanel: Panel) {
    setError(null);
    setPanel(nextPanel);
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="aurora-hero relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-b from-navy-950 via-navy-900 to-royal-700 px-6 pb-16 pt-14">
        <div className="pointer-events-none absolute inset-0 ebl-grid" />
        <div className="pointer-events-none absolute -top-24 right-[-3rem] h-72 w-72 rounded-full bg-electric-400/25 blur-3xl animate-aurora-1" />
        <div className="pointer-events-none absolute top-1/3 left-[-3rem] h-64 w-64 rounded-full bg-royal-500/30 blur-3xl animate-aurora-2" />
        <div className="pointer-events-none absolute bottom-[-4rem] right-1/4 h-64 w-64 rounded-full bg-gold-400/15 blur-3xl animate-aurora-1" />
        <div className="relative flex flex-col items-center">
          <EBLITELogo size={92} />
          <h1 className="font-display mt-5 text-[2rem] font-extrabold tracking-wide text-white">EBLITE</h1>
          <p className="mt-2 text-center text-[11px] font-medium uppercase leading-relaxed tracking-[0.24em] text-electric-400">
            Electrical x Biomedical - Joint Society, UAJK
          </p>
          <div className="mt-5 w-full">
            <DualWave />
          </div>
        </div>
      </div>

      <div className="fade-up relative z-10 -mt-8">
        <div className="rounded-t-[2rem] bg-gradient-to-b from-electric-400/40 via-white/10 to-transparent p-[1px] shadow-2xl shadow-navy-900/30">
          <div className="rounded-t-[2rem] bg-white px-6 pb-10 pt-8">
            {panel === 'menu' && (
              <MainMenu presidentLocked={presidentLocked} onOpen={openPanel} />
            )}
            {panel === 'signin' && (
              <SignIn
                onBack={() => openPanel('menu')}
                onDone={onSignedIn}
                setError={setError}
                error={error}
                busy={busy}
                setBusy={setBusy}
              />
            )}
            {panel === 'signup' && (
              <SignUp
                onBack={() => openPanel('menu')}
                onDone={onSignedIn}
                setError={setError}
                error={error}
              />
            )}
            {panel === 'president' && (
              <PresidentClaim
                onBack={() => openPanel('menu')}
                onDone={onSignedIn}
                setError={setError}
                error={error}
              />
            )}
            {panel === 'supervisor' && (
              <SupervisorClaim
                onBack={() => openPanel('menu')}
                onDone={onSignedIn}
                setError={setError}
                error={error}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MainMenu({
  presidentLocked,
  onOpen,
}: {
  presidentLocked: boolean | null;
  onOpen: (p: Panel) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-display text-[22px] font-extrabold text-navy-900">Welcome</h2>
      <p className="-mt-2 text-[13px] text-slate-500">Sign in to your society account or create a new one.</p>

      <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onOpen('signin')}
          className="font-display flex items-center justify-center gap-2 rounded-xl bg-white py-3 text-[14px] font-extrabold text-royal-700 shadow-md shadow-slate-900/5 transition active:scale-[0.98]"
        >
          <LogIn size={16} /> Sign In
        </button>
        <button
          type="button"
          onClick={() => onOpen('signup')}
          className="font-display flex items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold text-slate-500 transition active:scale-[0.98]"
        >
          <UserPlus size={16} /> Student Sign Up
        </button>
      </div>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
        Exclusive access
      </p>

      <button
        type="button"
        onClick={() => onOpen('president')}
        disabled={presidentLocked === true}
        className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition active:scale-[0.98] ${
          presidentLocked
            ? 'border-slate-200 bg-slate-50 opacity-60'
            : 'gold-glow border-gold-400/60 bg-gradient-to-r from-gold-400/10 to-transparent'
        }`}
      >
        {!presidentLocked && (
          <span className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-gold-400/30" />
        )}
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 via-gold-500 to-amber-600 text-navy-900 shadow-lg shadow-gold-400/40">
          <Landmark size={20} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-[14px] font-extrabold text-navy-900">Claim President</span>
          <span className="block text-[11px] text-slate-500">
            {presidentLocked ? 'Position already claimed' : 'One-time gold slot - secret code required'}
          </span>
        </span>
        <BadgeCheck size={18} className="shrink-0 text-gold-500" />
      </button>

      <button
        type="button"
        onClick={() => onOpen('supervisor')}
        className="indigo-glow group flex items-center gap-3 rounded-2xl border border-indigo-400/50 bg-gradient-to-r from-indigo-500/10 via-cyan-500/5 to-transparent p-3.5 text-left transition active:scale-[0.98]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-500/40">
          <Shield size={20} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-[14px] font-extrabold text-navy-900">Faculty Supervisor</span>
          <span className="block text-[11px] text-slate-500">Teacher claim - secret code required</span>
        </span>
        <Shield size={18} className="mt-0.5 shrink-0 text-indigo-500" />
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
        <Lock size={11} /> Secured by UAJK society authentication
      </p>
    </div>
  );
}

interface FormProps {
  onBack: () => void;
  onDone: () => void;
  setError: (e: string | null) => void;
  error: string | null;
}

function PanelHeader({ title, subtitle, onBack }: { title: string; subtitle: string; onBack: () => void }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <button
        type="button"
        onClick={onBack}
        className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition active:scale-[0.98]"
      >
        <ArrowLeft size={18} />
      </button>
      <div>
        <h2 className="font-display text-[20px] font-extrabold text-navy-900">{title}</h2>
        <p className="text-[12px] text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

function SignIn({
  onBack,
  onDone,
  setError,
  error,
  busy,
  setBusy,
}: FormProps & { busy: boolean; setBusy: (b: boolean) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  async function submit() {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        setError(friendlyAuthError(signInErr.message));
        return;
      }
      onDone();
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PanelHeader title="Sign In" subtitle="Use your registered email and password." onBack={onBack} />
      <div className="flex flex-col gap-3.5">
        <ErrorBanner message={error} />
        <Field label="Email">
          <TextField
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
            placeholder="you@uajk.edu.pk"
            autoComplete="email"
          />
        </Field>
        <Field label="Password">
          <div className="relative">
            <TextField
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            >
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <PrimaryButton type="submit" loading={busy} disabled={!email || !password}>
          {busy ? 'Signing in...' : 'Sign In'}
        </PrimaryButton>
      </div>
    </form>
  );
}

function SignUp({ onBack, onDone, setError, error }: FormProps) {
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState<Department>('ee');
  const [rollNumber, setRollNumber] = useState('');
  const [session, setSession] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setError(null);
    setBusy(true);

    const guard = window.setTimeout(() => {
      setBusy(false);
      setError('Request timed out. Please check your connection and try again.');
    }, 10000);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });

      if (authError) {
        const msg = authError.message.toLowerCase();
        if (msg.includes('already registered') || msg.includes('already exists')) {
          setError('This email is already registered. Use Sign In or enter a new email address.');
          return;
        }
        setError(friendlyAuthError(authError.message));
        return;
      }

      if (!data.user) {
        setError('Account created. Please check your email if verification is required, then sign in.');
        return;
      }

      let activeSession = data.session;
      if (!activeSession) {
        const { data: loginData } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        activeSession = loginData.session;
      }

      if (activeSession) {
        await supabase.rpc('register_profile', {
          p_full_name: fullName.trim(),
          p_department: department,
          p_roll_number: rollNumber.trim(),
          p_session: session.trim(),
        });
      }

      onDone();
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    } finally {
      window.clearTimeout(guard);
      setBusy(false);
    }
  }

  const rollPlaceholder =
    department === 'bmet' ? 'e.g. 24-BMET-015' : 'e.g. 24-EE-021';

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PanelHeader title="Student Sign Up" subtitle="Every new member joins as a Regular Student." onBack={onBack} />
      <div className="flex flex-col gap-3.5">
        <ErrorBanner message={error} />
        <Field label="Full Name">
          <TextField value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Ahmed Raza" />
        </Field>
        <Field label="Department">
          <DeptPicker value={department} onChange={setDepartment} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Roll Number">
            <TextField
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value.trim())}
              placeholder={rollPlaceholder}
            />
          </Field>
          <Field label="Session">
            <TextField value={session} onChange={(e) => setSession(e.target.value)} placeholder="e.g. 2024-2028" />
          </Field>
        </div>
        <Field label="Email">
          <TextField
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
            placeholder="you@uajk.edu.pk"
            autoComplete="email"
          />
        </Field>
        <Field label="Password">
          <TextField
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
          />
        </Field>
        <PrimaryButton type="submit" loading={busy} disabled={!fullName || !email || password.length < 6}>
          {busy ? 'Creating your account...' : 'Create Student Account'}
        </PrimaryButton>
      </div>
    </form>
  );
}

function PresidentClaim({ onBack, onDone, setError, error }: FormProps) {
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState<Department>('ee');
  const [cnic, setCnic] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setError(null);
    if (!isValidCNIC(cnic)) {
      setError('CNIC must be in XXXXX-XXXXXXX-X format.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password });
      if (authError && authError.message !== 'User already registered') {
        setError(friendlyAuthError(authError.message));
        return;
      }
      if (!authError && !data.user) {
        setError('Check your email - sign-in first to finish the claim.');
        return;
      }
      const { error: sessionError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (sessionError) {
        setError(friendlyAuthError(sessionError.message));
        return;
      }
      const { error: rpcError } = await supabase.rpc('claim_president', {
        p_full_name: fullName.trim(),
        p_department: department,
        p_cnic: cnic,
        p_code: code.trim(),
      });
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      onDone();
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PanelHeader
        title="Claim President"
        subtitle="Gold slot - single claim, permanently locked afterwards."
        onBack={onBack}
      />
      <div className="flex flex-col gap-3.5">
        <ErrorBanner message={error} />
        <Field label="Full Name">
          <TextField value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" />
        </Field>
        <Field label="Department">
          <DeptPicker value={department} onChange={setDepartment} />
        </Field>
        <Field label="CNIC" mono>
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
        <Field label="Email">
          <TextField
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
            placeholder="you@uajk.edu.pk"
            autoComplete="email"
          />
        </Field>
        <Field label="Password">
          <TextField
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Secret Code">
          <TextField
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EBLITE-PRES-2026"
            className="font-mono-cnic"
          />
        </Field>
        <PrimaryButton
          type="submit"
          loading={busy}
          disabled={!fullName || !cnic || !email || password.length < 6 || !code}
        >
          {busy ? 'Verifying...' : 'Claim President Slot'}
        </PrimaryButton>
      </div>
    </form>
  );
}

function SupervisorClaim({ onBack, onDone, setError, error }: FormProps) {
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState<Department>('ee');
  const [cnic, setCnic] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setError(null);
    if (!isValidCNIC(cnic)) {
      setError('CNIC must be in XXXXX-XXXXXXX-X format.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: authError } = await supabase.auth.signUp({ email: email.trim(), password });
      if (authError && authError.message !== 'User already registered') {
        setError(friendlyAuthError(authError.message));
        return;
      }
      if (!authError && !data.user) {
        setError('Check your email - sign-in first to finish the claim.');
        return;
      }
      const { error: sessionError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (sessionError) {
        setError(friendlyAuthError(sessionError.message));
        return;
      }
      const { error: rpcError } = await supabase.rpc('claim_supervisor', {
        p_full_name: fullName.trim(),
        p_department: department,
        p_designation: designation.trim(),
        p_cnic: cnic,
        p_code: code.trim(),
      });
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      onDone();
    } catch {
      setError('Something went wrong. Please check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <PanelHeader
        title="Faculty Supervisor"
        subtitle="Indigo teacher claim - read-only oversight dashboard."
        onBack={onBack}
      />
      <div className="flex flex-col gap-3.5">
        <ErrorBanner message={error} />
        <Field label="Full Name">
          <TextField value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Dr. Ayesha Khan" />
        </Field>
        <Field label="Designation">
          <TextField
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Lecturer / Assistant Professor"
          />
        </Field>
        <Field label="Department">
          <DeptPicker value={department} onChange={setDepartment} />
        </Field>
        <Field label="CNIC" mono>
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
        <Field label="Email">
          <TextField
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s+/g, ''))}
            placeholder="you@uajk.edu.pk"
            autoComplete="email"
          />
        </Field>
        <Field label="Password">
          <TextField
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
          />
        </Field>
        <Field label="Secret Code">
          <TextField
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="EBLITE-SUP-2026"
            className="font-mono-cnic"
          />
        </Field>
        <PrimaryButton
          type="submit"
          loading={busy}
          disabled={!fullName || !designation || !cnic || !email || password.length < 6 || !code}
        >
          {busy ? 'Verifying...' : 'Claim Supervisor Access'}
        </PrimaryButton>
      </div>
    </form>
  );
}