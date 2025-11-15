'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchProjects, createProject } from '@/lib/api';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [newProject, setNewProject] = useState({ name: '', description: '' });
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false); // ✅ prevent duplicate clicks

  // 🔥 Prevent duplicate project creation
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);
    try {
      const res = await fetchProjects();
      setProjects(res.projects || []);
    } catch (err) {
      console.error('❌ Failed to load projects:', err);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }

  // 🔥 FIX: Prevent double submissions
  async function handleCreate() {
    if (submitting) return; // ⛔ Prevent duplicate clicking

    if (!newProject.name.trim()) {
      alert('Project name required');
      return;
    }

    try {
      setSubmitting(true); // 🔒 Lock button

      await createProject(newProject.name, newProject.description);

      setShowModal(false);
      setNewProject({ name: '', description: '' });
      await loadProjects();
    } catch (err) {
      console.error('❌ Failed to create project:', err);
    } finally {
      setSubmitting(false); // 🔓 Unlock
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* Header */}
      <motion.h1
        className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <motion.span
          className="text-indigo-600 text-4xl"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          📁
        </motion.span>
        Projects
      </motion.h1>

      {/* New Project Button */}
      <div className="flex justify-end mb-6">
        <motion.button
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 shadow-md transition"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowModal(true)}
        >
          <motion.span
            animate={{ rotate: [0, 45, -45, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            ➕
          </motion.span>
          New Project
        </motion.button>
      </div>

      {/* Project Grid */}
      {loading ? (
        <div className="text-center text-gray-400">Loading projects...</div>
      ) : Array.isArray(projects) && projects.length > 0 ? (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <AnimatePresence>
            {projects.map((p) => (
              <motion.a
                key={p._id}
                href={`/dashboard/projects/${p._id}`}
                className="block p-6 bg-white rounded-2xl shadow-md hover:shadow-lg border border-gray-100 transition-transform transform hover:-translate-y-1"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <motion.div
                  className="text-3xl mb-3"
                  animate={{ rotate: [0, 5, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 3 }}
                >
                  📂
                </motion.div>
                <h2 className="font-semibold text-xl text-gray-900">
                  {p.name}
                </h2>
                <p className="text-gray-500 mt-2 text-sm">
                  {p.description || 'No description'}
                </p>
              </motion.a>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          className="flex flex-col items-center justify-center mt-20 gap-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.span
            className="text-gray-300 text-6xl"
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            📁
          </motion.span>
          <p className="text-gray-500 text-lg">
            You don’t have any projects yet.
          </p>
          <p className="text-gray-400 text-sm">
            Start by creating a new project to manage your work.
          </p>
        </motion.div>
      )}

      {/* Create Project Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white rounded-3xl p-8 w-full max-w-md shadow-xl space-y-5"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h2 className="text-2xl font-semibold text-gray-900">
                Create New Project
              </h2>

              <input
                className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400"
                placeholder="Project name"
                value={newProject.name}
                onChange={(e) =>
                  setNewProject({ ...newProject, name: e.target.value })
                }
              />

              <textarea
                className="w-full border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400"
                placeholder="Description (optional)"
                value={newProject.description}
                onChange={(e) =>
                  setNewProject({
                    ...newProject,
                    description: e.target.value,
                  })
                }
              />

              <div className="flex justify-end gap-3 mt-2">
                <button
                  className="px-4 py-2 rounded-xl border hover:bg-gray-50"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  className={`bg-blue-600 text-white px-5 py-2 rounded-xl transition 
                    ${
                      submitting
                        ? 'opacity-60 cursor-not-allowed'
                        : 'hover:bg-blue-700'
                    }`}
                  onClick={handleCreate}
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
