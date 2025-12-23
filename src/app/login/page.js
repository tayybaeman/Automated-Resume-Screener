'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Check if user is admin
      if (user.email === 'admin@admin.com') {
        router.push('/admin/dashboard');
      } else {
        // Check user role from Firestore
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
          router.push('/admin/dashboard');
        } else {
          router.push('/user/dashboard');
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetMessage('');
    setResetLoading(true);

    try {
      await sendPasswordResetEmail(auth, resetEmail, {
        url: `${window.location.origin}/login`,
        handleCodeInApp: false,
      });
      setResetMessage('Password reset email sent! Please check your inbox (and spam folder).');
      // Auto-close modal after 3 seconds on success
      setTimeout(() => {
        setShowForgotPassword(false);
        setResetEmail('');
        setResetMessage('');
      }, 3000);
    } catch (err) {
      console.error('Password reset error:', err);
      let errorMessage = 'Failed to send reset email';
      
      // Handle specific Firebase errors
      if (err.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (err.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address. Please check and try again.';
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later.';
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else {
        errorMessage = err.message || `Error: ${err.code || 'Unknown error'}`;
      }
      
      setResetMessage(errorMessage);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <ThemeToggle />
        </div>
        <div className="bg-yellow-400 dark:bg-yellow-500 p-10 rounded-2xl shadow-2xl border-4 border-black dark:border-white">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-black dark:bg-white rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-yellow-400 dark:text-yellow-500 text-3xl font-black">CV</span>
            </div>
            <h1 className="text-4xl font-black text-black mb-2">Login</h1>
            <p className="text-black/80">Welcome back!</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
                placeholder="your@email.com"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-bold text-black">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(true);
                    setResetEmail(email);
                  }}
                  className="text-sm font-bold text-black hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
                placeholder="••••••••"
              />
            </div>
            {error && (
              <div className="bg-black dark:bg-white text-yellow-400 dark:text-black px-4 py-3 rounded-lg border-2 border-black dark:border-white font-bold">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-black dark:bg-white text-yellow-400 dark:text-black py-3 rounded-lg hover:bg-gray-900 dark:hover:bg-gray-100 transition-all duration-300 font-black text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <Link href="/register" className="text-black font-bold hover:underline">
              Don't have an account? <span className="underline">Register</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black/50 dark:bg-white/20 flex items-center justify-center p-4 z-50">
          <div className="bg-yellow-400 dark:bg-yellow-500 p-8 rounded-2xl shadow-2xl border-4 border-black dark:border-white max-w-lg w-full">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-black text-black mb-2">Reset Password</h2>
              <p className="text-black/80">Enter your email to receive a password reset link</p>
            </div>
            
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-black mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
                  placeholder="your@email.com"
                />
              </div>
              
              {resetMessage && (
                <div className={`px-4 py-3 rounded-lg border-2 border-black dark:border-white font-bold ${
                  resetMessage.includes('sent') 
                    ? 'bg-green-500 text-white' 
                    : 'bg-black dark:bg-white text-yellow-400 dark:text-black'
                }`}>
                  {resetMessage}
                </div>
              )}
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(false);
                    setResetEmail('');
                    setResetMessage('');
                  }}
                  className="flex-1 bg-white dark:bg-black text-black dark:text-white border-4 border-black dark:border-white py-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900 transition-all duration-300 font-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="flex-1 bg-black dark:bg-white text-yellow-400 dark:text-black py-3 rounded-lg hover:bg-gray-900 dark:hover:bg-gray-100 transition-all duration-300 font-black shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resetLoading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
