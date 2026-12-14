/**
 * Error Handler Middleware
 * Centralized error handling for the application
 */

const errorHandler = (error, req, res, next) => {
    console.error('Error:', error);

    // Default error response
    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal Server Error';

    // Mongoose validation error
    if (error.name === 'ValidationError') {
        statusCode = 400;
        const errors = Object.values(error.errors).map(err => err.message);
        message = errors.join(', ');
    }

    // Mongoose duplicate key error
    if (error.code === 11000) {
        statusCode = 400;
        const field = Object.keys(error.keyValue)[0];
        message = `${field} already exists`;
    }

    // JWT errors
    if (error.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid token';
    }

    if (error.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token has expired';
    }

    // MongoDB Cast error
    if (error.name === 'CastError') {
        statusCode = 400;
        message = `Invalid ${error.path}`;
    }

    // Send error response
    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
};

module.exports = errorHandler;
