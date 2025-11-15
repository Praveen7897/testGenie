'use client';

export default function FlowSelector({ flows = [], currentFlow, onChange }) {
  const hasFlows = flows.length > 0;

  return (
    <div className="flex flex-col w-full">
      <label className="text-sm font-medium text-gray-600 mb-1">
        Select Flow
      </label>
      <select
        className={`
          border rounded-lg p-2 w-full mb-2 transition-colors duration-200
          ${
            hasFlows
              ? 'bg-white text-gray-800 hover:border-indigo-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }
        `}
        value={currentFlow || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={!hasFlows}
      >
        <option value="">
          {hasFlows ? 'Select a Flow' : 'No flows available'}
        </option>
        {flows.map((flow, i) => (
          <option key={i} value={flow}>
            {flow}
          </option>
        ))}
      </select>
    </div>
  );
}
