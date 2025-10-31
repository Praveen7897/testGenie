// src/app/dashboard/layout.js
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function DashboardLayout({ children }) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <aside className="w-60 bg-gray-900 text-white flex flex-col p-6 space-y-6">
        <h2 className="text-2xl font-bold mb-6">TestGenie</h2>

        <nav className="flex flex-col space-y-3">
          <Link
            href="/dashboard"
            className={`${
              pathname === '/dashboard'
                ? 'text-blue-400'
                : 'hover:text-blue-300'
            }`}
          >
            Dashboard
          </Link>
          <Link
            href="/dashboard/analytics"
            className={`${
              pathname === '/dashboard/analytics'
                ? 'text-blue-400'
                : 'hover:text-blue-300'
            }`}
          >
            Analytics
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-gray-100 p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
