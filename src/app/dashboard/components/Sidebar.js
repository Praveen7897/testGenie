'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart2, LayoutDashboard, Folder, Home, Search } from 'lucide-react'; // added Search icon for Coverage Scout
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
    // Coverage Scout before Analytics
    {
      name: 'Coverage Scout',
      href: '/dashboard/coverage-scout',
      icon: <Search className="w-5 h-5" />,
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
      initial={{ x: -40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="h-screen w-64 bg-white border-r border-gray-200 fixed left-0 top-0 flex flex-col justify-between p-6 shadow-sm"
    >
      {/* Brand Header */}
      <div>
        <div className="flex items-center mb-10">
          <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight">
            TestGenie <span className="text-blue-600">AI</span>
          </h1>
        </div>

        {/* Nav Links */}
        <ul className="space-y-2">
          {sidebarLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200
                    ${
                      isActive
                        ? 'bg-blue-50 text-blue-600 font-medium'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-blue-600'
                    }`}
                >
                  <div
                    className={`flex items-center justify-center w-8 h-8 rounded-md ${
                      isActive ? 'bg-blue-100 text-blue-600' : 'text-gray-500'
                    }`}
                  >
                    {link.icon}
                  </div>
                  <span className="text-sm">{link.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Footer */}
      <div className="text-center">
        <p className="text-xs text-gray-400">
          © {new Date().getFullYear()} TestGenie
        </p>
      </div>
    </motion.nav>
  );
}
