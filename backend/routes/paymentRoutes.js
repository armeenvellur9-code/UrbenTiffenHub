/**
 * Payment Routes
 * Razorpay payment integration endpoints
 */

const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');

/**
 * Public routes
 */

// Create payment order
router.post('/create-order', authMiddleware, paymentController.createPaymentOrder);

// Verify payment
router.post('/verify', authMiddleware, paymentController.verifyPayment);

/**
 * Protected routes (authenticated users)
 */

// Get payment details
router.get('/:paymentId', authMiddleware, paymentController.getPaymentDetails);

// Get payment history
router.get('/history', authMiddleware, paymentController.getPaymentHistory);

// Process refund
router.post('/:paymentId/refund', authMiddleware, paymentController.processRefund);

/**
 * Admin/webhook routes
 */

// Webhook handler (should be verified with signature in production)
router.post('/webhook', paymentController.handleWebhook);

module.exports = router;
