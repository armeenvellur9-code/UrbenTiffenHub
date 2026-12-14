/**
 * Rating Controller
 * Handles chef ratings and reviews
 */

const Rating = require('../models/Rating');
const HomeChef = require('../models/HomeChef');
const Subscription = require('../models/Subscription');
const Order = require('../models/Order');
const { MESSAGES } = require('../config/constants');

// Create or update rating
exports.createOrUpdateRating = async (req, res, next) => {
    try {
        const { chefId, stars, review } = req.body;
        const customerId = req.user.id;

        // Validation
        if (!chefId || !stars) {
            return res.status(400).json({
                success: false,
                message: 'Chef ID and rating are required'
            });
        }

        if (stars < 1 || stars > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5'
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

        // Check if customer has ordered or subscribed from this chef
        const hasOrdered = await Order.findOne({
            customerId,
            chefId,
            status: 'Delivered'
        });

        const hasSubscribed = await Subscription.findOne({
            customerId,
            chefId
        });

        const verified = !!(hasOrdered || hasSubscribed);

        // Find existing rating
        let rating = await Rating.findOne({ chefId, customerId });

        if (rating) {
            // Update existing rating
            rating.stars = stars;
            rating.review = review || rating.review;
            rating.verified = verified;
            await rating.save();
        } else {
            // Create new rating
            rating = await Rating.create({
                chefId,
                customerId,
                customerName: req.user.email,
                stars,
                review: review || null,
                verified
            });
        }

        // Update chef's average rating
        const allRatings = await Rating.find({ chefId });
        const avgRating = allRatings.reduce((sum, r) => sum + r.stars, 0) / allRatings.length;

        await HomeChef.findByIdAndUpdate(
            chefId,
            {
                averageRating: Math.round(avgRating * 10) / 10,
                totalRatings: allRatings.length
            }
        );

        res.json({
            success: true,
            message: 'Rating saved successfully',
            data: rating
        });
    } catch (error) {
        next(error);
    }
};

// Get ratings for a chef
exports.getChefRatings = async (req, res, next) => {
    try {
        const { chefId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const skip = (page - 1) * limit;

        const ratings = await Rating.find({ chefId })
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Rating.countDocuments({ chefId });

        // Calculate statistics
        const allRatings = await Rating.find({ chefId });
        const avgRating = allRatings.length > 0
            ? (allRatings.reduce((sum, r) => sum + r.stars, 0) / allRatings.length).toFixed(1)
            : 0;

        const ratingBreakdown = {
            5: allRatings.filter(r => r.stars === 5).length,
            4: allRatings.filter(r => r.stars === 4).length,
            3: allRatings.filter(r => r.stars === 3).length,
            2: allRatings.filter(r => r.stars === 2).length,
            1: allRatings.filter(r => r.stars === 1).length
        };

        res.json({
            success: true,
            data: ratings,
            statistics: {
                averageRating: parseFloat(avgRating),
                totalRatings: allRatings.length,
                ratingBreakdown
            },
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

// Get customer's rating for a chef
exports.getCustomerRating = async (req, res, next) => {
    try {
        const { chefId } = req.params;
        const customerId = req.user.id;

        const rating = await Rating.findOne({ chefId, customerId });

        if (!rating) {
            return res.status(404).json({
                success: false,
                message: 'No rating found'
            });
        }

        res.json({
            success: true,
            data: rating
        });
    } catch (error) {
        next(error);
    }
};

// Get all ratings (Admin only)
exports.getAllRatings = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, chefId, customerId } = req.query;

        const filter = {};
        if (chefId) filter.chefId = chefId;
        if (customerId) filter.customerId = customerId;

        const skip = (page - 1) * limit;

        const ratings = await Rating.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .populate('chefId', 'name')
            .populate('customerId', 'name email');

        const total = await Rating.countDocuments(filter);

        res.json({
            success: true,
            data: ratings,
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

// Delete rating
exports.deleteRating = async (req, res, next) => {
    try {
        const rating = await Rating.findByIdAndDelete(req.params.id);

        if (!rating) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        // Recalculate chef's average rating
        const allRatings = await Rating.find({ chefId: rating.chefId });
        const avgRating = allRatings.length > 0
            ? (allRatings.reduce((sum, r) => sum + r.stars, 0) / allRatings.length)
            : 0;

        await HomeChef.findByIdAndUpdate(
            rating.chefId,
            {
                averageRating: avgRating,
                totalRatings: allRatings.length
            }
        );

        res.json({
            success: true,
            message: 'Rating deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
