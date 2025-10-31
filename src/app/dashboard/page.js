'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RequirementInput from '../components/RequirementInput';
import TestCaseList from '../components/TestCaseList';
import { LogOut, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import * as api from '../../lib/api';

export default function Dashboard() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [userId, setUserId] = useState(null);
  const [userName, setUserName] = useState('');
  const [generatedScripts, setGeneratedScripts] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [page, setPage] = useState(1);
  const casesPerPage = 5;

  // 🧠 Load saved page on mount
  useEffect(() => {
    const savedPage = localStorage.getItem('dashboardPage');
    if (savedPage) setPage(Number(savedPage));
  }, []);

  // 💾 Save page on every change
  useEffect(() => {
    localStorage.setItem('dashboardPage', page);
  }, [page]);

  // 🧠 Load user and test cases
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const storedEmail = localStorage.getItem('userEmail');
    const storedName = localStorage.getItem('userName');

    if (!storedEmail) {
      router.push('/');
      return;
    }

    setUserId(storedEmail);
    setUserName(storedName || 'User');

    (async () => {
      const data = await api.fetchTestCases(storedEmail);
      if (data.testCases) {
        setTestCases(data.testCases.reverse());
        const savedPage = Number(localStorage.getItem('dashboardPage') || 1);
        const totalPages = Math.ceil(data.testCases.length / casesPerPage);
        // Ensure page is valid
        setPage(savedPage > totalPages ? totalPages || 1 : savedPage);
      }
    })();
  }, [router]);

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userName');
      localStorage.removeItem('dashboardPage');
    }
    router.push('/');
  };

  const generateAITestCases = async () => {
    if (!input) return alert('Please enter a requirement');
    if (!userId) return alert('User not authenticated');
    setLoading(true);
    try {
      const data = await api.generateTestCases(input, userId);
      if (data.testCases) {
        setTestCases((prev) => [...data.testCases, ...prev]);
        setPage(1);
        localStorage.setItem('dashboardPage', '1');
      }
    } catch {
      alert('Error generating test cases');
    }
    setLoading(false);
  };

  const deleteAllTestCases = async () => {
    await api.deleteAllTestCases(userId);
    setTestCases([]);
    setPage(1);
    localStorage.removeItem('dashboardPage');
  };

  const saveTestCase = async (tc) => {
    const res = await api.updateTestCase(tc);
    alert(
      res.success
        ? '✅ Test case saved successfully!'
        : '❌ Failed to save test case'
    );
  };

  const deleteSingleTestCase = async (id) => {
    if (!confirm('Are you sure you want to delete this test case?')) return;
    const res = await api.deleteSingleTestCase(id, userId);
    if (res.success) {
      setTestCases((prev) => prev.filter((t) => t.testCaseId !== id));
      alert('🗑 Test case deleted');
      // Keep current page valid
      const totalPages = Math.ceil((testCases.length - 1) / casesPerPage);
      setPage((p) => Math.min(p, totalPages || 1));
    } else {
      alert('❌ Failed to delete test case');
    }
  };

  const generatePlaywrightScript = async (tc) => {
    setScriptLoading(tc.testCaseId);
    try {
      const res = await api.generatePlaywrightScript(tc);
      if (res.script) {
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

  const totalPages = Math.ceil(testCases.length / casesPerPage);
  const startIndex = (page - 1) * casesPerPage;
  const visibleCases = testCases.slice(startIndex, startIndex + casesPerPage);

  return (
    <main className="min-h-screen flex flex-col items-center p-6 bg-gradient-to-br from-gray-50 via-white to-blue-50 relative">
      {/* Header */}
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
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-end text-right"
            >
              <motion.span className="text-sm text-gray-500 font-medium">
                👋 Welcome back,
              </motion.span>
              <motion.span className="text-base font-semibold text-gray-800 capitalize">
                {userName}
              </motion.span>
            </motion.div>
          )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSignOut}
            className="flex items-center space-x-2 px-5 py-2 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </motion.button>
        </div>
      </header>

      {/* Input */}
      <section className="w-full max-w-3xl">
        <RequirementInput
          input={input}
          setInput={setInput}
          loading={loading}
          onGenerate={generateAITestCases}
          onDeleteAll={deleteAllTestCases}
        />
      </section>

      {/* Test Case List */}
      <section className="w-full max-w-3xl mt-8">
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
      </section>

      {/* Pagination */}
      {testCases.length > casesPerPage && totalPages > 1 && (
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
