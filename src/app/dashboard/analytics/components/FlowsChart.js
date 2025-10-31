'use client';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Layers } from 'lucide-react';

export default function FlowsChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No flow data available
      </div>
    );
  }

  const chartData = data.map((flow) => ({
    name: flow._id || 'Unnamed Flow',
    totalCases: flow.totalCases || 0,
    avgSteps: flow.avgSteps ? flow.avgSteps.toFixed(1) : 0,
  }));

  return (
    <motion.div
      className="w-full h-80 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl shadow-inner p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Layers className="w-5 h-5 text-purple-500" />
        <h3 className="text-lg font-semibold text-gray-800">
          Flow Overview Chart
        </h3>
      </div>

      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="name" tick={{ fill: '#6b7280' }} />
          <YAxis tick={{ fill: '#6b7280' }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#fff',
              borderRadius: '10px',
              boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
              border: 'none',
            }}
            formatter={(value, name) => [
              value,
              name === 'totalCases' ? 'Total Cases' : 'Avg Steps',
            ]}
          />
          <Bar
            dataKey="totalCases"
            fill="url(#colorTotal)"
            radius={[6, 6, 0, 0]}
            animationDuration={1000}
          />
          <Bar
            dataKey="avgSteps"
            fill="url(#colorSteps)"
            radius={[6, 6, 0, 0]}
            animationDuration={1200}
          />

          {/* Gradients */}
          <defs>
            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity={0.3} />
            </linearGradient>
            <linearGradient id="colorSteps" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#6ee7b7" stopOpacity={0.3} />
            </linearGradient>
          </defs>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
