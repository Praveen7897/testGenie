'use client';
import { useState, useEffect } from 'react';
import RequirementInput from '../components/RequirementInput';
import TestCaseList from '../components/TestCaseList';
import { LogOut } from 'lucide-react';
import * as api from '../../lib/api';

export default function Dashboard() {
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});

  // Optional: Get userId from query/localStorage/auth context
  const userId = localStorage.getItem('userEmail') || 'user123';

  useEffect(() => {
    api.fetchTestCases(userId).then((data) => {
      if (data.testCases) setTestCases(data.testCases);
    });
  }, [userId]);

  // --- Test Case Handlers ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter requirement');
    setLoading(true);
    const data = await api.generateTestCases(input, userId);
    if (data.testCases) setTestCases(data.testCases);
    setLoading(false);
  };

  const deleteAllTestCases = async () => {
    await api.deleteAllTestCases(userId);
    setTestCases([]);
  };

  const saveTestCase = async (tc) => {
    const data = await api.updateTestCase(tc);
    if (!data.success) alert('Failed to save');
    else alert('Saved successfully!');
  };

  const deleteSingleTestCase = async (id) => {
    await api.deleteSingleTestCase(id, userId);
    setTestCases(testCases.filter((tc) => tc.testCaseId !== id));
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
    // Clear localStorage where you store user info
    localStorage.removeItem('userEmail');

    // Redirect to the login page
    window.location.href = '/';
  };

  return (
    <main className="min-h-screen flex flex-col items-center p-6 bg-gray-50 relative">
      {/* Sign out button at the top-right */}
      <div className="w-full flex justify-end mb-6 absolute top-6 right-6">
        <button
          onClick={handleSignOut}
          className="flex items-center space-x-2 px-5 py-2.5 bg-red-500 text-white rounded-full hover:bg-red-700 transition-all duration-200"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-sm font-medium">Sign Out</span>
        </button>
      </div>

      {/* Centered title with small space */}
      <h1 className="text-3xl font-bold mb-2 mt-16 text-center">
        🤖 TestGenie AI
      </h1>

      {/* Requirement input below title */}
      <RequirementInput
        input={input}
        setInput={setInput}
        loading={loading}
        onGenerate={generateAITestCases}
        onDeleteAll={deleteAllTestCases}
      />

      {/* Test cases list */}
      <TestCaseList
        testCases={testCases}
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
    </main>
  );
}
