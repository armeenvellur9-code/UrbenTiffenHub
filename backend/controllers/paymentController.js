/**
 * Payment Controller
 * Handles Razorpay payment integration
 */

const crypto = require('crypto');
const Order = require('../models/Order');
const User = require('../models/User');

// Razorpay key ID and secret (from environment variables)
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_SECRET = process.env.RAZORPAY_SECRET;

/**
 * Create Razorpay order
 * POST /api/payments/create-order
 */
exports.createPaymentOrder = async (req, res) => {
  try {
    const { orderId, amount, customerId } = req.body;

    if (!orderId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and amount are required',
      });
    }

    // Validate order exists
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Create Razorpay order
    const razorpayOrder = {
      amount: Math.round(amount * 100), // Convert to paise
      currency: 'INR',
      receipt: `order_${orderId}`,
      notes: {
        orderId: orderId.toString(),
        customerId: customerId || order.customerId.toString(),
      },
    };

    // In production, use actual Razorpay API
    // For demo, create mock order
    const paymentOrder = {
      id: `order_${Date.now()}`,
      entity: 'order',
      amount: razorpayOrder.amount,
      amount_paid: 0,
      amount_due: razorpayOrder.amount,
      currency: 'INR',
      receipt: razorpayOrder.receipt,
      offer_id: null,
      status: 'created',
      attempts: 0,
      notes: razorpayOrder.notes,
      created_at: Math.floor(Date.now() / 1000),
    };

    // Save payment order reference to database
    order.paymentOrderId = paymentOrder.id;
    order.paymentStatus = 'initiated';
    await order.save();

    res.status(200).json({
      success: true,
      data: {
        order: paymentOrder,
        key: RAZORPAY_KEY_ID,
      },
      message: 'Payment order created successfully',
    });
  } catch (error) {
    console.error('Payment creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment order',
    });
  }
};

/**
 * Verify Razorpay payment
 * POST /api/payments/verify
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, payment ID, and signature are required',
      });
    }

    // Generate signature
    const text = `${orderId}|${paymentId}`;
    const generated_signature = crypto
      .createHmac('sha256', RAZORPAY_SECRET)
      .update(text)
      .digest('hex');

    // Verify signature
    if (generated_signature !== signature) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    // Update order payment status
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    order.paymentStatus = 'paid';
    order.paymentId = paymentId;
    order.status = 'Accepted'; // Auto-accept after payment
    await order.save();

    res.status(200).json({
      success: true,
      data: {
        order,
      },
      message: 'Payment verified successfully',
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
    });
  }
};

/**
 * Get payment details
 * GET /api/payments/:paymentId
 */
exports.getPaymentDetails = async (req, res) => {
  try {
    const { paymentId } = req.params;

    // Find order by payment ID
    const order = await Order.findOne({ paymentId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        paymentId,
        amount: order.totalPrice,
        status: order.paymentStatus,
        orderId: order._id,
        createdAt: order.createdAt,
      },
    });
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment details',
    });
  }
};

/**
 * Handle payment webhook
 * POST /api/payments/webhook
 */
exports.handleWebhook = async (req, res) => {
  try {
    const { event, payload } = req.body;

    switch (event) {
      case 'payment.authorized':
        // Handle authorized payment
        console.log('Payment authorized:', payload);
        break;

      case 'payment.failed':
        // Handle failed payment
        const failedOrder = await Order.findOne({
          paymentOrderId: payload.order.id,
        });
        if (failedOrder) {
          failedOrder.paymentStatus = 'failed';
          await failedOrder.save();
        }
        console.log('Payment failed:', payload);
        break;

      case 'payment.captured':
        // Handle captured payment
        const capturedOrder = await Order.findOne({
          paymentOrderId: payload.order.id,
        });
        if (capturedOrder) {
          capturedOrder.paymentStatus = 'paid';
          capturedOrder.status = 'Accepted';
          await capturedOrder.save();
        }
        console.log('Payment captured:', payload);
        break;

      default:
        console.log('Unknown webhook event:', event);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed',
    });
  }
};

/**
 * Process refund
 * POST /api/payments/:paymentId/refund
 */
exports.processRefund = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;

    // Find order by payment ID
    const order = await Order.findOne({ paymentId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Only paid orders can be refunded',
      });
    }

    // Process refund
    order.paymentStatus = 'refunded';
    order.refundReason = reason;
    order.refundedAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      data: {
        order,
        refundId: `refund_${Date.now()}`,
      },
      message: 'Refund processed successfully',
    });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process refund',
    });
  }
};

/**
 * Get payment history
 * GET /api/payments/history?customerId=xxx
 */
exports.getPaymentHistory = async (req, res) => {
  try {
    const { customerId } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const query = customerId ? { customerId } : {};

    const payments = await Order.find({ ...query, paymentStatus: 'paid' })
      .limit(limit)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Order.countDocuments({ ...query, paymentStatus: 'paid' });

    res.status(200).json({
      success: true,
      data: {
        payments,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: payments.length,
        },
      },
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get payment history',
    });
  }
};
