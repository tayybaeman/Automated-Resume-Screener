import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
    apiKey: "AIzaSyDyL_aadGzyozNjU6QKoRgHjJ_jxlwWJxU",
    authDomain: "maple-educators-app.firebaseapp.com",
    projectId: "maple-educators-app",
    storageBucket: "maple-educators-app.firebasestorage.app",
    messagingSenderId: "782200920015",
    appId: "1:782200920015:web:7c87d1cb8868e7e02024ba",
    measurementId: "G-E4TB3CLH62"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;

