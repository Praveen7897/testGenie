'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid'; // ✅ Import UUID
import RequirementInput from './components/RequirementInput';
import TestCaseList from './components/TestCaseList';
import ManualTestCaseModal from './components/ManualTestcaseModal';
import ProjectSelector from './components/ProjectSelector';
import Pagination from './components/Pagination';
import * as api from '../../lib/api';
import { useDashboard } from './DashboardContext';

/**
 * Utility helpers
 */

// Accepts many possible createdAt shapes and returns millis number (or NaN)
function normalizeCreatedAt(raw) {
  if (!raw) return NaN;
  if (raw instanceof Date) return raw.getTime();
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string' && !isNaN(Date.parse(raw)))
    return new Date(raw).getTime();

  if (typeof raw === 'object') {
    if (raw.$date) {
      const d = raw.$date.$numberLong ?? raw.$date;
      const n = Number(d);
      if (!isNaN(n)) return n;
      if (typeof raw.$date === 'string' && !isNaN(Date.parse(raw.$date)))
        return new Date(raw.$date).getTime();
    }
    if (raw.$numberLong) {
      const n = Number(raw.$numberLong);
      if (!isNaN(n)) return n;
    }
  }

  const parsed = Date.parse(String(raw));
  return isNaN(parsed) ? NaN : parsed;
}

// Flatten a response which might have docs with .testCases arrays or be an array of test case objects
function flattenTestCases(maybeArray) {
  if (!Array.isArray(maybeArray)) return [];

  const out = [];
  for (const item of maybeArray) {
    if (!item) continue;
    if (Array.isArray(item.testCases)) {
      for (const tc of item.testCases) out.push(tc);
    } else {
      out.push(item);
    }
  }
  return out;
}

// Dedupe by testCaseId and return array
function dedupeById(cases = []) {
  const seen = new Set();
  const out = [];
  for (const tc of cases) {
    if (!tc || !tc.testCaseId) continue;
    if (seen.has(tc.testCaseId)) continue;
    seen.add(tc.testCaseId);
    out.push(tc);
  }
  return out;
}

// Sort by createdAt descending (newest first) using normalized millis
function sortByCreatedAtDesc(cases = []) {
  return cases.slice().sort((a, b) => {
    const at = normalizeCreatedAt(a?.createdAt);
    const bt = normalizeCreatedAt(b?.createdAt);

    if (isNaN(at) && isNaN(bt)) return 0;
    if (isNaN(at)) return 1;
    if (isNaN(bt)) return -1;

    return bt - at; // newest first
  });
}

// High-level helper: flatten, dedupe, sort
function prepareTestCases(raw) {
  const flattened = flattenTestCases(raw);
  const deduped = dedupeById(flattened);
  const sorted = sortByCreatedAtDesc(deduped);
  return sorted;
}

/**
 * Dashboard component
 */
export default function Dashboard() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);

  const {
    projects,
    currentProject,
    setCurrentProject,
    testCases,
    setTestCases,
    page,
    setPage,
    casesPerPage,
    userId,
  } = useDashboard();

  // --- Helper to get user/project IDs ---
  const getTargetIds = () => ({
    userId,
    projectId: currentProject?._id || null,
  });

  // --- Authentication redirect ---
  useEffect(() => {
    if (userId === undefined) return;
    const storedEmail = localStorage.getItem('userEmail');
    if (!userId && !storedEmail) router.push('/');
  }, [router, userId]);

  // --- Restore project selection on mount ---
  // NOTE: dependency array is stable (only `projects`)
  useEffect(() => {
    if (!projects || projects.length === 0) return;

    const storedId = localStorage.getItem('currentProjectId');
    if (!storedId) return;

    // Only set when there is no currentProject to avoid unnecessary overwrites
    if (!currentProject) {
      const selected = projects.find((p) => p._id === storedId);
      if (selected) setCurrentProject(selected);
    }
  }, [projects]); // <-- stable, constant length

  // --- Handle project change ---
  const handleProjectChange = async (projectId) => {
    const selected = projects.find((p) => p._id === projectId);
    setCurrentProject(selected || null);
    localStorage.setItem('currentProjectId', projectId || '');
    setTestCases([]);
    setGeneratedScripts({});
    setPage(1);

    if (!userId) return;
    try {
      const res = await api.fetchTestCases({ userId, projectId });
      const fetchedCases = res?.testCases ?? res ?? [];
      const prepared = prepareTestCases(fetchedCases);
      setTestCases(prepared);
    } catch (err) {
      console.error('Error fetching test cases for project switch:', err);
    }
  };

  // --- Generate AI Test Cases ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter a requirement');
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');

    setLoading(true);
    try {
      await api.generateTestCases({ requirement: input, userId, projectId });

      const res = await api.fetchTestCases({ userId, projectId });
      const fetchedCases = res?.testCases ?? res ?? [];
      setTestCases(prepareTestCases(fetchedCases));

      setGeneratedScripts({});
      setPage(1);
    } catch (err) {
      console.error('Error generating test cases:', err);
      alert('Error generating test cases');
    } finally {
      setLoading(false);
    }
  };

  // --- Delete all test cases ---
  const deleteAllTestCases = async () => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');
    if (!confirm('Are you sure you want to delete all test cases?')) return;

    try {
      await api.deleteAllTestCases({ userId, projectId });
      setTestCases([]);
      setGeneratedScripts({});
      setPage(1);
    } catch (err) {
      console.error('Error deleting all test cases:', err);
    }
  };

  // --- Delete single test case ---
  const deleteSingleTestCase = async (id) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');
    if (!confirm('Are you sure you want to delete this test case?')) return;

    try {
      const res = await api.deleteSingleTestCase({
        testCaseId: id,
        userId,
        projectId,
      });
      if (res.success) {
        setTestCases((prev) => prev.filter((t) => t.testCaseId !== id));
        setGeneratedScripts((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    } catch (err) {
      console.error('Error deleting single test case:', err);
    }
  };

  // --- Save Test Case ---
  const saveTestCase = async (tc) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');
    if (!tc.testCaseId) {
      console.error('Cannot save: testCaseId is missing', tc);
      return alert('Cannot save test case: missing ID');
    }

    try {
      const res = await api.updateTestCase({ testCase: tc, userId, projectId });
      if (res.success) alert('✅ Test case saved!');
      else
        alert('❌ Failed to save test case: ' + (res.error || 'Unknown error'));
    } catch (err) {
      console.error('Error saving test case:', err);
      alert('❌ Error saving test case: ' + err.message);
    }
  };

  // --- Generate Playwright Script ---
  const generatePlaywrightScript = async (tc) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');

    setScriptLoading(tc.testCaseId);
    try {
      const res = await api.generatePlaywrightScript({
        testCase: tc,
        userId,
        projectId,
      });
      if (res?.script) {
        setGeneratedScripts((prev) => ({
          ...prev,
          [tc.testCaseId]: res.script,
        }));
        alert('✅ Script generated successfully');
      } else {
        alert(res?.error || 'Error generating script');
      }
    } catch (err) {
      console.error('Error generating Playwright script:', err);
      alert('Error generating script');
    } finally {
      setScriptLoading(null);
    }
  };

  // --- Manual Test Case Saved ---
  // --- Manual Test Case Saved ---
  const handleManualSaved = async (savedCase) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');
    try {
      setTestCases([]); // Optional: Clear list for immediate loading feedback

      const res = await api.fetchTestCases({ userId, projectId });
      const fetchedCases = res?.testCases ?? res ?? [];

      // 2. Replace the local state with the newly fetched and prepared data.
      setTestCases(prepareTestCases(fetchedCases));

      // Reset related states
      setGeneratedScripts({});
      setPage(1);
    } catch (err) {
      console.error('❌ Error refreshing test cases after manual save:', err);
      alert('Error refreshing data after manual save');
    }
  };
  // --- Pagination calculation ---
  // Always compute a sorted "view" of test cases for UI, without mutating context state
  const sortedTestCases = Array.isArray(testCases)
    ? prepareTestCases(testCases)
    : [];
  const totalTestCases = sortedTestCases.length;
  const totalPages = Math.ceil(totalTestCases / casesPerPage);
  const currentPage = Math.min(page, totalPages || 1);
  const startIndex = (currentPage - 1) * casesPerPage;
  const visibleCases = sortedTestCases.slice(
    startIndex,
    startIndex + casesPerPage
  );

  return (
    <div className="flex flex-col h-full relative">
      {/* Top Section */}
      <div className="sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
        <div className="w-full max-w-3xl mx-auto py-4 px-4 space-y-2">
          <ProjectSelector
            projects={projects}
            currentProject={currentProject}
            onChange={handleProjectChange}
          />
          <RequirementInput
            input={input}
            setInput={setInput}
            loading={loading}
            onGenerate={generateAITestCases}
            onDeleteAll={deleteAllTestCases}
            onManualAdd={() => setManualOpen(true)}
          />
        </div>
      </div>

      {/* Test Case List */}
      <div className="flex-1 overflow-y-auto pt-6 pb-24">
        <div className="w-full max-w-3xl mx-auto">
          <TestCaseList
            testCases={visibleCases}
            setTestCases={setTestCases}
            editingIndex={editingIndex}
            setEditingIndex={setEditingIndex}
            saveTestCase={saveTestCase}
            deleteSingleTestCase={deleteSingleTestCase}
            generatePlaywrightScript={generatePlaywrightScript}
            scriptLoading={scriptLoading}
            generatedScripts={generatedScripts}
            setGeneratedScripts={setGeneratedScripts}
            page={page}
            casesPerPage={casesPerPage}
            totalTestCases={totalTestCases}
          />
        </div>
      </div>

      {/* Pagination */}
      <Pagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Manual Modal */}
      {manualOpen && (
        <ManualTestCaseModal
          onClose={() => setManualOpen(false)}
          onSaved={handleManualSaved}
          userId={userId}
          requirement={input}
          projectId={currentProject?._id || null}
        />
      )}
    </div>
  );
}
