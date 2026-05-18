const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const dataStore = require('../models/DataStore');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateRegistration = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(['student', 'admin']).withMessage('Invalid role')
];

const validateLogin = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').exists().withMessage('Password required')
];

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', validateRegistration, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, password, role = 'student' } = req.body;

    // Check if user already exists
    const existingUser = await dataStore.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await dataStore.createUser({
      name,
      email,
      password: hashedPassword,
      role,
      permissions: role === 'admin'
        ? ['read', 'write', 'delete', 'approve', 'manage_users', 'view_analytics']
        : role === 'student'
        ? ['read', 'enroll', 'view_progress']
        : ['read', 'write']
    });

    // Create session
    const session = await dataStore.createSession({
      userId: newUser.id,
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip
    });

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role, sessionId: session.id },
      process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789',
      { expiresIn: '7d' }
    );

    // Generate refresh token
    const refreshToken = jwt.sign(
      { id: newUser.id, sessionId: session.id },
      process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789',
      { expiresIn: '30d' }
    );

    // Remove password from response
    const { password: _, ...userResponse } = newUser;

    // Log registration
    await dataStore.logActivity({
      userId: newUser.id,
      action: 'user_registered',
      resource: 'user',
      resourceId: newUser.id,
      details: `New user registered: ${newUser.email}`,
      level: 'info'
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: userResponse,
      token,
      refreshToken,
      session: { id: session.id, createdAt: session.createdAt }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user and get token
// @access  Public
router.post('/login', validateLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user
    const user = await dataStore.getUserByEmail(email);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Create session
    const session = await dataStore.createSession({
      userId: user.id,
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip
    });

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, sessionId: session.id },
      process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789',
      { expiresIn: '7d' }
    );

    // Generate refresh token
    const refreshToken = jwt.sign(
      { id: user.id, sessionId: session.id },
      process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789',
      { expiresIn: '30d' }
    );

    // Update last login
    await dataStore.updateUser(user.id, { lastLogin: new Date().toISOString() });

    // Remove password from response
    const { password: _, ...userResponse } = user;

    // Log login
    await dataStore.logActivity({
      userId: user.id,
      action: 'user_login',
      resource: 'session',
      resourceId: session.id,
      details: `User logged in from ${req.ip}`,
      level: 'info'
    });

    res.json({
      success: true,
      message: 'Login successful',
      user: userResponse,
      token,
      refreshToken,
      session: { id: session.id, createdAt: session.createdAt }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed'
    });
  }
});

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public (with refresh token)
router.post('/refresh', [
  body('refreshToken').exists().withMessage('Refresh token required')
], async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token required'
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789');

    // Check if session is still active
    const session = await dataStore.getSessionById(decoded.sessionId);
    if (!session || !session.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session'
      });
    }

    // Get user
    const user = await dataStore.getUserById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'User not found or inactive'
      });
    }

    // Update session activity
    await dataStore.updateSessionActivity(session.id);

    // Generate new access token
    const newToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role, sessionId: session.id },
      process.env.JWT_SECRET || 'lms-secret-key-change-this-in-production-123456789',
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Token refreshed',
      token: newToken
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user and invalidate session
// @access  Private
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // Invalidate session
    if (req.user.sessionId) {
      await dataStore.invalidateSession(req.user.sessionId);
    }

    // Log logout
    await dataStore.logActivity({
      userId: req.user.id,
      action: 'user_logout',
      resource: 'session',
      resourceId: req.user.sessionId,
      details: 'User logged out',
      level: 'info'
    });

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed'
    });
  }
});

// @route   GET /api/auth/sessions
// @desc    Get user's active sessions
// @access  Private
router.get('/sessions', authenticateToken, async (req, res) => {
  try {
    const sessions = await dataStore.getSessions();
    const userSessions = sessions.filter(s => s.userId === req.user.id && s.isActive);

    res.json({
      success: true,
      sessions: userSessions.map(s => ({
        id: s.id,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        createdAt: s.createdAt,
        lastActivity: s.lastActivity
      }))
    });

  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get sessions'
    });
  }
});

// @route   DELETE /api/auth/sessions/:sessionId
// @desc    Invalidate a specific session
// @access  Private
router.delete('/sessions/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Check if session belongs to user
    const session = await dataStore.getSessionById(sessionId);
    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    await dataStore.invalidateSession(sessionId);

    // Log session termination
    await dataStore.logActivity({
      userId: req.user.id,
      action: 'session_terminated',
      resource: 'session',
      resourceId: sessionId,
      details: 'Session terminated by user',
      level: 'info'
    });

    res.json({
      success: true,
      message: 'Session terminated'
    });

  } catch (error) {
    console.error('Terminate session error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to terminate session'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Request password reset
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email } = req.body;

    // Check if user exists
    const user = await dataStore.getUserByEmail(email);
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });
    }

    // In a real app, you'd send an email here
    // For now, just return success
    res.json({
      success: true,
      message: 'If the email exists, a password reset link has been sent'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Password reset request failed'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const { password, ...userResponse } = req.user;
    res.json({
      success: true,
      user: userResponse
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile'
    });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', authenticateToken, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (email) {
      // Check if email is already taken by another user
      const existingUser = await dataStore.getUserByEmail(email);
      if (existingUser && existingUser.id !== req.user.id) {
        return res.status(400).json({
          success: false,
          message: 'Email already taken'
        });
      }
      updateData.email = email;
    }

    const updatedUser = await dataStore.updateUser(req.user.id, updateData);
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const { password, ...userResponse } = updatedUser;
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: userResponse
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

module.exports = router;