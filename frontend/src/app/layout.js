import Link from 'next/link';
import BackendStatusButton from '@/components/BackendStatusButton';
import './globals.css';

export const metadata = {
  title: 'ReturnDesk',
  description: 'Returns and replacements support desk',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 text-zinc-900 antialiased">
        <header className="border-t-4 border-[#F5B800] border-b border-zinc-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-zinc-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F5B800] text-xs font-extrabold text-zinc-950 shadow-sm">
                RD
              </span>
              <span>ReturnDesk</span>
            </Link>
            <div className="flex items-center gap-2">
              <BackendStatusButton />
              <Link
                href="/requests/new"
                className="inline-flex items-center rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 sm:px-3.5 sm:text-sm whitespace-nowrap"
              >
                + New Request
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
