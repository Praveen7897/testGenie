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
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const mounted = useRef(false);

  // --- Initialize user and projects ---
  useEffect(() => {
    const init = async () => {
      let storedEmail = localStorage.getItem('userEmail');
      if (!storedEmail) {
        try {
          const res = await api.verifySession();
          if (res?.email) {
            storedEmail = res.email;
            localStorage.setItem('userEmail', storedEmail);
          }
        } catch {
          console.warn('No valid cookie session');
        }
      }
      if (storedEmail) setUserId(storedEmail);

      // Fetch projects
      try {
        const res = await api.fetchProjects();
        if (res.success) setProjects(res.projects || []);
      } catch (err) {
        console.error('Failed to fetch projects', err);
      }
    };
    init();
  }, []);

  // Persist page
  useEffect(() => {
    if (mounted.current) localStorage.setItem('dashboardPage', String(page));
    else mounted.current = true;
  }, [page]);

  // --- Load test cases when user or project changes ---
  useEffect(() => {
    if (!userId) {
      setTestCases([]);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        const projectId = currentProject?._id || null;
        const data = await api.fetchTestCases({ userId, projectId });
        const list = Array.isArray(data?.testCases)
          ? data.testCases.sort((a, b) =>
              b.testCaseId.localeCompare(a.testCaseId)
            )
          : [];
        setTestCases(list);
      } catch (err) {
        console.error('Error loading test cases:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId, currentProject]);

  const value = {
    testCases,
    setTestCases,
    page,
    setPage,
    casesPerPage,
    loading,
    userId,
    setUserId,
    projects,
    currentProject,
    setCurrentProject,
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
