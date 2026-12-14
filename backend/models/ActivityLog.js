/**
 * ActivityLog Model
 * Tracks privileged/admin actions for auditability.
 */

const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
    {
        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        actorRole: {
            type: String,
            required: true,
            enum: ['admin', 'moderator', 'viewer']
        },
        action: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        entityType: {
            type: String,
            required: true,
            trim: true,
            maxlength: 50
        },
        entityId: {
            type: String,
            default: null,
            index: true
        },
        metadata: {
            type: Object,
            default: {}
        },
        ipAddress: {
            type: String,
            default: null
        },
        userAgent: {
            type: String,
            default: null
        }
    },
    {
        timestamps: true
    }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });
activityLogSchema.index({ entityType: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
