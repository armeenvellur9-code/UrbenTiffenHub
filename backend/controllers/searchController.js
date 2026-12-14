/**
 * Search & Filter Controller
 * Advanced search and filtering for chefs and orders
 */

const HomeChef = require('../models/HomeChef');
const Order = require('../models/Order');
const Rating = require('../models/Rating');

/**
 * Search chefs with filters
 * GET /api/search/chefs?q=query&minRating=x&maxPrice=y&cuisine=z&page=1&limit=12
 */
exports.searchChefs = async (req, res) => {
  try {
    const {
      q = '',
      minRating = 0,
      maxPrice = 10000,
      cuisine = '',
      location = '',
      page = 1,
      limit = 12,
    } = req.query;

    // Build search query
    const query = { status: 'Approved' };

    // Text search
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { bio: { $regex: q, $options: 'i' } },
        { speciality: { $regex: q, $options: 'i' } },
      ];
    }

    // Rating filter
    if (minRating) {
      query.averageRating = { $gte: parseFloat(minRating) };
    }

    // Price filter
    if (maxPrice) {
      query.subscriptionFee = { $lte: parseFloat(maxPrice) };
    }

    // Cuisine filter
    if (cuisine) {
      query.cuisine = { $regex: cuisine, $options: 'i' };
    }

    // Location filter
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const chefs = await HomeChef.find(query)
      .sort({ averageRating: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await HomeChef.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        chefs,
        pagination: {
          current: pageNum,
          total: Math.ceil(total / limitNum),
          count: chefs.length,
          limit: limitNum,
        },
      },
    });
  } catch (error) {
    console.error('Search chefs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search chefs',
    });
  }
};

/**
 * Get featured chefs
 * GET /api/search/featured?limit=6
 */
exports.getFeaturedChefs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 6;

    // Get top-rated chefs with high order count
    const chefs = await HomeChef.find({ status: 'Approved' })
      .sort({
        averageRating: -1,
        totalOrders: -1,
      })
      .limit(limit);

    res.status(200).json({
      success: true,
      data: {
        chefs,
      },
    });
  } catch (error) {
    console.error('Get featured chefs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get featured chefs',
    });
  }
};

/**
 * Get trending chefs
 * GET /api/search/trending?limit=8
 */
exports.getTrendingChefs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 8;

    // Get chefs with most recent orders
    const chefs = await HomeChef.find({ status: 'Approved' })
      .sort({
        updatedAt: -1,
        averageRating: -1,
      })
      .limit(limit);

    res.status(200).json({
      success: true,
      data: {
        chefs,
      },
    });
  } catch (error) {
    console.error('Get trending chefs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get trending chefs',
    });
  }
};

/**
 * Search orders with filters
 * GET /api/search/orders?status=x&chefId=y&page=1&limit=10
 */
exports.searchOrders = async (req, res) => {
  try {
    const { status = '', chefId = '', page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Build query based on role
    const query = {};

    if (userRole === 'customer') {
      query.customerId = userId;
    } else if (userRole === 'chef') {
      query.chefId = userId;
    }
    // Admin can see all

    // Status filter
    if (status) {
      query.status = status;
    }

    // Chef filter (for admin)
    if (chefId && userRole === 'admin') {
      query.chefId = chefId;
    }

    // Pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Execute query
    const orders = await Order.find(query)
      .populate('customerId', 'name email phone')
      .populate('chefId', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Order.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          current: pageNum,
          total: Math.ceil(total / limitNum),
          count: orders.length,
          limit: limitNum,
        },
      },
    });
  } catch (error) {
    console.error('Search orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search orders',
    });
  }
};

/**
 * Get recommendations based on user profile
 * GET /api/search/recommendations?userId=xxx
 */
exports.getRecommendations = async (req, res) => {
  try {
    const { userId } = req.query;

    // Get user's rating patterns
    const userRatings = await Rating.find({ customerId: userId });

    // Get average rating given by user
    const avgRating =
      userRatings.reduce((sum, r) => sum + r.stars, 0) / userRatings.length || 0;

    // Get similar rated chefs
    const recommendedChefs = await HomeChef.find({
      status: 'Approved',
      averageRating: { $gte: avgRating - 0.5, $lte: avgRating + 0.5 },
    })
      .sort({ averageRating: -1 })
      .limit(8);

    res.status(200).json({
      success: true,
      data: {
        recommendations: recommendedChefs,
      },
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recommendations',
    });
  }
};

/**
 * Get advanced filters options
 * GET /api/search/filters
 */
exports.getFilterOptions = async (req, res) => {
  try {
    // Get price range
    const priceRange = await HomeChef.aggregate([
      { $match: { status: 'Approved' } },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$subscriptionFee' },
          maxPrice: { $max: '$subscriptionFee' },
        },
      },
    ]);

    // Get unique cuisines
    const cuisines = await HomeChef.distinct('cuisine', {
      status: 'Approved',
    });

    // Get unique locations
    const locations = await HomeChef.distinct('location', {
      status: 'Approved',
    });

    // Get rating ranges
    const ratingRanges = [
      { label: '4.5+', value: 4.5 },
      { label: '4.0+', value: 4.0 },
      { label: '3.5+', value: 3.5 },
      { label: '3.0+', value: 3.0 },
    ];

    // Get order statuses
    const orderStatuses = [
      'Pending',
      'Accepted',
      'Preparing',
      'Ready',
      'Delivered',
      'Cancelled',
    ];

    res.status(200).json({
      success: true,
      data: {
        priceRange: priceRange[0] || { minPrice: 100, maxPrice: 10000 },
        cuisines: cuisines.filter(Boolean),
        locations: locations.filter(Boolean),
        ratingRanges,
        orderStatuses,
      },
    });
  } catch (error) {
    console.error('Get filter options error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get filter options',
    });
  }
};

/**
 * Get popular dishes/meal plans
 * GET /api/search/popular-meals
 */
exports.getPopularMeals = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    // Get most ordered meal plans
    const popularMeals = await Order.aggregate([
      {
        $group: {
          _id: '$foodItem',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);

    res.status(200).json({
      success: true,
      data: {
        meals: popularMeals,
      },
    });
  } catch (error) {
    console.error('Get popular meals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get popular meals',
    });
  }
};
