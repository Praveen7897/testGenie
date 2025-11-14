'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as api from '../../lib/api';
import { motion } from 'framer-motion';
import Image from 'next/image';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);

  // --- Email validation ---
  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const emailValid = email ? isValidEmail(email) : true; // true if empty

  const handleLogin = async () => {
    if (!email || !password) return alert('Please enter email and password');
    if (!isValidEmail(email))
      return alert('Please enter a valid email address');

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
    if (!isValidEmail(email))
      return alert('Please enter a valid email address');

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
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-100 to-purple-200 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-full max-w-md border border-gray-200"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center mb-8 space-x-4 -translate-x-6 sm:-translate-x-8"
        >
          <div className="relative w-24 h-24 sm:w-28 sm:h-28">
            <Image
              src="/testgenie-logo.png"
              alt="Test Genie AI Logo"
              fill
              className="object-contain drop-shadow-xl contrast-[1.3] brightness-[1.15]"
              priority
            />
          </div>
          <div className="flex flex-col justify-center text-left">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-gray-900 flex items-center space-x-1">
              <span>Test Genie</span>
              <span className="text-indigo-600 font-semibold">AI</span>
            </h1>
            <p className="text-gray-600 text-sm sm:text-base">
              Smart Test Case Generation
            </p>
          </div>
        </motion.div>

        {/* Form */}
        <div className="space-y-4">
          {/* Email Input */}
          <div className="flex flex-col">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 transition
                ${
                  emailValid
                    ? 'border-gray-300 focus:ring-indigo-500'
                    : 'border-red-500 focus:ring-red-400'
                }`}
            />
            {!emailValid && (
              <span className="text-red-500 text-sm mt-1">
                Please enter a valid email address
              </span>
            )}
          </div>

          {/* Password Input */}
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
          />

          {/* Buttons */}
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
