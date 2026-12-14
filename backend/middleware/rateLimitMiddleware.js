/**
 * Rate-limit presets used by the API.
 */

const rateLimit = require('express-rate-limit');

const buildLimiter = (windowMs, max, message) => {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
            success: false,
            message
        }
    });
};

const apiRateLimiter = buildLimiter(
    15 * 60 * 1000,
    300,
    'Too many requests from this IP, please try again later.'
);

const authRateLimiter = buildLimiter(
    15 * 60 * 1000,
    20,
    'Too many authentication attempts, please wait and try again.'
);

module.exports = {
    apiRateLimiter,
    authRateLimiter
};
