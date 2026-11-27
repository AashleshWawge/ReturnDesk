'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createRequest, extractErrorMessage } from '@/lib/api';
import { REASONS } from '@/lib/constants';
import ErrorBanner from '@/components/ErrorBanner';

export default function NewRequestPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    customer_name: '',
    customer_contact: '',
    order_number: '',
    item_name: '',
    quantity: 1,
    reason: REASONS[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const created = await createRequest({
        ...form,
        quantity: Number(form.quantity),
      });
      router.push(`/requests/${created.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link href="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          ← Back to Desk
        </Link>
        <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
          Raise Return Request
        </h1>
        <p className="text-sm text-slate-600">
          A unique reference (e.g. RD-1036) will be generated automatically.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="customer_name"
              className="block text-sm font-medium text-slate-700"
            >
              Customer Name
            </label>
            <input
              id="customer_name"
              name="customer_name"
              type="text"
              required
              value={form.customer_name}
              onChange={handleChange}
              placeholder="e.g. Aarav Mehta"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="customer_contact"
              className="block text-sm font-medium text-slate-700"
            >
              Customer Gmail
            </label>
            <input
              id="customer_contact"
              name="customer_contact"
              type="email"
              required
              pattern="^[a-zA-Z0-9._%+\-]+@gmail\.com$"
              title="Please enter a valid @gmail.com address"
              value={form.customer_contact}
              onChange={handleChange}
              placeholder="e.g. aarav@gmail.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="order_number"
              className="block text-sm font-medium text-slate-700"
            >
              Order Number
            </label>
            <input
              id="order_number"
              name="order_number"
              type="text"
              required
              value={form.order_number}
              onChange={handleChange}
              placeholder="e.g. ORD-1050"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="item_name"
              className="block text-sm font-medium text-slate-700"
            >
              Item Name
            </label>
            <input
              id="item_name"
              name="item_name"
              type="text"
              required
              value={form.item_name}
              onChange={handleChange}
              placeholder="e.g. Ergonomic Seat Cushion"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="quantity" className="block text-sm font-medium text-slate-700">
              Quantity
            </label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              required
              value={form.quantity}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="reason" className="block text-sm font-medium text-slate-700">
              Return Reason
            </label>
            <select
              id="reason"
              name="reason"
              value={form.reason}
              onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Create Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
