'use client';

import TestCaseCard from './TestCaseCard';
import { motion, AnimatePresence } from 'framer-motion';

export default function TestCaseList({
  testCases,
  setTestCases,
  editingIndex,
  setEditingIndex,
  saveTestCase,
  deleteSingleTestCase,
  generatePlaywrightScript,
  scriptLoading,
  generatedScripts,
  setGeneratedScripts,
  page,
  casesPerPage,
  totalTestCases,
}) {
  const safeCases = Array.isArray(testCases) ? testCases : [];

  if (!safeCases.length) {
    return (
      <div className="text-center text-gray-500 mt-10">
        No test cases found. Try generating new ones.
      </div>
    );
  }

  const handleUpdate = (testCaseId, updatedTC) => {
    setTestCases((prev) => {
      if (!Array.isArray(prev)) return [];
      return prev.map((tc) => (tc.testCaseId === testCaseId ? updatedTC : tc));
    });
  };

  return (
    <div className="mt-10 w-full max-w-3xl space-y-6 mx-auto">
      <AnimatePresence>
        {safeCases.map((tc, index) => {
          // Descending numbering
          const displayNumber =
            totalTestCases - ((page - 1) * casesPerPage + index);

          // ✅ Generate a unique key using testCaseId + createdAt + index
          const uniqueKey = `${tc.testCaseId || 'unknown'}-${
            tc.createdAt || 'noDate'
          }-${index}`;

          return (
            <motion.div
              key={uniqueKey}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <TestCaseCard
                index={displayNumber}
                tc={tc}
                editingIndex={editingIndex}
                setEditingIndex={setEditingIndex}
                saveTestCase={saveTestCase}
                deleteSingleTestCase={deleteSingleTestCase}
                generatePlaywrightScript={generatePlaywrightScript}
                scriptLoading={scriptLoading}
                // ✅ Only scripts for current project
                generatedScripts={generatedScripts}
                setGeneratedScripts={setGeneratedScripts}
                onUpdate={(updatedTC) => handleUpdate(tc.testCaseId, updatedTC)}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
