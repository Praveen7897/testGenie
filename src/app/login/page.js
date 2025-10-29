'use client';
import { useState } from 'react';
import * as api from '../../lib/api';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return alert('Enter email and password');
    setLoginLoading(true);

    try {
      const data = await api.loginUser(email, password);
      if (data.success) {
        // ✅ Save user email for session persistence
        localStorage.setItem('userEmail', email);
        alert('Login successful!');
        router.push('/dashboard');
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Network error, please try again.');
    }

    setLoginLoading(false);
  };

  const handleSignup = async () => {
    if (!email || !password) return alert('Enter email and password');
    setSignupLoading(true);

    try {
      const data = await api.signupUser(email, password);
      if (data.success) {
        alert('Signup successful! Please login.');
      } else {
        alert(data.message || 'Signup failed');
      }
    } catch (error) {
      console.error('Signup error:', error);
      alert('Network error, please try again.');
    }

    setSignupLoading(false);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-50">
      <h1 className="text-3xl font-bold mb-6">🔑 Login to TestGenie AI</h1>

      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mb-2 p-2 border rounded w-64"
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="mb-2 p-2 border rounded w-64"
      />

      <div className="flex space-x-4">
        <button
          onClick={handleLogin}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          disabled={loginLoading}
        >
          {loginLoading ? 'Logging in...' : 'Login'}
        </button>

        <button
          onClick={handleSignup}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          disabled={signupLoading}
        >
          {signupLoading ? 'Signing up...' : 'Signup'}
        </button>
      </div>
    </main>
  );
}
