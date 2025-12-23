'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, doc as firestoreDoc, updateDoc, onSnapshot, where, getDoc, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';
import { generateEmail } from '@/lib/openai';
import { useSearchParams } from 'next/navigation';

export default function AdminCVs() {
  const { currentUser } = useAuth();
  const searchParams = useSearchParams();
  const jobIdFilter = searchParams.get('jobId');
  const [userData, setUserData] = useState(null);
  const [cvs, setCvs] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCv, setSelectedCv] = useState(null);
  const [emailModal, setEmailModal] = useState({ show: false, type: '', cv: null });
  const [emailContent, setEmailContent] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterJobId, setFilterJobId] = useState(jobIdFilter || 'all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
      fetchJobs();
    }

    let q;
    if (filterJobId && filterJobId !== 'all') {
      q = query(collection(db, 'cvs'), where('jobId', '==', filterJobId), orderBy('createdAt', 'desc'));
    } else {
      q = query(collection(db, 'cvs'), orderBy('createdAt', 'desc'));
    }
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const cvsData = [];
      querySnapshot.forEach((doc) => {
        cvsData.push({ id: doc.id, ...doc.data() });
      });
      setCvs(cvsData);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to CVs:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [filterJobId, currentUser]);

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

  const fetchUserData = async () => {
    try {
      const userDoc = await getDoc(firestoreDoc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const handleSendEmail = async () => {
    if (!emailModal.cv) {
      alert('CV information missing');
      return;
    }

    try {
      setLoading(true);
      
      // Generate email content using OpenAI
      const emailData = await generateEmail(
        emailModal.type,
        emailModal.cv.userName,
        emailModal.cv.userEmail,
        emailModal.cv.jobTitle,
        emailContent
      );

      // Send email via API route
      const emailResponse = await fetch('/api/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: emailModal.cv.userEmail,
          subject: emailData.subject,
          body: emailData.body,
          type: emailModal.type,
        }),
      });

      const emailResult = await emailResponse.json();

      if (!emailResponse.ok) {
        throw new Error(emailResult.error || 'Failed to send email');
      }

      // Update CV status in Firestore
      await updateDoc(firestoreDoc(db, 'cvs', emailModal.cv.id), {
        status: emailModal.type === 'interview' ? 'interview_sent' : 'rejected',
        emailSent: true,
        emailType: emailModal.type,
        emailSubject: emailData.subject,
        emailContent: emailData.body,
        emailSentAt: new Date().toISOString(),
        emailMessageId: emailResult.messageId,
      });

      alert(`✅ Email sent successfully to ${emailModal.cv.userEmail}`);
      setEmailModal({ show: false, type: '', cv: null });
      setEmailContent('');
      setLoading(false);
    } catch (error) {
      console.error('Error sending email:', error);
      setLoading(false);
      alert(`❌ Failed to send email: ${error.message || 'Please try again.'}`);
    }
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

  const getStatusBadge = (status) => {
    const statusConfig = {
      interview_sent: { text: 'Interview Sent', bg: 'bg-green-500', textColor: 'text-white', icon: '✅' },
      rejected: { text: 'Rejected', bg: 'bg-red-500', textColor: 'text-white', icon: '❌' },
      pending: { text: 'Pending', bg: 'bg-yellow-500', textColor: 'text-white', icon: '⏳' },
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-4 py-2 rounded-lg font-semibold text-sm ${config.bg} ${config.textColor} flex items-center gap-2 shadow-md`}>
        <span>{config.icon}</span>
        {config.text}
      </span>
    );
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

  const formatEducation = (education) => {
    if (!education) return 'N/A';
    if (typeof education === 'string') return education;
    if (Array.isArray(education)) {
      return education.map(edu => {
        if (typeof edu === 'string') return edu;
        if (typeof edu === 'object') {
          const parts = [];
          if (edu.degree) parts.push(edu.degree);
          if (edu.institution) parts.push(`from ${edu.institution}`);
          if (edu.year) parts.push(`(${edu.year})`);
          return parts.join(' ');
        }
        return String(edu);
      }).join('; ');
    }
    if (typeof education === 'object') {
      const parts = [];
      if (education.degree) parts.push(education.degree);
      if (education.institution) parts.push(`from ${education.institution}`);
      if (education.year) parts.push(`(${education.year})`);
      if (parts.length === 0) return JSON.stringify(education);
      return parts.join(' ');
    }
    return String(education);
  };

  const filteredCvs = cvs.filter(cv => {
    // For 'all' filter, show all CVs (including those without status or with pending status)
    // For other filters, match the exact status
    const matchesStatus = filterStatus === 'all' 
      ? true 
      : filterStatus === 'pending' 
        ? (!cv.status || cv.status === 'pending')
        : cv.status === filterStatus;
    const matchesSearch = searchQuery === '' || 
      cv.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cv.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cv.jobTitle?.toLowerCase().includes(searchQuery.toLowerCase());
    // Job filter is already applied in the query, so we don't need to filter here
    return matchesStatus && matchesSearch;
  });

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
              <span className="text-5xl">📄</span>
              <div>
                <h1 className="text-4xl font-bold text-gray-800">All CVs</h1>
                <p className="text-gray-600 text-lg">Review and manage all submitted applications</p>
              </div>
            </div>
          </div>

          {/* Header Stats */}
          <div className="mb-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">📄</div>
                <div className="text-4xl font-black text-gray-800 mb-1">{cvs.length}</div>
                <div className="text-sm font-semibold text-gray-600">Total CVs</div>
              </div>
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">⏳</div>
                <div className="text-4xl font-black text-yellow-500 mb-1">{cvs.filter(c => !c.status || c.status === 'pending').length}</div>
                <div className="text-sm font-semibold text-gray-600">Pending</div>
              </div>
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">✅</div>
                <div className="text-4xl font-black text-green-500 mb-1">{cvs.filter(c => c.status === 'interview_sent').length}</div>
                <div className="text-sm font-semibold text-gray-600">Interviews</div>
              </div>
              <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="text-4xl mb-2">❌</div>
                <div className="text-4xl font-black text-red-500 mb-1">{cvs.filter(c => c.status === 'rejected').length}</div>
                <div className="text-sm font-semibold text-gray-600">Rejected</div>
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="mb-8 bg-white rounded-xl shadow-md p-6 border border-gray-100">
            <div className="flex flex-col gap-4">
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
                <div className="md:w-64">
                  <select
                    value={filterJobId}
                    onChange={(e) => setFilterJobId(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all bg-white font-semibold text-gray-700"
                  >
                    <option value="all">💼 All Jobs</option>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {['all', 'pending', 'interview_sent', 'rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-4 py-2 font-semibold rounded-lg transition-all duration-200 ${
                      filterStatus === status
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status === 'all' ? 'All' : status === 'pending' ? 'Pending' : status === 'interview_sent' ? 'Interviews' : 'Rejected'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CVs List */}
          {filteredCvs.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-16 text-center border border-gray-100">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-xl">
                <span className="text-6xl">📭</span>
              </div>
              <p className="text-3xl font-bold text-gray-800 mb-2">No CVs Found</p>
              <p className="text-lg text-gray-600">
                {searchQuery || filterStatus !== 'all' ? 'Try adjusting your filters' : 'No CVs received yet.'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredCvs.map((cv, index) => (
                <div
                  key={cv.id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-2xl border border-gray-100 overflow-hidden transform hover:-translate-y-1 transition-all duration-300"
                  style={{animationDelay: `${index * 0.05}s`}}
                >
                  {/* CV Header */}
                  <div className="bg-gradient-to-r from-yellow-400 via-orange-400 to-orange-500 p-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-4 mb-3">
                          <h3 className="text-2xl font-bold text-white drop-shadow-md">{cv.userName || 'Unknown User'}</h3>
                          <div className={`px-4 py-2 rounded-lg font-bold text-sm bg-white/20 backdrop-blur-sm text-white shadow-md`}>
                            Score: {cv.score || 0}/100
                          </div>
                          {(cv.status && cv.status !== 'pending') && getStatusBadge(cv.status)}
                        </div>
                        <div className="flex flex-wrap gap-4 text-white/90 text-sm font-medium">
                          <span className="flex items-center gap-2">
                            <span>✉️</span> {cv.userEmail}
                          </span>
                          <span className="flex items-center gap-2">
                            <span>💼</span> {cv.jobTitle || 'N/A'}
                          </span>
                          <span className="flex items-center gap-2">
                            <span>📅</span> {cv.createdAt ? new Date(cv.createdAt).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-3">
                        <button
                          onClick={() => {
                            setEmailModal({ show: true, type: 'interview', cv });
                            setEmailContent('');
                          }}
                          disabled={cv.status === 'interview_sent' || cv.status === 'rejected'}
                          className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          <span>✅</span> Send Interview
                        </button>
                        <button
                          onClick={() => {
                            setEmailModal({ show: true, type: 'rejection', cv });
                            setEmailContent('');
                          }}
                          disabled={cv.status === 'rejected' || cv.status === 'interview_sent'}
                          className="px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          <span>❌</span> Send Rejection
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* CV Content */}
                  <div className="p-6">
                    <div className="grid md:grid-cols-2 gap-6 mb-6">
                      {/* Extracted Details */}
                      {cv.extractedDetails && (
                        <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                          <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <span>📋</span> Extracted Details
                          </h4>
                          <div className="space-y-4 text-sm">
                            <div>
                              <p className="font-semibold text-gray-700 mb-1">💼 Experience:</p>
                              <p className="text-gray-600">{formatExperience(cv.extractedDetails.experience)}</p>
                            </div>
                            <div>
                              <p className="font-semibold text-gray-700 mb-1">🎓 Education:</p>
                              <p className="text-gray-600">{formatEducation(cv.extractedDetails.education)}</p>
                            </div>
                            <div>
                              <p className="font-semibold text-gray-700 mb-1">🛠️ Skills:</p>
                              <div className="flex flex-wrap gap-2">
                                {Array.isArray(cv.extractedDetails.skills) && cv.extractedDetails.skills.length > 0 ? (
                                  cv.extractedDetails.skills.map((skill, idx) => (
                                    <span key={idx} className="px-3 py-1 bg-gradient-to-r from-yellow-400 to-orange-400 text-white rounded-lg font-medium text-xs shadow-sm">
                                      {skill}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-gray-500">N/A</span>
                                )}
                              </div>
                            </div>
                            {cv.extractedDetails.summary && (
                              <div>
                                <p className="font-semibold text-gray-700 mb-1">📝 Summary:</p>
                                <p className="text-gray-600">
                                  {typeof cv.extractedDetails.summary === 'string' ? cv.extractedDetails.summary : JSON.stringify(cv.extractedDetails.summary)}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Additional Info */}
                      <div className="space-y-4">
                        {cv.scoreReasoning && (
                          <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-200">
                            <h4 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                              <span>💡</span> AI Analysis
                            </h4>
                            <p className="text-gray-600 text-sm">{cv.scoreReasoning}</p>
                          </div>
                        )}

                        {cv.feedback && (
                          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-xl border border-blue-200">
                            <h4 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                              <span>💬</span> User Feedback
                            </h4>
                            <p className="text-gray-600 text-sm">{cv.feedback}</p>
                          </div>
                        )}

                        {cv.cvUrl && (
                          <div>
                            <a
                              href={cv.cvUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-200 transform hover:-translate-y-0.5"
                            >
                              <span>📄</span> View CV File
                            </a>
                          </div>
                        )}

                        {cv.fileName && (
                          <div className="text-sm text-gray-600 font-medium">
                            <span>📎 File:</span> {cv.fileName}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Email Modal */}
        {emailModal.show && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl p-8 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-fadeIn">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                  <span>{emailModal.type === 'interview' ? '✅' : '❌'}</span>
                  Send {emailModal.type === 'interview' ? 'Interview' : 'Rejection'} Email
                </h2>
                <button
                  onClick={() => {
                    setEmailModal({ show: false, type: '', cv: null });
                    setEmailContent('');
                  }}
                  className="w-10 h-10 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all text-2xl flex items-center justify-center"
                >
                  ×
                </button>
              </div>
              
              <div className="mb-6 p-5 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-xl border border-yellow-200">
                <p className="text-base font-semibold text-gray-800 mb-2">
                  <span>✉️ To:</span> {emailModal.cv?.userEmail}
                </p>
                <p className="text-base font-semibold text-gray-800">
                  <span>💼 Job:</span> {emailModal.cv?.jobTitle}
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-bold text-gray-700 mb-3">
                  📝 Additional Notes (Optional)
                </label>
                <textarea
                  value={emailContent}
                  onChange={(e) => setEmailContent(e.target.value)}
                  rows="6"
                  placeholder="Add any specific notes or requirements for the email. The AI will generate a professional email based on this."
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all resize-none"
                />
                <p className="text-sm text-gray-600 mt-2">
                  💡 Leave empty for a standard professional email, or add custom notes for personalized content.
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={handleSendEmail}
                  disabled={loading}
                  className="flex-1 px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-xl hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? '⏳ Sending...' : '📧 Send Email'}
                </button>
                <button
                  onClick={() => {
                    setEmailModal({ show: false, type: '', cv: null });
                    setEmailContent('');
                  }}
                  className="flex-1 px-8 py-4 bg-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-300 transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
