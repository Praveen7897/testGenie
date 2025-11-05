'use client';

export default function RequirementInput({
  input,
  setInput,
  loading,
  onGenerate,
  onDeleteAll,
  onManualAdd, // ✅ new prop
}) {
  return (
    <div className="sticky top-0 z-20 w-full bg-white/80 backdrop-blur-xl border-b border-gray-200 shadow-sm p-4 flex flex-col items-center">
      <div className="w-full max-w-2xl">
        {/* Input Box */}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="✨ Describe your requirement (e.g., Verify login flow, Validate checkout process)..."
          className="w-full p-4 text-base bg-white border border-gray-200 rounded-xl shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder:text-gray-400 transition-all resize-none mb-4"
          rows={3}
        />
        <div className="flex justify-center space-x-4">
          {/* Generate Button */}
          <button
            onClick={onGenerate}
            disabled={loading}
            className={`px-6 py-2.5 rounded-xl font-medium shadow-md text-white transition-all duration-200 active:scale-[0.98] ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 shadow-lg hover:shadow-xl'
            }`}
          >
            {loading ? 'Generating…' : '⚡ Generate AI Test Cases'}
          </button>

          {/* Manual Add Button (✅ disabled while loading) */}
          <button
            onClick={onManualAdd}
            disabled={loading} // ✅ disable during AI generation
            className={`px-6 py-2.5 rounded-xl font-medium shadow-md text-white transition-all duration-200 active:scale-[0.98] ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg hover:shadow-xl'
            }`}
          >
            ➕ Add Manual Test Case
          </button>

          {/* Delete All Button */}
          <button
            onClick={onDeleteAll}
            disabled={loading}
            className={`px-6 py-2.5 rounded-xl font-medium shadow-md text-white transition-all duration-200 active:scale-[0.98] ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-rose-500 to-red-600 hover:from-red-600 hover:to-rose-700 shadow-lg hover:shadow-xl'
            }`}
          >
            🗑 Delete All
          </button>
        </div>
      </div>
    </div>
  );
}
