export function formatCNIC(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function isValidCNIC(value: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(value);
}

export function formatPKR(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function roleTheme(role: string): { label: string; badge: string } {
  switch (role) {
    case 'president':
      return { label: 'President', badge: 'bg-gold-400/15 text-gold-400 border-gold-400/40' };
    case 'vice_president':
      return { label: 'Vice President', badge: 'bg-electric-400/15 text-electric-400 border-electric-400/40' };
    case 'supervisor':
      return { label: 'Faculty Supervisor', badge: 'bg-indigo-400/15 text-indigo-300 border-indigo-400/40' };
    default:
      return { label: 'Student', badge: 'bg-white/10 text-slate-200 border-white/20' };
  }
}
