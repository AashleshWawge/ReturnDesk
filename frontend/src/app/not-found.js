import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-600">
        The page you requested does not exist.
      </p>
      <Link
        href="/"
        className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Back to Desk
      </Link>
    </div>
  );
}
