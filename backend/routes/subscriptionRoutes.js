/**
 * Subscription Routes
 * Routes for subscription management
 */

const express = require('express');
const subscriptionController = require('../controllers/subscriptionController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Create subscription
router.post('/', subscriptionController.createSubscription);

// Get customer's subscriptions
router.get('/customer', subscriptionController.getCustomerSubscriptions);

// Get subscription by ID
router.get('/:id', subscriptionController.getSubscriptionById);

// Update subscription
router.put('/:id', subscriptionController.updateSubscription);

// Cancel subscription
router.post('/:id/cancel', subscriptionController.cancelSubscription);

// Admin routes
router.get('/', roleMiddleware('admin'), subscriptionController.getAllSubscriptions);
router.delete('/:id', roleMiddleware('admin'), subscriptionController.deleteSubscription);
router.get('/stats', roleMiddleware('admin'), subscriptionController.getSubscriptionStats);

module.exports = router;
