import type { InputHTMLAttributes, ReactNode, ButtonHTMLAttributes } from 'react';
import type { Department } from '@/lib/types';

export function PrimaryButton({
  children,
  className = '',
  loading = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`font-display flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-royal-600 to-royal-700 px-5 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-royal-700/30 transition active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ light = true }: { light?: boolean }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 ${
        light ? 'border-white/30 border-t-white' : 'border-royal-700/30 border-t-royal-700'
      }`}
    />
  );
}

const FRIENDLY_ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'Wrong email or password. Please double-check and try again.'],
  [/email not confirmed/i, 'Please confirm your email address first, then sign in.'],
  [/user already registered/i, 'An account with this email already exists — try signing in instead.'],
  [/password.*at least|password should be/i, 'Your password needs at least 6 characters.'],
  [/unable to validate email|invalid email/i, 'That email address does not look right. Please check it.'],
  [/rate limit|too many/i, 'Too many attempts. Please wait a moment and try again.'],
  [/failed to fetch|networkerror|fetch failed/i, 'No internet connection. Please check your network and try again.'],
  [/signup requires a valid password/i, 'Please choose a password with at least 6 characters.'],
];

export function friendlyAuthError(message: string): string {
  for (const [pattern, friendly] of FRIENDLY_ERRORS) {
    if (pattern.test(message)) return friendly;
  }
  return message;
}

export function Field({
  label,
  mono = false,
  children,
}: {
  label: string;
  mono?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={`mb-1.5 block text-[12px] font-semibold ${mono ? 'font-mono-cnic' : ''} text-slate-600`}>
        {label}
      </span>
      {children}
    </label>
  );
}

export function TextField({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-royal-600 focus:bg-white focus:ring-2 focus:ring-royal-600/20 ${className}`}
    />
  );
}

export function DeptPicker({
  value,
  onChange,
  dark = false,
}: {
  value: Department;
  onChange: (d: Department) => void;
  dark?: boolean;
}) {
  const opts: { id: Department; label: string }[] = [
    { id: 'ee', label: 'Electrical Eng.' },
    { id: 'bmet', label: 'Biomedical Tech' },
  ];
  return (
    <div className={`grid grid-cols-2 gap-2 rounded-2xl p-1 ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`rounded-xl px-3 py-2.5 text-[13px] font-semibold transition active:scale-[0.98] ${
            value === o.id
              ? 'bg-royal-700 text-white shadow-md shadow-royal-700/30'
              : dark
                ? 'text-slate-300'
                : 'text-slate-500'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-600">
      {message}
    </div>
  );
}

export function OkBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-700">
      {message}
    </div>
  );
}
