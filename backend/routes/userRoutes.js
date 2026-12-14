/**
 * User Routes
 * Routes for user management
 */

const express = require('express');
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

// Get current user stats (any authenticated user)
router.get('/stats', userController.getUserStats);

// Get user profile
router.get('/profile', userController.getUserProfile);
router.get('/:id', userController.getUserProfile);

// Update own profile
router.put('/profile', userController.updateUserProfile);

// Change password
router.put('/change-password', userController.changePassword);

// Admin routes
router.get('/', roleMiddleware('admin'), userController.getAllUsers);
router.delete('/:id', roleMiddleware('admin'), userController.deleteUser);

module.exports = router;
