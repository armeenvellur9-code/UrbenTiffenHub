/**
 * Validation Middleware
 * Request validation and sanitization
 */

const { body, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// Email validation
const validateEmail = body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Invalid email format');

// Password validation
const validatePassword = body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long');

// Name validation
const validateName = body('name')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Name must be at least 2 characters');

// Phone validation
const validatePhone = body('phone')
    .matches(/^[0-9]{10,15}$/)
    .withMessage('Phone must be 10-15 digits');

// Location validation
const validateLocation = body('location')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Location must be at least 2 characters');

const validateUserRole = body('role')
    .optional()
    .isIn(['admin', 'moderator', 'viewer', 'customer', 'chef'])
    .withMessage('Invalid role');

const validateUserStatus = body('status')
    .optional()
    .isIn(['active', 'inactive', 'suspended'])
    .withMessage('Invalid status');

const validatePagination = [
    query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100')
];

module.exports = {
    validate,
    validateEmail,
    validatePassword,
    validateName,
    validatePhone,
    validateLocation,
    validateUserRole,
    validateUserStatus,
    validatePagination
};
