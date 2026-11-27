import { STATUS_BADGE_STYLES } from '@/lib/constants';

export default function StatusBadge({ status }) {
  const style =
    STATUS_BADGE_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}
    >
      {status}
    </span>
  );
}
