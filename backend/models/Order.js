/**
 * Order Model
 * Represents customer orders from chefs
 */

const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        customerName: {
            type: String,
            required: true
        },
        chefId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'HomeChef',
            required: true
        },
        chefName: {
            type: String,
            required: true
        },
        foodItem: {
            type: String,
            required: [true, 'Food item is required'],
            trim: true
        },
        quantity: {
            type: Number,
            required: true,
            min: [1, 'Quantity must be at least 1']
        },
        price: {
            type: Number,
            required: [true, 'Price is required'],
            min: [0, 'Price cannot be negative']
        },
        totalPrice: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: ['Pending', 'Accepted', 'Preparing', 'Ready', 'Delivered', 'Cancelled'],
            default: 'Pending'
        },
        deliveryDate: {
            type: Date,
            default: null
        },
        notes: {
            type: String,
            default: null
        },
        deliveryAddress: {
            type: String,
            default: null
        },
        createdAt: {
            type: Date,
            default: Date.now
        },
        updatedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

// Index for faster queries
orderSchema.index({ customerId: 1 });
orderSchema.index({ chefId: 1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
