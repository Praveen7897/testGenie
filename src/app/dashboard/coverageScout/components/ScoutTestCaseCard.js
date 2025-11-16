'use client';
import React from 'react';

export default function ScoutTestCaseCard({
  testCase,
  onAccept,
  onIgnore,
  loadingAccept,
  loadingIgnore,
}) {
  return (
    <div className="border p-4 rounded-lg shadow-sm mb-4 bg-white">
      <h3 className="font-semibold text-lg">{testCase.title}</h3>

      {testCase.steps?.length > 0 && (
        <ol className="list-decimal ml-5 mt-2 text-gray-700">
          {testCase.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}

      <div className="flex gap-2 mt-3">
        {/* ACCEPT BUTTON */}
        <button
          onClick={onAccept}
          disabled={loadingAccept || loadingIgnore}
          className={`px-3 py-1 rounded text-white transition ${
            loadingAccept
              ? 'bg-green-300 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {loadingAccept ? 'Accepting…' : 'Accept'}
        </button>

        {/* IGNORE BUTTON */}
        <button
          onClick={onIgnore}
          disabled={loadingAccept || loadingIgnore}
          className={`px-3 py-1 rounded text-white transition ${
            loadingIgnore
              ? 'bg-red-300 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          {loadingIgnore ? 'Ignoring…' : 'Ignore'}
        </button>
      </div>
    </div>
  );
}
