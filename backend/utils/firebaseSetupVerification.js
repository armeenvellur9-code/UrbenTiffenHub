/**
 * Firebase Startup Verification
 * Verifies Firebase is properly initialized before server starts
 */

const logger = require('../utils/logger');

/**
 * Verify Firebase initialization
 */
async function verifyFirebaseSetup() {
  console.log('\n🔍 Verifying Firebase Setup...\n');

  try {
    // Check if service account key exists
    const path = require('path');
    const fs = require('fs');

    const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_PATH || './config/firebase-service-account-key.json';
    const fullPath = path.resolve(keyPath);

    if (!fs.existsSync(fullPath)) {
      console.warn(`\n⚠️  Warning: Service account key not found at ${fullPath}`);
      console.warn('   Firebase operations may fail.');
      console.warn('   Download it from Firebase Console → Settings → Service Accounts\n');
      return false;
    }

    console.log(`✅ Service account key found at: ${fullPath}`);

    // Try to initialize Firebase
    try {
      const { admin, db } = require('../config/firebase');

      if (!admin || !db) {
        throw new Error('Firebase Admin SDK not initialized');
      }

      console.log('✅ Firebase Admin SDK initialized');

      // Test Firestore connection
      const testCollection = await db.collection('_health_check').limit(1).get();
      console.log('✅ Firestore connection verified');

      // Create test record
      const testRecord = {
        test: true,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        message: 'Firebase integration test'
      };

      const testRef = await db.collection('_health_check').add(testRecord);
      console.log(`✅ Firestore write successful (doc: ${testRef.id})`);

      // Clean up
      await db.collection('_health_check').doc(testRef.id).delete();
      console.log('✅ Firestore cleanup successful');

      console.log('\n✅ Firebase Setup Verified Successfully!\n');
      console.log('📊 Firebase Collections:');
      console.log('   - operation_logs     (all API operations)');
      console.log('   - error_logs         (all errors)');
      console.log('   - operation_records  (detailed operation records)');
      console.log('   - users              (user data)');
      console.log('   - orders             (order data)');
      console.log('   - payments           (payment records)');
      console.log('   - subscriptions      (subscription data)');
      console.log('   - ratings            (review/ratings)\n');

      return true;
    } catch (error) {
      console.error(`\n❌ Firebase initialization failed: ${error.message}\n`);
      return false;
    }
  } catch (error) {
    console.error(`\n❌ Setup verification failed: ${error.message}\n`);
    return false;
  }
}

/**
 * Print Firebase setup instructions
 */
function printSetupInstructions() {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║                   FIREBASE SETUP REQUIRED                     ║
╚════════════════════════════════════════════════════════════════╝

⚡ To enable Firebase integration:

1. Download Service Account Key:
   → Firebase Console: https://console.firebase.google.com
   → Project Settings → Service Accounts
   → Click "Generate New Private Key"

2. Place the key file:
   → Save as: backend/config/firebase-service-account-key.json

3. Update Environment:
   → Edit backend/.env
   → Set: FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./config/firebase-service-account-key.json

4. Restart Server:
   → npm run dev

ℹ️  Without Firebase, operations won't be logged or persisted.

`);
}

module.exports = {
  verifyFirebaseSetup,
  printSetupInstructions
};
