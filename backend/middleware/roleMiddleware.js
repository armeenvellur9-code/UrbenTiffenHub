/**
 * Role-Based Access Control Middleware
 * Restricts routes based on user role
 */

const { MESSAGES } = require('../config/constants');

const roleMiddleware = (...allowedRoles) => {
    const normalizedRoles = allowedRoles.flat();

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: MESSAGES.UNAUTHORIZED
            });
        }

        if (!normalizedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: MESSAGES.FORBIDDEN,
                requiredRoles: normalizedRoles,
                userRole: req.user.role
            });
        }
        next();
    };
};

module.exports = roleMiddleware;
