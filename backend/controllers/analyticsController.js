/**
 * Analytics Controller
 * Dashboard analytics and business intelligence
 */

const Order = require('../models/Order');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const HomeChef = require('../models/HomeChef');
const Rating = require('../models/Rating');

/**
 * Get dashboard analytics (admin only)
 * GET /api/analytics/dashboard
 */
exports.getDashboardAnalytics = async (req, res) => {
  try {
    // Get metrics
    const totalUsers = await User.countDocuments();
    const totalChefs = await HomeChef.countDocuments({ status: 'Approved' });
    const totalOrders = await Order.countDocuments();
    const totalRevenue = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]);
    const activeSubscriptions = await Subscription.countDocuments({
      status: 'active',
    });

    // Order status breakdown
    const orderStatusBreakdown = await Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Top rated chefs
    const topChefs = await HomeChef.find({ status: 'Approved' })
      .sort({ averageRating: -1 })
      .limit(5)
      .select('name averageRating totalRatings totalOrders');

    // Recent orders
    const recentOrders = await Order.find()
      .populate('customerId', 'name email phone')
      .populate('chefId', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    // Revenue trend (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const revenueTrend = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalUsers,
          totalChefs,
          totalOrders,
          totalRevenue: totalRevenue[0]?.total || 0,
          activeSubscriptions,
        },
        orderStatusBreakdown,
        topChefs,
        recentOrders,
        revenueTrend,
      },
    });
  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard analytics',
    });
  }
};

/**
 * Get chef analytics
 * GET /api/analytics/chef/:chefId
 */
exports.getChefAnalytics = async (req, res) => {
  try {
    const { chefId } = req.params;

    // Chef details
    const chef = await HomeChef.findById(chefId);
    if (!chef) {
      return res.status(404).json({
        success: false,
        message: 'Chef not found',
      });
    }

    // Chef statistics
    const totalOrders = await Order.countDocuments({ chefId });
    const completedOrders = await Order.countDocuments({
      chefId,
      status: 'Delivered',
    });
    const activeOrders = await Order.countDocuments({
      chefId,
      status: { $in: ['Accepted', 'Preparing'] },
    });
    const cancelledOrders = await Order.countDocuments({
      chefId,
      status: 'Cancelled',
    });

    // Revenue
    const revenueData = await Order.aggregate([
      { $match: { chefId: chef._id, paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } },
    ]);

    // Subscribers
    const totalSubscribers = await Subscription.countDocuments({
      chefId,
      status: 'active',
    });

    // Ratings
    const ratings = await Rating.find({ chefId });

    // Recent orders
    const recentOrders = await Order.find({ chefId })
      .populate('customerId', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(10);

    // Weekly statistics
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const weeklyStats = await Order.aggregate([
      {
        $match: {
          chefId: chef._id,
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          orders: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        chef: {
          id: chef._id,
          name: chef.name,
          email: chef.email,
          averageRating: chef.averageRating,
          totalRatings: chef.totalRatings,
        },
        statistics: {
          totalOrders,
          completedOrders,
          activeOrders,
          cancelledOrders,
          completionRate:
            totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(2) : 0,
          totalRevenue: revenueData[0]?.total || 0,
          totalSubscribers,
          averageOrderValue:
            totalOrders > 0
              ? ((revenueData[0]?.total || 0) / totalOrders).toFixed(2)
              : 0,
        },
        recentOrders,
        weeklyStats,
        ratings: {
          total: ratings.length,
          average: chef.averageRating,
          distribution: {
            five: ratings.filter((r) => r.stars === 5).length,
            four: ratings.filter((r) => r.stars === 4).length,
            three: ratings.filter((r) => r.stars === 3).length,
            two: ratings.filter((r) => r.stars === 2).length,
            one: ratings.filter((r) => r.stars === 1).length,
          },
        },
      },
    });
  } catch (error) {
    console.error('Chef analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get chef analytics',
    });
  }
};

/**
 * Get revenue analytics
 * GET /api/analytics/revenue?startDate=x&endDate=y
 */
exports.getRevenueAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Revenue by chef
    const revenueByChef = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$chefId',
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    // Populate chef details
    const revenueWithChefs = await Promise.all(
      revenueByChef.map(async (item) => {
        const chef = await HomeChef.findById(item._id).select('name email');
        return {
          ...item,
          chefName: chef?.name,
          chefEmail: chef?.email,
        };
      })
    );

    // Daily revenue trend
    const dailyRevenue = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Payment method breakdown
    const paymentMethods = await Order.aggregate([
      {
        $match: {
          paymentStatus: 'paid',
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$paymentMethod',
          total: { $sum: '$totalPrice' },
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        period: {
          from: startDate,
          to: endDate,
        },
        revenueByChef: revenueWithChefs,
        dailyRevenue,
        paymentMethods,
        summary: {
          totalRevenue: revenueWithChefs.reduce((sum, item) => sum + item.revenue, 0),
          totalOrders: revenueWithChefs.reduce(
            (sum, item) => sum + item.orders,
            0
          ),
          averageOrderValue:
            revenueWithChefs.reduce((sum, item) => sum + item.revenue, 0) /
            (revenueWithChefs.reduce((sum, item) => sum + item.orders, 0) || 1),
        },
      },
    });
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get revenue analytics',
    });
  }
};

/**
 * Get user analytics
 * GET /api/analytics/users
 */
exports.getUserAnalytics = async (req, res) => {
  try {
    // User growth (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const userGrowth = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // User distribution by role
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        userGrowth,
        usersByRole,
      },
    });
  } catch (error) {
    console.error('User analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user analytics',
    });
  }
};
