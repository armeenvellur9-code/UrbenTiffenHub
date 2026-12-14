/**
 * Rating Model
 * Stores customer ratings and reviews for chefs
 */

const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
    {
        chefId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'HomeChef',
            required: true
        },
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        customerName: {
            type: String,
            required: true
        },
        stars: {
            type: Number,
            required: [true, 'Rating is required'],
            min: [1, 'Rating must be at least 1 star'],
            max: [5, 'Rating cannot exceed 5 stars']
        },
        review: {
            type: String,
            default: null,
            maxlength: [500, 'Review cannot exceed 500 characters']
        },
        helpful: {
            type: Number,
            default: 0
        },
        unhelpful: {
            type: Number,
            default: 0
        },
        verified: {
            type: Boolean,
            default: false // Set to true if customer actually ordered from chef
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
ratingSchema.index({ chefId: 1 });
ratingSchema.index({ customerId: 1 });
ratingSchema.index({ stars: 1 });

// Ensure one rating per customer per chef
ratingSchema.index({ chefId: 1, customerId: 1 }, { unique: true });

module.exports = mongoose.model('Rating', ratingSchema);
