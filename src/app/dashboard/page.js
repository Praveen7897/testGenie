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

  // --- Safe sorting helper ---
  const sortTestCases = (cases) => {
    return (cases || [])
      .filter(
        (tc, i, arr) =>
          i === arr.findIndex((t) => t.testCaseId === tc.testCaseId)
      ) // dedupe
      .sort((a, b) => {
        // Compare by creation date if UUID or fallback to string compare
        if (!a.createdAt || !b.createdAt) return 0;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  };

  // --- Authentication redirect ---
  useEffect(() => {
    if (userId === undefined) return;
    const storedEmail = localStorage.getItem('userEmail');
    if (!userId && !storedEmail) router.push('/');
  }, [router, userId]);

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
      const { testCases: fetchedCases } = await api.fetchTestCases({
        userId,
        projectId,
      });
      setTestCases(sortTestCases(fetchedCases));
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

      const { testCases: fetchedCases } = await api.fetchTestCases({
        userId,
        projectId,
      });
      setTestCases(sortTestCases(fetchedCases));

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
  const handleManualSaved = async (savedCase) => {
    const { userId, projectId } = getTargetIds();
    if (!userId) return alert('User not authenticated');

    const enriched = {
      ...savedCase,
      flow: input || 'Manual Flow',
      testCaseId: uuidv4(), // ✅ Use UUID
      projectId,
      createdAt: new Date(),
    };

    setTestCases((prev) =>
      sortTestCases([...(Array.isArray(prev) ? prev : []), enriched])
    );
    setGeneratedScripts({});
    setPage(1);

    // Re-fetch latest test cases
    try {
      const { testCases: fetchedCases } = await api.fetchTestCases({
        userId,
        projectId,
      });
      setTestCases(sortTestCases(fetchedCases));
    } catch (err) {
      console.error('Error fetching test cases after manual addition:', err);
    }
  };

  // --- Pagination calculation ---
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
