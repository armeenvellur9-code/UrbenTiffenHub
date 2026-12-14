/**
 * Firebase Backend Service
 * Server-side Firebase operations using Admin SDK
 */

const { admin, db, realtimeDb, storage, auth } = require('../config/firebase');
const logger = require('../utils/logger');

// ==================== USER OPERATIONS ====================

/**
 * Create a new user in Firebase Auth and Firestore
 */
async function createUser(email, password, userData) {
  try {
    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: userData.displayName
    });

    // Create user document in Firestore
    await db.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userData.displayName || '',
      phoneNumber: userData.phoneNumber || '',
      role: userData.role || 'user',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...userData
    });

    logger.info(`User created: ${userRecord.uid}`);
    return userRecord;
  } catch (error) {
    logger.error(`Error creating user: ${error.message}`);
    throw error;
  }
}

/**
 * Get user profile
 */
async function getUserProfile(uid) {
  try {
    const userDoc = await db.collection('users').doc(uid).get();
    if (userDoc.exists) {
      return userDoc.data();
    }
    return null;
  } catch (error) {
    logger.error(`Error fetching user profile: ${error.message}`);
    throw error;
  }
}

/**
 * Update user profile
 */
async function updateUserProfile(uid, data) {
  try {
    await db.collection('users').doc(uid).update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    logger.info(`User profile updated: ${uid}`);
  } catch (error) {
    logger.error(`Error updating user profile: ${error.message}`);
    throw error;
  }
}

/**
 * Delete user
 */
async function deleteUser(uid) {
  try {
    await auth.deleteUser(uid);
    await db.collection('users').doc(uid).delete();
    logger.info(`User deleted: ${uid}`);
  } catch (error) {
    logger.error(`Error deleting user: ${error.message}`);
    throw error;
  }
}

/**
 * Verify token
 */
async function verifyToken(token) {
  try {
    const decodedToken = await auth.verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    logger.error(`Error verifying token: ${error.message}`);
    throw error;
  }
}

// ==================== ORDER OPERATIONS ====================

/**
 * Create a new order
 */
async function createOrder(orderData) {
  try {
    const orderRef = await db.collection('orders').add({
      ...orderData,
      status: 'pending',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Order created: ${orderRef.id}`);
    return { id: orderRef.id, ...orderData };
  } catch (error) {
    logger.error(`Error creating order: ${error.message}`);
    throw error;
  }
}

/**
 * Get order by ID
 */
async function getOrder(orderId) {
  try {
    const orderDoc = await db.collection('orders').doc(orderId).get();
    if (orderDoc.exists) {
      return { id: orderDoc.id, ...orderDoc.data() };
    }
    return null;
  } catch (error) {
    logger.error(`Error fetching order: ${error.message}`);
    throw error;
  }
}

/**
 * Get all orders for a user
 */
async function getUserOrders(uid) {
  try {
    const querySnapshot = await db.collection('orders')
      .where('userId', '==', uid)
      .orderBy('createdAt', 'desc')
      .get();

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error fetching user orders: ${error.message}`);
    throw error;
  }
}

/**
 * Update order status
 */
async function updateOrderStatus(orderId, status) {
  try {
    await db.collection('orders').doc(orderId).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Order status updated: ${orderId} -> ${status}`);
  } catch (error) {
    logger.error(`Error updating order status: ${error.message}`);
    throw error;
  }
}

// ==================== CHEF OPERATIONS ====================

/**
 * Get all home chefs
 */
async function getAllChefs() {
  try {
    const querySnapshot = await db.collection('users')
      .where('role', '==', 'homechef')
      .get();

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error fetching chefs: ${error.message}`);
    throw error;
  }
}

/**
 * Get chef profile
 */
async function getChefProfile(chefId) {
  try {
    const chefDoc = await db.collection('users').doc(chefId).get();
    if (chefDoc.exists && chefDoc.data().role === 'homechef') {
      return chefDoc.data();
    }
    return null;
  } catch (error) {
    logger.error(`Error fetching chef profile: ${error.message}`);
    throw error;
  }
}

// ==================== MENU OPERATIONS ====================

/**
 * Create menu item
 */
async function createMenuItem(chefId, menuData) {
  try {
    const menuRef = await db.collection('menus').add({
      chefId,
      ...menuData,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Menu item created: ${menuRef.id}`);
    return { id: menuRef.id, ...menuData };
  } catch (error) {
    logger.error(`Error creating menu item: ${error.message}`);
    throw error;
  }
}

/**
 * Get chef menu items
 */
async function getChefMenu(chefId) {
  try {
    const querySnapshot = await db.collection('menus')
      .where('chefId', '==', chefId)
      .get();

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error fetching chef menu: ${error.message}`);
    throw error;
  }
}

/**
 * Update menu item
 */
async function updateMenuItem(menuId, data) {
  try {
    await db.collection('menus').doc(menuId).update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Menu item updated: ${menuId}`);
  } catch (error) {
    logger.error(`Error updating menu item: ${error.message}`);
    throw error;
  }
}

/**
 * Delete menu item
 */
async function deleteMenuItem(menuId) {
  try {
    await db.collection('menus').doc(menuId).delete();
    logger.info(`Menu item deleted: ${menuId}`);
  } catch (error) {
    logger.error(`Error deleting menu item: ${error.message}`);
    throw error;
  }
}

// ==================== RATING OPERATIONS ====================

/**
 * Create rating
 */
async function createRating(ratingData) {
  try {
    const ratingRef = await db.collection('ratings').add({
      ...ratingData,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Rating created: ${ratingRef.id}`);
    return { id: ratingRef.id, ...ratingData };
  } catch (error) {
    logger.error(`Error creating rating: ${error.message}`);
    throw error;
  }
}

/**
 * Get chef ratings
 */
async function getChefRatings(chefId) {
  try {
    const querySnapshot = await db.collection('ratings')
      .where('chefId', '==', chefId)
      .get();

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error fetching chef ratings: ${error.message}`);
    throw error;
  }
}

// ==================== SUBSCRIPTION OPERATIONS ====================

/**
 * Create subscription
 */
async function createSubscription(subscriptionData) {
  try {
    const subRef = await db.collection('subscriptions').add({
      ...subscriptionData,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Subscription created: ${subRef.id}`);
    return { id: subRef.id, ...subscriptionData };
  } catch (error) {
    logger.error(`Error creating subscription: ${error.message}`);
    throw error;
  }
}

/**
 * Get user subscriptions
 */
async function getUserSubscriptions(userId) {
  try {
    const querySnapshot = await db.collection('subscriptions')
      .where('userId', '==', userId)
      .where('status', '==', 'active')
      .get();

    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error fetching user subscriptions: ${error.message}`);
    throw error;
  }
}

/**
 * Cancel subscription
 */
async function cancelSubscription(subscriptionId) {
  try {
    await db.collection('subscriptions').doc(subscriptionId).update({
      status: 'cancelled',
      cancelledAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Subscription cancelled: ${subscriptionId}`);
  } catch (error) {
    logger.error(`Error cancelling subscription: ${error.message}`);
    throw error;
  }
}

// ==================== GENERAL FIRESTORE OPERATIONS ====================

/**
 * Generic create document
 */
async function createDocument(collectionName, data) {
  try {
    const docRef = await db.collection(collectionName).add({
      ...data,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { id: docRef.id, ...data };
  } catch (error) {
    logger.error(`Error creating document in ${collectionName}: ${error.message}`);
    throw error;
  }
}

/**
 * Generic get document
 */
async function getDocument(collectionName, docId) {
  try {
    const doc = await db.collection(collectionName).doc(docId).get();
    if (doc.exists) {
      return { id: doc.id, ...doc.data() };
    }
    return null;
  } catch (error) {
    logger.error(`Error getting document from ${collectionName}: ${error.message}`);
    throw error;
  }
}

/**
 * Generic query
 */
async function queryDocuments(collectionName, conditions = []) {
  try {
    let query = db.collection(collectionName);

    conditions.forEach(([field, operator, value]) => {
      query = query.where(field, operator, value);
    });

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    logger.error(`Error querying ${collectionName}: ${error.message}`);
    throw error;
  }
}

/**
 * Generic update document
 */
async function updateDocument(collectionName, docId, data) {
  try {
    await db.collection(collectionName).doc(docId).update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`Document updated: ${collectionName}/${docId}`);
  } catch (error) {
    logger.error(`Error updating document in ${collectionName}: ${error.message}`);
    throw error;
  }
}

/**
 * Generic delete document
 */
async function deleteDocument(collectionName, docId) {
  try {
    await db.collection(collectionName).doc(docId).delete();
    logger.info(`Document deleted: ${collectionName}/${docId}`);
  } catch (error) {
    logger.error(`Error deleting document from ${collectionName}: ${error.message}`);
    throw error;
  }
}

// ==================== REALTIME DATABASE OPERATIONS ====================

/**
 * Set realtime data
 */
async function setRealtimeData(path, data) {
  try {
    await realtimeDb.ref(path).set(data);
    logger.info(`Realtime data set: ${path}`);
  } catch (error) {
    logger.error(`Error setting realtime data: ${error.message}`);
    throw error;
  }
}

/**
 * Get realtime data
 */
async function getRealtimeData(path) {
  try {
    const snapshot = await realtimeDb.ref(path).get();
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return null;
  } catch (error) {
    logger.error(`Error getting realtime data: ${error.message}`);
    throw error;
  }
}

module.exports = {
  // User operations
  createUser,
  getUserProfile,
  updateUserProfile,
  deleteUser,
  verifyToken,

  // Order operations
  createOrder,
  getOrder,
  getUserOrders,
  updateOrderStatus,

  // Chef operations
  getAllChefs,
  getChefProfile,

  // Menu operations
  createMenuItem,
  getChefMenu,
  updateMenuItem,
  deleteMenuItem,

  // Rating operations
  createRating,
  getChefRatings,

  // Subscription operations
  createSubscription,
  getUserSubscriptions,
  cancelSubscription,

  // General operations
  createDocument,
  getDocument,
  queryDocuments,
  updateDocument,
  deleteDocument,

  // Realtime operations
  setRealtimeData,
  getRealtimeData
};
