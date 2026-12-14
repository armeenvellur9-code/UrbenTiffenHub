/**
 * Rating Routes
 * Routes for chef ratings and reviews
 */

const express = require('express');
const ratingController = require('../controllers/ratingController');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Create or update rating
router.post('/', ratingController.createOrUpdateRating);

// Get ratings for a chef
router.get('/chef/:chefId', ratingController.getChefRatings);

// Get customer's rating for a chef
router.get('/chef/:chefId/my-rating', ratingController.getCustomerRating);

// Admin routes
router.get('/', roleMiddleware('admin'), ratingController.getAllRatings);
router.delete('/:id', roleMiddleware('admin'), ratingController.deleteRating);

module.exports = router;
