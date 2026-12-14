/**
 * Subscription Controller
 * Handles subscription management and billing
 */

const Subscription = require('../models/Subscription');
const Order = require('../models/Order');
const HomeChef = require('../models/HomeChef');
const { MESSAGES } = require('../config/constants');

// Create subscription
exports.createSubscription = async (req, res, next) => {
    try {
        const { chefId, planName, amount } = req.body;
        const customerId = req.user.id;

        // Validation
        if (!chefId || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        // Check if customer already has an active subscription
        const existing = await Subscription.findOne({
            customerId,
            status: 'active'
        });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active subscription. Cancel it first.'
            });
        }

        // Verify chef exists
        const chef = await HomeChef.findById(chefId);
        if (!chef) {
            return res.status(404).json({
                success: false,
                message: 'Chef not found'
            });
        }

        // Create subscription
        const subscription = await Subscription.create({
            customerId,
            chefId,
            planName: planName || 'Standard Monthly',
            amount: parseFloat(amount),
            status: 'active',
            paymentStatus: 'Paid'
        });

        res.status(201).json({
            success: true,
            message: 'Subscription created successfully',
            data: subscription
        });
    } catch (error) {
        next(error);
    }
};

// Get all subscriptions (Admin only)
exports.getAllSubscriptions = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, status, customerId, chefId } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (customerId) filter.customerId = customerId;
        if (chefId) filter.chefId = chefId;

        const skip = (page - 1) * limit;

        const subscriptions = await Subscription.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .populate('customerId', 'name email')
            .populate('chefId', 'name location');

        const total = await Subscription.countDocuments(filter);

        res.json({
            success: true,
            data: subscriptions,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// Get customer's subscriptions
exports.getCustomerSubscriptions = async (req, res, next) => {
    try {
        const { status } = req.query;
        const customerId = req.user.id;

        const filter = { customerId };
        if (status) filter.status = status;

        const subscriptions = await Subscription.find(filter)
            .sort({ createdAt: -1 })
            .populate('chefId', 'name location mealPlan festivalMeals');

        res.json({
            success: true,
            data: subscriptions
        });
    } catch (error) {
        next(error);
    }
};

// Get subscription by ID
exports.getSubscriptionById = async (req, res, next) => {
    try {
        const subscription = await Subscription.findById(req.params.id)
            .populate('customerId', 'name email phone')
            .populate('chefId', 'name location');

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            data: subscription
        });
    } catch (error) {
        next(error);
    }
};

// Update subscription
exports.updateSubscription = async (req, res, next) => {
    try {
        const { planName, amount, billingCycle } = req.body;

        const updateData = {};
        if (planName) updateData.planName = planName;
        if (amount) updateData.amount = amount;
        if (billingCycle) updateData.billingCycle = billingCycle;

        const subscription = await Subscription.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Subscription updated successfully',
            data: subscription
        });
    } catch (error) {
        next(error);
    }
};

// Cancel subscription
exports.cancelSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.findByIdAndUpdate(
            req.params.id,
            {
                status: 'cancelled',
                cancelledAt: new Date()
            },
            { new: true }
        );

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Subscription cancelled successfully',
            data: subscription
        });
    } catch (error) {
        next(error);
    }
};

// Delete subscription
exports.deleteSubscription = async (req, res, next) => {
    try {
        const subscription = await Subscription.findByIdAndDelete(req.params.id);

        if (!subscription) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Subscription deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get subscription statistics
exports.getSubscriptionStats = async (req, res, next) => {
    try {
        const stats = {
            totalSubscriptions: await Subscription.countDocuments(),
            activeSubscriptions: await Subscription.countDocuments({ status: 'active' }),
            cancelledSubscriptions: await Subscription.countDocuments({ status: 'cancelled' }),
            expiredSubscriptions: await Subscription.countDocuments({ status: 'expired' })
        };

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        next(error);
    }
};
