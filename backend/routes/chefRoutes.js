/**
 * HomeChef Routes
 * Routes for chef profiles and management
 */

const express = require('express');
const chefController = require('../controllers/chefController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

// Public routes
router.get('/', chefController.getAllChefs);
router.get('/:id', chefController.getChefById);

// Protected routes
router.use(authMiddleware);

// Chef updates own profile
router.put('/:id/profile', chefController.updateChefProfile);

// Chef updates meal plan
router.put('/:id/meal-plan', chefController.updateMealPlan);

// Admin only routes
router.get('/approvals/pending', roleMiddleware('admin'), chefController.getPendingApprovals);
router.post('/:id/approve', roleMiddleware('admin'), chefController.approveChef);
router.post('/:id/reject', roleMiddleware('admin'), chefController.rejectChef);

module.exports = router;
