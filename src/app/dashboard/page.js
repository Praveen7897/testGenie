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

  // ✅ Backward-compatible user authentication check
  useEffect(() => {
    if (userId === undefined) return; // Wait until context loads
    const storedEmail = localStorage.getItem('userEmail');
    if (!userId && !storedEmail) {
      router.push('/');
    }
  }, [router, userId]);

  // ✅ Safe ID resolver (project or user fallback)
  const getTargetId = () => currentProject?._id || userId;

  // ✅ Generate AI test cases
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter a requirement');
    const targetId = getTargetId();
    if (!targetId) return alert('User not authenticated');

    setLoading(true);
    try {
      const data = await api.generateTestCases(input, targetId);
      if (Array.isArray(data?.testCases)) {
        const mappedCases = data.testCases.map((tc) => ({
          ...tc,
          flow: input || 'AI Generated Flow',
        }));
        setTestCases((prev) => [
          ...mappedCases,
          ...(Array.isArray(prev) ? prev : []),
        ]);
        setPage(1);
      }
    } catch (err) {
      console.error('Error generating test cases:', err);
      alert('Error generating test cases');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Delete all test cases
  const deleteAllTestCases = async () => {
    const targetId = getTargetId();
    if (!targetId) return alert('User not authenticated');
    if (!confirm('Are you sure you want to delete all test cases?')) return;

    try {
      await api.deleteAllTestCases(targetId);
      setTestCases([]);
      setPage(1);
    } catch (err) {
      console.error('Error deleting all test cases:', err);
    }
  };

  // ✅ Delete a single test case
  const deleteSingleTestCase = async (id) => {
    const targetId = getTargetId();
    if (!targetId) return alert('User not authenticated');
    if (!confirm('Are you sure you want to delete this test case?')) return;

    try {
      const res = await api.deleteSingleTestCase(id, targetId);
      if (res.success) {
        setTestCases((prev) => prev.filter((t) => t.testCaseId !== id));
        alert('🗑 Test case deleted');
      }
    } catch (err) {
      console.error('Error deleting single test case:', err);
    }
  };

  // ✅ Save a test case
  const saveTestCase = async (tc) => {
    const targetId = getTargetId();
    if (!targetId) return alert('User not authenticated');

    const res = await api.updateTestCase(tc, targetId);
    alert(res.success ? '✅ Test case saved!' : '❌ Failed to save test case');
  };

  // ✅ Generate Playwright script
  const generatePlaywrightScript = async (tc) => {
    setScriptLoading(tc.testCaseId);
    try {
      const res = await api.generatePlaywrightScript(tc);
      if (res?.script) {
        setGeneratedScripts((prev) => ({
          ...prev,
          [tc.testCaseId]: res.script,
        }));
      } else {
        alert('Error generating script');
      }
    } catch (err) {
      console.error(err);
      alert('Error generating script');
    } finally {
      setScriptLoading(null);
    }
  };

  // ✅ Manual test case handling
  const handleManualSaved = (savedCase) => {
    const enriched = {
      ...savedCase,
      flow: input || 'Manual Flow',
      testCaseId: savedCase.testCaseId || Date.now(),
    };
    setTestCases((prev) => [enriched, ...(Array.isArray(prev) ? prev : [])]);
  };

  // ✅ Pagination handling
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
          {/* ✅ Project Selector (optional) */}
          {Array.isArray(projects) && projects?.length > 0 && (
            <select
              className="border rounded-lg p-2 w-full"
              value={currentProject?._id || ''}
              onChange={(e) => {
                const selected = projects.find((p) => p._id === e.target.value);
                setCurrentProject(selected || null);
              }}
            >
              <option value="">Select Project</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          {/* Requirement input */}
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

      {/* Test case list */}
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

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="fixed bottom-0 left-60 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 py-3 flex justify-center items-center gap-4 z-30">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 disabled:opacity-50 transition-all shadow-sm"
          >
            Prev
          </button>
          <span className="font-medium text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 disabled:opacity-50 transition-all shadow-sm"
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
        />
      )}
    </div>
  );
}
