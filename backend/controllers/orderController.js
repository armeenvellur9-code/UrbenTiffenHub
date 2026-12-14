/**
 * Order Controller
 * Handles order creation, updates, and management
 */

const Order = require('../models/Order');
const HomeChef = require('../models/HomeChef');
const { MESSAGES } = require('../config/constants');

// Create order
exports.createOrder = async (req, res, next) => {
    try {
        const { chefId, foodItem, quantity, price, notes, deliveryAddress } = req.body;
        const customerId = req.user.id;

        // Validation
        if (!chefId || !foodItem || !quantity || !price) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        // Get chef details
        const chef = await HomeChef.findById(chefId).populate('userId', 'name');
        if (!chef) {
            return res.status(404).json({
                success: false,
                message: 'Chef not found'
            });
        }

        // Create order
        const order = await Order.create({
            customerId,
            customerName: req.user.email, // Or get from populated user
            chefId,
            chefName: chef.name,
            foodItem,
            quantity: parseInt(quantity),
            price: parseFloat(price),
            totalPrice: parseFloat(price) * parseInt(quantity),
            notes,
            deliveryAddress,
            status: 'Pending'
        });

        // Update chef's total orders
        await HomeChef.findByIdAndUpdate(
            chefId,
            { $inc: { totalOrders: 1 } }
        );

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// Get all orders (Admin only)
exports.getAllOrders = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, status, customerId, chefId } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (customerId) filter.customerId = customerId;
        if (chefId) filter.chefId = chefId;

        const skip = (page - 1) * limit;

        const orders = await Order.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .populate('customerId', 'name email')
            .populate('chefId', 'name location');

        const total = await Order.countDocuments(filter);

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// Get customer's orders
exports.getCustomerOrders = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, status } = req.query;
        const customerId = req.user.id;

        const filter = { customerId };
        if (status) filter.status = status;

        const skip = (page - 1) * limit;

        const orders = await Order.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .populate('chefId', 'name location');

        const total = await Order.countDocuments(filter);

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// Get chef's orders
exports.getChefOrders = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, status } = req.query;
        const chefId = req.params.chefId;

        const filter = { chefId };
        if (status) filter.status = status;

        const skip = (page - 1) * limit;

        const orders = await Order.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 })
            .populate('customerId', 'name email phone');

        const total = await Order.countDocuments(filter);

        res.json({
            success: true,
            data: orders,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

// Get order by ID
exports.getOrderById = async (req, res, next) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('customerId', 'name email phone')
            .populate('chefId', 'name location phone');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// Update order status
exports.updateOrderStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        const orderId = req.params.id;

        const validStatuses = ['Pending', 'Accepted', 'Preparing', 'Ready', 'Delivered', 'Cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
            });
        }

        const updateData = { status };
        if (status === 'Delivered') {
            updateData.deliveryDate = new Date();
        }

        const order = await Order.findByIdAndUpdate(
            orderId,
            updateData,
            { new: true }
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        // Update chef's total revenue if delivered
        if (status === 'Delivered') {
            await HomeChef.findByIdAndUpdate(
                order.chefId,
                { $inc: { totalRevenue: order.totalPrice } }
            );
        }

        res.json({
            success: true,
            message: 'Order updated successfully',
            data: order
        });
    } catch (error) {
        next(error);
    }
};

// Delete order
exports.deleteOrder = async (req, res, next) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: MESSAGES.NOT_FOUND
            });
        }

        res.json({
            success: true,
            message: 'Order deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get order statistics
exports.getOrderStats = async (req, res, next) => {
    try {
        const stats = {
            totalOrders: await Order.countDocuments(),
            pendingOrders: await Order.countDocuments({ status: 'Pending' }),
            acceptedOrders: await Order.countDocuments({ status: 'Accepted' }),
            preparingOrders: await Order.countDocuments({ status: 'Preparing' }),
            readyOrders: await Order.countDocuments({ status: 'Ready' }),
            deliveredOrders: await Order.countDocuments({ status: 'Delivered' }),
            cancelledOrders: await Order.countDocuments({ status: 'Cancelled' })
        };

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        next(error);
    }
};
