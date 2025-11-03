'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as api from '../../lib/api';
import { motion } from 'framer-motion';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return alert('Please enter email and password');
    setLoginLoading(true);
    try {
      const data = await api.loginUser(email, password);
      if (data.success) {
        const displayName = email.split('@')[0];
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userName', displayName);
        router.push('/dashboard');
      } else {
        alert(data.message || 'Invalid credentials');
      }
    } catch (err) {
      alert('Network error, please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!email || !password) return alert('Please enter email and password');
    setSignupLoading(true);
    try {
      const data = await api.signupUser(email, password);
      if (data.success) {
        alert('Signup successful! Please log in.');
      } else {
        alert(data.message || 'Signup failed');
      }
    } catch (err) {
      alert('Network error, please try again.');
    } finally {
      setSignupLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-100 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-lg p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-200"
      >
        <motion.h1
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent"
        >
          🤖 TestGenie AI
        </motion.h1>

        <p className="text-gray-600 text-center mb-8">
          Smart Test Case Generation Powered by AI
        </p>

        <div className="space-y-4">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />

          <div className="flex space-x-4 mt-4">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleLogin}
              disabled={loginLoading || signupLoading}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg shadow-md hover:opacity-90 transition"
            >
              {loginLoading ? 'Logging in...' : 'Login'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSignup}
              disabled={signupLoading || loginLoading}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg shadow-md hover:opacity-90 transition"
            >
              {signupLoading ? 'Signing up...' : 'Signup'}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
