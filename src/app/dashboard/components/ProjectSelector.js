'use client';

export default function ProjectSelector({
  projects = [],
  currentProject,
  onChange,
}) {
  const hasProjects = projects.length > 0;

  return (
    <div className="flex flex-col w-full">
      <label className="text-sm font-medium text-gray-600 mb-1">
        Select Project
      </label>
      <select
        className={`
          border rounded-lg p-2 w-full mb-2 transition-colors duration-200
          ${
            hasProjects
              ? 'bg-white text-gray-800 hover:border-indigo-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }
        `}
        value={currentProject?._id || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={!hasProjects && !currentProject}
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
