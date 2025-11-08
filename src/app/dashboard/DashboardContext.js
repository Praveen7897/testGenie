'use client';
import { createContext, useContext, useState, useEffect, useRef } from 'react';
import * as api from '../../lib/api';

const DashboardContext = createContext();

export function DashboardProvider({ children }) {
  const [testCases, setTestCases] = useState([]);
  const [page, setPage] = useState(1);
  const [casesPerPage] = useState(5);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const mounted = useRef(false);

  useEffect(() => {
    const initUser = async () => {
      const savedPage = Number(localStorage.getItem('dashboardPage'));
      if (savedPage && !isNaN(savedPage)) setPage(savedPage);

      const savedCases = localStorage.getItem('dashboardTestCases');
      if (savedCases) setTestCases(JSON.parse(savedCases));

      let storedEmail = localStorage.getItem('userEmail');
      if (!storedEmail) {
        try {
          const res = await api.verifySession();
          if (res?.email) {
            storedEmail = res.email;
            localStorage.setItem('userEmail', res.email);
          }
        } catch {
          console.warn('No valid cookie session');
        }
      }
      if (storedEmail) setUserId(storedEmail);
    };
    initUser();
  }, []);

  useEffect(() => {
    if (mounted.current) localStorage.setItem('dashboardPage', String(page));
    else mounted.current = true;
  }, [page]);

  useEffect(() => {
    if (testCases.length > 0)
      localStorage.setItem('dashboardTestCases', JSON.stringify(testCases));
    else localStorage.removeItem('dashboardTestCases');
  }, [testCases]);

  useEffect(() => {
    if (!userId) {
      setTestCases([]);
      localStorage.removeItem('dashboardTestCases');
      return;
    }

    if (testCases.length > 0) return;

    (async () => {
      try {
        setLoading(true);
        const data = await api.fetchTestCases(userId);
        const list = Array.isArray(data?.testCases)
          ? data.testCases.sort((a, b) => b.testCaseId - a.testCaseId)
          : [];
        setTestCases(list);
      } catch (err) {
        console.error('Error loading test cases:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  const value = {
    testCases,
    setTestCases,
    page,
    setPage,
    casesPerPage,
    loading,
    userId,
    setUserId,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context)
    throw new Error('useDashboard must be used inside DashboardProvider');
  return context;
}
