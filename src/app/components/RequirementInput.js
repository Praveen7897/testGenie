// src/app/components/RequirementInput.js
export default function RequirementInput({
  input,
  setInput,
  loading,
  onGenerate,
  onDeleteAll,
}) {
  return (
    <>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Enter your requirement..."
        className="w-full max-w-lg p-3 border rounded-lg shadow-sm mb-4"
        rows={4}
      />
      <div className="flex space-x-4 mb-4">
        <button
          onClick={onGenerate}
          className={`px-6 py-2 rounded-lg shadow text-white ${
            loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'
          }`}
          disabled={loading}
        >
          {loading ? 'Generating...' : 'Generate AI Test Cases'}
        </button>
        <button
          onClick={onDeleteAll}
          className="px-6 py-2 rounded-lg shadow text-white bg-red-600 hover:bg-red-700"
        >
          Delete All
        </button>
      </div>
    </>
  );
}
