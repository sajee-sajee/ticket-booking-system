export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function isEventPast(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now();
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  conference: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  sports: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  theatre: 'bg-amber-50 text-amber-800 ring-amber-600/20',
};

export function getCategoryBadgeClass(category: string): string {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 ring-slate-600/20'
  );
}
