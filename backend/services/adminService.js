const os = require('os');
const User = require('../models/User');
const Order = require('../models/Order');
const HomeChef = require('../models/HomeChef');
const ActivityLog = require('../models/ActivityLog');

const parsePositiveInt = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

const buildPagination = (page, limit, maxLimit = 100) => {
    const safePage = parsePositiveInt(page, 1);
    const safeLimit = Math.min(parsePositiveInt(limit, 10), maxLimit);
    const skip = (safePage - 1) * safeLimit;

    return {
        page: safePage,
        limit: safeLimit,
        skip
    };
};

const getDashboardStats = async () => {
    const [
        totalUsers,
        activeUsers,
        admins,
        moderators,
        viewers,
        chefs,
        approvedChefs,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        totalRevenueAgg,
        pendingChefApprovals,
        lastActions
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ status: 'active' }),
        User.countDocuments({ role: 'admin' }),
        User.countDocuments({ role: 'moderator' }),
        User.countDocuments({ role: 'viewer' }),
        User.countDocuments({ role: 'chef' }),
        HomeChef.countDocuments({ status: 'Approved' }),
        Order.countDocuments(),
        Order.countDocuments({ status: 'Pending' }),
        Order.countDocuments({ status: 'Delivered' }),
        Order.aggregate([
            { $match: { status: 'Delivered' } },
            { $group: { _id: null, total: { $sum: '$totalPrice' } } }
        ]),
        HomeChef.countDocuments({ status: 'Pending' }),
        ActivityLog.find()
            .sort({ createdAt: -1 })
            .limit(8)
            .select('action entityType actorRole createdAt metadata')
    ]);

    return {
        summary: {
            users: totalUsers,
            activeUsers,
            chefs,
            approvedChefs,
            orders: totalOrders,
            pendingOrders,
            deliveredOrders,
            revenue: totalRevenueAgg[0]?.total || 0,
            pendingChefApprovals,
            adminUsers: admins,
            moderatorUsers: moderators,
            viewerUsers: viewers
        },
        recentActivity: lastActions
    };
};

const getDashboardTrends = async () => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [userGrowth, orderTrend, activityTrend] = await Promise.all([
        User.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    users: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]),
        Order.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    orders: { $sum: 1 },
                    revenue: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'Delivered'] }, '$totalPrice', 0]
                        }
                    }
                }
            },
            { $sort: { _id: 1 } }
        ]),
        ActivityLog.aggregate([
            { $match: { createdAt: { $gte: thirtyDaysAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    events: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ])
    ]);

    return {
        userGrowth,
        orderTrend,
        activityTrend
    };
};

const listUsers = async (query) => {
    const {
        page = 1,
        limit = 10,
        role,
        status,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
    } = query;

    const { page: safePage, limit: safeLimit, skip } = buildPagination(page, limit);
    const filter = {};

    if (role) {
        filter.role = role;
    }

    if (status) {
        filter.status = status;
    }

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
            { phone: { $regex: search, $options: 'i' } }
        ];
    }

    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortDirection };

    const [users, total] = await Promise.all([
        User.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(safeLimit),
        User.countDocuments(filter)
    ]);

    return {
        users,
        pagination: {
            total,
            page: safePage,
            limit: safeLimit,
            pages: Math.ceil(total / safeLimit)
        }
    };
};

const createUser = async (payload) => {
    const user = await User.create(payload);
    return user;
};

const updateUser = async (id, payload) => {
    const user = await User.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true
    });

    return user;
};

const deleteUser = async (id) => {
    const user = await User.findByIdAndDelete(id);

    if (user?.role === 'chef') {
        await HomeChef.deleteOne({ userId: id });
    }

    return user;
};

const listActivityLogs = async (query) => {
    const {
        page = 1,
        limit = 20,
        action,
        actorRole,
        entityType,
        search
    } = query;

    const { page: safePage, limit: safeLimit, skip } = buildPagination(page, limit);
    const filter = {};

    if (action) {
        filter.action = action;
    }

    if (actorRole) {
        filter.actorRole = actorRole;
    }

    if (entityType) {
        filter.entityType = entityType;
    }

    if (search) {
        filter.$or = [
            { action: { $regex: search, $options: 'i' } },
            { entityType: { $regex: search, $options: 'i' } }
        ];
    }

    const [logs, total] = await Promise.all([
        ActivityLog.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(safeLimit),
        ActivityLog.countDocuments(filter)
    ]);

    return {
        logs,
        pagination: {
            total,
            page: safePage,
            limit: safeLimit,
            pages: Math.ceil(total / safeLimit)
        }
    };
};

const createActivityLog = async (data) => {
    return ActivityLog.create(data);
};

const getSystemStatus = async () => {
    const [dbUsers, dbOrders] = await Promise.all([
        User.estimatedDocumentCount(),
        Order.estimatedDocumentCount()
    ]);

    return {
        uptimeSeconds: Math.floor(process.uptime()),
        memoryUsage: process.memoryUsage(),
        nodeVersion: process.version,
        platform: process.platform,
        loadAverage: os.loadavg(),
        hostname: os.hostname(),
        dataHealth: {
            users: dbUsers,
            orders: dbOrders
        }
    };
};

module.exports = {
    buildPagination,
    getDashboardStats,
    getDashboardTrends,
    listUsers,
    createUser,
    updateUser,
    deleteUser,
    listActivityLogs,
    createActivityLog,
    getSystemStatus
};
