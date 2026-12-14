/**
 * Complete Firebase Integration Example
 * Shows how to use DatabaseHelper in a real controller
 */

const DatabaseHelper = require('../services/databaseHelper');
const logger = require('../utils/logger');

/**
 * Example: User Registration with Firebase
 */
async function handleUserRegistration(req, res) {
  try {
    const { email, password, displayName, phoneNumber, role } = req.body;

    // Validate input
    if (!email || !password || !displayName) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: email, password, displayName'
      });
    }

    // Create user with Firebase Auth
    const { auth, admin } = require('../config/firebase');

    const userRecord = await auth.createUser({
      email,
      password,
      displayName
    });

    // Save user data to Firebase
    await DatabaseHelper.saveUserData(userRecord.uid, {
      email,
      displayName,
      phoneNumber,
      role: role || 'user',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Log operation
    await DatabaseHelper.saveOperationRecord('USER_REGISTERED', {
      userId: userRecord.uid,
      email,
      role
    }, userRecord.uid);

    logger.info(`✅ User registered: ${userRecord.uid}`);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        uid: userRecord.uid,
        email: userRecord.email
      }
    });
  } catch (error) {
    logger.error(`Registration failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Create Order with Firebase
 */
async function handleCreateOrder(req, res) {
  try {
    const { items, totalPrice, deliveryAddress, chefId } = req.body;
    const userId = req.user.uid || req.user.id;

    // Validate input
    if (!items || !totalPrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: items, totalPrice'
      });
    }

    // Generate order ID
    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Save order to Firebase
    const orderData = {
      orderId,
      userId,
      chefId,
      items,
      totalPrice,
      deliveryAddress,
      status: 'pending',
      orderDate: new Date().toISOString()
    };

    await DatabaseHelper.saveOrder(orderId, orderData, userId);

    logger.info(`✅ Order created: ${orderId}`);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId,
        totalPrice,
        status: 'pending'
      }
    });
  } catch (error) {
    logger.error(`Order creation failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Update Order Status with Firebase
 */
async function handleUpdateOrderStatus(req, res) {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const userId = req.user.uid || req.user.id;

    // Validate status
    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Update order in Firebase
    await DatabaseHelper.updateOrder(orderId, { status }, userId);

    logger.info(`✅ Order status updated: ${orderId} → ${status}`);

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: {
        orderId,
        status
      }
    });
  } catch (error) {
    logger.error(`Order update failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Get User Orders from Firebase
 */
async function handleGetUserOrders(req, res) {
  try {
    const userId = req.user.uid || req.user.id;

    // Get orders from Firebase
    const orders = await DatabaseHelper.getUserOrders(userId);

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    logger.error(`Failed to fetch orders: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Save Payment to Firebase
 */
async function handleSavePayment(req, res) {
  try {
    const { orderId, amount, paymentMethod, transactionId } = req.body;
    const userId = req.user.uid || req.user.id;

    // Validate input
    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: orderId, amount'
      });
    }

    // Save payment to Firebase
    const paymentData = {
      orderId,
      amount,
      paymentMethod,
      transactionId,
      status: 'completed'
    };

    const paymentId = await DatabaseHelper.savePaymentRecord(paymentData, userId);

    // Update order status to paid
    await DatabaseHelper.updateOrder(orderId, { paymentStatus: 'completed' }, userId);

    logger.info(`✅ Payment processed: ${paymentId}`);

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        paymentId,
        orderId,
        amount,
        status: 'completed'
      }
    });
  } catch (error) {
    logger.error(`Payment failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Save Subscription to Firebase
 */
async function handleCreateSubscription(req, res) {
  try {
    const { chefId, meals, price, duration } = req.body;
    const userId = req.user.uid || req.user.id;

    // Validate input
    if (!chefId || !meals || !price) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: chefId, meals, price'
      });
    }

    // Save subscription to Firebase
    const subscriptionData = {
      chefId,
      meals,
      price,
      duration: duration || '1 month',
      startDate: new Date().toISOString()
    };

    const subscriptionId = await DatabaseHelper.saveSubscription(subscriptionData, userId);

    logger.info(`✅ Subscription created: ${subscriptionId}`);

    res.status(201).json({
      success: true,
      message: 'Subscription created successfully',
      data: {
        subscriptionId,
        chefId,
        price,
        status: 'active'
      }
    });
  } catch (error) {
    logger.error(`Subscription creation failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

/**
 * Example: Save Rating to Firebase
 */
async function handleSaveRating(req, res) {
  try {
    const { chefId, rating, review } = req.body;
    const userId = req.user.uid || req.user.id;

    // Validate input
    if (!chefId || !rating) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: chefId, rating'
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // Save rating to Firebase
    const ratingData = {
      chefId,
      rating,
      review: review || ''
    };

    const ratingId = await DatabaseHelper.saveRating(ratingData, userId);

    logger.info(`✅ Rating saved: ${ratingId}`);

    res.status(201).json({
      success: true,
      message: 'Rating saved successfully',
      data: {
        ratingId,
        chefId,
        rating
      }
    });
  } catch (error) {
    logger.error(`Rating failed: ${error.message}`);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

module.exports = {
  handleUserRegistration,
  handleCreateOrder,
  handleUpdateOrderStatus,
  handleGetUserOrders,
  handleSavePayment,
  handleCreateSubscription,
  handleSaveRating
};
