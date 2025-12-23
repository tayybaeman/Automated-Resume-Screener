'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const jobsData = [];
      querySnapshot.forEach((doc) => {
        jobsData.push({ id: doc.id, ...doc.data() });
      });
      setJobs(jobsData);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to jobs:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleUploadResume = () => {
    if (!currentUser) {
      router.push('/register');
    } else {
      router.push('/user/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-300">
      {/* Navigation */}
      <nav className="bg-white dark:bg-black border-b-2 border-yellow-400 dark:border-yellow-500 sticky top-0 z-50 backdrop-blur-sm bg-opacity-95 dark:bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-10 h-10 bg-yellow-400 dark:bg-yellow-500 rounded-lg flex items-center justify-center transform hover:rotate-6 transition-transform duration-300">
                <span className="text-black font-bold text-xl">CV</span>
              </div>
              <h1 className="text-3xl font-black text-black dark:text-yellow-400">CV Checker</h1>
            </Link>
            <div className="flex items-center gap-4">
              <ThemeToggle />
              {currentUser ? (
                <Link
                  href="/user/dashboard"
                  className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-6 py-2.5 border-2 border-black dark:border-yellow-400 text-black dark:text-yellow-400 font-bold rounded-lg hover:bg-black dark:hover:bg-yellow-400 hover:text-yellow-400 dark:hover:text-black transition-all duration-300"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-6 py-2.5 bg-yellow-400 dark:bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-lg"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-12 animate-fade-in">
          <div>
            <h1 className="text-5xl font-black text-black dark:text-yellow-400 mb-4">Available Jobs</h1>
            <p className="text-xl text-gray-700 dark:text-gray-300">Find your perfect opportunity</p>
          </div>
          <button
            onClick={handleUploadResume}
            className="px-8 py-4 bg-yellow-400 dark:bg-yellow-500 text-black font-black rounded-xl hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 shadow-2xl hover:shadow-yellow-400/50 transform hover:-translate-y-1 border-4 border-black dark:border-white"
          >
            📄 Upload Resume
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-yellow-400 dark:border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
              <div className="w-20 h-20 border-4 border-black dark:border-white border-t-transparent rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '1s'}}></div>
            </div>
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-yellow-400 dark:bg-yellow-500 p-12 rounded-2xl shadow-2xl text-center border-4 border-black dark:border-white animate-slide-up">
            <div className="text-6xl mb-4">💼</div>
            <h2 className="text-3xl font-black text-black mb-2">No Jobs Available</h2>
            <p className="text-black/80 text-lg">Check back later for new opportunities!</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {jobs.map((job, index) => (
              <div 
                key={job.id} 
                className="group bg-white dark:bg-black p-8 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-500 border-4 border-yellow-400 dark:border-yellow-500 transform hover:-translate-y-2 animate-fade-in"
                style={{animationDelay: `${index * 0.1}s`}}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-14 h-14 bg-yellow-400 dark:bg-yellow-500 rounded-xl flex items-center justify-center transform group-hover:rotate-12 transition-transform duration-300">
                    <span className="text-2xl">💼</span>
                  </div>
                  <span className="px-4 py-1 bg-black dark:bg-white text-yellow-400 dark:text-black text-xs font-black rounded-full">
                    {job.type || 'Full-time'}
                  </span>
                </div>
                
                <h2 className="text-2xl font-black text-black dark:text-yellow-400 mb-3 group-hover:text-yellow-500 dark:group-hover:text-yellow-300 transition-colors">
                  {job.title}
                </h2>
                <p className="text-gray-700 dark:text-gray-300 mb-4 line-clamp-3">{job.description}</p>
                
                {job.location && (
                  <p className="text-sm font-bold text-black/70 dark:text-white/70 mb-2">
                    📍 {job.location}
                  </p>
                )}
                
                {job.requirements && job.requirements.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-black text-black dark:text-white mb-2">Requirements:</p>
                    <ul className="space-y-1">
                      {job.requirements.slice(0, 3).map((req, idx) => (
                        <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                          <span className="text-yellow-400 dark:text-yellow-500 mr-2">✓</span>
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <button
                  onClick={handleUploadResume}
                  className="w-full mt-4 px-6 py-3 bg-yellow-400 dark:bg-yellow-500 text-black font-black rounded-lg hover:bg-yellow-500 dark:hover:bg-yellow-400 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
                >
                  Apply Now →
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
