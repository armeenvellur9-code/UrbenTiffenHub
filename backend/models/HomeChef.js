/**
 * HomeChef Model
 * Extended model for chefs with meal plans and ratings
 */

const mongoose = require('mongoose');

const homeChefSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        name: {
            type: String,
            required: [true, 'Chef name is required'],
            trim: true
        },
        email: {
            type: String,
            required: true,
            lowercase: true
        },
        phone: {
            type: String,
            required: true
        },
        location: {
            type: String,
            required: [true, 'Location is required'],
            trim: true
        },
        bio: {
            type: String,
            default: null
        },
        heroImage: {
            type: String,
            default: null // Base64 or URL
        },
        status: {
            type: String,
            enum: ['Pending', 'Approved', 'Rejected', 'Suspended'],
            default: 'Pending'
        },
        mealPlan: {
            Monday: { breakfast: String, lunch: String, dinner: String },
            Tuesday: { breakfast: String, lunch: String, dinner: String },
            Wednesday: { breakfast: String, lunch: String, dinner: String },
            Thursday: { breakfast: String, lunch: String, dinner: String },
            Friday: { breakfast: String, lunch: String, dinner: String },
            Saturday: { breakfast: String, lunch: String, dinner: String },
            Sunday: { breakfast: String, lunch: String, dinner: String }
        },
        festivalMeals: [{
            festivalName: String,
            specialFood: String
        }],
        subscriptionFee: {
            type: Number,
            default: 4699,
            min: [0, 'Subscription fee cannot be negative']
        },
        averageRating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        totalRatings: {
            type: Number,
            default: 0
        },
        totalOrders: {
            type: Number,
            default: 0
        },
        totalRevenue: {
            type: Number,
            default: 0
        },
        approvedAt: {
            type: Date,
            default: null
        },
        rejectionReason: {
            type: String,
            default: null
        },
        rejectedAt: {
            type: Date,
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
homeChefSchema.index({ status: 1 });
homeChefSchema.index({ userId: 1 });
homeChefSchema.index({ email: 1 });

module.exports = mongoose.model('HomeChef', homeChefSchema);
