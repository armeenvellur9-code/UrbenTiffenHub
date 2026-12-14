#!/usr/bin/env node

/**
 * Urban Tiffin Hub - Backend Server
 * Main entry point for the Node.js/Express application
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const { Server } = require('socket.io');

// Import database connections
const connectDB = require('./config/database');

// Initialize Firebase (will log all operations)
let firebase;
try {
    firebase = require('./config/firebase');
    console.log('✅ Firebase initialized');
} catch (error) {
    console.warn('⚠️  Firebase initialization warning:', error.message);
    firebase = null;
}

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const chefRoutes = require('./routes/chefRoutes');
const orderRoutes = require('./routes/orderRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const searchRoutes = require('./routes/searchRoutes');
const adminRoutes = require('./routes/adminRoutes');
const firebaseDebugRoutes = require('./routes/firebaseDebugRoutes');
const storageRoutes = require('./routes/storageRoutes');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const authMiddleware = require('./middleware/authMiddleware');
const { apiRateLimiter, authRateLimiter } = require('./middleware/rateLimitMiddleware');
const { operationLoggingMiddleware, errorLoggingMiddleware } = require('./middleware/operationLoggingMiddleware');
const { setIO } = require('./services/socketService');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true
    }
});

setIO(io);
app.set('io', io);

io.on('connection', (socket) => {
    const role = socket.handshake.auth?.role || socket.handshake.query?.role;
    if (['admin', 'moderator', 'viewer'].includes(String(role))) {
        socket.join('admins');
    }

    socket.emit('system:connected', {
        socketId: socket.id,
        at: new Date().toISOString()
    });
});

// ==================== MIDDLEWARE ====================

// Request logging
app.use(morgan('combined'));

// Security headers
app.use(helmet());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// CORS configuration
const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'http://localhost:5500',
    'https://urben-tiffen-hub.web.app',
    'https://urben-tiffen-hub.firebaseapp.com'
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-Id']
}));

// Security middleware - Data sanitization
app.use(mongoSanitize());

// Operation logging middleware (logs all API operations to Firebase)
app.use('/api', operationLoggingMiddleware);

// Global API rate limit
app.use('/api', apiRateLimiter);

// ==================== ROUTES ====================

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        const DatabaseHelper = require('./services/databaseHelper');
        const firebaseHealth = await DatabaseHelper.checkHealth();

        res.json({
            status: 'OK',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            environment: process.env.NODE_ENV,
            firebase: firebaseHealth,
            mongodb: 'connected'
        });
    } catch (error) {
        res.status(500).json({
            status: 'ERROR',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Public routes
app.use('/api/auth', authRateLimiter, authRoutes);
app.use('/api/storage', storageRoutes);

// Protected routes (require authentication)
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/chefs', chefRoutes);
app.use('/api/orders', authMiddleware, orderRoutes);
app.use('/api/subscriptions', authMiddleware, subscriptionRoutes);
app.use('/api/ratings', authMiddleware, ratingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);

// Firebase debugging routes (monitor operations and logs)
app.use('/api/firebase-debug', firebaseDebugRoutes);

// ==================== 404 HANDLER ====================

app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
        path: req.originalUrl
    });
});

// ==================== ERROR HANDLER ====================

app.use(errorLoggingMiddleware);
app.use(errorHandler);

// ==================== DATABASE CONNECTION & SERVER START ====================

let servicesInitialized = false;

const initializeServices = async () => {
    if (servicesInitialized) {
        return;
    }

    try {
        // Verify Firebase setup
        const { verifyFirebaseSetup, printSetupInstructions } = require('./utils/firebaseSetupVerification');
        const firebaseOk = await verifyFirebaseSetup();

        if (!firebaseOk) {
            console.warn('⚠️  Firebase is not properly configured');
            console.warn('📝 Operations will be logged to console only');
            printSetupInstructions();
        }

        // Connect to MongoDB
        try {
            await connectDB();
            console.log('✅ MongoDB connected successfully');
        } catch (error) {
            console.warn('⚠️  MongoDB connection warning:', error.message);
            console.warn('   Continuing with Firebase-only mode...');
        }

        servicesInitialized = true;
    } catch (error) {
        throw error;
    }
};

const startServer = async () => {
    try {
        await initializeServices();

        // Start server
        server.listen(PORT, () => {
            console.log(`\n🚀 Server running on http://localhost:${PORT}`);
            console.log(`📡 API Ready: http://localhost:${PORT}/api`);
            console.log(`🔍 Health: http://localhost:${PORT}/api/health`);
            console.log(`\n💾 All operations are being logged to Firebase\n`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    startServer();
}

// ==================== GRACEFUL SHUTDOWN ====================

process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    process.exit(0);
});

module.exports = {
    app,
    initializeServices,
    startServer
};
