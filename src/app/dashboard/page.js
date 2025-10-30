'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequirementInput from '../components/RequirementInput';
import TestCaseList from '../components/TestCaseList';
import { LogOut, Sparkles } from 'lucide-react';
import * as api from '../../lib/api';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});
  const [page, setPage] = useState(1);
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState(null); // ✅ Added
  const casesPerPage = 5;

  // ✅ Safe localStorage access (runs only in browser)
  useEffect(() => {
    if (typeof window === 'undefined') return; // safety check

    const storedEmail = localStorage.getItem('userEmail');
    const storedName = localStorage.getItem('userName');

    if (!storedEmail) {
      router.push('/');
      return;
    }

    setUserId(storedEmail);
    if (storedName) setUserName(storedName);

    api.fetchTestCases(storedEmail).then((data) => {
      if (data.testCases) {
        setTestCases(data.testCases.reverse());
      }
    });
  }, [router]);

  // --- Test Case Handlers ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter requirement');
    if (!userId) return alert('User not authenticated');
    setLoading(true);
    try {
      const data = await api.generateTestCases(input, userId);
      if (data.testCases) {
        setTestCases((prev) => [...data.testCases, ...prev]);
        setPage(1);
      }
    } catch {
      alert('Error generating test cases');
    }
    setLoading(false);
  };

  const deleteAllTestCases = async () => {
    if (!userId) return;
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
    if (!userId) return;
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
    if (typeof window !== 'undefined') {
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
    }
    router.push('/');
  };

  // --- Pagination Logic ---
  const totalPages = Math.ceil(testCases.length / casesPerPage);
  const startIndex = (page - 1) * casesPerPage;
  const visibleCases = testCases.slice(startIndex, startIndex + casesPerPage);

  return (
    <main className="min-h-screen flex flex-col items-center p-6 bg-gradient-to-br from-gray-50 via-white to-gray-100 relative">
      {/* --- Top Bar --- */}
      <header className="w-full flex justify-between items-center px-8 py-4 bg-white/80 backdrop-blur-md shadow-sm rounded-2xl mb-8 border border-gray-100">
        <div className="flex items-center space-x-3">
          <Sparkles className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-semibold text-gray-800 tracking-tight">
            TestGenie <span className="text-blue-600 font-bold">AI</span>
          </h1>
        </div>

        <div className="flex items-center space-x-6">
          {userName && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-end text-right"
            >
              <span className="text-sm text-gray-500">👋 Welcome back,</span>
              <span className="text-md font-semibold text-gray-800 capitalize tracking-wide">
                {userName}
              </span>
            </motion.div>
          )}

          <button
            onClick={handleSignOut}
            className="flex items-center space-x-2 px-5 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* --- Requirement Input --- */}
      <section className="w-full max-w-3xl">
        <RequirementInput
          input={input}
          setInput={setInput}
          loading={loading}
          onGenerate={generateAITestCases}
          onDeleteAll={deleteAllTestCases}
        />
      </section>

      {/* --- Test Case List --- */}
      <section className="w-full max-w-3xl mt-8">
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
      </section>

      {/* --- Pagination Controls --- */}
      {testCases.length > casesPerPage && (
        <div className="mt-10 flex items-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 hover:bg-gray-800 transition-all duration-200"
          >
            Prev
          </button>
          <span className="font-medium text-gray-700">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg disabled:opacity-50 hover:bg-gray-800 transition-all duration-200"
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
}
