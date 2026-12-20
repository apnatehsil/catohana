export function formatINR(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatISTDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
}

/** Exact paise-level addition/subtraction for UI previews (backend remains authoritative). */
export function toPaise(amount: string | number): number {
  const parsed = Number(amount || 0);
  return Math.round(parsed * 100);
}

export function fromPaise(paise: number): string {
  return (paise / 100).toFixed(2);
}
