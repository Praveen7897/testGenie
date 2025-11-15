'use client';

import { DashboardProvider } from './dashboard/DashboardContext';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as api from '../lib/api';

export function AppProviders({ children }) {
  const router = useRouter();
  const inactivityTimer = useRef(null);
  const warningTimer = useRef(null);
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const logout = async () => {
      try {
        await api.logoutUser();
      } catch (err) {
        console.error('Error logging out:', err);
      }
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
      router.push('/login');
    };

    const showWarningModal = () => {
      setShowWarning(true);
      // After 30 seconds from warning, logout
      warningTimer.current = setTimeout(logout, 30 * 1000);
    };

    const resetTimer = () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      if (warningTimer.current) clearTimeout(warningTimer.current);
      setShowWarning(false);

      // Show warning after 4.5 minutes
      inactivityTimer.current = setTimeout(showWarningModal, 4.5 * 60 * 1000);
    };

    // Track user activity
    const events = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];
    events.forEach((e) => window.addEventListener(e, resetTimer));

    // Start initial timer
    resetTimer();

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      if (warningTimer.current) clearTimeout(warningTimer.current);
    };
  }, [router]);

  const extendSession = () => {
    setShowWarning(false);
    if (warningTimer.current) clearTimeout(warningTimer.current);
  };

  return (
    <>
      <DashboardProvider>{children}</DashboardProvider>

      {/* Inactivity warning modal */}
      {showWarning && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-xl text-center max-w-sm mx-4">
            <h2 className="text-lg font-semibold mb-2">
              You will be logged out soon!
            </h2>
            <p className="text-gray-600 mb-4">
              No activity detected. You will be logged out in 30 seconds.
            </p>
            <button
              onClick={extendSession}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Stay Logged In
            </button>
          </div>
        </div>
      )}
    </>
  );
}
