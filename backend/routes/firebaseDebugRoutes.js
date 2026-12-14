/**
 * Firebase Integration Status & Debug API
 * Provides endpoints for monitoring Firebase integration
 */

const express = require('express');
const router = express.Router();
const DatabaseHelper = require('../services/databaseHelper');
const logger = require('../utils/logger');

/**
 * GET /api/admin/firebase-status
 * Check Firebase integration status
 */
router.get('/firebase-status', async (req, res) => {
  try {
    const firebaseHealth = await DatabaseHelper.checkHealth();

    res.json({
      success: true,
      message: 'Firebase status check complete',
      firebase: firebaseHealth,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/admin/operation-logs
 * Get recent operation logs from Firebase
 */
router.get('/operation-logs', async (req, res) => {
  try {
    const { db } = require('../config/firebase');

    if (!db) {
      return res.status(503).json({
        success: false,
        message: 'Firebase not initialized'
      });
    }

    const limit = req.query.limit || 50;
    const snapshot = await db.collection('operation_logs')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const logs = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      count: logs.length,
      data: logs,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/**
 * GET /api/admin/error-logs
 * Get recent error logs from Firebase
 */
router.get('/error-logs', async (req, res) => {
  try {
    const { db } = require('../config/firebase');

    if (!db) {
      return res.status(503).json({
        success: false,
        message: 'Firebase not initialized'
      });
    }

    const limit = req.query.limit || 50;
    const snapshot = await db.collection('error_logs')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const logs = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      count: logs.length,
      data: logs,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/**
 * GET /api/admin/operation-records
 * Get detailed operation records from Firebase
 */
router.get('/operation-records', async (req, res) => {
  try {
    const { db } = require('../config/firebase');

    if (!db) {
      return res.status(503).json({
        success: false,
        message: 'Firebase not initialized'
      });
    }

    const limit = req.query.limit || 50;
    const operationType = req.query.type;

    let query = db.collection('operation_records')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit));

    if (operationType) {
      query = db.collection('operation_records')
        .where('operationType', '==', operationType)
        .orderBy('timestamp', 'desc')
        .limit(parseInt(limit));
    }

    const snapshot = await query.get();

    const records = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    res.json({
      success: true,
      count: records.length,
      data: records,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/**
 * POST /api/admin/test-firebase
 * Test Firebase connection and create test data
 */
router.post('/test-firebase', async (req, res) => {
  try {
    const { db, admin } = require('../config/firebase');

    if (!db) {
      return res.status(503).json({
        success: false,
        message: 'Firebase not initialized'
      });
    }

    // Create test record
    const testRecord = {
      test: true,
      method: 'POST',
      endpoint: '/api/admin/test-firebase',
      message: 'Firebase integration test',
      status: 'success',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    const docRef = await db.collection('test_records').add(testRecord);

    // Verify read
    const doc = await db.collection('test_records').doc(docRef.id).get();

    if (!doc.exists) {
      throw new Error('Test record write failed - cannot read back');
    }

    // Clean up
    await db.collection('test_records').doc(docRef.id).delete();

    res.json({
      success: true,
      message: 'Firebase connection test successful',
      testData: {
        documentId: docRef.id,
        writeTime: new Date().toISOString(),
        status: 'write → read → delete all successful'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

/**
 * GET /api/admin/firebase-collections
 * List all collections in Firestore
 */
router.get('/firebase-collections', async (req, res) => {
  try {
    const { db } = require('../config/firebase');

    if (!db) {
      return res.status(503).json({
        success: false,
        message: 'Firebase not initialized'
      });
    }

    const collections = [
      'operation_logs',
      'error_logs',
      'operation_records',
      'users',
      'orders',
      'payments',
      'subscriptions',
      'ratings',
      'menus'
    ];

    const stats = {};

    for (const collection of collections) {
      try {
        const snapshot = await db.collection(collection).limit(1).get();
        stats[collection] = {
          status: 'exists',
          sampleDocuments: snapshot.size
        };
      } catch (error) {
        stats[collection] = {
          status: 'not found or error',
          error: error.message
        };
      }
    }

    res.json({
      success: true,
      collections: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
