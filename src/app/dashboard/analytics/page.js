'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart2, Layers, ListChecks, Cpu, Users } from 'lucide-react';
import FlowsChart from './components/FlowsChart';
import TeamStats from './components/TeamStats';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState(null);
  const [flows, setFlows] = useState([]);
  const [teamStats, setTeamStats] = useState([]);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const [overviewRes, flowsRes, teamRes] = await Promise.all([
          fetch('/api/analytics/overview'),
          fetch('/api/analytics/flows'),
          fetch('/api/analytics/team'),
        ]);

        const overviewData = await overviewRes.json();
        const flowsData = await flowsRes.json();
        const teamData = await teamRes.json();

        setOverview(overviewData);
        setFlows(flowsData);
        setTeamStats(teamData);
      } catch (err) {
        console.error('Error fetching analytics:', err);
      }
    }

    fetchAnalytics();
  }, []);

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
      {/* Header */}
      <motion.h1
        className="text-3xl font-bold text-gray-800 mb-8 flex items-center gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <BarChart2 className="w-8 h-8 text-indigo-600" />
        Analytics Dashboard
      </motion.h1>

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

      {/* Flow Chart Section */}
      <motion.div
        className="mt-12 bg-white rounded-2xl p-8 shadow-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Layers className="w-5 h-5 text-purple-500" />
          Flow Distribution
        </h2>
        {flows && flows.length > 0 ? (
          <FlowsChart data={flows} />
        ) : (
          <p className="text-gray-500 text-sm">No flow data available.</p>
        )}
      </motion.div>

      {/* Team Performance Section */}
      <motion.div
        className="mt-12 bg-white rounded-2xl p-8 shadow-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-500" />
          Team Performance
        </h2>

        {teamStats && teamStats.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-100 text-gray-700 text-sm">
                  <th className="p-3 text-left">User ID</th>
                  <th className="p-3 text-left">Total Cases</th>
                  <th className="p-3 text-left">AI Cases</th>
                  <th className="p-3 text-left">Manual Cases</th>
                  <th className="p-3 text-left">AI %</th>
                  <th className="p-3 text-left">Manual %</th>
                  <th className="p-3 text-left">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {teamStats.map((member, i) => {
                  const total = member.totalCases || 0;
                  const aiPercent =
                    total > 0 ? Math.round((member.aiCases / total) * 100) : 0;
                  const manualPercent =
                    total > 0
                      ? Math.round((member.manualCases / total) * 100)
                      : 0;

                  return (
                    <tr
                      key={i}
                      className="border-b border-gray-100 hover:bg-gray-50"
                    >
                      <td className="p-3 font-medium text-gray-800">
                        {member._id || 'N/A'}
                      </td>
                      <td className="p-3">{member.totalCases || 0}</td>
                      <td className="p-3 text-blue-600 font-semibold">
                        {member.aiCases || 0}
                      </td>
                      <td className="p-3 text-pink-600 font-semibold">
                        {member.manualCases || 0}
                      </td>
                      <td className="p-3">{aiPercent}%</td>
                      <td className="p-3">{manualPercent}%</td>
                      <td className="p-3 text-gray-500 text-sm">
                        {member.lastUpdated
                          ? new Date(member.lastUpdated).toLocaleString()
                          : 'N/A'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-sm">
            No team performance data available.
          </p>
        )}
      </motion.div>
    </div>
  );
}
