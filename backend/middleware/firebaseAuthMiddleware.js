/**
 * Updated Authentication Middleware for Firebase
 * Replace or update your existing authMiddleware.js
 */

const { auth } = require('../config/firebase');
const logger = require('../utils/logger');

/**
 * Verify Firebase ID Token
 * Middleware to authenticate requests using Firebase ID tokens
 */
async function verifyFirebaseToken(req, res, next) {
  try {
    // Get token from Authorization header
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No authentication token provided'
      });
    }

    // Verify token with Firebase
    const decodedToken = await auth.verifyIdToken(token);

    // Attach decoded token to request
    req.user = decodedToken;
    req.uid = decodedToken.uid;

    logger.info(`✅ Token verified for user: ${decodedToken.email}`);
    next();
  } catch (error) {
    logger.error(`❌ Token verification failed: ${error.message}`);

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      error: error.message
    });
  }
}

/**
 * Optional: Check if user has specific role
 */
function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.uid) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }

      // In production, fetch user role from Firestore
      // For now, you can get it from custom claims or Firestore
      const role = req.user.role || 'user';

      if (!allowedRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          message: `Access denied. Required roles: ${allowedRoles.join(', ')}`
        });
      }

      next();
    } catch (error) {
      logger.error(`❌ Role check failed: ${error.message}`);
      res.status(500).json({
        success: false,
        message: 'Role verification failed'
      });
    }
  };
}

module.exports = {
  verifyFirebaseToken,
  requireRole
};
