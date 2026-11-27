'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { fetchRequests, extractErrorMessage } from '@/lib/api';
import { STATUSES, REASONS, formatDate } from '@/lib/constants';
import StatusBadge from '@/components/StatusBadge';
import ErrorBanner from '@/components/ErrorBanner';

const SORT_OPTIONS = [
  { label: 'Newest first', sortBy: 'created_at', sortOrder: 'desc' },
  { label: 'Oldest first', sortBy: 'created_at', sortOrder: 'asc' },
  { label: 'Reference (A–Z)', sortBy: 'reference', sortOrder: 'asc' },
  { label: 'Status (A–Z)', sortBy: 'status', sortOrder: 'asc' },
  { label: 'Customer (A–Z)', sortBy: 'customer_name', sortOrder: 'asc' },
];

export default function DeskPage() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const [page, setPage] = useState(1);

  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce search input so we never fire a request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sort = SORT_OPTIONS[sortIndex] || SORT_OPTIONS[0];
      const res = await fetchRequests({
        q: debouncedQuery || undefined,
        status: status || undefined,
        reason: reason || undefined,
        sortBy: sort.sortBy,
        sortOrder: sort.sortOrder,
        page,
        pageSize: 10,
      });
      setRequests(res.data || []);
      setMeta(res.meta || { page: 1, pageSize: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, status, reason, sortIndex, page]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatus('');
    setReason('');
    setSortIndex(0);
    setPage(1);
  };

  const hasFilters = Boolean(debouncedQuery || status || reason || sortIndex !== 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">
            Return Requests
          </h1>
          <div className="mt-1.5 h-1 w-12 rounded-full bg-[#F5B800]" />
          <p className="mt-2 text-sm text-zinc-600">
            Review, decide, and close customer return and replacement requests.
          </p>
        </div>
        <div className="text-sm text-zinc-500">
          {!loading && `${meta.total} total request${meta.total === 1 ? '' : 's'}`}
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label htmlFor="desk-search" className="sr-only">
            Search by customer, order, or reference
          </label>
          <input
            id="desk-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search customer, order #, or RD-1001..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="reason-filter" className="sr-only">
            Filter by reason
          </label>
          <select
            id="reason-filter"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="">All Reasons</option>
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="sort-select" className="sr-only">
            Sort requests
          </label>
          <select
            id="sort-select"
            value={sortIndex}
            onChange={(e) => {
              setSortIndex(Number(e.target.value));
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {SORT_OPTIONS.map((opt, idx) => (
              <option key={opt.label} value={idx}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {/* Content Area: Loading / Empty / Data */}
      {loading ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-10 animate-pulse rounded-md bg-slate-100" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-medium text-slate-900">
            No return requests found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {hasFilters
              ? 'No requests match your current search or filter criteria.'
              : 'Get started by raising a new return request.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          ) : (
            <Link
              href="/requests/new"
              className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              + New Request
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Order & Item</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((req) => (
                  <tr
                    key={req.id}
                    tabIndex={0}
                    onClick={() => router.push(`/requests/${req.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        router.push(`/requests/${req.id}`);
                      }
                    }}
                    className="cursor-pointer transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      <Link
                        href={`/requests/${req.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:underline"
                      >
                        {req.reference}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{req.customer_name}</div>
                      <div className="text-xs text-slate-500">{req.customer_contact}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {req.item_name}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          × {req.quantity}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{req.order_number}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{req.reason}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={req.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatDate(req.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards (usable down to 375px) */}
          <div className="space-y-3 md:hidden">
            {requests.map((req) => (
              <Link
                key={req.id}
                href={`/requests/${req.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {req.reference}
                  </span>
                  <StatusBadge status={req.status} />
                </div>
                <div className="mt-2 font-medium text-slate-900">{req.customer_name}</div>
                <div className="text-xs text-slate-500">{req.customer_contact}</div>
                <div className="mt-2 text-sm text-slate-700">
                  {req.item_name} × {req.quantity}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                  <span>
                    {req.order_number} · {req.reason}
                  </span>
                  <span>{formatDate(req.created_at)}</span>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm sm:flex-row">
            <span className="text-slate-600">
              Page <span className="font-semibold text-slate-900">{meta.page}</span> of{' '}
              <span className="font-semibold text-slate-900">{meta.totalPages}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
