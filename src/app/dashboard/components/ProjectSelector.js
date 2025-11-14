// src/app/dashboard/components/ProjectSelector.js
'use client';

export default function ProjectSelector({
  projects,
  currentProject,
  onChange,
}) {
  if (!projects?.length) return null;

  return (
    <div className="flex flex-col">
      <label className="text-sm font-medium text-gray-600 mb-1">
        Select Project
      </label>
      <select
        className="border rounded-lg p-2 w-full mb-2"
        value={currentProject?._id || ''}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Independent / No Project</option>
        {projects.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}
