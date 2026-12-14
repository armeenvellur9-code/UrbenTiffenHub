const User = require('../models/User');
const adminService = require('../services/adminService');

const getRequestIp = (req) => {
    const forwardedFor = req.headers['x-forwarded-for'];
    if (typeof forwardedFor === 'string') {
        return forwardedFor.split(',')[0].trim();
    }

    return req.ip || null;
};

const emitAdminEvent = (req, eventName, payload) => {
    const io = req.app.get('io');
    if (io) {
        io.emit(eventName, payload);
    }
};

const logAdminAction = async (req, action, entityType, entityId, metadata = {}) => {
    await adminService.createActivityLog({
        actorId: req.user.id,
        actorRole: req.user.role,
        action,
        entityType,
        entityId,
        metadata,
        ipAddress: getRequestIp(req),
        userAgent: req.headers['user-agent'] || null
    });
};

exports.getDashboardStats = async (req, res, next) => {
    try {
        const data = await adminService.getDashboardStats();

        res.json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
};

exports.getDashboardTrends = async (req, res, next) => {
    try {
        const data = await adminService.getDashboardTrends();

        res.json({
            success: true,
            data
        });
    } catch (error) {
        next(error);
    }
};

exports.getUsers = async (req, res, next) => {
    try {
        const data = await adminService.listUsers(req.query);

        res.json({
            success: true,
            data: data.users,
            pagination: data.pagination
        });
    } catch (error) {
        next(error);
    }
};

exports.createUser = async (req, res, next) => {
    try {
        const { name, email, phone, password, role = 'customer', status = 'active' } = req.body;

        if (req.user.role !== 'admin' && ['admin', 'moderator', 'viewer'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only admins can create privileged users'
            });
        }

        const existing = await User.findOne({ email: email.toLowerCase() });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: 'Email already exists'
            });
        }

        const created = await adminService.createUser({
            name,
            email: email.toLowerCase(),
            phone,
            password,
            role,
            status
        });

        await logAdminAction(req, 'CREATE_USER', 'User', String(created._id), {
            targetEmail: created.email,
            role: created.role
        });

        emitAdminEvent(req, 'admin:user-created', {
            id: created._id,
            role: created.role
        });

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: created.toJSON()
        });
    } catch (error) {
        next(error);
    }
};

exports.updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, phone, role, status } = req.body;

        if (req.user.role !== 'admin' && role && ['admin', 'moderator', 'viewer'].includes(role)) {
            return res.status(403).json({
                success: false,
                message: 'Only admins can assign privileged roles'
            });
        }

        const payload = {};
        if (name) payload.name = name;
        if (phone) payload.phone = phone;
        if (role) payload.role = role;
        if (status) payload.status = status;

        const updated = await adminService.updateUser(id, payload);

        if (!updated) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await logAdminAction(req, 'UPDATE_USER', 'User', id, {
            changes: Object.keys(payload)
        });

        emitAdminEvent(req, 'admin:user-updated', {
            id,
            changes: payload
        });

        res.json({
            success: true,
            message: 'User updated successfully',
            data: updated.toJSON()
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (String(req.user.id) === String(id)) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own account'
            });
        }

        const deleted = await adminService.deleteUser(id);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await logAdminAction(req, 'DELETE_USER', 'User', id, {
            deletedRole: deleted.role,
            deletedEmail: deleted.email
        });

        emitAdminEvent(req, 'admin:user-deleted', { id });

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

exports.getActivityLogs = async (req, res, next) => {
    try {
        const data = await adminService.listActivityLogs(req.query);
        res.json({
            success: true,
            data: data.logs,
            pagination: data.pagination
        });
    } catch (error) {
        next(error);
    }
};

exports.getSystemStatus = async (req, res, next) => {
    try {
        const status = await adminService.getSystemStatus();

        res.json({
            success: true,
            data: status
        });
    } catch (error) {
        next(error);
    }
};
