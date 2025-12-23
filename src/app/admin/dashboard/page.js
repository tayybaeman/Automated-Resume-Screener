'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, addDoc, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import StatCard from '@/components/StatCard';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from 'recharts';

export default function AdminDashboard() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [cvs, setCvs] = useState([]);
  const [users, setUsers] = useState([]);
  const [showJobForm, setShowJobForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    location: '',
    type: 'Full-time',
    requirements: '',
  });

  useEffect(() => {
    fetchAdminData();
    
    // Set up real-time listeners
    const jobsQuery = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    const unsubscribeJobs = onSnapshot(jobsQuery, (snapshot) => {
      const jobsData = [];
      snapshot.forEach((doc) => {
        jobsData.push({ id: doc.id, ...doc.data() });
      });
      setJobs(jobsData);
    }, (error) => {
      console.error('Error listening to jobs:', error);
    });

    const cvsQuery = query(collection(db, 'cvs'), orderBy('createdAt', 'desc'));
    const unsubscribeCvs = onSnapshot(cvsQuery, (snapshot) => {
      const cvsData = [];
      snapshot.forEach((doc) => {
        cvsData.push({ id: doc.id, ...doc.data() });
      });
      setCvs(cvsData);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to CVs:', error);
      setLoading(false);
    });

    return () => {
      unsubscribeJobs();
      unsubscribeCvs();
    };
  }, []);

  const fetchAdminData = async () => {
    try {
      // Fetch all users
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const usersData = [];
      usersSnapshot.forEach((doc) => {
        usersData.push({ id: doc.id, ...doc.data() });
      });
      setUsers(usersData);

      // Get current user data
      const currentUserData = usersData.find(u => u.id === currentUser?.uid);
      if (currentUserData) {
        setUserData(currentUserData);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    }
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'jobs'), {
        ...jobForm,
        requirements: jobForm.requirements.split('\n').filter(r => r.trim()),
        createdAt: new Date().toISOString(),
      });
      setJobForm({ title: '', description: '', location: '', type: 'Full-time', requirements: '' });
      setShowJobForm(false);
      alert('✅ Job posted successfully!');
    } catch (error) {
      console.error('Error adding job:', error);
      alert('❌ Failed to add job');
    }
  };

  const getCvsForJob = (jobId) => {
    return cvs.filter(cv => cv.jobId === jobId).length;
  };

  const totalJobs = jobs.length;
  const totalCvs = cvs.length;
  const totalUsers = users.filter(u => u.role !== 'admin').length;
  const avgScore = cvs.length > 0 
    ? Math.round(cvs.reduce((sum, cv) => sum + (cv.score || 0), 0) / cvs.length)
    : 0;

  // Prepare chart data
  const jobCvData = jobs.slice(0, 6).map(job => ({
    name: job.title.length > 15 ? job.title.substring(0, 15) + '...' : job.title,
    cvCount: getCvsForJob(job.id),
  }));

  const statusData = [
    { name: 'Pending', value: cvs.filter(cv => cv.status === 'pending' || !cv.status).length },
    { name: 'Interview', value: cvs.filter(cv => cv.status === 'interview_sent').length },
    { name: 'Rejected', value: cvs.filter(cv => cv.status === 'rejected').length },
  ];

  const scoreRanges = [
    { range: '0-40', count: cvs.filter(cv => cv.score >= 0 && cv.score < 40).length },
    { range: '40-60', count: cvs.filter(cv => cv.score >= 40 && cv.score < 60).length },
    { range: '60-80', count: cvs.filter(cv => cv.score >= 60 && cv.score < 80).length },
    { range: '80-100', count: cvs.filter(cv => cv.score >= 80 && cv.score <= 100).length },
  ];

  // Calculate real monthly trend from CVs
  const getMonthlyTrend = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const last6Months = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const monthName = months[monthIndex];
      
      // Filter CVs for this month
      const monthCvs = cvs.filter(cv => {
        const cvDate = new Date(cv.createdAt);
        return cvDate.getMonth() === monthIndex && cvDate.getFullYear() === new Date().getFullYear();
      });
      
      const monthInterviews = monthCvs.filter(cv => cv.status === 'interview_sent').length;
      
      last6Months.push({
        month: monthName,
        applications: monthCvs.length,
        interviews: monthInterviews,
      });
    }
    
    return last6Months;
  };

  const monthlyTrend = getMonthlyTrend();

  const COLORS = ['#FFA500', '#1e3a5f', '#EF4444', '#10B981'];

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

        {/* Main Content */}
        <main className="flex-1 lg:ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Dashboard Admin</h1>
                <p className="text-gray-600 mt-1">Manage your CV screening system</p>
              </div>
              <div className="flex items-center gap-4">
                <Link
                  href="/admin/cvs"
                  className="px-6 py-2.5 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  View All CVs
                </Link>
                <button className="lg:hidden p-2 rounded-lg bg-white shadow-md">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon="💰"
              title="Avg Score"
              value={avgScore}
              color="yellow"
            />
            <StatCard
              icon="📤"
              title="Total CVs"
              value={totalCvs}
              color="blue"
            />
            <StatCard
              icon="👍"
              title="Total Jobs"
              value={totalJobs}
              color="green"
            />
            <StatCard
              icon="⭐"
              title="Total Users"
              value={totalUsers}
              color="purple"
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Results Chart - CVs per Job */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">CVs per Job</h3>
                  <p className="text-sm text-gray-600">Application distribution</p>
                </div>
                <div className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  <span>2019</span>
                </div>
              </div>
              {jobCvData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={jobCvData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '11px' }} angle={-45} textAnchor="end" height={100} />
                    <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="cvCount" fill="#f59e0b" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400">
                  <p>No data available</p>
                </div>
              )}
            </div>

            {/* Monthly Trend */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Monthly Trend</h3>
                  <p className="text-sm text-gray-600">Applications over time</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="colorApps" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                    </linearGradient>
                    <linearGradient id="colorInterviews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1e3a5f" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#1e3a5f" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="applications" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorApps)" />
                  <Area type="monotone" dataKey="interviews" stroke="#1e3a5f" strokeWidth={2} fillOpacity={1} fill="url(#colorInterviews)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Overview and Calendar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Status Distribution Pie Chart */}
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Status Overview</h3>
              {statusData.some(s => s.value > 0) ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      fill="#8884d8"
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-48 flex items-center justify-center text-gray-400">
                  <p>No data available</p>
                </div>
              )}
              <div className="mt-4 space-y-2">
                {statusData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }}></div>
                      <span className="text-sm text-gray-600">{item.name}</span>
                    </div>
                    <span className="text-sm font-semibold text-gray-800">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-6">Score Distribution</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={scoreRanges}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="range" stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {scoreRanges.map((entry, index) => {
                      let fillColor = '#EF4444'; // red
                      if (entry.range === '40-60') fillColor = '#F59E0B'; // yellow
                      if (entry.range === '60-80') fillColor = '#3B82F6'; // blue
                      if (entry.range === '80-100') fillColor = '#10B981'; // green
                      return <Cell key={`cell-${index}`} fill={fillColor} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <button
              onClick={() => setShowJobForm(true)}
              className="p-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl text-white text-left hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">💼</div>
              <h4 className="text-xl font-bold mb-2">Post New Job</h4>
              <p className="text-sm opacity-90">Create and publish job listings</p>
            </button>
            <Link
              href="/admin/cvs"
              className="p-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl text-white text-left hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📄</div>
              <h4 className="text-xl font-bold mb-2">Review CVs</h4>
              <p className="text-sm opacity-90">Manage and review applications</p>
            </Link>
            <Link
              href="/admin/settings"
              className="p-8 bg-gradient-to-br from-green-500 to-green-700 rounded-2xl text-white text-left hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group"
            >
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">⚙️</div>
              <h4 className="text-xl font-bold mb-2">Settings</h4>
              <p className="text-sm opacity-90">Configure system preferences</p>
            </Link>
          </div>

          {/* Recent Job Listings */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Recent Job Listings</h3>
              <button
                onClick={() => setShowJobForm(true)}
                className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-200 text-sm"
              >
                Post New Job
              </button>
            </div>
            {jobs.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📭</div>
                <p className="text-gray-600">No jobs posted yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {jobs.slice(0, 5).map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-lg flex items-center justify-center text-white text-xl font-bold">
                        {getCvsForJob(job.id)}
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-800">{job.title}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-semibold">
                            {job.type}
                          </span>
                          {job.location && (
                            <span className="text-xs text-gray-600">📍 {job.location}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Job Form Modal */}
      {showJobForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Post New Job</h2>
                <button
                  onClick={() => setShowJobForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <form onSubmit={handleJobSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Job Title *</label>
                    <input
                      type="text"
                      value={jobForm.title}
                      onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                      required
                      placeholder="e.g. Senior React Developer"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Location</label>
                    <input
                      type="text"
                      value={jobForm.location}
                      onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                      placeholder="e.g. New York, Remote"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Job Type</label>
                    <select
                      value={jobForm.type}
                      onChange={(e) => setJobForm({ ...jobForm, type: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    >
                      <option>Full-time</option>
                      <option>Part-time</option>
                      <option>Contract</option>
                      <option>Remote</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Description *</label>
                    <textarea
                      value={jobForm.description}
                      onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                      required
                      rows="5"
                      placeholder="Describe the role, responsibilities, and what makes this position exciting..."
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Requirements (one per line)</label>
                    <textarea
                      value={jobForm.requirements}
                      onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                      rows="5"
                      placeholder="Minimum 2 years experience&#10;Proficiency in JavaScript & React&#10;Bachelor's degree in Computer Science&#10;Strong communication skills"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 transition-all"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full px-6 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-lg hover:shadow-lg transition-all duration-200"
                >
                  🚀 Post Job
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
