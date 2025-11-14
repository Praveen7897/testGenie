'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardProvider } from './dashboard/DashboardContext';
import { fetchWithAuth } from '@/lib/api';

export function AppProviders({ children }) {
  const router = useRouter();
  const timeoutRef = useRef(null);
  const INACTIVITY_LIMIT = 5 * 60 * 1000; // 5 minutes

  useEffect(() => {
    const resetTimer = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      timeoutRef.current = setTimeout(async () => {
        try {
          // 🔥 Call logout API
          await fetchWithAuth('/api/logout', { method: 'POST' });

          // 🔥 Redirect to login page
          router.push('/login');
        } catch (err) {
          console.error('Auto logout failed:', err);
        }
      }, INACTIVITY_LIMIT);
    };

    // Activity events
    const events = ['mousemove', 'click', 'keypress', 'scroll', 'touchstart'];

    events.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer(); // initialize timer

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });

      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return <DashboardProvider>{children}</DashboardProvider>;
}
