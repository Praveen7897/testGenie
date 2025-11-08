'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart2, LayoutDashboard, Folder, Home } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Sidebar() {
  const pathname = usePathname();

  const sidebarLinks = [
    { name: 'Home', href: '/', icon: <Home className="w-5 h-5" /> },
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      name: 'Analytics',
      href: '/dashboard/analytics',
      icon: <BarChart2 className="w-5 h-5" />,
    },
    {
      name: 'Projects',
      href: '/dashboard/projects',
      icon: <Folder className="w-5 h-5" />,
    },
  ];

  return (
    <motion.nav
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="h-screen w-60 bg-white border-r border-gray-200 fixed left-0 top-0 flex flex-col justify-between p-6 shadow-sm"
    >
      <div>
        <h1 className="text-2xl font-bold mb-8 text-gray-800">
          TestGenie <span className="text-blue-600">AI</span>
        </h1>

        <ul className="space-y-4">
          {sidebarLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className={`flex items-center gap-3 p-2 rounded-lg font-medium transition ${
                  pathname === link.href
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {link.icon}
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-gray-400 text-center">
        © {new Date().getFullYear()} TestGenie
      </p>
    </motion.nav>
  );
}
