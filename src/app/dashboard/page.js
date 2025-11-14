'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequirementInput from './components/RequirementInput';
import TestCaseList from './components/TestCaseList';
import ManualTestCaseModal from './components/ManualTestcaseModal';
import * as api from '../../lib/api';
import { useDashboard } from './DashboardContext';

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

  // --- Authentication redirect ---
  useEffect(() => {
    if (userId === undefined) return;
    const storedEmail = localStorage.getItem('userEmail');
    if (!userId && !storedEmail) router.push('/');
  }, [router, userId]);

  const getTargetIds = () => ({
    userId,
    projectId: currentProject?._id || null,
  });

  // --- Restore project selection on mount ---
  useEffect(() => {
    if (projects?.length && !currentProject) {
      const storedId = localStorage.getItem('currentProjectId');
      if (storedId) {
        const selected = projects.find((p) => p._id === storedId);
        if (selected) setCurrentProject(selected);
      }
    }
  }, [projects, currentProject]);

  // --- Project switch handler ---
  const handleProjectChange = async (projectId) => {
    const selected = projects.find((p) => p._id === projectId);
    setCurrentProject(selected || null);
    localStorage.setItem('currentProjectId', projectId || '');
    setTestCases([]);
    setGeneratedScripts({});
    setPage(1);

    if (userId) {
      try {
        const { testCases: fetchedCases } = await api.fetchTestCases({
          userId,
          projectId: projectId || null,
        });
        if (Array.isArray(fetchedCases)) {
          const sorted = fetchedCases
            .filter(
              (tc, i, arr) =>
                i === arr.findIndex((t) => t.testCaseId === tc.testCaseId)
            )
            .sort((a, b) => {
              const numA = parseInt(a.testCaseId?.split('-')[1] || 0);
              const numB = parseInt(b.testCaseId?.split('-')[1] || 0);
              return numB - numA;
            });
          setTestCases(sorted);
        }
      } catch (err) {
        console.error('Error fetching test cases for project switch:', err);
      }
    }
  };

  // --- Generate AI Test Cases ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter a requirement');
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');

    setLoading(true);
    try {
      await api.generateTestCases({
        requirement: input,
        userId,
        projectId,
      });

      // Fetch latest test cases after AI generation
      const { testCases: fetchedCases } = await api.fetchTestCases({
        userId,
        projectId,
      });

      if (Array.isArray(fetchedCases)) {
        const sorted = fetchedCases
          .filter(
            (tc, i, arr) =>
              i === arr.findIndex((t) => t.testCaseId === tc.testCaseId)
          )
          .sort((a, b) => {
            const numA = parseInt(a.testCaseId?.split('-')[1] || 0);
            const numB = parseInt(b.testCaseId?.split('-')[1] || 0);
            return numB - numA;
          });
        setTestCases(sorted);
      }

      setGeneratedScripts({});
      setPage(1);
    } catch (err) {
      console.error('Error generating test cases:', err);
      alert('Error generating test cases');
    } finally {
      setLoading(false);
    }
  };

  // --- Delete All Test Cases ---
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

  // --- Delete Single Test Case ---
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

    try {
      const res = await api.updateTestCase({ testCase: tc, userId, projectId });
      alert(
        res.success ? '✅ Test case saved!' : '❌ Failed to save test case'
      );
    } catch (err) {
      console.error('Error saving test case:', err);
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

  // --- Manual Test Case Saved (Fixed) ---
  const handleManualSaved = async (savedCase) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');

    const enriched = {
      ...savedCase,
      flow: input || 'Manual Flow',
      testCaseId: savedCase.testCaseId || Date.now(),
      projectId,
    };

    // ✅ Add, deduplicate, and sort
    setTestCases((prev) => {
      const merged = [...(Array.isArray(prev) ? prev : []), enriched];

      const seen = new Set();
      const unique = merged
        .reverse()
        .filter((tc) => {
          if (seen.has(tc.testCaseId)) return false;
          seen.add(tc.testCaseId);
          return true;
        })
        .reverse();

      return unique.sort((a, b) => {
        const numA = parseInt(a.testCaseId?.split('-')[1] || 0);
        const numB = parseInt(b.testCaseId?.split('-')[1] || 0);
        return numB - numA;
      });
    });

    setGeneratedScripts({});
    setPage(1);

    // ✅ Re-fetch latest test cases (for consistency)
    try {
      const { testCases: fetchedCases } = await api.fetchTestCases({
        userId,
        projectId,
      });
      if (Array.isArray(fetchedCases)) {
        const sorted = fetchedCases
          .filter(
            (tc, i, arr) =>
              i === arr.findIndex((t) => t.testCaseId === tc.testCaseId)
          )
          .sort((a, b) => {
            const numA = parseInt(a.testCaseId?.split('-')[1] || 0);
            const numB = parseInt(b.testCaseId?.split('-')[1] || 0);
            return numB - numA;
          });
        setTestCases(sorted);
      }
    } catch (err) {
      console.error('Error fetching test cases after manual addition:', err);
    }
  };

  // --- Pagination ---
  const safeTestCases = Array.isArray(testCases) ? testCases : [];
  const totalTestCases = safeTestCases.length;
  const totalPages = Math.ceil(totalTestCases / casesPerPage);
  const currentPage = Math.min(page, totalPages || 1);
  const startIndex = (currentPage - 1) * casesPerPage;
  const visibleCases = safeTestCases.slice(
    startIndex,
    startIndex + casesPerPage
  );

  return (
    <div className="flex flex-col h-full relative">
      {/* Top Section */}
      <div className="sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
        <div className="w-full max-w-3xl mx-auto py-4 px-4 space-y-2">
          {projects?.length > 0 && (
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-600 mb-1">
                Select Project
              </label>

              <select
                className="border rounded-lg p-2 w-full mb-2"
                value={currentProject?._id || ''}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                <option value="">Independent / No Project</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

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
      {totalPages > 1 && (
        <div className="fixed bottom-0 left-60 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 py-3 flex justify-center items-center gap-4 z-30">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
          >
            Prev
          </button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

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
