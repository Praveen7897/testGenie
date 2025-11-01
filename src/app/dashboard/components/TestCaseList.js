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
}) {
  // ✅ Defensive guard to ensure array safety
  const safeCases = Array.isArray(testCases) ? testCases : [];

  if (!safeCases.length) {
    return (
      <div className="text-center text-gray-500 mt-10">
        No test cases found. Try generating new ones.
      </div>
    );
  }

  const handleUpdate = (index, updatedTC) => {
    setTestCases((prev) => {
      if (!Array.isArray(prev)) return [];
      const copy = [...prev];
      copy[index] = updatedTC;
      return copy;
    });
  };

  return (
    <div className="mt-10 w-full max-w-3xl space-y-6 mx-auto">
      <AnimatePresence>
        {safeCases.map((tc, index) => (
          <motion.div
            key={tc.testCaseId || index}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
          >
            <TestCaseCard
              index={index}
              tc={tc}
              editingIndex={editingIndex}
              setEditingIndex={setEditingIndex}
              saveTestCase={saveTestCase}
              deleteSingleTestCase={deleteSingleTestCase}
              generatePlaywrightScript={generatePlaywrightScript}
              scriptLoading={scriptLoading}
              generatedScripts={generatedScripts}
              setGeneratedScripts={setGeneratedScripts}
              onUpdate={(updatedTC) => handleUpdate(index, updatedTC)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
