'use client';

import { useEffect, useState, useCallback } from 'react';
import { checkHealth } from '@/lib/api';

const STATE_UI = {
  checking: {
    dot: 'bg-amber-500 animate-pulse',
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    label: 'Waking API...',
  },
  active: {
    dot: 'bg-emerald-500',
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    label: 'API Active',
  },
  inactive: {
    dot: 'bg-rose-500',
    pill: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
    label: 'API Asleep · Wake',
  },
};

export default function BackendStatusButton() {
  const [status, setStatus] = useState('checking');

  const pingBackend = useCallback(async (timeoutMs) => {
    setStatus('checking');
    try {
      const ok = await checkHealth(timeoutMs);
      setStatus(ok ? 'active' : 'inactive');
    } catch {
      setStatus('inactive');
    }
  }, []);

  useEffect(() => {
    pingBackend(6000);
  }, [pingBackend]);

  const ui = STATE_UI[status];

  return (
    <button
      type="button"
      disabled={status === 'checking'}
      onClick={() => pingBackend(60000)}
      title="Check or wake up the Render backend (/api/health)"
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:cursor-wait ${ui.pill}`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${ui.dot}`} />
      <span className="whitespace-nowrap">{ui.label}</span>
    </button>
  );
}
