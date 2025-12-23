'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from './ThemeToggle';

export default function Navbar({ title = 'CV Checker', showTheme = true }) {
  const { currentUser, userRole, logout } = useAuth();

  return (
    <nav className="bg-white dark:bg-black border-b-2 border-yellow-400 dark:border-yellow-500 sticky top-0 z-50 backdrop-blur-sm bg-opacity-95 dark:bg-opacity-95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-yellow-400 dark:bg-yellow-500 rounded-lg flex items-center justify-center">
              <span className="text-black font-bold text-xl">CV</span>
            </div>
            <h1 className="text-3xl font-black text-black dark:text-yellow-400">{title}</h1>
          </Link>
          <div className="flex items-center gap-4">
            {showTheme && <ThemeToggle />}
            {currentUser ? (
              <>
                {userRole === 'admin' ? (
                  <Link
                    href="/admin/dashboard"
                    className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <Link
                    href="/user/dashboard"
                    className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="px-6 py-2.5 border-2 border-black dark:border-yellow-400 text-black dark:text-yellow-400 font-bold rounded-lg hover:bg-black dark:hover:bg-yellow-400 hover:text-yellow-400 dark:hover:text-black transition-all duration-300"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-6 py-2.5 border-2 border-black dark:border-yellow-400 text-black dark:text-yellow-400 font-bold rounded-lg hover:bg-black dark:hover:bg-yellow-400 hover:text-yellow-400 dark:hover:text-black transition-all duration-300"
                >
                  Login
                </Link>
                <Link
                  href="/admin/login"
                  className="px-6 py-2.5 bg-black dark:bg-yellow-400 text-yellow-400 dark:text-black font-bold rounded-lg hover:bg-gray-900 dark:hover:bg-yellow-500 transition-all duration-300 shadow-lg"
                >
                  Admin
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

