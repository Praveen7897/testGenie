'use client';
import React from 'react';

export default function ScoutTestCaseCard({ testCase, onAccept, onIgnore }) {
  return (
    <div className="border p-4 rounded-lg shadow-sm mb-4">
      <h3 className="font-semibold text-lg">{testCase.title}</h3>
      {testCase.steps?.length && (
        <ol className="list-decimal ml-5 mt-2 text-gray-700">
          {testCase.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => onAccept(testCase)}
          className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
        >
          Accept
        </button>
        <button
          onClick={() => onIgnore(testCase)}
          className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
        >
          Ignore
        </button>
      </div>
    </div>
  );
}
