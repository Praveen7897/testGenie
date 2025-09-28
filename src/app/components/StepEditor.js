// src/app/components/StepEditor.js
export default function StepEditor({
  steps,
  onStepChange,
  addStep,
  deleteStep,
  moveUp,
  moveDown,
}) {
  return (
    <div>
      <p className="font-medium mb-1">Steps:</p>
      {steps.map((step, idx) => (
        <div key={idx} className="flex items-center mb-1">
          <input
            type="text"
            value={step}
            onChange={(e) => onStepChange(idx, e.target.value)}
            className="flex-1 p-2 border rounded"
          />
          <div className="ml-2 flex flex-col space-y-1">
            <button
              onClick={() => moveUp(idx)}
              className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs"
            >
              ↑
            </button>
            <button
              onClick={() => moveDown(idx)}
              className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs"
            >
              ↓
            </button>
            <button
              onClick={() => deleteStep(idx)}
              className="px-2 py-1 bg-red-400 rounded hover:bg-red-500 text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
      <button
        onClick={addStep}
        className="mt-2 px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
      >
        + Add Step
      </button>
    </div>
  );
}
