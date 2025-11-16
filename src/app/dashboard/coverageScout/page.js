'use client';

import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { motion } from 'framer-motion';
import { useDashboard } from '../DashboardContext';
import { fetchFlows, fetchWithAuth } from '@/lib/api';
import ProjectSelector from '../components/ProjectSelector';
import FlowSelector from '../components/FlowSelector';
import ScoutTestCaseList from './components/ScoutTestCaseList';

// ------------------------
// LOCAL STORAGE KEYS
// ------------------------
const PROJECT_KEY = 'coverageScout:selectedProject';
const FLOW_KEY = 'coverageScout:selectedFlow'; // will be used as FLOW_KEY:projectId

export default function CoverageScoutPage() {
  const { projects, currentProject, setCurrentProject, userId } =
    useDashboard();
  const [flows, setFlows] = useState([]);
  const [currentFlow, setCurrentFlow] = useState('');
  const [loadingFlows, setLoadingFlows] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [scouting, setScouting] = useState(false);

  const [page, setPage] = useState(1);
  const casesPerPage = 5;

  // ------------------------------
  // RESTORE PROJECT ON PAGE LOAD
  // ------------------------------
  useEffect(() => {
    const savedProjectId = localStorage.getItem(PROJECT_KEY);
    if (savedProjectId && projects.length > 0) {
      const found = projects.find((p) => p._id === savedProjectId);
      if (found) {
        setCurrentProject(found); // do NOT remove, backward compatibility
      }
    }
  }, [projects]);

  // ------------------------------
  // LOAD FLOWS (NORMAL FLOW)
  // ------------------------------
  useEffect(() => {
    const projectId = currentProject?._id || null;

    setLoadingFlows(true);
    fetchFlows(projectId)
      .then((res) => setFlows(res.flows || []))
      .catch(console.error)
      .finally(() => setLoadingFlows(false));
  }, [currentProject]);

  // ------------------------------
  // RESTORE FLOW FOR SELECTED PROJECT
  // ------------------------------
  useEffect(() => {
    const projectId = currentProject?._id;

    if (!projectId) {
      setCurrentFlow('');
      return;
    }

    // Restore flow for this project
    const savedFlow = localStorage.getItem(`${FLOW_KEY}:${projectId}`);
    setCurrentFlow(savedFlow || '');
  }, [currentProject]);

  // ------------------------------
  // LOAD EXISTING SUGGESTIONS
  // ------------------------------
  useEffect(() => {
    const loadSuggestions = async () => {
      if (!currentFlow) {
        setSuggestions([]);
        return;
      }

      try {
        const projectId = currentProject?._id || null;

        const q = new URLSearchParams({
          projectId: projectId || '',
          flowName: currentFlow,
        });

        const res = await fetchWithAuth(`/api/coverageScout?${q.toString()}`);

        if (res.success) {
          setSuggestions(res.suggestions || []);
          setPage(1);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error('Failed to load persisted suggestions:', err);
        setSuggestions([]);
      }
    };

    loadSuggestions();
  }, [currentFlow, currentProject]);

  // ------------------------------
  // PROJECT CHANGE HANDLER (PERSIST)
  // ------------------------------
  const handleProjectChange = (projectId) => {
    const selected = projects.find((p) => p._id === projectId) || null;

    setCurrentProject(selected); // backward compatible

    // persist project
    if (selected?._id) {
      localStorage.setItem(PROJECT_KEY, selected._id);
    } else {
      localStorage.removeItem(PROJECT_KEY);
    }

    setSuggestions([]);
    setCurrentFlow('');
    setPage(1);
  };

  // ------------------------------
  // SCOUT NEW SUGGESTIONS
  // ------------------------------
  const handleScout = async () => {
    if (!currentFlow) return;

    setScouting(true);
    try {
      const projectId = currentProject?._id || null;
      const payload = {
        requirement: currentFlow,
        projectId,
      };

      const res = await fetchWithAuth('/api/coverageScout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.success) {
        const newOnes = res.testCases || [];
        setSuggestions((prev) => {
          const ids = new Set(prev.map((p) => p.testCaseId));
          return [...prev, ...newOnes.filter((n) => !ids.has(n.testCaseId))];
        });
        setPage(1);
      }
    } catch (err) {
      console.error('Scout failed:', err);
    } finally {
      setScouting(false);
    }
  };

  // ------------------------------
  // ACCEPT SUGGESTION
  // ------------------------------
  const acceptSuggestion = async (tc) => {
    try {
      const mappedTC = {
        ...tc,
        testCaseId: tc.testCaseId || uuidv4(),
        flowName: tc.flowName || currentFlow,
        title: tc.title || 'Untitled Test Case',
        steps: tc.steps || [],
        expected: tc.expected || '',
      };

      // add to main TestCase
      const manualRes = await fetchWithAuth('/api/manualTestcase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: currentProject?._id || null,
          requirement: mappedTC.title,
          testCase: mappedTC,
          userId,
        }),
      });

      if (manualRes.success) {
        // delete from ScoutSuggestion
        await fetchWithAuth('/api/coverageScout', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: currentProject?._id || null,
            flowName: mappedTC.flowName,
            testCaseId: mappedTC.testCaseId,
          }),
        });

        // update UI
        setSuggestions((prev) =>
          prev.filter((s) => s.testCaseId !== tc.testCaseId)
        );
      }
    } catch (err) {
      console.error('Accept suggestion failed:', err);
    }
  };

  // ------------------------------
  // IGNORE SUGGESTION
  // ------------------------------
  const ignoreSuggestion = async (tc) => {
    try {
      await fetchWithAuth('/api/coverageScout', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: currentProject?._id || null,
          flowName: tc.flowName || currentFlow,
          testCaseId: tc.testCaseId,
        }),
      });

      setSuggestions((prev) =>
        prev.filter((s) => s.testCaseId !== tc.testCaseId)
      );
    } catch (err) {
      console.error('Ignore suggestion failed:', err);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-gray-900">Coverage Scout</h1>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-4 mb-8 items-end">
        {/* Project Selector */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="flex-1 min-w-[200px]"
        >
          <ProjectSelector
            projects={projects}
            currentProject={currentProject}
            onChange={handleProjectChange}
          />
        </motion.div>

        {/* Flow Selector */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="flex-1 min-w-[200px]"
        >
          <FlowSelector
            flows={flows}
            currentFlow={currentFlow}
            disabled={loadingFlows || flows.length === 0}
            placeholder={
              flows.length === 0 ? 'No flows available' : 'Select Flow'
            }
            onChange={(flow) => {
              setCurrentFlow(flow);

              const projectId = currentProject?._id;
              if (projectId) {
                localStorage.setItem(`${FLOW_KEY}:${projectId}`, flow);
              }
            }}
          />
        </motion.div>

        {/* Scout Button */}
        <motion.button
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          onClick={handleScout}
          disabled={!currentFlow || scouting}
          className={`relative -top-1.5 px-6 py-2 rounded-lg font-semibold text-white shadow-md transition-all duration-200 ${
            !currentFlow || scouting
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {scouting ? 'Scouting...' : 'Scout'}
        </motion.button>
      </div>

      {/* Suggestions */}
      {suggestions.length ? (
        <ScoutTestCaseList
          testCases={suggestions}
          page={page}
          casesPerPage={casesPerPage}
          totalTestCases={suggestions.length}
          onAccept={acceptSuggestion}
          onIgnore={ignoreSuggestion}
          onPageChange={setPage}
        />
      ) : (
        <div className="border border-gray-200 rounded-lg p-6 text-gray-500 text-center min-h-[150px] flex items-center justify-center shadow-sm bg-white">
          {flows.length === 0
            ? 'No flows available.'
            : currentFlow
            ? 'No test case suggestions yet. Click "Scout" to generate.'
            : 'Select a project and flow to see coverage suggestions here.'}
        </div>
      )}
    </div>
  );
}
