'use client';

import { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (!/[a-z]/.test(formData.password)) {
      setError('Password must contain at least one lowercase letter');
      return;
    }

    if (!/[A-Z]/.test(formData.password)) {
      setError('Password must contain at least one uppercase letter');
      return;
    }

    if (formData.phone && formData.phone.trim() !== '') {
      const phoneDigits = formData.phone.replace(/\D/g, '');
      if (phoneDigits.length !== 11) {
        setError('Phone number must be exactly 11 digits');
        return;
      }
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );

      await setDoc(doc(db, 'users', userCredential.user.uid), {
        name: formData.name,
        email: formData.email,
        phone: formData.phone ? formData.phone.replace(/\D/g, '') : '',
        role: 'user',
        createdAt: new Date().toISOString(),
      });

      router.push('/login');
    } catch (err) {
      setError(err.message || 'Failed to register');
    } finally {
      setLoading(false);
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
            <h1 className="text-4xl font-black text-black mb-2">Register</h1>
            <p className="text-black/80">Create your account</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-black mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-4 border-black dark:border-white bg-white dark:bg-black text-black dark:text-white rounded-lg focus:ring-4 focus:ring-yellow-400 focus:border-yellow-400 font-semibold"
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
              {loading ? 'Registering...' : 'Register'}
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <Link href="/login" className="text-black font-bold hover:underline">
              Already have an account? <span className="underline">Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
