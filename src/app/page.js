'use client';
import { useState, useEffect } from 'react';

export default function Home() {
  const [input, setInput] = useState('');
  const [testCases, setTestCases] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(null); // track which test case is loading
  const [generatedScripts, setGeneratedScripts] = useState({}); // scripts per test case

  const userId = 'user123'; // Replace with actual auth user

  // --- Fetch saved test cases ---
  const fetchSavedTestCases = async () => {
    try {
      const res = await fetch(`/api/getTestcases?userId=${userId}`);
      const data = await res.json();
      if (data.testCases) setTestCases(data.testCases);
    } catch (err) {
      console.error('Error fetching saved test cases:', err);
    }
  };

  useEffect(() => {
    fetchSavedTestCases();
  }, []);

  // --- Generate AI test cases ---
  const generateAITestCases = async () => {
    if (!input) return alert('Please enter requirement first.');
    setLoading(true);
    try {
      const res = await fetch('/api/generateTestcases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requirement: input, userId }),
      });
      const data = await res.json();
      if (data.testCases) {
        setTestCases(data.testCases);
        setEditingIndex(null);
      } else alert('AI failed to generate test cases.');
    } catch (err) {
      console.error(err);
      alert('Error generating AI test cases.');
    } finally {
      setLoading(false);
    }
  };

  // --- Save updates to backend ---
  const saveTestCase = async (tc) => {
    try {
      const res = await fetch('/api/updateTestcase', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testCaseId: tc.testCaseId,
          updatedTestCase: {
            title: tc.title,
            steps: tc.steps,
            expected: tc.expected,
          },
        }),
      });
      const data = await res.json();
      if (!data.success) alert('Failed to save test case');
      else alert('Test case saved successfully!');
    } catch (err) {
      console.error('Error saving test case:', err);
      alert('Error saving test case');
    }
  };

  // --- Generate Playwright Script ---
  const generatePlaywrightScript = async (tc) => {
    setScriptLoading(tc.testCaseId);
    try {
      const res = await fetch('/api/generatePlaywright', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testCase: tc }),
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedScripts((prev) => ({
          ...prev,
          [tc.testCaseId]: data.script,
        }));
      } else alert('Failed to generate Playwright script');
    } catch (err) {
      console.error('Error generating script:', err);
      alert('Error generating Playwright script');
    } finally {
      setScriptLoading(null);
    }
  };

  // --- Copy Script ---
  const copyScript = (tcId) => {
    if (!generatedScripts[tcId]) return;
    navigator.clipboard.writeText(generatedScripts[tcId]);
    alert('Script copied to clipboard!');
  };

  // --- Export Script ---
  const exportScript = (tcId) => {
    if (!generatedScripts[tcId]) return;
    const blob = new Blob([generatedScripts[tcId]], {
      type: 'text/javascript',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tcId || 'playwright-script'}.js`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- Edit handlers (no auto-save) ---
  const handleEdit = (index, field, value) => {
    const updatedCases = [...testCases];
    updatedCases[index][field] = value;
    setTestCases(updatedCases);
  };

  const handleStepEdit = (tcIndex, stepIndex, value) => {
    const updatedCases = [...testCases];
    updatedCases[tcIndex].steps[stepIndex] = value;
    setTestCases(updatedCases);
  };

  const addStep = (tcIndex) => {
    const updatedCases = [...testCases];
    updatedCases[tcIndex].steps.push('');
    setTestCases(updatedCases);
  };

  const deleteStep = (tcIndex, stepIndex) => {
    const updatedCases = [...testCases];
    updatedCases[tcIndex].steps.splice(stepIndex, 1);
    setTestCases(updatedCases);
  };

  const moveStepUp = (tcIndex, stepIndex) => {
    if (stepIndex === 0) return;
    const updatedCases = [...testCases];
    const steps = updatedCases[tcIndex].steps;
    [steps[stepIndex - 1], steps[stepIndex]] = [
      steps[stepIndex],
      steps[stepIndex - 1],
    ];
    setTestCases(updatedCases);
  };

  const moveStepDown = (tcIndex, stepIndex) => {
    const updatedCases = [...testCases];
    const steps = updatedCases[tcIndex].steps;
    if (stepIndex === steps.length - 1) return;
    [steps[stepIndex], steps[stepIndex + 1]] = [
      steps[stepIndex + 1],
      steps[stepIndex],
    ];
    setTestCases(updatedCases);
  };

  // --- Delete handlers ---
  const deleteSingleTestCase = async (testCaseId) => {
    if (!testCaseId) return alert('Test case ID missing');
    try {
      const res = await fetch(
        `/api/deleteSingleTestcase?testCaseId=${testCaseId}&userId=${userId}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success)
        setTestCases(testCases.filter((tc) => tc.testCaseId !== testCaseId));
      else alert('Failed to delete test case');
    } catch (err) {
      console.error(err);
      alert('Error deleting test case');
    }
  };

  const deleteAllTestCases = async () => {
    try {
      const res = await fetch(`/api/deleteAllTestcases?userId=${userId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) setTestCases([]);
      else alert('Failed to delete all test cases');
    } catch (err) {
      console.error(err);
      alert('Error deleting all test cases');
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-50">
      <h1 className="text-3xl font-bold mb-6">🧪 TestGenie AI</h1>

      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Enter your requirement..."
        className="w-full max-w-lg p-3 border rounded-lg shadow-sm mb-4"
        rows={4}
      />

      <div className="flex space-x-4 mb-4">
        <button
          onClick={generateAITestCases}
          className={`px-6 py-2 rounded-lg shadow text-white ${
            loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'
          }`}
          disabled={loading}
        >
          {loading ? 'Generating...' : 'Generate AI Test Cases'}
        </button>

        <button
          onClick={deleteAllTestCases}
          className="px-6 py-2 rounded-lg shadow text-white bg-red-600 hover:bg-red-700"
        >
          Delete All
        </button>
      </div>

      {testCases.length > 0 && (
        <div className="mt-8 w-full max-w-2xl space-y-6">
          {testCases.map((tc, tcIndex) => (
            <div
              key={tc.testCaseId}
              className="p-4 border rounded-lg bg-white shadow space-y-3"
            >
              <div className="flex justify-between items-center">
                <h3 className="font-bold">
                  {tc.testCaseId}: {tc.title}
                </h3>
                <div className="flex space-x-2">
                  <button
                    className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    onClick={() =>
                      setEditingIndex(editingIndex === tcIndex ? null : tcIndex)
                    }
                  >
                    {editingIndex === tcIndex ? 'Close Edit' : 'Edit'}
                  </button>
                  <button
                    className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                    onClick={() => deleteSingleTestCase(tc.testCaseId)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {editingIndex === tcIndex && (
                <div className="space-y-3 mt-2">
                  <input
                    type="text"
                    value={tc.title}
                    onChange={(e) =>
                      handleEdit(tcIndex, 'title', e.target.value)
                    }
                    className="w-full p-2 border rounded"
                  />

                  <div>
                    <p className="font-medium mb-1">Steps:</p>
                    {tc.steps.map((step, stepIndex) => (
                      <div key={stepIndex} className="flex items-center mb-1">
                        <input
                          type="text"
                          value={step}
                          onChange={(e) =>
                            handleStepEdit(tcIndex, stepIndex, e.target.value)
                          }
                          className="flex-1 p-2 border rounded"
                        />
                        <div className="ml-2 flex flex-col space-y-1">
                          <button
                            onClick={() => moveStepUp(tcIndex, stepIndex)}
                            className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs"
                          >
                            ↑
                          </button>
                          <button
                            onClick={() => moveStepDown(tcIndex, stepIndex)}
                            className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs"
                          >
                            ↓
                          </button>
                          <button
                            onClick={() => deleteStep(tcIndex, stepIndex)}
                            className="px-2 py-1 bg-red-400 rounded hover:bg-red-500 text-xs"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      onClick={() => addStep(tcIndex)}
                      className="mt-2 px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                    >
                      + Add Step
                    </button>
                  </div>

                  <div>
                    <p className="font-medium mb-1">Expected Result:</p>
                    <input
                      type="text"
                      value={tc.expected}
                      onChange={(e) =>
                        handleEdit(tcIndex, 'expected', e.target.value)
                      }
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

                  {/* Generated Script with Copy + Export */}
                  {generatedScripts[tc.testCaseId] && (
                    <div className="mt-4">
                      <pre className="p-3 bg-gray-100 border rounded overflow-auto">
                        {generatedScripts[tc.testCaseId]}
                      </pre>
                      <div className="flex space-x-2 mt-2">
                        <button
                          onClick={() => copyScript(tc.testCaseId)}
                          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          Copy
                        </button>
                        <button
                          onClick={() => exportScript(tc.testCaseId)}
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
          ))}
        </div>
      )}
    </main>
  );
}
