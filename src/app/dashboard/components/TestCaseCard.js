import { useEffect, useState } from 'react';
import StepEditor from './StepEditor';

export default function TestCaseCard({
  tc,
  index,
  editingIndex,
  setEditingIndex,
  saveTestCase,
  deleteSingleTestCase,
  generatePlaywrightScript,
  scriptLoading,
  generatedScripts,
  setGeneratedScripts,
  onUpdate,
}) {
  const [localTc, setLocalTc] = useState(tc);

  // Sync local state when parent tc changes
  useEffect(() => {
    setLocalTc(tc);
  }, [tc]);

  // Only listen to flowName change events and update local state
  useEffect(() => {
    const handler = (e) => {
      const { testCaseId, value } = e.detail || {};
      if (!testCaseId || testCaseId !== tc.testCaseId) return;

      setLocalTc((prev) => ({ ...prev, flowName: value }));
      onUpdate({ ...tc, flowName: value }); // ✅ call onUpdate explicitly here
    };

    window.addEventListener('flowNameChanged', handler);
    return () => window.removeEventListener('flowNameChanged', handler);
  }, [tc, onUpdate]);

  const handleEdit = (field, value) => {
    const updated = { ...localTc, [field]: value };
    setLocalTc(updated);
    onUpdate(updated); // ✅ call parent explicitly
  };

  const handleStepChange = (stepIndex, value) => {
    const updatedSteps = [...(localTc.steps || [])];
    updatedSteps[stepIndex] = value;
    const updated = { ...localTc, steps: updatedSteps };
    setLocalTc(updated);
    onUpdate(updated);
  };

  const addStep = () => {
    const updatedSteps = [...(localTc.steps || []), ''];
    const updated = { ...localTc, steps: updatedSteps };
    setLocalTc(updated);
    onUpdate(updated);
  };

  const deleteStep = (stepIndex) => {
    const updatedSteps = (localTc.steps || []).filter(
      (_, i) => i !== stepIndex
    );
    const updated = { ...localTc, steps: updatedSteps };
    setLocalTc(updated);
    onUpdate(updated);
  };

  const moveStepUp = (stepIndex) => {
    if (stepIndex === 0) return;
    const updatedSteps = [...(localTc.steps || [])];
    [updatedSteps[stepIndex - 1], updatedSteps[stepIndex]] = [
      updatedSteps[stepIndex],
      updatedSteps[stepIndex - 1],
    ];
    const updated = { ...localTc, steps: updatedSteps };
    setLocalTc(updated);
    onUpdate(updated);
  };

  const moveStepDown = (stepIndex) => {
    if (stepIndex === (localTc.steps?.length || 0) - 1) return;
    const updatedSteps = [...(localTc.steps || [])];
    [updatedSteps[stepIndex], updatedSteps[stepIndex + 1]] = [
      updatedSteps[stepIndex + 1],
      updatedSteps[stepIndex],
    ];
    const updated = { ...localTc, steps: updatedSteps };
    setLocalTc(updated);
    onUpdate(updated);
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
    <div className="bg-white/70 backdrop-blur-md border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <span className="text-blue-600 font-bold">{index}.</span>{' '}
            {localTc.title}
            {localTc.isManual && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full border border-amber-200">
                Manual
              </span>
            )}
          </h3>

          {localTc.flowName && (
            <div className="inline-block mt-2 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
              {localTc.flowName}
            </div>
          )}
        </div>

        <div className="flex space-x-2">
          <button
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-yellow-400 to-amber-500 text-white hover:from-yellow-500 hover:to-amber-600 transition-all active:scale-95"
            onClick={() =>
              setEditingIndex(editingIndex === index ? null : index)
            }
          >
            {editingIndex === index ? 'Close Edit' : 'Edit'}
          </button>

          <button
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-gradient-to-r from-rose-500 to-red-600 text-white hover:from-rose-600 hover:to-red-700 transition-all active:scale-95"
            onClick={() => deleteSingleTestCase(tc.testCaseId)}
          >
            Delete
          </button>
        </div>
      </div>

      {editingIndex === index && (
        <div className="mt-4 space-y-4 animate-fadeIn">
          <input
            type="text"
            value={localTc.title}
            onChange={(e) => handleEdit('title', e.target.value)}
            placeholder="Test Case Title"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />

          <StepEditor
            testCaseId={tc.testCaseId}
            steps={localTc.steps || []}
            onStepChange={handleStepChange}
            addStep={addStep}
            deleteStep={deleteStep}
            moveUp={moveStepUp}
            moveDown={moveStepDown}
            flowName={localTc.flowName} // ✅ added for persistence
          />

          <div>
            <p className="font-medium mb-1 text-gray-700">🎯 Expected Result</p>
            <input
              type="text"
              value={localTc.expected}
              onChange={(e) => handleEdit('expected', e.target.value)}
              placeholder="Describe the expected outcome..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-3 mt-3">
            <button
              onClick={() => saveTestCase(localTc)}
              className="px-5 py-2 rounded-lg font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md transition-all active:scale-95"
            >
              💾 Save
            </button>
            <button
              onClick={() => generatePlaywrightScript(localTc)}
              disabled={scriptLoading === tc.testCaseId}
              className={`px-5 py-2 rounded-lg font-medium text-white shadow-md transition-all active:scale-95 ${
                scriptLoading === tc.testCaseId
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700'
              }`}
            >
              {scriptLoading === tc.testCaseId
                ? 'Generating...'
                : '⚙️ Generate Script'}
            </button>
          </div>

          {generatedScripts[tc.testCaseId] && (
            <div className="mt-4 bg-gray-900 text-gray-100 rounded-xl p-4 shadow-inner overflow-auto max-h-80">
              <pre className="text-sm whitespace-pre-wrap leading-relaxed">
                {generatedScripts[tc.testCaseId]}
              </pre>
              <div className="flex space-x-3 mt-3">
                <button
                  onClick={copyScript}
                  className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 shadow-sm active:scale-95"
                >
                  📋 Copy
                </button>
                <button
                  onClick={exportScript}
                  className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 text-white rounded-lg hover:from-sky-600 hover:to-blue-700 shadow-sm active:scale-95"
                >
                  💾 Export
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
