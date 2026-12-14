/**
 * Logger Utility
 * Simple logging utility for debugging and monitoring
 */

const log = (level, message, data = null) => {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    console.log(`${prefix} ${message}`, data || '');
};

const logger = {
    info: (message, data) => log('info', message, data),
    error: (message, data) => log('error', message, data),
    warn: (message, data) => log('warn', message, data),
    debug: (message, data) => log('debug', message, data),
    success: (message, data) => log('success', message, data)
};

module.exports = logger;
