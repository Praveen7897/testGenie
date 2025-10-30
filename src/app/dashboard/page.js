'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequirementInput from '../components/RequirementInput';
import TestCaseList from '../components/TestCaseList';
import { LogOut } from 'lucide-react';
import * as api from '../../lib/api';

export default function Dashboard() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});
  const [page, setPage] = useState(1);
  const casesPerPage = 5;

  // ✅ Redirect to login if not authenticated
  useEffect(() => {
    const storedEmail = localStorage.getItem('userEmail');
    if (!storedEmail) {
      router.push('/');
      return;
    }

    // ✅ Fetch test cases for this user
    api.fetchTestCases(storedEmail).then((data) => {
      if (data.testCases) {
        // Show newest first
        setTestCases(data.testCases.reverse());
      }
    });
  }, [router]);

  const userId = localStorage.getItem('userEmail');

  // --- Test Case Handlers ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter requirement');
    setLoading(true);

    try {
      const data = await api.generateTestCases(input, userId);
      if (data.testCases) {
        // ✅ Prepend new test cases to show them first
        setTestCases((prev) => [...data.testCases, ...prev]);
        setPage(1); // Jump to first page automatically
      }
    } catch (err) {
      alert('Error generating test cases');
    }

    setLoading(false);
  };

  const deleteAllTestCases = async () => {
    await api.deleteAllTestCases(userId);
    setTestCases([]);
    setPage(1);
  };

  const saveTestCase = async (tc) => {
    const data = await api.updateTestCase(tc);
    if (!data.success) alert('Failed to save');
    else alert('Saved successfully!');
  };

  const deleteSingleTestCase = async (id) => {
    await api.deleteSingleTestCase(id, userId);
    setTestCases((prev) => prev.filter((tc) => tc.testCaseId !== id));
  };

  const generatePlaywrightScript = async (tc) => {
    setScriptLoading(tc.testCaseId);
    const data = await api.generatePlaywrightScript(tc);
    if (data.success) {
      setGeneratedScripts((prev) => ({
        ...prev,
        [tc.testCaseId]: data.script,
      }));
    }
    setScriptLoading(null);
  };

  const handleSignOut = () => {
    localStorage.removeItem('userEmail');
    router.push('/'); // ✅ Client-side redirect
  };

  // --- Pagination Logic ---
  const totalPages = Math.ceil(testCases.length / casesPerPage);
  const startIndex = (page - 1) * casesPerPage;
  const visibleCases = testCases.slice(startIndex, startIndex + casesPerPage);

  return (
    <main className="min-h-screen flex flex-col items-center p-6 bg-gray-50 relative">
      {/* --- Sign Out Button --- */}
      <div className="w-full flex justify-end mb-6 absolute top-6 right-6">
        <button
          onClick={handleSignOut}
          className="flex items-center space-x-2 px-5 py-2.5 bg-red-500 text-white rounded-full hover:bg-red-700 transition-all duration-200"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-sm font-medium">Sign Out</span>
        </button>
      </div>

      {/* --- Title --- */}
      <h1 className="text-3xl font-bold mb-2 mt-16 text-center">
        🤖 TestGenie AI
      </h1>

      {/* --- Requirement Input --- */}
      <RequirementInput
        input={input}
        setInput={setInput}
        loading={loading}
        onGenerate={generateAITestCases}
        onDeleteAll={deleteAllTestCases}
      />

      {/* --- Test Case List --- */}
      <TestCaseList
        testCases={visibleCases}
        globalOffset={startIndex}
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

      {/* --- Pagination Controls --- */}
      {testCases.length > casesPerPage && (
        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50 hover:bg-gray-800 transition-all duration-200"
          >
            Prev
          </button>
          <span className="font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50 hover:bg-gray-800 transition-all duration-200"
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
