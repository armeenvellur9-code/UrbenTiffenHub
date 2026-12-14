/**
 * Analytics Routes
 * Dashboard and business intelligence endpoints
 */

const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

/**
 * Admin routes
 */

// Get dashboard analytics
router.get(
  '/dashboard',
  authMiddleware,
  roleMiddleware('admin', 'moderator', 'viewer'),
  analyticsController.getDashboardAnalytics
);

// Get revenue analytics
router.get(
  '/revenue',
  authMiddleware,
  roleMiddleware('admin', 'moderator'),
  analyticsController.getRevenueAnalytics
);

// Get user analytics
router.get(
  '/users',
  authMiddleware,
  roleMiddleware('admin', 'moderator', 'viewer'),
  analyticsController.getUserAnalytics
);

/**
 * Chef routes
 */

// Get chef analytics
router.get(
  '/chef/:chefId',
  authMiddleware,
  analyticsController.getChefAnalytics
);

module.exports = router;
