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
  if (!testCases.length) return null;

  const handleUpdate = (index, updatedTC) => {
    // Defer state update to avoid React render timing conflict
    setTimeout(() => {
      setTestCases((prev) => {
        const copy = [...prev];
        copy[index] = updatedTC;
        return copy;
      });
    }, 0);
  };

  return (
    <div className="mt-10 w-full max-w-3xl space-y-6 mx-auto">
      <AnimatePresence>
        {testCases.map((tc, index) => (
          <motion.div
            key={tc.testCaseId}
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
