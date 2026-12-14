/**
 * Firebase Client Configuration
 * Frontend Firebase SDK initialization
 * Use this in your HTML files with type="module"
 */

// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-database.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-storage.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-analytics.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAZ1Vu3CcfmGd6X1997kDNU9ZAU9S1iHG4",
  authDomain: "urben-tiffen-hub.firebaseapp.com",
  databaseURL: "https://urben-tiffen-hub-default-rtdb.firebaseio.com",
  projectId: "urben-tiffen-hub",
  storageBucket: "urben-tiffen-hub.firebasestorage.app",
  messagingSenderId: "384726570092",
  appId: "1:384726570092:web:a3df9ff04514d1e0847449",
  measurementId: "G-HY312HNGCX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const realtimeDb = getDatabase(app);
export const storage = getStorage(app);
export const analytics = getAnalytics(app);

// Set persistence to LOCAL (keeps user logged in)
setPersistence(auth, browserLocalPersistence)
  .catch((error) => {
    console.error('❌ Error setting persistence:', error.message);
  });

console.log('✅ Firebase initialized successfully');
