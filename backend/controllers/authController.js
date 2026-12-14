/**
 * Authentication Controller
 * Handles user registration, login, and token generation
 */

const User = require('../models/User');
const HomeChef = require('../models/HomeChef');
const jwt = require('jsonwebtoken');
const { MESSAGES } = require('../config/constants');
const DatabaseHelper = require('../services/databaseHelper');

// Generate JWT Token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

// Register User (Customer)
exports.registerCustomer = async (req, res, next) => {
    try {
        const { name, email, phone, password } = req.body;

        // Validation
        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: MESSAGES.DUPLICATE_EMAIL
            });
        }

        // Create user
        const user = await User.create({
            name,
            email: email.toLowerCase(),
            phone,
            password,
            role: 'customer',
            status: 'active'
        });

        // Generate token
        const token = generateToken(user);

        res.status(201).json({
            success: true,
            message: 'Customer registered successfully',
            token,
            user: user.toJSON()
        });
    } catch (error) {
        next(error);
    }
};

// Register HomeChef
exports.registerChef = async (req, res, next) => {
    try {
        const { name, email, phone, location, password } = req.body;

        // Validation
        if (!name || !email || !phone || !location || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: MESSAGES.DUPLICATE_EMAIL
            });
        }

        // Create user
        const user = await User.create({
            name,
            email: email.toLowerCase(),
            phone,
            password,
            role: 'chef',
            status: 'active'
        });

        // Create HomeChef profile
        const homeChef = await HomeChef.create({
            userId: user._id,
            name,
            email: user.email,
            phone,
            location,
            status: 'Pending' // Awaiting admin approval
        });

        // Generate token
        const token = generateToken(user);

        res.status(201).json({
            success: true,
            message: 'Chef registered successfully. Awaiting admin approval.',
            token,
            user: user.toJSON(),
            chef: homeChef
        });
    } catch (error) {
        next(error);
    }
};

// Login
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find user and select password
        const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: MESSAGES.INVALID_CREDENTIALS
            });
        }

        // Check if user is active
        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: 'Your account is not active'
            });
        }

        // Compare password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: MESSAGES.INVALID_CREDENTIALS
            });
        }

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Persist login details in Firebase for cross-system tracking
        try {
            await DatabaseHelper.saveUserData(String(user._id), {
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                status: user.status,
                lastLogin: user.lastLogin
            });

            await DatabaseHelper.saveOperationRecord('USER_LOGIN', {
                userId: String(user._id),
                email: user.email,
                role: user.role,
                source: 'api-auth-login'
            }, String(user._id));
        } catch (firebaseError) {
            // Login should still succeed even if Firebase is temporarily unavailable.
            console.warn('Firebase login persistence warning:', firebaseError.message);
        }

        // Generate token
        const token = generateToken(user);

        // Get chef profile if user is chef
        let chefData = null;
        if (user.role === 'chef') {
            chefData = await HomeChef.findOne({ userId: user._id });
        }

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: user.toJSON(),
            ...(chefData && { chef: chefData })
        });
    } catch (error) {
        next(error);
    }
};

// Log legacy client-side login events to Firebase
exports.logClientLogin = async (req, res, next) => {
    try {
        const { email, name, role, userId, loginMethod, source } = req.body;

        if (!email && !name && !userId) {
            return res.status(400).json({
                success: false,
                message: 'At least one of email, name, or userId is required'
            });
        }

        const resolvedUserId = String(userId || (email ? email.toLowerCase() : `legacy-${Date.now()}`));

        try {
            await DatabaseHelper.saveUserData(resolvedUserId, {
                name: name || 'Unknown',
                email: email || null,
                role: role || 'customer',
                source: source || 'legacy-client',
                lastLogin: new Date().toISOString()
            });

            await DatabaseHelper.saveOperationRecord('CLIENT_LOGIN_CAPTURED', {
                email: email || null,
                name: name || null,
                role: role || 'customer',
                loginMethod: loginMethod || 'legacy-localstorage',
                source: source || 'legacy-client'
            }, resolvedUserId);
        } catch (firebaseError) {
            console.warn('Firebase client-login persistence warning:', firebaseError.message);
        }

        return res.json({
            success: true,
            message: 'Client login captured'
        });
    } catch (error) {
        return next(error);
    }
};

// Get current user
exports.getCurrentUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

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

// Refresh token
exports.refreshToken = (req, res) => {
    try {
        const token = generateToken(req.user);

        res.json({
            success: true,
            message: 'Token refreshed successfully',
            token
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to refresh token'
        });
    }
};

// Logout (frontend should delete the token)
exports.logout = (req, res) => {
    res.json({
        success: true,
        message: 'Logged out successfully. Please delete token from client.'
    });
};
