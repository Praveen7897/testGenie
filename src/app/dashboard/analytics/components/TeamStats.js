'use client';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';

export default function TeamStats({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No team data available
      </div>
    );
  }

  return (
    <motion.div
      className="w-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl shadow-inner p-6 mt-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <div className="flex items-center gap-2 mb-6">
        <Users className="w-5 h-5 text-blue-500" />
        <h3 className="text-lg font-semibold text-gray-800">
          Team Performance
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full table-auto text-sm">
          <thead>
            <tr className="text-gray-600 text-left border-b border-gray-200">
              <th className="py-3 px-4 font-medium">User ID</th>
              <th className="py-3 px-4 font-medium">Total Cases</th>
              <th className="py-3 px-4 font-medium">AI Cases</th>
              <th className="py-3 px-4 font-medium">Manual Cases</th>
              <th className="py-3 px-4 font-medium">AI %</th>
              <th className="py-3 px-4 font-medium">Manual %</th>
              <th className="py-3 px-4 font-medium">Email</th>
            </tr>
          </thead>

          <tbody>
            {data.map((user, idx) => {
              const total = user.totalCases || 0;
              const aiPercent =
                total > 0 ? Math.round((user.aiCases / total) * 100) : 0;
              const manualPercent =
                total > 0 ? Math.round((user.manualCases / total) * 100) : 0;

              return (
                <motion.tr
                  key={idx}
                  className="border-b border-gray-100 hover:bg-gray-50 transition"
                  whileHover={{ scale: 1.01 }}
                >
                  <td className="py-3 px-4 text-gray-800 font-medium">
                    {user._id}
                  </td>
                  <td className="py-3 px-4 text-gray-700">{user.totalCases}</td>
                  <td className="py-3 px-4 text-gray-700">{user.aiCases}</td>
                  <td className="py-3 px-4 text-gray-700">
                    {user.manualCases}
                  </td>
                  <td className="py-3 px-4">{aiPercent}%</td>
                  <td className="py-3 px-4">{manualPercent}%</td>
                  <td className="py-3 px-4 text-gray-700 font-medium">
                    {user.displayEmail}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
