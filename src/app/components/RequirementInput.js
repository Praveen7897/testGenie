export default function RequirementInput({
  input,
  setInput,
  loading,
  onGenerate,
  onDeleteAll,
}) {
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
      {/* Input Box */}
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="✨ Describe your requirement (e.g., Verify login flow, Validate checkout process)..."
        className="w-full p-4 text-base bg-white/5 border border-gray-200 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400 transition-all resize-none mb-6 backdrop-blur-md"
        rows={4}
      />

      {/* Buttons */}
      <div className="flex space-x-4">
        <button
          onClick={onGenerate}
          disabled={loading}
          className={`px-6 py-2.5 rounded-xl font-medium shadow-md text-white transition-all active:scale-[0.98] ${
            loading
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
          }`}
        >
          {loading ? 'Generating…' : '⚡ Generate AI Test Cases'}
        </button>

        <button
          onClick={onDeleteAll}
          className="px-6 py-2.5 rounded-xl font-medium shadow-md text-white bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 transition-all active:scale-[0.98]"
        >
          🗑 Delete All
        </button>
      </div>
    </div>
  );
}
