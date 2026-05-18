const jwt = require('jsonwebtoken');
const dataStore = require('../models/DataStore');

const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789');
    const user = await dataStore.getUserById(decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive user'
      });
    }

    // Update last login
    if (!user.lastLogin || new Date() - new Date(user.lastLogin) > 24 * 60 * 60 * 1000) {
      await dataStore.updateUser(user.id, { lastLogin: new Date().toISOString() });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

const requirePermission = (permission) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const hasPermission = await dataStore.hasPermission(req.user.id, permission);
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: `Permission '${permission}' required`
      });
    }

    next();
  };
};

const requireAdmin = requireRole(['admin']);
const requireStudent = requireRole(['student', 'admin']);
const requireInstructor = requireRole(['instructor', 'admin']);

// Enhanced permission checks
const canManageUsers = requirePermission('manage_users');
const canApprove = requirePermission('approve');
const canViewAnalytics = requirePermission('view_analytics');
const canManageCourses = requirePermission('write');

module.exports = {
  authenticateToken,
  requireRole,
  requirePermission,
  requireAdmin,
  requireStudent,
  requireInstructor,
  canManageUsers,
  canApprove,
  canViewAnalytics,
  canManageCourses
};