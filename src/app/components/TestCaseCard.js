// src/app/components/TestCaseCard.js
import StepEditor from './StepEditor';

export default function TestCaseCard({
  tc,
  index,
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
  const handleEdit = (field, value) => {
    const updated = [...testCases];
    updated[index][field] = value;
    setTestCases(updated);
  };

  const handleStepChange = (stepIndex, value) => {
    const updated = [...testCases];
    updated[index].steps[stepIndex] = value;
    setTestCases(updated);
  };

  const addStep = () => {
    const updated = [...testCases];
    updated[index].steps.push('');
    setTestCases(updated);
  };

  const deleteStep = (stepIndex) => {
    const updated = [...testCases];
    updated[index].steps.splice(stepIndex, 1);
    setTestCases(updated);
  };

  const moveStepUp = (stepIndex) => {
    if (stepIndex === 0) return;
    const updated = [...testCases];
    const steps = updated[index].steps;
    [steps[stepIndex - 1], steps[stepIndex]] = [
      steps[stepIndex],
      steps[stepIndex - 1],
    ];
    setTestCases(updated);
  };

  const moveStepDown = (stepIndex) => {
    const updated = [...testCases];
    const steps = updated[index].steps;
    if (stepIndex === steps.length - 1) return;
    [steps[stepIndex], steps[stepIndex + 1]] = [
      steps[stepIndex + 1],
      steps[stepIndex],
    ];
    setTestCases(updated);
  };

  const copyScript = () => {
    if (!generatedScripts[tc.testCaseId]) return;
    navigator.clipboard.writeText(generatedScripts[tc.testCaseId]);
    alert('Script copied to clipboard!');
  };

  const exportScript = () => {
    if (!generatedScripts[tc.testCaseId]) return;
    const blob = new Blob([generatedScripts[tc.testCaseId]], {
      type: 'text/javascript',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tc.testCaseId || 'playwright-script'}.js`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 border rounded-lg bg-white shadow space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="font-bold">
          {tc.testCaseId}: {tc.title}
        </h3>
        <div className="flex space-x-2">
          <button
            className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            onClick={() =>
              setEditingIndex(editingIndex === index ? null : index)
            }
          >
            {editingIndex === index ? 'Close Edit' : 'Edit'}
          </button>
          <button
            className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
            onClick={() => deleteSingleTestCase(tc.testCaseId)}
          >
            Delete
          </button>
        </div>
      </div>

      {editingIndex === index && (
        <div className="space-y-3 mt-2">
          <input
            type="text"
            value={tc.title}
            onChange={(e) => handleEdit('title', e.target.value)}
            className="w-full p-2 border rounded"
          />

          <StepEditor
            steps={tc.steps}
            onStepChange={handleStepChange}
            addStep={addStep}
            deleteStep={deleteStep}
            moveUp={moveStepUp}
            moveDown={moveStepDown}
          />

          <div>
            <p className="font-medium mb-1">Expected Result:</p>
            <input
              type="text"
              value={tc.expected}
              onChange={(e) => handleEdit('expected', e.target.value)}
              className="w-full p-2 border rounded"
            />
          </div>

          <div className="flex space-x-2 mt-2">
            <button
              onClick={() => saveTestCase(tc)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Save
            </button>
            <button
              onClick={() => generatePlaywrightScript(tc)}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              disabled={scriptLoading === tc.testCaseId}
            >
              {scriptLoading === tc.testCaseId
                ? 'Generating...'
                : 'Generate Script'}
            </button>
          </div>

          {generatedScripts[tc.testCaseId] && (
            <div className="mt-4">
              <pre className="p-3 bg-gray-100 border rounded overflow-auto">
                {generatedScripts[tc.testCaseId]}
              </pre>
              <div className="flex space-x-2 mt-2">
                <button
                  onClick={copyScript}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Copy
                </button>
                <button
                  onClick={exportScript}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Export
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
