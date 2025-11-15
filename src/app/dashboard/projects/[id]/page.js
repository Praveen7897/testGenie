'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchWithAuth } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProjectDetail() {
  const { id } = useParams();
  const router = useRouter();

  const [project, setProject] = useState(null);
  const [memberEmail, setMemberEmail] = useState('');
  const [allUsersMaster, setAllUsersMaster] = useState([]); // Preloaded users
  const [allUsers, setAllUsers] = useState([]); // Filtered per project
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ name: '', description: '' });

  // ---------------- Load project & current user ----------------
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [userData, projectData] = await Promise.all([
          fetchWithAuth('/api/me'),
          fetchWithAuth(`/api/projects/${id}`),
        ]);
        setCurrentUser(userData?.user || null);
        setProject(projectData || null);
      } catch (err) {
        console.error('❌ Failed to load project or user:', err);
        setProject(null);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  // ---------------- Load all users once ----------------
  useEffect(() => {
    async function loadAllUsersOnce() {
      try {
        const data = await fetchWithAuth('/api/users/getEmails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userIds: [] }),
        });
        setAllUsersMaster(Object.values(data || {}));
      } catch (err) {
        console.error('❌ Failed to load all users:', err);
      }
    }
    loadAllUsersOnce();
  }, []);

  // ---------------- Filter users for current project ----------------
  useEffect(() => {
    if (!project || !currentUser || !allUsersMaster.length) return;

    const existingMemberEmails = project.members?.map((m) => m.email) || [];
    const filteredUsers = allUsersMaster.filter(
      (email) =>
        email !== currentUser.email && !existingMemberEmails.includes(email)
    );

    setAllUsers(filteredUsers);
  }, [project, currentUser, allUsersMaster]);

  // ---------------- Update edit data when project changes ----------------
  useEffect(() => {
    if (project) {
      setEditData({
        name: project?.name || '',
        description: project?.description || '',
      });
    }
  }, [project]);

  // ---------------- Member Management ----------------
  async function handleAddMember() {
    if (!memberEmail) return alert('Please select a user');

    // Optimistic UI update
    setProject((prev) => ({
      ...prev,
      members: [...prev.members, { email: memberEmail }],
    }));
    setMemberEmail('');

    try {
      await fetchWithAuth('/api/projects/addMember', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: id, memberEmail }),
      });
    } catch (err) {
      console.error('❌ Failed to add member:', err);
      // Rollback
      setProject((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.email !== memberEmail),
      }));
    }
  }

  async function handleRemoveMember(email) {
    if (!confirm(`Remove ${email} from project?`)) return;

    // Optimistic UI update
    const originalMembers = project.members;
    setProject((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.email !== email),
    }));

    try {
      await fetchWithAuth('/api/projects/removeMember', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: id, memberEmail: email }),
      });
    } catch (err) {
      console.error('❌ Failed to remove member:', err);
      // Rollback
      setProject((prev) => ({ ...prev, members: originalMembers }));
    }
  }

  // ---------------- Delete Project ----------------
  async function handleDelete() {
    if (!confirm('Delete this project?')) return;

    try {
      await fetchWithAuth(`/api/projects/${id}`, { method: 'DELETE' });
      alert('Project deleted successfully.');
      router.push('/dashboard/projects');
    } catch (err) {
      const msg = err.message?.includes('400')
        ? '❗ Cannot delete this project because it has test cases linked. Please delete all test cases first.'
        : err.message || '❌ Failed to delete project.';
      alert(msg);
    }
  }

  // ---------------- Save edits ----------------
  async function handleSaveEdit() {
    try {
      await fetchWithAuth(`/api/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData),
      });
      setIsEditing(false);
      setProject((prev) => ({ ...prev, ...editData }));
    } catch (err) {
      console.error('❌ Failed to save edits:', err);
    }
  }

  // ---------------- Render ----------------
  if (loading)
    return (
      <div className="p-6 space-y-3 animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-1/3"></div>
        <div className="h-4 bg-gray-300 rounded w-2/3"></div>
        <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        <div className="h-6 bg-gray-300 rounded w-1/4"></div>
        <div className="h-4 bg-gray-300 rounded w-3/4"></div>
      </div>
    );

  if (!project || !currentUser)
    return (
      <div className="p-6 text-center text-red-500">
        {"Project not found or you don't have access."}
      </div>
    );

  const isOwner = String(project?.ownerId) === String(currentUser?.userId);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      {/* Back Button */}
      <button
        onClick={() => router.push('/dashboard/projects')}
        className="text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium"
      >
        ← Back to Projects
      </button>

      {/* Project Header */}
      <div className="flex justify-between items-center">
        {isEditing ? (
          <div className="flex flex-col gap-2 w-full">
            <input
              className="border rounded-xl p-2"
              value={editData.name}
              onChange={(e) =>
                setEditData({ ...editData, name: e.target.value })
              }
            />
            <textarea
              className="border rounded-xl p-2"
              value={editData.description}
              onChange={(e) =>
                setEditData({ ...editData, description: e.target.value })
              }
            />
            <div className="flex gap-2 mt-2">
              <button
                className="bg-blue-600 text-white px-4 py-2 rounded-xl"
                onClick={handleSaveEdit}
              >
                Save
              </button>
              <button
                className="px-4 py-2 rounded-xl border"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            {isOwner && (
              <div className="flex gap-2">
                <button
                  className="bg-yellow-100 text-yellow-700 px-4 py-2 rounded-xl hover:bg-yellow-200"
                  onClick={() => setIsEditing(true)}
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={handleDelete}
                  className="bg-red-100 text-red-700 px-4 py-2 rounded-xl hover:bg-red-200 transition"
                >
                  🗑️ Delete
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Description */}
      {!isEditing && (
        <motion.p
          key={project._id + '-desc'}
          className="text-gray-600 rounded-xl bg-gray-50 p-4 shadow-sm"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {project?.description || 'No description provided.'}
        </motion.p>
      )}

      {/* Members Section */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-4">
        <h2 className="text-xl font-semibold text-gray-800">Members</h2>
        <ul className="space-y-2">
          <AnimatePresence>
            {project.members?.map((m) => (
              <motion.li
                key={m._id || m.email}
                className="flex justify-between items-center bg-gray-50 rounded-xl p-3 shadow-sm hover:shadow-md transition"
                whileHover={{ scale: 1.02 }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <span className="text-gray-700">{m.email}</span>
                {isOwner && m.email !== currentUser.email && (
                  <button
                    onClick={() => handleRemoveMember(m.email)}
                    className="text-red-600 hover:text-red-800 font-medium"
                  >
                    Remove
                  </button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* Add Member Dropdown */}
        {isOwner && (
          <motion.div
            className="flex gap-3 mt-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <select
              className="flex-1 border rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
            >
              <option value="">
                {allUsers.length > 0
                  ? 'Select user to add'
                  : 'No users available'}
              </option>
              {allUsers.map((email) => (
                <option key={email} value={email}>
                  {email}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddMember}
              disabled={allUsers.length === 0}
              className="bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 transition"
            >
              Add
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
