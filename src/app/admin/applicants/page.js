'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, getDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminApplicants() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterJob, setFilterJob] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
      fetchJobs();
    }

    const q = query(collection(db, 'cvs'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const applicantsData = [];
      querySnapshot.forEach((doc) => {
        applicantsData.push({ id: doc.id, ...doc.data() });
      });
      setApplicants(applicantsData);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to applicants:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const fetchUserData = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const fetchJobs = async () => {
    try {
      const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const jobsData = [];
      querySnapshot.forEach((doc) => {
        jobsData.push({ id: doc.id, ...doc.data() });
      });
      setJobs(jobsData);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    }
  };

  const formatExperience = (experience) => {
    if (!experience) return 'N/A';
    if (typeof experience === 'string') return experience;
    if (Array.isArray(experience)) {
      return experience.map((exp, idx) => {
        if (typeof exp === 'string') return exp;
        if (typeof exp === 'object') {
          const parts = [];
          if (exp.job_title) parts.push(exp.job_title);
          if (exp.company) parts.push(`at ${exp.company}`);
          if (exp.duration) parts.push(`(${exp.duration})`);
          return parts.join(' ');
        }
        return JSON.stringify(exp);
      }).join('; ');
    }
    if (typeof experience === 'object') {
      const parts = [];
      if (experience.job_title) parts.push(experience.job_title);
      if (experience.company) parts.push(`at ${experience.company}`);
      if (experience.duration) parts.push(`(${experience.duration})`);
      if (parts.length === 0) return JSON.stringify(experience);
      return parts.join(' ');
    }
    return String(experience);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'bg-green-100 dark:bg-green-900/30 border-green-400';
    if (score >= 60) return 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-400';
    return 'bg-red-100 dark:bg-red-900/30 border-red-400';
  };

  const filteredApplicants = applicants.filter(applicant => {
    const matchesJob = filterJob === 'all' || applicant.jobId === filterJob;
    const matchesSearch = searchQuery === '' || 
      applicant.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      applicant.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      applicant.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesJob && matchesSearch;
  });

  // Group applicants by job
  const applicantsByJob = filteredApplicants.reduce((acc, applicant) => {
    const jobTitle = applicant.jobTitle || 'Unknown Job';
    if (!acc[jobTitle]) {
      acc[jobTitle] = [];
    }
    acc[jobTitle].push(applicant);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="relative">
          <div className="w-20 h-20 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="w-20 h-20 border-4 border-orange-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '0.8s'}}></div>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="admin" userData={userData} />

        <main className="flex-1 lg:ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-5xl">👥</span>
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Applicants</h1>
                <p className="text-gray-600 text-lg">View all applicants by job position</p>
              </div>
            </div>
          </div>

          {/* Header Stats */}
          <div className="mb-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">👥</div>
                <div className="text-4xl font-black text-gray-800 mb-1">{applicants.length}</div>
                <div className="text-sm font-semibold text-gray-600">Total Applicants</div>
              </div>
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">💼</div>
                <div className="text-4xl font-black text-blue-500 mb-1">{Object.keys(applicantsByJob).length}</div>
                <div className="text-sm font-semibold text-gray-600">Job Positions</div>
              </div>
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">⭐</div>
                <div className="text-4xl font-black text-yellow-500 mb-1">
                  {applicants.length > 0 
                    ? Math.round(applicants.reduce((sum, a) => sum + (a.score || 0), 0) / applicants.length)
                    : 0}
                </div>
                <div className="text-sm font-semibold text-gray-600">Average Score</div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="mb-8 bg-white rounded-xl shadow-md p-6 border border-gray-100">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="🔍 Search by name, email, or job title..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={filterJob}
                  onChange={(e) => setFilterJob(e.target.value)}
                  className="px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all font-semibold"
                >
                  <option value="all">All Jobs</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Applicants List Grouped by Job */}
          {filteredApplicants.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-16 text-center border border-gray-100">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-xl">
                <span className="text-6xl">📭</span>
              </div>
              <p className="text-3xl font-bold text-gray-800 mb-2">No Applicants Found</p>
              <p className="text-lg text-gray-600">
                {searchQuery || filterJob !== 'all' ? 'Try adjusting your filters' : 'No applicants yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(applicantsByJob).map(([jobTitle, jobApplicants], jobIndex) => (
                <div
                  key={jobTitle}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
                >
                  {/* Job Header */}
                  <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 p-6">
                    <h2 className="text-2xl font-bold text-white drop-shadow-md mb-2">
                      💼 {jobTitle}
                    </h2>
                    <p className="text-white/90 text-sm font-medium">
                      {jobApplicants.length} {jobApplicants.length === 1 ? 'Applicant' : 'Applicants'}
                    </p>
                  </div>

                  {/* Applicants for this Job */}
                  <div className="p-6">
                    <div className="grid gap-4">
                      {jobApplicants.map((applicant, index) => (
                        <div
                          key={applicant.id}
                          className="bg-gray-50 rounded-xl p-6 border border-gray-200 hover:shadow-md transition-all duration-300"
                          style={{animationDelay: `${index * 0.05}s`}}
                        >
                          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            {/* Applicant Info */}
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-4 mb-3">
                                <h3 className="text-xl font-bold text-gray-800">
                                  {applicant.userName || 'Unknown User'}
                                </h3>
                                <div className={`px-4 py-2 rounded-lg font-bold text-sm ${getScoreBgColor(applicant.score || 0)} ${getScoreColor(applicant.score || 0)} border-2`}>
                                  Score: {applicant.score || 0}/100
                                </div>
                              </div>
                              <div className="space-y-2 text-sm">
                                <div className="flex items-center gap-2 text-gray-600">
                                  <span>✉️</span>
                                  <span className="font-medium">{applicant.userEmail}</span>
                                </div>
                                <div className="flex items-start gap-2 text-gray-600">
                                  <span>💼</span>
                                  <div>
                                    <span className="font-semibold text-gray-700">Experience: </span>
                                    <span>{formatExperience(applicant.extractedDetails?.experience)}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 text-gray-600">
                                  <span>📅</span>
                                  <span>
                                    Applied: {applicant.createdAt ? new Date(applicant.createdAt).toLocaleDateString() : 'N/A'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col gap-2">
                              {applicant.cvUrl && (
                                <a
                                  href={applicant.cvUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-200 text-center"
                                >
                                  📄 View CV
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}

