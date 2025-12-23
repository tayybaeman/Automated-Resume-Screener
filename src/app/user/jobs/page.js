'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, doc, getDoc, addDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import { extractCvDetails, calculateCvScore } from '@/lib/openai';

export default function UserJobsPage() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [cvFile, setCvFile] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [uploading, setUploading] = useState(false);
  const [userCvs, setUserCvs] = useState([]);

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
    } finally {
      setLoading(false);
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

  const handleJobClick = (job) => {
    // Check if user has already applied to this job
    if (hasAppliedToJob(job.id)) {
      alert('⚠️ You have already applied to this job. You can only apply once per job.');
      return;
    }
    setSelectedJob(job);
    setShowUploadModal(true);
  };

  const handleCvUpload = async (e) => {
    e.preventDefault();
    if (!cvFile || !selectedJob) {
      alert('Please select a CV file');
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
    if (hasAppliedToJob(selectedJob.id)) {
      alert('⚠️ You have already applied to this job. You can only apply once per job.');
      setShowUploadModal(false);
      setSelectedJob(null);
      setCvFile(null);
      setFeedback('');
      return;
    }

    try {
      setUploading(true);
      
      const extractedDetails = await extractCvDetails(cvFile, cvFile.name);
      
      const fileRef = ref(storage, `cvs/${Date.now()}_${cvFile.name}`);
      await uploadBytes(fileRef, cvFile);
      const cvUrl = await getDownloadURL(fileRef);

      const scoreResult = await calculateCvScore(extractedDetails, selectedJob?.requirements || []);

      await addDoc(collection(db, 'cvs'), {
        userId: currentUser.uid,
        userName: userData?.name || currentUser.email,
        userEmail: currentUser.email,
        jobId: selectedJob.id,
        jobTitle: selectedJob.title,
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
      setFeedback('');
      setShowUploadModal(false);
      setSelectedJob(null);
      setUploading(false);
      fetchUserCvs();
      alert('✅ CV uploaded successfully! Your CV has been analyzed and scored.');
    } catch (error) {
      console.error('Error uploading CV:', error);
      setUploading(false);
      alert('❌ Failed to upload CV. Please try again.');
    }
  };

  const hasAppliedToJob = (jobId) => {
    return userCvs.some(cv => cv.jobId === jobId);
  };

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="user" userData={userData} />

        <main className="flex-1 lg:ml-64 p-8">
          {/* Header Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-4xl font-bold text-gray-800 flex items-center gap-3">
                  <span className="text-5xl">💼</span>
                  Browse Jobs
                </h1>
                <p className="text-gray-600 mt-2 text-lg">Find your dream position and apply now</p>
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="bg-white rounded-xl shadow-md px-6 py-4 border border-gray-100">
                  <p className="text-sm text-gray-600 font-semibold">Available Jobs</p>
                  <p className="text-3xl font-bold text-orange-500">{jobs.length}</p>
                </div>
                <div className="bg-white rounded-xl shadow-md px-6 py-4 border border-gray-100">
                  <p className="text-sm text-gray-600 font-semibold">Your Applications</p>
                  <p className="text-3xl font-bold text-green-500">{userCvs.length}</p>
                </div>
              </div>
            </div>
            
            {/* Mobile Stats */}
            <div className="md:hidden grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white rounded-xl shadow-md px-4 py-3 border border-gray-100">
                <p className="text-xs text-gray-600 font-semibold">Available Jobs</p>
                <p className="text-2xl font-bold text-orange-500">{jobs.length}</p>
              </div>
              <div className="bg-white rounded-xl shadow-md px-4 py-3 border border-gray-100">
                <p className="text-xs text-gray-600 font-semibold">Your Applications</p>
                <p className="text-2xl font-bold text-green-500">{userCvs.length}</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="w-20 h-20 border-4 border-orange-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '0.8s'}}></div>
              </div>
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-gradient-to-br forom-gray-50 to-gray-100 rounded-3xl shadow-lg p-16 text-center border-2 border-dashed border-gray-300">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-xl">
                <span className="text-6xl">💼</span>
              </div>
              <h3 className="text-3xl font-bold text-gray-800 mb-3">No Jobs Available</h3>
              <p className="text-gray-600 text-lg mb-6 max-w-md mx-auto">
                We're working on bringing you the best opportunities. Check back soon for exciting new positions!
              </p>
              <div className="flex items-center justify-center gap-3 text-sm text-gray-500">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                <span>New jobs are posted regularly</span>
              </div>
            </div>
          ) : (
            <div className="grid gap-6">
              {jobs.map((job, index) => {
                const applied = hasAppliedToJob(job.id);
                return (
                  <div
                    key={job.id}
                    className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 transform hover:-translate-y-1"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    {/* Job Header */}
                    <div className="bg-gradient-to-r from-yellow-400 via-orange-400 to-orange-500 p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-lg">
                              <span className="text-3xl">💼</span>
                            </div>
                            <div>
                              <h3 className="text-2xl font-bold text-white drop-shadow-md">{job.title}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                {job.location && (
                                  <span className="text-sm text-white/90 flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full">
                                    <span>📍</span> {job.location}
                                  </span>
                                )}
                                <span className="text-sm text-white/90 bg-white/20 px-2 py-0.5 rounded-full">
                                  {job.type}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {applied && (
                          <div className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-full shadow-lg">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="font-semibold text-sm">Applied</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Job Body */}
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-4 text-sm text-gray-500">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                        Posted {new Date(job.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </div>
                      
                      <p className="text-gray-700 mb-6 leading-relaxed text-base">{job.description}</p>
                      
                      {job.requirements && job.requirements.length > 0 && (
                        <div className="mt-6">
                          <div className="flex items-center gap-2 mb-3">
                            <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                              <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm9.707 5.707a1 1 0 00-1.414-1.414L9 12.586l-1.293-1.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <h4 className="text-lg font-bold text-gray-800">Key Requirements</h4>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {job.requirements.slice(0, 6).map((req, idx) => (
                              <div key={idx} className="flex items-start gap-2 bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-lg border border-green-100">
                                <svg className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <span className="text-sm text-gray-700 font-medium">{req}</span>
                              </div>
                            ))}
                          </div>
                          {job.requirements.length > 6 && (
                            <p className="text-sm text-gray-500 mt-3 font-semibold flex items-center gap-1">
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                              </svg>
                              {job.requirements.length - 6} more requirements
                            </p>
                          )}
                        </div>
                      )}

                      {/* Action Button */}
                      <div className="mt-8 pt-6 border-t border-gray-100">
                        {applied ? (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-green-600">
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                              <span className="font-semibold">Application submitted</span>
                            </div>
                            <button
                              className="px-6 py-3 bg-gray-100 text-gray-500 font-semibold rounded-xl cursor-not-allowed"
                              disabled
                            >
                              Already Applied
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleJobClick(job)}
                            className="w-full px-8 py-4 bg-gradient-to-r from-yellow-500 via-orange-500 to-orange-600 text-white font-bold rounded-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] flex items-center justify-center gap-3 group"
                          >
                            <span className="text-lg">Apply for this Position</span>
                            <svg className="w-6 h-6 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* CV Upload Modal */}
      {showUploadModal && selectedJob && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto transform animate-slideUp">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-yellow-400 via-orange-400 to-orange-500 p-8 rounded-t-3xl">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                    <span className="text-3xl">💼</span>
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-white drop-shadow-md mb-2">{selectedJob.title}</h2>
                    <p className="text-white/90 text-sm flex items-center gap-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                      </svg>
                      Upload your CV to complete your application
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setSelectedJob(null);
                    setCvFile(null);
                    setFeedback('');
                  }}
                  className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-8">
              <form onSubmit={handleCvUpload} className="space-y-6">
                {/* File Upload */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                    <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
                    </svg>
                    Upload Your CV *
                  </label>
                  <div className="relative">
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
                      className="w-full px-4 py-4 border-2 border-dashed border-gray-300 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100 cursor-pointer"
                    />
                    {cvFile && (
                      <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                        <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm text-green-700 font-medium">
                          {cvFile.name}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-gray-500">Accepted formats: PDF, DOC, DOCX, JPG, PNG (Max 5MB)</p>
                </div>

                {/* Cover Letter */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                    <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                    </svg>
                    What makes you the perfect fit for this position?
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows="5"
                    className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all resize-none"
                    placeholder="Tell us why you're the perfect fit for this position. Highlight your relevant experience and what excites you about this opportunity..."
                  />
                  <p className="mt-2 text-xs text-gray-500">This will be included with your application</p>
                </div>

                {/* Submit Button */}
                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUploadModal(false);
                      setSelectedJob(null);
                      setCvFile(null);
                      setFeedback('');
                    }}
                    className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex-1 px-6 py-4 bg-gradient-to-r from-yellow-500 via-orange-500 to-orange-600 text-white font-bold rounded-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Analyzing CV...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        <span>Submit Application</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Info Box */}
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="flex gap-3">
                  <svg className="w-6 h-6 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-blue-900 mb-1">Your CV will be automatically analyzed</p>
                    <p className="text-xs text-blue-700">Our AI system will review your CV and provide a compatibility score based on the job requirements.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}

