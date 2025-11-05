import React from 'react';

export default function StepEditor({
  steps,
  onStepChange,
  addStep,
  deleteStep,
  moveUp,
  moveDown,
  testCaseId,
  flowName, // ✅ added prop
}) {
  return (
    <div className="mt-4 w-full">
      <p className="font-semibold mb-2 text-gray-700">🧩 Test Steps</p>

      {/* Flow Name input that emits an event with testCaseId */}
      <div className="mb-3">
        <label className="block text-sm font-medium text-gray-600 mb-1">
          Flow Name
        </label>
        <input
          id={`flowNameInput-${testCaseId || 'generic'}`}
          name="flowName"
          placeholder="e.g., Login Flow"
          className="w-full p-2 border border-gray-200 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400 mb-3"
          value={flowName || ''} // ✅ controlled input
          onChange={(e) => {
            const evt = new CustomEvent('flowNameChanged', {
              detail: { testCaseId: testCaseId || null, value: e.target.value },
            });
            window.dispatchEvent(evt);
          }}
        />
      </div>

      <div className="space-y-2">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between bg-white/60 border border-gray-200 rounded-xl shadow-sm p-2 backdrop-blur-md transition-all hover:shadow-md"
          >
            <input
              type="text"
              value={step}
              onChange={(e) => onStepChange(idx, e.target.value)}
              className="flex-1 px-3 py-2 bg-transparent border-none focus:outline-none text-sm text-gray-800 placeholder:text-gray-400"
              placeholder={`Step ${idx + 1} description`}
            />

            <div className="flex items-center space-x-1 ml-2">
              <button
                onClick={() => moveUp(idx)}
                title="Move Up"
                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs transition-all active:scale-95"
              >
                ↑
              </button>
              <button
                onClick={() => moveDown(idx)}
                title="Move Down"
                className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs transition-all active:scale-95"
              >
                ↓
              </button>
              <button
                onClick={() => deleteStep(idx)}
                title="Delete Step"
                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-600 text-xs transition-all active:scale-95"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addStep}
        className="mt-4 px-4 py-2 rounded-xl font-medium text-white bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 transition-all shadow-md active:scale-95"
      >
        + Add Step
      </button>
    </div>
  );
}
