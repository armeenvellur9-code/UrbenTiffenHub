/**
 * Database Helper Service
 * Handles data persistence to both Firebase and MongoDB
 * Ensures every operation is stored properly
 */

const logger = require('../utils/logger');

class DatabaseHelper {
  /**
   * Save operation record to Firebase
   */
  static async saveOperationRecord(operationType, data, userId = null) {
    try {
      const { admin, db } = require('../config/firebase');

      if (!admin || !db) {
        logger.warn('Firebase not available for operation record');
        return null;
      }

      const record = {
        operationType,
        data: this.sanitizeForStorage(data),
        userId,
        status: 'completed',
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('operation_records').add(record);
      logger.info(`✅ Operation recorded: ${operationType} (${docRef.id})`);

      return docRef.id;
    } catch (error) {
      logger.error(`Failed to save operation record: ${error.message}`);
      throw error;
    }
  }

  /**
   * Save user data to Firebase
   */
  static async saveUserData(uid, userData) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const record = {
        ...userData,
        uid,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('users').doc(uid).set(record, { merge: true });
      logger.info(`✅ User data saved: ${uid}`);

      return true;
    } catch (error) {
      logger.error(`Failed to save user data: ${error.message}`);
      throw error;
    }
  }

  /**
   * Save order to Firebase
   */
  static async saveOrder(orderId, orderData, userId) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const record = {
        ...orderData,
        orderId,
        userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('orders').doc(orderId).set(record);
      logger.info(`✅ Order saved: ${orderId}`);

      // Log operation
      await this.saveOperationRecord('ORDER_CREATED', { orderId, userId }, userId);

      return true;
    } catch (error) {
      logger.error(`Failed to save order: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update order in Firebase
   */
  static async updateOrder(orderId, updateData, userId) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      await db.collection('orders').doc(orderId).update({
        ...updateData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      logger.info(`✅ Order updated: ${orderId}`);

      // Log operation
      await this.saveOperationRecord('ORDER_UPDATED', { orderId, updateData }, userId);

      return true;
    } catch (error) {
      logger.error(`Failed to update order: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get user data from Firebase
   */
  static async getUser(uid) {
    try {
      const { db } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const doc = await db.collection('users').doc(uid).get();

      if (!doc.exists) {
        return null;
      }

      return doc.data();
    } catch (error) {
      logger.error(`Failed to get user: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get order from Firebase
   */
  static async getOrder(orderId) {
    try {
      const { db } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const doc = await db.collection('orders').doc(orderId).get();

      if (!doc.exists) {
        return null;
      }

      return doc.data();
    } catch (error) {
      logger.error(`Failed to get order: ${error.message}`);
      throw error;
    }
  }

  /**
   * Save payment record
   */
  static async savePaymentRecord(paymentData, userId) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const record = {
        ...paymentData,
        userId,
        status: 'completed',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('payments').add(record);
      logger.info(`✅ Payment recorded: ${docRef.id}`);

      // Log operation
      await this.saveOperationRecord('PAYMENT_PROCESSED', { paymentId: docRef.id, userId }, userId);

      return docRef.id;
    } catch (error) {
      logger.error(`Failed to save payment: ${error.message}`);
      throw error;
    }
  }

  /**
   * Save subscription record
   */
  static async saveSubscription(subscriptionData, userId) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const record = {
        ...subscriptionData,
        userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('subscriptions').add(record);
      logger.info(`✅ Subscription saved: ${docRef.id}`);

      // Log operation
      await this.saveOperationRecord('SUBSCRIPTION_CREATED', { subscriptionId: docRef.id, userId }, userId);

      return docRef.id;
    } catch (error) {
      logger.error(`Failed to save subscription: ${error.message}`);
      throw error;
    }
  }

  /**
   * Save rating/review
   */
  static async saveRating(ratingData, userId) {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const record = {
        ...ratingData,
        userId,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      };

      const docRef = await db.collection('ratings').add(record);
      logger.info(`✅ Rating saved: ${docRef.id}`);

      // Log operation
      await this.saveOperationRecord('RATING_CREATED', { ratingId: docRef.id, userId }, userId);

      return docRef.id;
    } catch (error) {
      logger.error(`Failed to save rating: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get all user orders
   */
  static async getUserOrders(userId) {
    try {
      const { db } = require('../config/firebase');

      if (!db) throw new Error('Firebase not initialized');

      const snapshot = await db.collection('orders')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .get();

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      logger.error(`Failed to get user orders: ${error.message}`);
      throw error;
    }
  }

  /**
   * Sanitize data for storage (remove sensitive info)
   */
  static sanitizeForStorage(data) {
    if (!data) return null;

    const sanitized = JSON.parse(JSON.stringify(data));
    const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'credit_card'];

    function removeSensitive(obj) {
      if (typeof obj !== 'object' || obj === null) return;

      for (const key in obj) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
          obj[key] = '***REDACTED***';
        } else if (typeof obj[key] === 'object') {
          removeSensitive(obj[key]);
        }
      }
    }

    removeSensitive(sanitized);
    return sanitized;
  }

  /**
   * Check Firebase health
   */
  static async checkHealth() {
    try {
      const { db, admin } = require('../config/firebase');

      if (!db) {
        return { status: 'offline', message: 'Firebase not initialized' };
      }

      // Try a simple query
      await db.collection('operation_logs').limit(1).get();

      return {
        status: 'online',
        message: 'Firebase connection healthy',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error(`Firebase health check failed: ${error.message}`);
      return {
        status: 'error',
        message: error.message
      };
    }
  }
}

module.exports = DatabaseHelper;
