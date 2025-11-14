'use client';
import { useState } from 'react';

export default function ManualTestCaseModal({
  onClose,
  onSaved,
  userId,
  requirement = '',
  projectId = null, // ✅ include projectId
}) {
  const [title, setTitle] = useState('');
  const [steps, setSteps] = useState(['']);
  const [expected, setExpected] = useState('');
  const [saving, setSaving] = useState(false);

  const handleStepChange = (index, value) => {
    setSteps((prev) => {
      const cp = [...prev];
      cp[index] = value;
      return cp;
    });
  };

  const addStep = () => setSteps((prev) => [...prev, '']);
  const removeStep = (index) =>
    setSteps((prev) => prev.filter((_, i) => i !== index));

  const handleSave = async () => {
    if (!title.trim()) return alert('Please enter a title');
    if (!expected.trim()) return alert('Please enter expected result');
    if (!userId && !projectId) return alert('User ID or Project ID missing');

    setSaving(true);
    try {
      const payload = {
        userId,
        projectId,
        requirement,
        testCase: {
          testCaseId: Date.now(),
          title: title.trim(),
          steps: steps.map((s) => s.trim()).filter(Boolean),
          expected: expected.trim(),
        },
      };

      const res = await fetch('/api/manualTestcase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      setSaving(false);

      if (json.success && json.testCase) {
        onSaved && onSaved(json.testCase);
        onClose && onClose();
      } else {
        alert(json.error || 'Failed to save manual testcase');
      }
    } catch (err) {
      setSaving(false);
      console.error('Manual save error:', err);
      alert('Failed to save manual testcase');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
        <h2 className="text-xl font-semibold mb-4">➕ Add Manual Test Case</h2>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Test Case Title"
          className="w-full mb-4 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        />

        <div className="mb-4">
          <label className="font-medium text-gray-700">Steps</label>
          {steps.map((s, i) => (
            <div key={i} className="flex gap-2 mt-2">
              <input
                type="text"
                value={s}
                onChange={(e) => handleStepChange(i, e.target.value)}
                placeholder={`Step ${i + 1}`}
                className="flex-1 p-2 border border-gray-300 rounded-lg"
              />
              {steps.length > 1 && (
                <button
                  onClick={() => removeStep(i)}
                  className="px-2 rounded-lg bg-red-200 hover:bg-red-300 text-red-800 font-medium"
                >
                  ❌
                </button>
              )}
            </div>
          ))}
          <button
            onClick={addStep}
            className="mt-2 px-3 py-1 bg-green-200 hover:bg-green-300 text-green-800 rounded-lg font-medium"
          >
            + Add Step
          </button>
        </div>

        <textarea
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          placeholder="Expected Result"
          className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-indigo-500"
        />

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white font-medium"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
