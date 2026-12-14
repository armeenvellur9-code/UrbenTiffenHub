/**
 * Example: Orders Route with Firebase
 * Shows how to update your routes to use Firebase
 */

const express = require('express');
const router = express.Router();
const firebaseService = require('../services/firebaseService');
const { verifyFirebaseToken, requireRole } = require('../middleware/firebaseAuthMiddleware');
const logger = require('../utils/logger');

/**
 * POST /api/orders
 * Create a new order
 */
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { chefId, items, totalPrice, deliveryAddress } = req.body;
    const userId = req.uid;

    // Validation
    if (!chefId || !items || !totalPrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: chefId, items, totalPrice'
      });
    }

    // Create order
    const order = await firebaseService.createOrder({
      userId,
      chefId,
      items,
      totalPrice,
      deliveryAddress,
      status: 'pending'
    });

    logger.info(`Order created: ${order.id} by user ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order
    });
  } catch (error) {
    logger.error(`Error creating order: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
});

/**
 * GET /api/orders/:orderId
 * Get specific order
 */
router.get('/:orderId', verifyFirebaseToken, async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await firebaseService.getOrder(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order or is admin
    if (order.userId !== req.uid && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this order'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    logger.error(`Error fetching order: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
});

/**
 * GET /api/orders
 * Get user's orders
 */
router.get('/', verifyFirebaseToken, async (req, res) => {
  try {
    const userId = req.uid;

    const orders = await firebaseService.getUserOrders(userId);

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    logger.error(`Error fetching user orders: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
});

/**
 * PATCH /api/orders/:orderId/status
 * Update order status (admin or chef only)
 */
router.patch('/:orderId/status', verifyFirebaseToken, requireRole('admin', 'homechef'), async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    await firebaseService.updateOrderStatus(orderId, status);

    logger.info(`Order status updated: ${orderId} -> ${status}`);

    res.json({
      success: true,
      message: 'Order status updated successfully'
    });
  } catch (error) {
    logger.error(`Error updating order status: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
});

/**
 * DELETE /api/orders/:orderId
 * Cancel order
 */
router.delete('/:orderId', verifyFirebaseToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.uid;

    const order = await firebaseService.getOrder(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Only order creator or admin can delete
    if (order.userId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to cancel this order'
      });
    }

    // Only pending orders can be cancelled
    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.status}`
      });
    }

    await firebaseService.updateOrderStatus(orderId, 'cancelled');

    logger.info(`Order cancelled: ${orderId}`);

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    });
  } catch (error) {
    logger.error(`Error cancelling order: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: error.message
    });
  }
});

module.exports = router;
