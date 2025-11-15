// src/app/dashboard/coverage-scout/page.js
'use client';

import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { motion } from 'framer-motion';
import { useDashboard } from '../DashboardContext';
import { fetchFlows, fetchWithAuth } from '@/lib/api';
import ProjectSelector from '../components/ProjectSelector';
import FlowSelector from '../components/FlowSelector';
import ScoutTestCaseList from './components/ScoutTestCaseList';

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

  // Load flows (even if no project)
  useEffect(() => {
    const projectId = currentProject?._id || null;
    setLoadingFlows(true);
    fetchFlows(projectId)
      .then((res) => setFlows(res.flows || []))
      .catch(console.error)
      .finally(() => setLoadingFlows(false));
  }, [currentProject]);

  // Load persisted suggestions when flow changes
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

  const handleProjectChange = (projectId) => {
    const selected = projects.find((p) => p._id === projectId);
    setCurrentProject(selected || null);
    setSuggestions([]);
    setCurrentFlow('');
    setPage(1);
  };

  // Scout suggestions (POST -> server generates, persists in ScoutSuggestion)
  const handleScout = async () => {
    if (!currentFlow) return;
    setScouting(true);
    try {
      const projectId = currentProject?._id || null;
      const payload = {
        requirement: currentFlow, // using flow as requirement for now
        projectId,
      };
      const res = await fetchWithAuth('/api/coverageScout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.success) {
        // Append newly returned suggestions to local state
        const newOnes = res.testCases || [];
        setSuggestions((prev) => {
          // dedupe locally by testCaseId
          const ids = new Set(prev.map((p) => p.testCaseId));
          const merged = [
            ...prev,
            ...newOnes.filter((n) => !ids.has(n.testCaseId)),
          ];
          return merged;
        });
        setPage(1);
      } else {
        console.warn('No new suggestions returned:', res.error);
      }
    } catch (err) {
      console.error('Scout failed:', err);
    } finally {
      setScouting(false);
    }
  };

  // Accept: Save to main TestCase via existing manualTestcase API, then remove suggestion from ScoutSuggestion (DELETE)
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

      // 1️⃣ Add to main TestCase collection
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
        // 2️⃣ Remove from ScoutSuggestion
        const deleteRes = await fetchWithAuth('/api/coverageScout', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: currentProject?._id || null,
            flowName: mappedTC.flowName,
            testCaseId: mappedTC.testCaseId,
          }),
        });

        if (deleteRes.success) {
          // 3️⃣ Update UI
          setSuggestions((prev) =>
            prev.filter((s) => s.testCaseId !== tc.testCaseId)
          );
        }
      }
    } catch (err) {
      console.error('Accept suggestion failed:', err);
    }
  };

  // Ignore: just remove from persisted suggestions
  const ignoreSuggestion = async (tc) => {
    try {
      const deleteRes = await fetchWithAuth('/api/coverageScout', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: currentProject?._id || null,
          flowName: tc.flowName || currentFlow,
          testCaseId: tc.testCaseId,
        }),
      });

      if (deleteRes.success) {
        setSuggestions((prev) =>
          prev.filter((s) => s.testCaseId !== tc.testCaseId)
        );
      }
    } catch (err) {
      console.error('Ignore suggestion failed:', err);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-gray-900">Coverage Scout</h1>

      {/* Horizontal toolbar with modern SaaS style */}
      <div className="flex flex-wrap gap-4 mb-8 items-end">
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
            className="shadow-sm rounded-md border border-gray-200 focus:ring-2 focus:ring-blue-500 transition"
          />
        </motion.div>

        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="flex-1 min-w-[200px]"
        >
          <FlowSelector
            flows={flows}
            currentFlow={currentFlow}
            onChange={setCurrentFlow}
            disabled={loadingFlows || flows.length === 0}
            placeholder={
              flows.length === 0 ? 'No flows available' : 'Select Flow'
            }
            className="shadow-sm rounded-md border border-gray-200 focus:ring-2 focus:ring-blue-500 transition"
          />
        </motion.div>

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
