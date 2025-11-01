'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequirementInput from './components/RequirementInput';
import TestCaseList from './components/TestCaseList';
import * as api from '../../lib/api';
import { useDashboard } from './DashboardContext';

export default function Dashboard() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const { testCases, setTestCases, page, setPage, casesPerPage, userId } =
    useDashboard();

  // Redirect unauthenticated users
  useEffect(() => {
    const storedEmail = localStorage.getItem('userEmail');
    if (!storedEmail) router.push('/');
  }, [router]);

  const generateAITestCases = async () => {
    if (!input) return alert('Please enter a requirement');
    if (!userId) return alert('User not authenticated');
    setLoading(true);
    try {
      const data = await api.generateTestCases(input, userId);
      if (Array.isArray(data?.testCases)) {
        const updated = [
          ...data.testCases,
          ...(Array.isArray(testCases) ? testCases : []),
        ];
        setTestCases(updated);
        setPage(1);
      }
    } catch (err) {
      console.error('Error generating test cases:', err);
      alert('Error generating test cases');
    } finally {
      setLoading(false);
    }
  };

  const deleteAllTestCases = async () => {
    if (!confirm('Are you sure you want to delete all test cases?')) return;
    try {
      await api.deleteAllTestCases(userId);
      setTestCases([]);
      setPage(1);
    } catch (err) {
      console.error('Error deleting all test cases:', err);
    }
  };

  const saveTestCase = async (tc) => {
    const res = await api.updateTestCase(tc);
    alert(res.success ? '✅ Test case saved!' : '❌ Failed to save test case');
  };

  const deleteSingleTestCase = async (id) => {
    if (!confirm('Are you sure you want to delete this test case?')) return;
    try {
      const res = await api.deleteSingleTestCase(id, userId);
      if (res.success) {
        setTestCases((prev) => prev.filter((t) => t.testCaseId !== id));
        alert('🗑 Test case deleted');
      }
    } catch (err) {
      console.error('Error deleting single test case:', err);
    }
  };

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

  // ✅ Pagination logic
  const safeTestCases = Array.isArray(testCases) ? testCases : [];
  const totalPages = Math.ceil(safeTestCases.length / casesPerPage);
  const currentPage = Math.min(page, totalPages || 1);
  const startIndex = (currentPage - 1) * casesPerPage;
  const visibleCases = safeTestCases.slice(
    startIndex,
    startIndex + casesPerPage
  );

  return (
    <div className="flex flex-col h-full relative">
      {/* Sticky header for requirement input */}
      <div className="sticky top-0 z-20 bg-gray-50 border-b border-gray-200">
        <div className="w-full max-w-3xl mx-auto py-4 px-4">
          <RequirementInput
            input={input}
            setInput={setInput}
            loading={loading}
            onGenerate={generateAITestCases}
            onDeleteAll={deleteAllTestCases}
          />
        </div>
      </div>

      {/* Scrollable content */}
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
          />
        </div>
      </div>

      {/* ✅ Fixed pagination bar - Muted Gray Variant */}
      {totalPages > 1 && (
        <div className="fixed bottom-0 left-60 right-0 bg-white/80 backdrop-blur-sm border-t border-gray-200 py-3 flex justify-center items-center gap-4 z-30">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium 
                 hover:bg-gray-300 disabled:opacity-50 transition-all shadow-sm"
          >
            Prev
          </button>

          <span className="font-medium text-gray-700">
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-800 font-medium 
                 hover:bg-gray-300 disabled:opacity-50 transition-all shadow-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
