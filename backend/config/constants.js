/**
 * Application Constants
 */

module.exports = {
    // User Roles
    ROLES: {
        ADMIN: 'admin',
        MODERATOR: 'moderator',
        VIEWER: 'viewer',
        CUSTOMER: 'customer',
        CHEF: 'chef'
    },

    // Chef Status
    CHEF_STATUS: {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        SUSPENDED: 'Suspended'
    },

    // Order Status
    ORDER_STATUS: {
        PENDING: 'Pending',
        ACCEPTED: 'Accepted',
        PREPARING: 'Preparing',
        READY: 'Ready',
        DELIVERED: 'Delivered',
        CANCELLED: 'Cancelled'
    },

    // Subscription Status
    SUBSCRIPTION_STATUS: {
        ACTIVE: 'active',
        INACTIVE: 'inactive',
        CANCELLED: 'cancelled',
        EXPIRED: 'expired'
    },

    // Payment Status
    PAYMENT_STATUS: {
        PAID: 'Paid',
        PENDING: 'Pending',
        FAILED: 'Failed',
        REFUNDED: 'Refunded'
    },

    // Pagination defaults
    PAGINATION: {
        DEFAULT_PAGE: 1,
        DEFAULT_LIMIT: 10,
        MAX_LIMIT: 100
    },

    // Validation
    VALIDATION: {
        MIN_PASSWORD_LENGTH: 6,
        MIN_NAME_LENGTH: 2,
        MIN_PHONE_LENGTH: 10,
        MAX_PHONE_LENGTH: 15
    },

    // Messages
    MESSAGES: {
        SUCCESS: 'Operation successful',
        ERROR: 'An error occurred',
        NOT_FOUND: 'Resource not found',
        UNAUTHORIZED: 'Unauthorized access',
        FORBIDDEN: 'Forbidden',
        DUPLICATE_EMAIL: 'Email already registered',
        INVALID_CREDENTIALS: 'Invalid email or password',
        TOKEN_EXPIRED: 'Token has expired',
        INVALID_TOKEN: 'Invalid token'
    }
};
