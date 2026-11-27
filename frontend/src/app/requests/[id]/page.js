'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  fetchRequest,
  updateRequest,
  transitionRequest,
  removeRequest,
  addNote,
  extractErrorMessage,
} from '@/lib/api';
import {
  REASONS,
  RESOLUTIONS,
  LOCKED_STATUSES,
  REMOVABLE_STATUSES,
  formatDateTime,
} from '@/lib/constants';
import StatusBadge from '@/components/StatusBadge';
import ErrorBanner from '@/components/ErrorBanner';

export default function RequestDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [reqData, setReqData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // Approval panel state (when In Review -> Approve)
  const [showApproveForm, setShowApproveForm] = useState(false);
  const [resolution, setResolution] = useState('Refund');
  const [refundAmount, setRefundAmount] = useState('');

  // Edit details state (only when Open or In Review)
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    customer_name: '',
    customer_contact: '',
    order_number: '',
    item_name: '',
    quantity: 1,
    reason: REASONS[0],
  });

  // Note form state
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchRequest(id);
      setReqData(data);
      setEditForm({
        customer_name: data.customer_name,
        customer_contact: data.customer_contact,
        order_number: data.order_number,
        item_name: data.item_name,
        quantity: data.quantity,
        reason: data.reason,
      });
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleTransition = async (targetStatus, extra = {}) => {
    setBusy(true);
    setActionError('');
    try {
      await transitionRequest(id, { targetStatus, ...extra });
      setShowApproveForm(false);
      setRefundAmount('');
      await loadDetail();
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    const payload = { resolution };
    if (resolution === 'Refund') {
      payload.refund_amount = Number(refundAmount);
    }
    await handleTransition('Approved', payload);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionError('');
    try {
      await updateRequest(id, {
        ...editForm,
        quantity: Number(editForm.quantity),
      });
      setEditing(false);
      await loadDetail();
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove this request from the desk? The record will be preserved in the database.')) {
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      await removeRequest(id);
      router.push('/');
    } catch (err) {
      setActionError(extractErrorMessage(err));
      setBusy(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    setBusy(true);
    setActionError('');
    try {
      await addNote(id, {
        author: noteAuthor.trim() || undefined,
        body: noteBody,
      });
      setNoteBody('');
      await loadDetail();
    } catch (err) {
      setActionError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (loadError || !reqData) {
    return (
      <div className="space-y-4">
        <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          ← Back to Desk
        </Link>
        <ErrorBanner message={loadError || 'Return request not found.'} />
      </div>
    );
  }

  const isLocked = LOCKED_STATUSES.includes(reqData.status);
  const canRemove = REMOVABLE_STATUSES.includes(reqData.status);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            ← Back to Desk
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-slate-900">
              {reqData.reference}
            </h1>
            <StatusBadge status={reqData.status} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Created {formatDateTime(reqData.created_at)} · Updated{' '}
            {formatDateTime(reqData.updated_at)}
          </p>
        </div>

        {/* Legal Lifecycle Actions Only */}
        <div className="flex flex-wrap items-center gap-2">
          {reqData.status === 'Open' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleTransition('In Review')}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Start Review
            </button>
          )}

          {reqData.status === 'In Review' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowApproveForm((v) => !v)}
                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleTransition('Rejected')}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Reject
              </button>
            </>
          )}

          {reqData.status === 'Approved' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleTransition('Completed')}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Mark Completed
            </button>
          )}

          {canRemove && (
            <button
              type="button"
              disabled={busy}
              onClick={handleRemove}
              className="rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              Remove from Desk
            </button>
          )}
        </div>
      </div>

      <ErrorBanner message={actionError} onDismiss={() => setActionError('')} />

      {/* Approval Resolution Form (only when In Review and Approve clicked) */}
      {showApproveForm && reqData.status === 'In Review' && (
        <form
          onSubmit={handleApproveSubmit}
          className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5"
        >
          <h2 className="text-sm font-semibold text-emerald-900">
            Select Approval Resolution
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="resolution-select"
                className="block text-xs font-medium text-slate-700"
              >
                Resolution
              </label>
              <select
                id="resolution-select"
                value={resolution}
                onChange={(e) => {
                  setResolution(e.target.value);
                  if (e.target.value !== 'Refund') setRefundAmount('');
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {RESOLUTIONS.map((res) => (
                  <option key={res} value={res}>
                    {res}
                  </option>
                ))}
              </select>
            </div>

            {resolution === 'Refund' && (
              <div>
                <label
                  htmlFor="refund-amount"
                  className="block text-xs font-medium text-slate-700"
                >
                  Refund Amount (₹)
                </label>
                <input
                  id="refund-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="e.g. 499.00"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowApproveForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Confirm Approval
            </button>
          </div>
        </form>
      )}

      {/* Request Details Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">Request Details</h2>
          {isLocked ? (
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              Locked after decision
            </span>
          ) : (
            !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit Details
              </button>
            )
          )}
        </div>

        {editing && !isLocked ? (
          <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.customer_name}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, customer_name: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Customer Gmail
                </label>
                <input
                  type="email"
                  required
                  pattern="^[a-zA-Z0-9._%+\-]+@gmail\.com$"
                  title="Please enter a valid @gmail.com address"
                  value={editForm.customer_contact}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, customer_contact: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Order Number
                </label>
                <input
                  type="text"
                  required
                  value={editForm.order_number}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, order_number: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.item_name}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, item_name: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editForm.quantity}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, quantity: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Reason
                </label>
                <select
                  value={editForm.reason}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, reason: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">Customer</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{reqData.customer_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Contact</dt>
              <dd className="mt-0.5 text-slate-900">{reqData.customer_contact}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Order Number</dt>
              <dd className="mt-0.5 font-mono text-slate-900">{reqData.order_number}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Item</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {reqData.item_name} (Qty: {reqData.quantity})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Reason</dt>
              <dd className="mt-0.5 text-slate-900">{reqData.reason}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Resolution</dt>
              <dd className="mt-0.5 text-slate-900">
                {reqData.resolution ? (
                  <span>
                    {reqData.resolution}
                    {reqData.resolution === 'Refund' && reqData.refund_amount
                      ? ` (₹${Number(reqData.refund_amount).toFixed(2)})`
                      : ''}
                  </span>
                ) : (
                  <span className="text-slate-400">Not decided yet</span>
                )}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* Append-Only Notes Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Notes ({reqData.notes?.length || 0})
        </h2>

        {reqData.notes && reqData.notes.length > 0 ? (
          <ul className="mt-4 space-y-3">
            {reqData.notes.map((note) => (
              <li
                key={note.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">{note.author}</span>
                  <span>{formatDateTime(note.created_at)}</span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-slate-800">{note.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No notes yet.</p>
        )}

        <form onSubmit={handleAddNote} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="note-author" className="sr-only">
                Author
              </label>
              <input
                id="note-author"
                type="text"
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="note-body" className="sr-only">
                Note
              </label>
              <textarea
                id="note-body"
                rows={2}
                required
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Add an internal note (cannot be edited or deleted once saved)..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy || !noteBody.trim()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Add Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
