export const STATUSES = ['Open', 'In Review', 'Approved', 'Rejected', 'Completed'];

export const REASONS = [
  'Damaged',
  'Wrong Item',
  'Size Issue',
  'Not As Described',
  'Changed Mind',
];

export const RESOLUTIONS = ['Refund', 'Replacement', 'Store Credit'];

export const LOCKED_STATUSES = ['Approved', 'Rejected', 'Completed'];
export const REMOVABLE_STATUSES = ['Open', 'Rejected'];

export const STATUS_BADGE_STYLES = {
  Open: 'bg-sky-100 text-sky-800 border-sky-200',
  'In Review': 'bg-amber-100 text-amber-800 border-amber-200',
  Approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  Completed: 'bg-slate-200 text-slate-800 border-slate-300',
};

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
