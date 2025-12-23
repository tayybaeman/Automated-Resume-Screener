'use client';

import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, getDocs, getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';

export default function UserCvsPage() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [cvs, setCvs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      fetchUserData();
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
      setCvs(cvsData);
    } catch (error) {
      console.error('Error fetching CVs:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="user" userData={userData} />

        <main className="flex-1 lg:ml-64 p-8">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-800">My CVs</h1>
            <p className="text-gray-600 mt-1">View all your submitted CVs</p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            </div>
          ) : cvs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-12 text-center">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">No CVs yet</h3>
              <p className="text-gray-600">Start by uploading your first CV from the dashboard</p>
            </div>
          ) : (
            <div className="grid gap-6">
              {cvs.map((cv) => (
                <div key={cv.id} className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-800 mb-2">{cv.jobTitle}</h3>
                      <p className="text-gray-600 mb-2">📄 {cv.fileName}</p>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500">
                          Applied: {new Date(cv.createdAt).toLocaleDateString()}
                        </span>
                        <span className={`text-sm px-3 py-1 rounded-full ${
                          cv.status === 'approved' ? 'bg-green-100 text-green-700' :
                          cv.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {cv.status || 'pending'}
                        </span>
                      </div>
                    </div>
                    <a
                      href={cv.cvUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      View CV
                    </a>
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

