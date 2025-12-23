'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      if (email === 'admin@admin.com') {
        router.push('/admin/dashboard');
      } else {
        setError('Invalid admin credentials');
      }
    } catch (err) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black dark:bg-white transition-colors duration-300 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <ThemeToggle />
        </div>
        <div className="bg-black dark:bg-white p-10 rounded-2xl shadow-2xl border-4 border-yellow-400 dark:border-yellow-500">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-yellow-400 dark:bg-yellow-500 rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-black text-3xl font-black">A</span>
            </div>
            <h1 className="text-4xl font-black text-yellow-400 dark:text-black mb-2">Admin Login</h1>
            <p className="text-yellow-400/80 dark:text-black/80">Access admin dashboard</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-yellow-400 dark:text-black mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 border-4 border-yellow-400 dark:border-yellow-500 bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
                placeholder="admin@admin.com"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-yellow-400 dark:text-black mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border-4 border-yellow-400 dark:border-yellow-500 bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
                placeholder="admin123"
              />
            </div>
            {error && (
              <div className="bg-yellow-400 dark:bg-yellow-500 text-black px-4 py-3 rounded-lg border-2 border-yellow-400 dark:border-yellow-500 font-bold">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-400 dark:bg-yellow-500 text-black py-3 rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 font-black text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          <div className="mt-6 text-center space-y-2">
            <Link href="/admin/setup" className="block text-yellow-400 dark:text-black font-bold hover:underline text-sm">
              First time? Create Admin Account
            </Link>
            <Link href="/" className="block text-yellow-400/80 dark:text-black/80 hover:underline text-sm">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
