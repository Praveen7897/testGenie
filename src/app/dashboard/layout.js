'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LogOut,
  LayoutDashboard,
  BarChart2,
  FolderKanban,
  Search,
} from 'lucide-react'; // added Search

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const storedName = localStorage.getItem('userName');
    const storedEmail = localStorage.getItem('userEmail');
    if (!storedEmail) router.push('/');
    setUserName(storedName || 'User');
  }, [router]);

  const handleSignOut = () => {
    localStorage.clear();
    router.push('/');
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 flex items-center justify-between pl-4 pr-8 shadow-sm z-20">
        <div className="flex items-center gap-1.5">
          <img
            src="/testgenie-logo.png"
            alt="TestGenie Logo"
            className="w-16 h-16 object-contain"
          />
          <h1 className="text-2xl font-semibold text-gray-800">
            TestGenie <span className="text-indigo-600 font-bold">AI</span>
          </h1>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <span className="text-sm text-gray-500 block">
              👋 Welcome back,
            </span>
            <span className="text-base font-semibold text-gray-800 capitalize">
              {userName}
            </span>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 font-medium text-sm rounded-lg border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-700 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside className="fixed top-16 left-0 bottom-0 w-60 bg-white border-r border-gray-200 flex flex-col justify-between p-6">
        <nav className="flex flex-col space-y-3 mt-4">
          <Link
            href="/dashboard"
            className={`flex items-center gap-2 ${
              pathname === '/dashboard'
                ? 'text-indigo-600 font-semibold bg-indigo-50 px-3 py-2 rounded-lg'
                : 'text-gray-700 hover:text-indigo-600 hover:bg-gray-50 px-3 py-2 rounded-lg'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </Link>

          {/* Coverage Scout link added before Analytics */}
          <Link
            href="/dashboard/coverage-scout"
            className={`flex items-center gap-2 ${
              pathname === '/dashboard/coverage-scout'
                ? 'text-indigo-600 font-semibold bg-indigo-50 px-3 py-2 rounded-lg'
                : 'text-gray-700 hover:text-indigo-600 hover:bg-gray-50 px-3 py-2 rounded-lg'
            }`}
          >
            <Search className="w-5 h-5" />
            Coverage Scout
          </Link>

          <Link
            href="/dashboard/analytics"
            className={`flex items-center gap-2 ${
              pathname === '/dashboard/analytics'
                ? 'text-indigo-600 font-semibold bg-indigo-50 px-3 py-2 rounded-lg'
                : 'text-gray-700 hover:text-indigo-600 hover:bg-gray-50 px-3 py-2 rounded-lg'
            }`}
          >
            <BarChart2 className="w-5 h-5" />
            Analytics
          </Link>

          <Link
            href="/dashboard/projects"
            className={`flex items-center gap-2 ${
              pathname === '/dashboard/projects'
                ? 'text-indigo-600 font-semibold bg-indigo-50 px-3 py-2 rounded-lg'
                : 'text-gray-700 hover:text-indigo-600 hover:bg-gray-50 px-3 py-2 rounded-lg'
            }`}
          >
            <FolderKanban className="w-5 h-5" />
            Projects
          </Link>
        </nav>

        {/* Footer / Copyright */}
        <div className="text-center text-xs text-gray-400 border-t pt-4 mt-auto">
          © {new Date().getFullYear()} TestGenie AI
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 mt-16 ml-60 bg-gray-100">
        {children}
      </main>
    </div>
  );
}
