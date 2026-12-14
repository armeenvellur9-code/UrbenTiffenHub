/**
 * Firebase Configuration
 * Admin SDK setup for backend services
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
// Download your service account key from Firebase Console
// Project Settings > Service Accounts > Generate New Private Key
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH 
    || path.join(__dirname, 'firebase-service-account-key.json');

let firebaseAdmin;

try {
    const serviceAccount = require(serviceAccountPath);
    
    firebaseAdmin = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: "https://urben-tiffen-hub-default-rtdb.firebaseio.com",
        storageBucket: "urben-tiffen-hub.firebasestorage.app"
    });
    
    console.log('✅ Firebase Admin SDK initialized');
} catch (error) {
    console.error('❌ Firebase initialization error:', error.message);
    console.error('⚠️  Make sure to set FIREBASE_SERVICE_ACCOUNT_KEY_PATH environment variable');
    throw error;
}

// Get Firestore database reference
const db = admin.firestore();

// Get Realtime Database reference
const realtimeDb = admin.database();

// Get Storage reference
const storage = admin.storage();

// Get Auth reference
const auth = admin.auth();

module.exports = {
    admin,
    db,
    realtimeDb,
    storage,
    auth
};
