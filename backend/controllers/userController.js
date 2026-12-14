/**
 * User Controller
 * Handles user profile and management operations
 */

const User = require('../models/User');
const HomeChef = require('../models/HomeChef');
const { MESSAGES } = require('../config/constants');

// Get all users (Admin only)
exports.getAllUsers = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, role, status } = req.query;

        const filter = {};
        if (role) filter.role = role;
        if (status) filter.status = status;

        const skip = (page - 1) * limit;

        const users = await User.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await User.countDocuments(filter);

        res.json({
            success: true,
            data: users,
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

// Get user profile
exports.getUserProfile = async (req, res, next) => {
    try {
        const userId = req.params.id || req.user.id;

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            user: user.toJSON()
        });
    } catch (error) {
        next(error);
    }
};

// Update user profile
exports.updateUserProfile = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { name, phone, address, profileImage } = req.body;

        const updateData = {};
        if (name) updateData.name = name;
        if (phone) updateData.phone = phone;
        if (address) updateData.address = address;
        if (profileImage) updateData.profileImage = profileImage;

        const user = await User.findByIdAndUpdate(
            userId,
            updateData,
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: user.toJSON()
        });
    } catch (error) {
        next(error);
    }
};

// Change password
exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password and new password are required'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 6 characters'
            });
        }

        const user = await User.findById(req.user.id).select('+password');

        // Verify current password
        const isValid = await user.comparePassword(currentPassword);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: 'Password updated successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Delete user
exports.deleteUser = async (req, res, next) => {
    try {
        const userId = req.params.id;

        const user = await User.findByIdAndDelete(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        // Delete associated chef profile if exists
        if (user.role === 'chef') {
            await HomeChef.deleteOne({ userId: userId });
        }

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get user statistics
exports.getUserStats = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const stats = {
            totalUsers: await User.countDocuments(),
            activeUsers: await User.countDocuments({ status: 'active' }),
            totalCustomers: await User.countDocuments({ role: 'customer' }),
            totalChefs: await User.countDocuments({ role: 'chef' }),
            totalAdmins: await User.countDocuments({ role: 'admin' }),
            suspendedUsers: await User.countDocuments({ status: 'suspended' })
        };

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        next(error);
    }
};
