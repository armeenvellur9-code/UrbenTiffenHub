/**
 * Subscription Model
 * Manages monthly subscriptions between customers and chefs
 */

const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        chefId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'HomeChef',
            required: true
        },
        planName: {
            type: String,
            default: 'Standard Monthly'
        },
        amount: {
            type: Number,
            required: [true, 'Amount is required'],
            min: [0, 'Amount cannot be negative']
        },
        billingCycle: {
            type: String,
            enum: ['weekly', 'monthly', 'yearly'],
            default: 'monthly'
        },
        status: {
            type: String,
            enum: ['active', 'inactive', 'cancelled', 'expired'],
            default: 'active'
        },
        paymentStatus: {
            type: String,
            enum: ['Paid', 'Pending', 'Failed', 'Refunded'],
            default: 'Paid'
        },
        subscribedAt: {
            type: Date,
            default: Date.now,
            required: true
        },
        expiresAt: {
            type: Date,
            required: true,
            default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
        },
        cancelledAt: {
            type: Date,
            default: null
        },
        nextBillingDate: {
            type: Date,
            default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        },
        lastPaymentDate: {
            type: Date,
            default: Date.now
        },
        notes: {
            type: String,
            default: null
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        updatedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

// Index for faster queries
subscriptionSchema.index({ customerId: 1, status: 1 });
subscriptionSchema.index({ chefId: 1 });
subscriptionSchema.index({ expiresAt: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
