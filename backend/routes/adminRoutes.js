const express = require('express');
const { body, query, param } = require('express-validator');
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get(
    '/dashboard/stats',
    roleMiddleware('admin', 'moderator', 'viewer'),
    adminController.getDashboardStats
);

router.get(
    '/dashboard/trends',
    roleMiddleware('admin', 'moderator', 'viewer'),
    adminController.getDashboardTrends
);

router.get(
    '/users',
    roleMiddleware('admin', 'moderator', 'viewer'),
    [
        query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
        query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('sortOrder must be asc or desc'),
        validate
    ],
    adminController.getUsers
);

router.post(
    '/users',
    roleMiddleware('admin', 'moderator'),
    [
        body('name').trim().isLength({ min: 2 }).withMessage('name is required'),
        body('email').isEmail().normalizeEmail().withMessage('valid email is required'),
        body('phone').matches(/^[0-9]{10,15}$/).withMessage('phone must be 10-15 digits'),
        body('password').isLength({ min: 6 }).withMessage('password must be at least 6 chars'),
        body('role')
            .optional()
            .isIn(['customer', 'chef', 'admin', 'moderator', 'viewer'])
            .withMessage('invalid role'),
        body('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('invalid status'),
        validate
    ],
    adminController.createUser
);

router.put(
    '/users/:id',
    roleMiddleware('admin', 'moderator'),
    [
        param('id').isMongoId().withMessage('invalid user id'),
        body('name').optional().trim().isLength({ min: 2 }).withMessage('name must be >= 2 chars'),
        body('phone').optional().matches(/^[0-9]{10,15}$/).withMessage('phone must be 10-15 digits'),
        body('role')
            .optional()
            .isIn(['customer', 'chef', 'admin', 'moderator', 'viewer'])
            .withMessage('invalid role'),
        body('status').optional().isIn(['active', 'inactive', 'suspended']).withMessage('invalid status'),
        validate
    ],
    adminController.updateUser
);

router.delete(
    '/users/:id',
    roleMiddleware('admin'),
    [param('id').isMongoId().withMessage('invalid user id'), validate],
    adminController.deleteUser
);

router.get(
    '/activity-logs',
    roleMiddleware('admin', 'moderator', 'viewer'),
    [
        query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
        query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
        validate
    ],
    adminController.getActivityLogs
);

router.get(
    '/system-status',
    roleMiddleware('admin', 'moderator', 'viewer'),
    adminController.getSystemStatus
);

module.exports = router;
