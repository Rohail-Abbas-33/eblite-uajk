export function formatCNICMasked(): string {
  // The raw CNIC is never exposed to the client; show a masked placeholder.
  return 'XXXXX-•••••••-X';
}
