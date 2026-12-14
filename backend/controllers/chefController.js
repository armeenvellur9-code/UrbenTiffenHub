/**
 * HomeChef Controller
 * Handles chef profiles, meal plans, and approvals
 */

const HomeChef = require('../models/HomeChef');
const User = require('../models/User');
const { MESSAGES } = require('../config/constants');

// Get all chefs (with pagination and filters)
exports.getAllChefs = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, status, search } = req.query;

        const filter = {};
        if (status) filter.status = status;

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { location: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (page - 1) * limit;

        const chefs = await HomeChef.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .select('-mealPlan'); // Exclude meal plan in list view

        const total = await HomeChef.countDocuments(filter);

        res.json({
            success: true,
            data: chefs,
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

// Get chef by ID
exports.getChefById = async (req, res, next) => {
    try {
        const chef = await HomeChef.findById(req.params.id).populate('userId', 'name email phone');

        if (!chef) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            data: chef
        });
    } catch (error) {
        next(error);
    }
};

// Get pending chef approvals (Admin only)
exports.getPendingApprovals = async (req, res, next) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const skip = (page - 1) * limit;

        const chefs = await HomeChef.find({ status: 'Pending' })
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await HomeChef.countDocuments({ status: 'Pending' });

        res.json({
            success: true,
            data: chefs,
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

// Update meal plan
exports.updateMealPlan = async (req, res, next) => {
    try {
        const chefId = req.params.id;
        const { mealPlan, festivalMeals, subscriptionFee } = req.body;

        const updateData = {};
        if (mealPlan) updateData.mealPlan = mealPlan;
        if (festivalMeals) updateData.festivalMeals = festivalMeals;
        if (subscriptionFee) updateData.subscriptionFee = subscriptionFee;

        const chef = await HomeChef.findByIdAndUpdate(
            chefId,
            updateData,
            { new: true, runValidators: true }
        );

        if (!chef) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Meal plan updated successfully',
            data: chef
        });
    } catch (error) {
        next(error);
    }
};

// Approve chef (Admin only)
exports.approveChef = async (req, res, next) => {
    try {
        const chefId = req.params.id;

        const chef = await HomeChef.findByIdAndUpdate(
            chefId,
            {
                status: 'Approved',
                approvedAt: new Date()
            },
            { new: true }
        );

        if (!chef) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        // Update associated user if exists
        if (chef.userId) {
            await User.findByIdAndUpdate(chef.userId, { status: 'active' });
        }

        res.json({
            success: true,
            message: 'Chef approved successfully',
            data: chef
        });
    } catch (error) {
        next(error);
    }
};

// Reject chef (Admin only)
exports.rejectChef = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const chef = await HomeChef.findByIdAndUpdate(
            id,
            {
                status: 'Rejected',
                rejectionReason: reason || 'No reason provided',
                rejectedAt: new Date()
            },
            { new: true }
        );

        if (!chef) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Chef rejected',
            data: chef
        });
    } catch (error) {
        next(error);
    }
};

// Update chef profile
exports.updateChefProfile = async (req, res, next) => {
    try {
        const chefId = req.params.id;
        const { bio, heroImage, phone, location } = req.body;

        const updateData = {};
        if (bio) updateData.bio = bio;
        if (heroImage) updateData.heroImage = heroImage;
        if (phone) updateData.phone = phone;
        if (location) updateData.location = location;

        const chef = await HomeChef.findByIdAndUpdate(
            chefId,
            updateData,
            { new: true, runValidators: true }
        );

        if (!chef) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: chef
        });
    } catch (error) {
        next(error);
    }
};
