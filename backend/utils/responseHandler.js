/**
 * API Response Utilities
 * Standardized response format functions
 */

const successResponse = (res, statusCode, message, data = null) => {
    res.status(statusCode).json({
        success: true,
        message,
        ...(data && { data })
    });
};

const errorResponse = (res, statusCode, message, errors = null) => {
    res.status(statusCode).json({
        success: false,
        message,
        ...(errors && { errors })
    });
};

const paginatedResponse = (res, statusCode, message, data, pagination) => {
    res.status(statusCode).json({
        success: true,
        message,
        data,
        pagination
    });
};

module.exports = {
    successResponse,
    errorResponse,
    paginatedResponse
};
