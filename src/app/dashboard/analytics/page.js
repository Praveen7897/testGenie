'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart2, Layers, ListChecks, Cpu } from 'lucide-react';
import FlowsChart from './components/FlowsChart';
import TeamStats from './components/TeamStats';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [flows, setFlows] = useState([]);
  const [teamStats, setTeamStats] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch project list
  useEffect(() => {
    async function fetchProjects() {
      try {
        const res = await fetch('/api/projects/list', {
          credentials: 'include',
        });
        const data = await res.json();
        if (data.success) setProjects(data.projects);
      } catch (err) {
        console.error('Error fetching projects:', err);
      }
    }
    fetchProjects();
  }, []);

  // Fetch analytics whenever selectedProject changes
  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true);
      try {
        const urlSuffix = selectedProject
          ? `?projectId=${selectedProject}`
          : '';
        const [overviewRes, flowsRes, teamRes] = await Promise.all([
          fetch(`/api/analytics/overview${urlSuffix}`, {
            credentials: 'include',
          }),
          fetch(`/api/analytics/flows${urlSuffix}`, { credentials: 'include' }),
          fetch(`/api/analytics/team${urlSuffix}`, { credentials: 'include' }),
        ]);

        const overviewData = await overviewRes.json();
        const flowsData = await flowsRes.json();
        const teamData = await teamRes.json();
        const teamStatsArray = teamData?.teamStats || [];

        // Fetch emails for all team members
        const userIds = teamStatsArray.map((member) => member._id);
        const emailsRes = await fetch('/api/users/getEmails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userIds }),
          credentials: 'include',
        });

        const emailsMap = await emailsRes.json(); // { userId: email, ... }

        // Attach emails to team stats
        const teamWithEmails = teamStatsArray.map((member) => ({
          ...member,
          displayEmail: emailsMap[member._id] || 'N/A',
        }));

        setOverview(overviewData);
        setFlows(flowsData);
        setTeamStats(teamWithEmails);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [selectedProject]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-400">
        Loading analytics...
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Test Cases',
      value: overview?.totalCases || 0,
      icon: <ListChecks className="w-6 h-6 text-blue-500" />,
      color: 'from-blue-500/20 to-blue-600/10',
    },
    {
      label: 'Total Flows',
      value: overview?.totalFlows || 0,
      icon: <Layers className="w-6 h-6 text-purple-500" />,
      color: 'from-purple-500/20 to-purple-600/10',
    },
    {
      label: 'Avg Steps',
      value: overview?.avgSteps?.toFixed(1) || 0,
      icon: <BarChart2 className="w-6 h-6 text-green-500" />,
      color: 'from-green-500/20 to-green-600/10',
    },
    {
      label: 'AI Generated',
      value: overview?.aiGenerated || 0,
      icon: <Cpu className="w-6 h-6 text-orange-500" />,
      color: 'from-orange-500/20 to-orange-600/10',
    },
    {
      label: 'Manual Cases',
      value: overview?.manualCases || 0,
      icon: <ListChecks className="w-6 h-6 text-pink-500" />,
      color: 'from-pink-500/20 to-pink-600/10',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <motion.h1
        className="text-3xl font-bold text-gray-800 mb-6 flex items-center gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <BarChart2 className="w-8 h-8 text-indigo-600" /> Analytics Dashboard
      </motion.h1>

      {/* Project Selector */}
      <div className="mb-6">
        <label className="mr-2 font-medium text-gray-700">Project:</label>
        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className="border rounded px-3 py-1"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {stats.map((s, idx) => (
          <motion.div
            key={idx}
            className={`flex flex-col items-center justify-center rounded-2xl p-6 shadow-md bg-gradient-to-br ${s.color} hover:shadow-lg transition`}
            whileHover={{ scale: 1.05 }}
          >
            <div className="mb-3">{s.icon}</div>
            <h3 className="text-2xl font-semibold text-gray-800">{s.value}</h3>
            <p className="text-sm text-gray-600 mt-1">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Flow Chart */}
      <motion.div
        className="mt-12 bg-white rounded-2xl p-8 shadow-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Layers className="w-5 h-5 text-purple-500" /> Flow Distribution
        </h2>
        {flows.length ? (
          <FlowsChart data={flows} />
        ) : (
          <p className="text-gray-500 text-sm">No flow data available.</p>
        )}
      </motion.div>

      {/* Team Stats */}
      <motion.div
        className="mt-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <TeamStats data={teamStats} />
      </motion.div>
    </div>
  );
}
