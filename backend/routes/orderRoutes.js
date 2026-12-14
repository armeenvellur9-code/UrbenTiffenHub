/**
 * Order Routes
 * Routes for order management
 */

const express = require('express');
const orderController = require('../controllers/orderController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Post route for creating orders
router.post('/', orderController.createOrder);

// Get current user's orders
router.get('/customer', orderController.getCustomerOrders);

// Get orders for a specific chef
router.get('/chef/:chefId', orderController.getChefOrders);

// Admin routes
router.get('/stats', roleMiddleware('admin'), orderController.getOrderStats);
router.get('/', roleMiddleware('admin'), orderController.getAllOrders);

// Get order by ID
router.get('/:id', orderController.getOrderById);

// Update order status
router.patch('/:id/status', orderController.updateOrderStatus);

router.delete('/:id', roleMiddleware('admin'), orderController.deleteOrder);

module.exports = router;
