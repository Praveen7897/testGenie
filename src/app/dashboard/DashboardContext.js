'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import * as api from '../../lib/api';

const DashboardContext = createContext();

export function DashboardProvider({ children }) {
  const [testCases, setTestCases] = useState([]);
  const [page, setPage] = useState(1);
  const [casesPerPage] = useState(5);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState(null);

  // ✅ Load from localStorage on mount
  useEffect(() => {
    const savedPage = Number(localStorage.getItem('dashboardPage'));
    if (savedPage && !isNaN(savedPage)) setPage(savedPage);

    const savedCases = localStorage.getItem('dashboardTestCases');
    if (savedCases) setTestCases(JSON.parse(savedCases));

    const storedEmail = localStorage.getItem('userEmail');
    if (storedEmail) setUserId(storedEmail);
  }, []);

  // ✅ Persist to localStorage whenever page/testCases change
  useEffect(() => {
    localStorage.setItem('dashboardPage', String(page));
  }, [page]);

  useEffect(() => {
    if (testCases.length > 0)
      localStorage.setItem('dashboardTestCases', JSON.stringify(testCases));
    else localStorage.removeItem('dashboardTestCases');
  }, [testCases]);

  // ✅ Fetch from API only once when userId loads (if not already cached)
  useEffect(() => {
    if (!userId) return;
    if (testCases.length > 0) return; // avoid refetch if we already have cache

    (async () => {
      try {
        setLoading(true);
        const data = await api.fetchTestCases(userId);
        const list = Array.isArray(data?.testCases)
          ? data.testCases.reverse()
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
