/**
 * Search & Filter Routes
 * Advanced search and filtering endpoints
 */

const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const authMiddleware = require('../middleware/authMiddleware');

/**
 * Public routes (no authentication required)
 */

// Search chefs
router.get('/chefs', searchController.searchChefs);

// Get featured chefs
router.get('/featured', searchController.getFeaturedChefs);

// Get trending chefs
router.get('/trending', searchController.getTrendingChefs);

// Get popular meals
router.get('/popular-meals', searchController.getPopularMeals);

// Get filter options
router.get('/filters', searchController.getFilterOptions);

/**
 * Protected routes (authentication required)
 */

// Search orders
router.get('/orders', authMiddleware, searchController.searchOrders);

// Get recommendations
router.get('/recommendations', authMiddleware, searchController.getRecommendations);

module.exports = router;
