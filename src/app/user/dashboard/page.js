'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy, addDoc, getDoc, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import Link from 'next/link';
import { extractCvDetails, calculateCvScore } from '@/lib/openai';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Area, AreaChart } from 'recharts';

export default function UserDashboard() {
  const { currentUser, logout } = useAuth();
  const [userData, setUserData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [userCvs, setUserCvs] = useState([]);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showCvForm, setShowCvForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cvFile, setCvFile] = useState(null);
  const [selectedJob, setSelectedJob] = useState('');
  const [feedback, setFeedback] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    profilePicture: null,
  });

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
      fetchJobs();
      fetchUserCvs();
    }
  }, [currentUser]);

  const fetchUserData = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setUserData(data);
        setProfileForm({
          name: data.name || '',
          phone: data.phone || '',
          profilePicture: null,
        });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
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

  const fetchUserCvs = async () => {
    try {
      const q = query(
        collection(db, 'cvs'),
        where('userId', '==', currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const cvsData = [];
      querySnapshot.forEach((doc) => {
        cvsData.push({ id: doc.id, ...doc.data() });
      });
      setUserCvs(cvsData);
    } catch (error) {
      console.error('Error fetching user CVs:', error);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let profilePictureUrl = userData?.profilePicture || '';

      if (profileForm.profilePicture) {
        const fileRef = ref(storage, `profile-pictures/${currentUser.uid}`);
        await uploadBytes(fileRef, profileForm.profilePicture);
        profilePictureUrl = await getDownloadURL(fileRef);
      }

      await updateDoc(doc(db, 'users', currentUser.uid), {
        name: profileForm.name,
        phone: profileForm.phone,
        profilePicture: profilePictureUrl,
        updatedAt: new Date().toISOString(),
      });

      setUserData({
        ...userData,
        name: profileForm.name,
        phone: profileForm.phone,
        profilePicture: profilePictureUrl,
      });
      setShowProfileForm(false);
      setLoading(false);
      alert('✅ Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      setLoading(false);
      alert('❌ Failed to update profile');
    }
  };

  const handleCvUpload = async (e) => {
    e.preventDefault();
    if (!cvFile || !selectedJob) {
      alert('Please select a job and upload a CV file');
      return;
    }

    // Check file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (cvFile.size > maxSize) {
      alert('❌ File size exceeds 5MB limit. Please upload a smaller file.');
      setCvFile(null);
      return;
    }

    // Check if user has already applied to this job
    const hasApplied = userCvs.some(cv => cv.jobId === selectedJob);
    if (hasApplied) {
      alert('⚠️ You have already applied to this job. You can only apply once per job.');
      setCvFile(null);
      setSelectedJob('');
      setFeedback('');
      setShowCvForm(false);
      return;
    }

    try {
      setUploading(true);
      
      const extractedDetails = await extractCvDetails(cvFile, cvFile.name);
      
      const fileRef = ref(storage, `cvs/${Date.now()}_${cvFile.name}`);
      await uploadBytes(fileRef, cvFile);
      const cvUrl = await getDownloadURL(fileRef);

      const jobDoc = await getDoc(doc(db, 'jobs', selectedJob));
      const jobData = jobDoc.data();

      const scoreResult = await calculateCvScore(extractedDetails, jobData?.requirements || []);

      await addDoc(collection(db, 'cvs'), {
        userId: currentUser.uid,
        userName: userData?.name || currentUser.email,
        userEmail: currentUser.email,
        jobId: selectedJob,
        jobTitle: jobData?.title || '',
        cvUrl,
        fileName: cvFile.name,
        fileType: cvFile.type,
        extractedDetails,
        score: scoreResult.score,
        scoreReasoning: scoreResult.reasoning,
        feedback: feedback || '',
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      setCvFile(null);
      setSelectedJob('');
      setFeedback('');
      setShowCvForm(false);
      setUploading(false);
      fetchUserCvs();
      alert('✅ CV uploaded successfully! Your CV has been analyzed and scored.');
    } catch (error) {
      console.error('Error uploading CV:', error);
      setUploading(false);
      alert('❌ Failed to upload CV. Please try again.');
    }
  };

  // Calculate profile completion percentage
  const calculateProfileCompletion = () => {
    if (!userData) return 0;
    
    let completedFields = 0;
    const totalFields = 3; // name, phone, profilePicture
    
    if (userData.name && userData.name.trim() !== '') {
      completedFields++;
    }
    if (userData.phone && userData.phone.trim() !== '') {
      completedFields++;
    }
    if (userData.profilePicture && userData.profilePicture.trim() !== '') {
      completedFields++;
    }
    
    return Math.round((completedFields / totalFields) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

  // Calculate stats
  const totalApplications = userCvs.length;
  const avgScore = userCvs.length > 0 
    ? Math.round(userCvs.reduce((sum, cv) => sum + (cv.score || 0), 0) / userCvs.length) 
    : 0;
  const interviewInvites = userCvs.filter(cv => cv.status === 'interview_sent').length;
  const pendingReviews = userCvs.filter(cv => cv.status === 'pending' || !cv.status).length;

  // Chart data - Real data from userCvs
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return {
      date: new Date(date),
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
  });

  // Calculate real application trend for last 7 days
  const applicationTrend = last7Days.map(({ date, label }) => {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);
    
    const dayCvs = userCvs.filter(cv => {
      const cvDate = new Date(cv.createdAt);
      return cvDate >= dayStart && cvDate <= dayEnd;
    });

    return {
      name: label,
      applications: dayCvs.length,
      views: 0, // Views data not available in current schema
    };
  });

  // Calculate real score distribution by month
  const getScoreDistribution = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthName = months[monthIndex];
      
      // Filter CVs for this month
      const monthCvs = userCvs.filter(cv => {
        const cvDate = new Date(cv.createdAt);
        return cvDate.getMonth() === monthIndex && cvDate.getFullYear() === new Date().getFullYear();
      });
      
      // Calculate average score for this month
      const monthAvgScore = monthCvs.length > 0
        ? Math.round(monthCvs.reduce((sum, cv) => sum + (cv.score || 0), 0) / monthCvs.length)
        : null;
      
      last6Months.push({
        month: monthName,
        score: monthAvgScore !== null ? monthAvgScore : (i === 0 ? avgScore : null),
      });
    }
    
    // Fill null values with previous month's score or avgScore
    for (let i = 1; i < last6Months.length; i++) {
      if (last6Months[i].score === null) {
        last6Months[i].score = last6Months[i - 1].score || avgScore || 0;
      }
    }
    
    return last6Months.filter(item => item.score !== null);
  };

  const scoreDistribution = getScoreDistribution();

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
    <ProtectedRoute>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="user" userData={userData} />

        {/* Main Content */}
        <main className="flex-1 lg:ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Dashboard User</h1>
                <p className="text-gray-600 mt-1">Welcome back, {userData?.name || 'User'}!</p>
              </div>
              <button className="lg:hidden p-2 rounded-lg bg-white shadow-md">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <StatCard
              icon="📤"
              title="Applications"
              value={totalApplications}
              color="blue"
            />
            <StatCard
              icon="👍"
              title="Interviews"
              value={interviewInvites}
              color="green"
            />
            <StatCard
              icon="📄"
              title="Total CVs"
              value={totalApplications}
              color="purple"
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Results Chart */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Application Results</h3>
                  <p className="text-sm text-gray-600">Last 7 days activity</p>
                </div>
                <div className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  <span>Check Now</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={applicationTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="applications" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="views" fill="#1e3a5f" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Application Timeline Chart */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Application Timeline</h3>
                  <p className="text-sm text-gray-600">Your application history</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={applicationTrend}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="applications" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorApps)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Progress Circle and Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Profile Progress */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Profile Completion</h3>
              <div className="flex items-center justify-center">
                <div className="relative">
                  <svg className="transform -rotate-90 w-40 h-40">
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      stroke="#e5e7eb"
                      strokeWidth="12"
                      fill="transparent"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      stroke="url(#gradient)"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray={440}
                      strokeDashoffset={440 - (440 * profileCompletion) / 100}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#ef4444" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold text-gray-800">{profileCompletion}%</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowProfileForm(true)}
                className="w-full mt-6 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-200"
              >
                Check Now
              </button>
            </div>

            {/* Quick Actions */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Quick Actions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setShowCvForm(true)}
                  className="p-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl text-white text-left hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
                >
                  <div className="text-3xl mb-2">📤</div>
                  <h4 className="text-xl font-bold mb-1">Upload New CV</h4>
                  <p className="text-sm opacity-90">Submit your CV for a new position</p>
                </button>
                <Link
                  href="/jobs"
                  className="p-6 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl text-white text-left hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
                >
                  <div className="text-3xl mb-2">💼</div>
                  <h4 className="text-xl font-bold mb-1">Browse Jobs</h4>
                  <p className="text-sm opacity-90">Find your dream position</p>
                </Link>
                <button
                  onClick={() => setShowProfileForm(true)}
                  className="p-6 bg-gradient-to-br from-green-500 to-green-700 rounded-xl text-white text-left hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
                >
                  <div className="text-3xl mb-2">👤</div>
                  <h4 className="text-xl font-bold mb-1">Update Profile</h4>
                  <p className="text-sm opacity-90">Keep your information current</p>
                </button>
                <div className="p-6 bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl text-white text-left hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1 cursor-pointer">
                  <div className="text-3xl mb-2">📊</div>
                  <h4 className="text-xl font-bold mb-1">View Analytics</h4>
                  <p className="text-sm opacity-90">Track your progress</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Applications */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Recent Applications</h3>
            {userCvs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-gray-600">No applications yet. Start by uploading your CV!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {userCvs.slice(0, 5).map((cv) => (
                  <div
                    key={cv.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center text-white text-xl">
                        📄
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">{cv.jobTitle}</h4>
                        <p className="text-sm text-gray-600">{cv.fileName}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Applied: {new Date(cv.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <a
                        href={cv.cvUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors text-sm"
                      >
                        View CV
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Profile Form Modal */}
      {showProfileForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Update Profile</h2>
              <button
                  onClick={() => setShowProfileForm(false)}
                  className="text-gray-400 hover:text-gray-600"
              >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
              </button>
            </div>
              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Name</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Profile Picture</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProfileForm({ ...profileForm, profilePicture: e.target.files[0] })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 transition-all"
                  />
                </div>
                {userData?.profilePicture && (
                  <div className="flex justify-center">
                    <img
                      src={userData.profilePicture}
                      alt="Profile"
                      className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full px-6 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-lg hover:shadow-lg transition-all duration-200 disabled:opacity-50"
                >
                  {loading ? 'Updating...' : 'Update Profile'}
                </button>
              </form>
                  </div>
                </div>
              </div>
            )}

      {/* CV Upload Modal */}
      {showCvForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Upload CV</h2>
              <button
                  onClick={() => setShowCvForm(false)}
                  className="text-gray-400 hover:text-gray-600"
              >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
              </button>
            </div>
              <form onSubmit={handleCvUpload} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Select Job</label>
                  <select
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                  >
                    <option value="">Select a job...</option>
                    {jobs.filter(job => !userCvs.some(cv => cv.jobId === job.id)).map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                      </option>
                    ))}
                  </select>
                  {jobs.filter(job => !userCvs.some(cv => cv.jobId === job.id)).length === 0 && (
                    <p className="mt-2 text-sm text-orange-600 font-semibold">
                      ⚠️ You have already applied to all available jobs.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Upload CV (PDF, DOC, or Image)</label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const maxSize = 5 * 1024 * 1024; // 5MB
                        if (file.size > maxSize) {
                          alert('❌ File size exceeds 5MB limit. Please select a smaller file.');
                          e.target.value = ''; // Clear the input
                          setCvFile(null);
                          return;
                        }
                        setCvFile(file);
                      }
                    }}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 transition-all"
                  />
                  <p className="mt-2 text-xs text-gray-500">Maximum file size: 5MB</p>
                  {cvFile && (
                    <p className="mt-2 text-sm text-gray-600">
                      Selected: {cvFile.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Feedback (Optional)</label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows="4"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    placeholder="Any additional comments or feedback..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full px-6 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-lg hover:shadow-lg transition-all duration-200 disabled:opacity-50"
                >
                  {uploading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Uploading & Analyzing...
                    </span>
                  ) : (
                    '🚀 Upload CV'
                  )}
                </button>
              </form>
            </div>
          </div>
      </div>
      )}
    </ProtectedRoute>
  );
}
