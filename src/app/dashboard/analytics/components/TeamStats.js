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
              <th className="py-3 px-4 font-medium">User</th>
              <th className="py-3 px-4 font-medium">Total Cases</th>
              <th className="py-3 px-4 font-medium">AI Cases</th>
              <th className="py-3 px-4 font-medium">Manual Cases</th>
              <th className="py-3 px-4 font-medium">AI %</th>
              <th className="py-3 px-4 font-medium">Manual %</th>
              <th className="py-3 px-4 font-medium">Last Updated</th>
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
                  <td className="py-3 px-4 flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white font-medium"
                      style={{
                        background: `linear-gradient(135deg, hsl(${
                          (idx * 60) % 360
                        }, 70%, 60%), hsl(${(idx * 60 + 40) % 360}, 70%, 50%))`,
                      }}
                    >
                      {user._id?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <span className="text-gray-800 font-medium">
                      {user._id}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-gray-700">{user.totalCases}</td>
                  <td className="py-3 px-4 text-gray-700">{user.aiCases}</td>
                  <td className="py-3 px-4 text-gray-700">
                    {user.manualCases}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="relative w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`absolute left-0 top-0 h-2 rounded-full ${
                            aiPercent > 70
                              ? 'bg-green-500'
                              : aiPercent > 40
                              ? 'bg-yellow-400'
                              : 'bg-red-400'
                          }`}
                          style={{ width: `${aiPercent}%` }}
                        ></div>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          aiPercent > 70
                            ? 'text-green-600'
                            : aiPercent > 40
                            ? 'text-yellow-600'
                            : 'text-red-500'
                        }`}
                      >
                        {aiPercent}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="relative w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`absolute left-0 top-0 h-2 rounded-full ${
                            manualPercent > 70
                              ? 'bg-green-500'
                              : manualPercent > 40
                              ? 'bg-yellow-400'
                              : 'bg-red-400'
                          }`}
                          style={{ width: `${manualPercent}%` }}
                        ></div>
                      </div>
                      <span
                        className={`text-xs font-medium ${
                          manualPercent > 70
                            ? 'text-green-600'
                            : manualPercent > 40
                            ? 'text-yellow-600'
                            : 'text-red-500'
                        }`}
                      >
                        {manualPercent}%
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-gray-600">
                    {new Date(user.lastUpdated).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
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
