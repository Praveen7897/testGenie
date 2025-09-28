'use client';
import { useState, useEffect } from 'react';
import RequirementInput from './components/RequirementInput';
import TestCaseList from './components/TestCaseList';
import * as api from '../lib/api';

export default function Home() {
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null);
  const [generatedScripts, setGeneratedScripts] = useState({});
  const userId = 'user123';

  useEffect(() => {
    api.fetchTestCases(userId).then((data) => {
      if (data.testCases) setTestCases(data.testCases);
    });
  }, []);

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

  return (
    <main className="min-h-screen flex flex-col items-center p-6 bg-gray-50">
      <h1 className="text-3xl font-bold mb-6">🧪 TestGenie AI</h1>

      <RequirementInput
        input={input}
        setInput={setInput}
        loading={loading}
        onGenerate={generateAITestCases}
        onDeleteAll={deleteAllTestCases}
      />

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
