// src/app/components/TestCaseList.js
import TestCaseCard from './TestCaseCard';
import { motion, AnimatePresence } from 'framer-motion';

export default function TestCaseList({
  testCases,
  setTestCases,
  globalOffset = 0,
  ...props
}) {
  if (!testCases.length) return null;

  // Update a single test case in the global array safely
  const handleUpdate = (localIndex, updatedTC) => {
    setTestCases((prev) => {
      const copy = [...prev];
      const globalIndex = globalOffset + localIndex;
      if (globalIndex < copy.length) {
        copy[globalIndex] = updatedTC;
      }
      return copy;
    });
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
              onUpdate={(updatedTC) => handleUpdate(index, updatedTC)}
              {...props}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
