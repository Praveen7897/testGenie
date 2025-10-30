// src/app/components/TestCaseList.js
import TestCaseCard from './TestCaseCard';

export default function TestCaseList({
  testCases,
  setTestCases,
  globalOffset = 0,
  ...props
}) {
  if (!testCases.length) return null;

  // This safely updates a test case in the global testCases array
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
    <div className="mt-8 w-full max-w-2xl space-y-6">
      {testCases.map((tc, index) => (
        <TestCaseCard
          key={tc.testCaseId}
          index={index}
          tc={tc}
          onUpdate={(updatedTC) => handleUpdate(index, updatedTC)}
          {...props}
        />
      ))}
    </div>
  );
}
