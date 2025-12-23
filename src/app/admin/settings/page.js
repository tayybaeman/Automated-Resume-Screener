'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import ProtectedRoute from '@/components/ProtectedRoute';
import Sidebar from '@/components/Sidebar';
import { useAuth } from '@/contexts/AuthContext';

export default function AdminSettings() {
  const { currentUser } = useAuth();
  const router = useRouter();
  const [adminData, setAdminData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    profilePicture: null,
  });
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    fetchAdminData();
  }, [currentUser]);

  const fetchAdminData = async () => {
    try {
      const adminDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (adminDoc.exists()) {
        const data = adminDoc.data();
        setAdminData(data);
        setFormData({
          name: data.name || 'Admin',
          email: data.email || currentUser?.email || '',
          phone: data.phone || '',
          profilePicture: null,
        });
      } else {
        setFormData({
          name: 'Admin',
          email: currentUser?.email || '',
          phone: '',
          profilePicture: null,
        });
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let profilePictureUrl = adminData?.profilePicture || '';

      if (formData.profilePicture) {
        const fileRef = ref(storage, `admin-profile/${currentUser.uid}`);
        await uploadBytes(fileRef, formData.profilePicture);
        profilePictureUrl = await getDownloadURL(fileRef);
      }

      const adminDataToSave = {
        name: formData.name,
        email: formData.email || currentUser?.email,
        phone: formData.phone,
        profilePicture: profilePictureUrl,
        role: 'admin',
        updatedAt: new Date().toISOString(),
      };

      await updateDoc(doc(db, 'users', currentUser.uid), adminDataToSave);
      
      setAdminData(adminDataToSave);
      setPreviewImage(null);
      setFormData({ ...formData, profilePicture: null });
      alert('✅ Settings updated successfully!');
    } catch (error) {
      if (error.code === 'not-found' || error.message?.includes('not found')) {
        try {
          const profilePictureUrl = formData.profilePicture ? await uploadAndGetUrl() : '';
          const adminDataToSave = {
            name: formData.name,
            email: formData.email || currentUser?.email,
            phone: formData.phone,
            profilePicture: profilePictureUrl,
            role: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'users', currentUser.uid), adminDataToSave);
          setAdminData(adminDataToSave);
          setPreviewImage(null);
          setFormData({ ...formData, profilePicture: null });
          alert('✅ Settings saved successfully!');
        } catch (createError) {
          console.error('Error creating admin data:', createError);
          alert('❌ Failed to save settings');
        }
      } else {
        console.error('Error updating settings:', error);
        alert('❌ Failed to update settings');
      }
    } finally {
      setSaving(false);
    }
  };

  const uploadAndGetUrl = async () => {
    if (!formData.profilePicture) return '';
    const fileRef = ref(storage, `admin-profile/${currentUser.uid}`);
    await uploadBytes(fileRef, formData.profilePicture);
    return await getDownloadURL(fileRef);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, profilePicture: file });
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Calculate profile completion percentage
  const calculateProfileCompletion = () => {
    if (!adminData) return 0;
    
    let completedFields = 0;
    const totalFields = 3; // name, phone, profilePicture
    
    if (adminData.name && adminData.name.trim() !== '') {
      completedFields++;
    }
    if (adminData.phone && adminData.phone.trim() !== '') {
      completedFields++;
    }
    if (adminData.profilePicture && adminData.profilePicture.trim() !== '') {
      completedFields++;
    }
    
    return Math.round((completedFields / totalFields) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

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
        <Sidebar userRole="admin" userData={adminData} />

        <main className="flex-1 lg:ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="text-5xl">⚙️</span>
                <h1 className="text-4xl font-bold text-gray-800">Settings</h1>
              </div>
              <button
                onClick={() => router.push('/admin/dashboard')}
                className="w-10 h-10 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors duration-200 shadow-lg hover:shadow-xl"
                title="Close Settings"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-gray-600 text-lg">Manage your admin profile and preferences</p>
          </div>

          {/* Profile Completion Card */}
          <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 mb-6">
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
                    stroke="url(#adminGradient)"
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={440}
                    strokeDashoffset={440 - (440 * profileCompletion) / 100}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="adminGradient" x1="0%" y1="0%" x2="100%" y2="0%">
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
          </div>

          {/* Profile Card */}
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100 mb-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Profile Picture Section */}
              <div className="flex flex-col md:flex-row gap-8 items-start">
                <div className="flex-shrink-0">
                  <div className="text-center">
                    <div className="relative inline-block">
                      <div className="w-40 h-40 rounded-2xl border-4 border-gray-200 overflow-hidden bg-gray-50 shadow-lg">
                        {previewImage || adminData?.profilePicture ? (
                          <img
                            src={previewImage || adminData?.profilePicture}
                            alt="Profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-yellow-400 to-orange-500">
                            <span className="text-6xl">👤</span>
                          </div>
                        )}
                      </div>
                      <label className="absolute bottom-2 right-2 w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 transition-transform shadow-lg">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                        <span className="text-xl">📷</span>
                      </label>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-gray-600">Click camera to change photo</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="flex-1 space-y-6">
                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                      <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      placeholder="Enter your name"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all font-semibold"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                      <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                      </svg>
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      placeholder="admin@example.com"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all font-semibold"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
                      <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                      </svg>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="Enter your phone number"
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-100 transition-all font-semibold"
                    />
                  </div>

                  <div className="pt-4">
                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold rounded-xl hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                    >
                      {saving ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          <span>Save Settings</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Info Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-8 rounded-2xl shadow-lg text-white">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                  <span className="text-3xl">🔐</span>
                </div>
                <h3 className="text-2xl font-bold">Security</h3>
              </div>
              <p className="text-white/90 leading-relaxed">
                Your admin account is protected with Firebase Authentication. To change your password, use the Firebase console or authentication settings.
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-700 p-8 rounded-2xl shadow-lg text-white">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                  <span className="text-3xl">👑</span>
                </div>
                <h3 className="text-2xl font-bold">Administrator Role</h3>
              </div>
              <p className="text-white/90 leading-relaxed">
                You have full administrator access to manage jobs, review CVs, handle feedback, and control all system features.
              </p>
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
