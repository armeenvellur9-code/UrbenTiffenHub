/**
 * Operation Logging Middleware
 * Logs all API operations to Firebase for audit trail and data persistence
 */

const logger = require('../utils/logger');

/**
 * Middleware to log all API operations to Firebase
 */
async function operationLoggingMiddleware(req, res, next) {
  const startTime = Date.now();
  
  // Capture response data
  const originalJson = res.json;
  res.json = function(data) {
    const duration = Date.now() - startTime;
    
    // Log to Firebase (async, don't wait)
    logOperationToFirebase({
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration,
      timestamp: new Date().toISOString(),
      userId: req.user?.uid || req.user?.id || null,
      body: sanitizeData(req.body),
      response: sanitizeData(data),
      ip: req.ip,
      userAgent: req.get('user-agent')
    }).catch(err => {
      logger.error(`Failed to log operation: ${err.message}`);
    });

    // Call original json method
    return originalJson.call(this, data);
  };

  next();
}

/**
 * Log operation to Firebase
 */
async function logOperationToFirebase(operation) {
  try {
    const { admin, db } = require('../config/firebase');
    
    if (!admin || !db) {
      logger.warn('Firebase not initialized, skipping operation log');
      return;
    }

    // Save to Firestore
    await db.collection('operation_logs').add({
      ...operation,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    logger.info(`✅ Operation logged: ${operation.method} ${operation.path} (${operation.status})`);
  } catch (error) {
    logger.error(`Failed to log operation to Firebase: ${error.message}`);
    // Don't throw - continue execution even if logging fails
  }
}

/**
 * Sanitize sensitive data from logs
 */
function sanitizeData(data) {
  if (!data) return null;

  const sanitized = JSON.parse(JSON.stringify(data));
  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'credit_card'];

  function removeSensitive(obj) {
    if (typeof obj !== 'object' || obj === null) return;

    for (const key in obj) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
        obj[key] = '***REDACTED***';
      } else if (typeof obj[key] === 'object') {
        removeSensitive(obj[key]);
      }
    }
  }

  removeSensitive(sanitized);
  return sanitized;
}

/**
 * Error logging middleware
 */
async function errorLoggingMiddleware(err, req, res, next) {
  try {
    const { admin, db } = require('../config/firebase');

    if (admin && db) {
      await db.collection('error_logs').add({
        error: err.message,
        stack: err.stack,
        method: req.method,
        path: req.path,
        status: err.status || 500,
        userId: req.user?.uid || req.user?.id || null,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        body: sanitizeData(req.body),
        ip: req.ip
      });
    }

    logger.error(`🚨 Error logged: ${err.message}`);
  } catch (error) {
    logger.error(`Failed to log error to Firebase: ${error.message}`);
  }

  // Pass to next error handler
  next(err);
}

module.exports = {
  operationLoggingMiddleware,
  errorLoggingMiddleware,
  logOperationToFirebase
};
