// src/app/components/TestCaseList.js
import TestCaseCard from './TestCaseCard';

export default function TestCaseList(props) {
  const { testCases } = props;
  if (!testCases.length) return null;

  return (
    <div className="mt-8 w-full max-w-2xl space-y-6">
      {testCases.map((tc, index) => (
        <TestCaseCard key={tc.testCaseId} index={index} tc={tc} {...props} />
      ))}
    </div>
  );
}
