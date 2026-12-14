/**
 * Authentication Routes
 * Public routes for register and login
 */

const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { validateEmail, validatePassword, validateName, validatePhone, validate } = require('../middleware/validationMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

// Public routes
router.post('/register-customer',
    authRateLimiter,
    [validateName, validateEmail, validatePhone, validatePassword, validate],
    authController.registerCustomer
);

router.post('/register-chef',
    authRateLimiter,
    [validateName, validateEmail, validatePhone, validatePassword, validate],
    authController.registerChef
);

router.post('/login',
    authRateLimiter,
    [validateEmail, validate],
    authController.login
);

router.post('/client-login-log',
    authRateLimiter,
    authController.logClientLogin
);

// Protected routes
router.get('/me', authMiddleware, authController.getCurrentUser);
router.post('/refresh-token', authMiddleware, authController.refreshToken);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;
