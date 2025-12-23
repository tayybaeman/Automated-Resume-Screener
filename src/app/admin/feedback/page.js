'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminFeedback() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
    }
    
    // Set up real-time listener
    const q = query(collection(db, 'cvs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const feedbackData = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.feedback && data.feedback.trim()) {
          feedbackData.push({ id: doc.id, ...data });
        }
      });
      setFeedbackList(feedbackData);
      setLoading(false);
    }, (error) => {
      console.error('Error listening to feedback:', error);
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

  return (
    <ProtectedRoute requireAdmin={true}>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="admin" userData={userData} />

        <main className="flex-1 lg:ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-5xl">📩</span>
              <h1 className="text-4xl font-bold text-gray-800">User Feedback</h1>
            </div>
            <p className="text-gray-600 text-lg">Review feedback submitted with CV applications</p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="w-20 h-20 border-4 border-orange-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '0.8s'}}></div>
              </div>
            </div>
          ) : feedbackList.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg p-16 text-center border border-gray-100">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-xl">
                <span className="text-6xl">📬</span>
              </div>
              <h3 className="text-3xl font-bold text-gray-800 mb-3">No Feedback Yet</h3>
              <p className="text-gray-600 text-lg">Feedback from applicants will appear here when submitted</p>
            </div>
          ) : (
            <div className="space-y-6">
              {feedbackList.map((item, index) => (
                <div 
                  key={item.id} 
                  className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 transform hover:-translate-y-1"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-yellow-400 via-orange-400 to-orange-500 p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                          <span className="text-3xl">👤</span>
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold text-white drop-shadow-md">{item.userName}</h3>
                          <p className="text-sm text-white/90 mt-1">{item.userEmail}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm text-white/90 bg-white/20 px-3 py-1 rounded-full">
                              Applied for: <strong>{item.jobTitle}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="px-4 py-2 bg-white/20 rounded-lg backdrop-blur-sm">
                          <p className="text-xs text-white/90 font-semibold">Submitted</p>
                          <p className="text-sm text-white font-bold">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    {item.score && (
                      <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                            {item.score}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-700">CV Score</p>
                            <p className="text-xs text-gray-600">AI-generated compatibility score</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-6 rounded-xl border border-blue-200">
                      <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                        </svg>
                        <h4 className="font-bold text-gray-800 text-lg">Applicant's Feedback</h4>
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{item.feedback}</p>
                    </div>

                    {item.scoreReasoning && (
                      <div className="mt-4 p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                        <div className="flex items-center gap-2 mb-2">
                          <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                          </svg>
                          <h4 className="font-bold text-gray-800">AI Analysis</h4>
                        </div>
                        <p className="text-sm text-gray-700">{item.scoreReasoning}</p>
                      </div>
                    )}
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
