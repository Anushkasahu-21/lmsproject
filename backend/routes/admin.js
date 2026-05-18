const express = require('express');
const dataStore = require('../models/DataStore');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [users, courses, enrollments] = await Promise.all([
      dataStore.getUsers(),
      dataStore.getCourses(),
      dataStore.getEnrollments()
    ]);

    const stats = {
      totalUsers: users.length,
      activeUsers: users.filter(user => user.isActive).length,
      totalCourses: courses.length,
      activeCourses: courses.filter(course => course.isActive).length,
      totalEnrollments: enrollments.length,
      totalRevenue: enrollments.reduce((sum, enrollment) => sum + (enrollment.amount || 0), 0),
      recentEnrollments: enrollments
        .sort((a, b) => new Date(b.enrolledAt) - new Date(a.enrolledAt))
        .slice(0, 5)
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with detailed info (admin only)
// @access  Private (Admin only)
router.get('/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await dataStore.getUsers();
    const enrollments = await dataStore.getEnrollments();

    // Add enrollment count to each user
    const usersWithStats = users.map(user => {
      const userEnrollments = enrollments.filter(e => e.userId === user.id);
      const { password, ...userWithoutPassword } = user;
      return {
        ...userWithoutPassword,
        enrollmentCount: userEnrollments.length,
        totalSpent: userEnrollments.reduce((sum, e) => sum + (e.amount || 0), 0)
      };
    });

    res.json({
      success: true,
      users: usersWithStats
    });

  } catch (error) {
    console.error('Get admin users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// @route   GET /api/admin/courses
// @desc    Get all courses with enrollment stats (admin only)
// @access  Private (Admin only)
router.get('/courses', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const courses = await dataStore.getCourses();
    const enrollments = await dataStore.getEnrollments();

    // Add enrollment stats to each course
    const coursesWithStats = courses.map(course => {
      const courseEnrollments = enrollments.filter(e => e.courseId === course.id);
      return {
        ...course,
        enrollmentCount: courseEnrollments.length,
        revenue: courseEnrollments.reduce((sum, e) => sum + (e.amount || 0), 0)
      };
    });

    res.json({
      success: true,
      courses: coursesWithStats
    });

  } catch (error) {
    console.error('Get admin courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses'
    });
  }
});

// @route   GET /api/admin/enrollments
// @desc    Get all enrollments with user and course details (admin only)
// @access  Private (Admin only)
router.get('/enrollments', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const enrollments = await dataStore.getEnrollments();

    // Get user and course details for each enrollment
    const enrollmentsWithDetails = await Promise.all(
      enrollments.map(async (enrollment) => {
        const [user, course] = await Promise.all([
          dataStore.getUserById(enrollment.userId),
          dataStore.getCourseById(enrollment.courseId)
        ]);

        return {
          ...enrollment,
          user: user ? {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
          } : null,
          course: course ? {
            id: course.id,
            title: course.title,
            author: course.author,
            price: course.price
          } : null
        };
      })
    );

    res.json({
      success: true,
      enrollments: enrollmentsWithDetails
    });

  } catch (error) {
    console.error('Get admin enrollments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrollments'
    });
  }
});

// @route   POST /api/admin/users
// @desc    Create a new user (admin only)
// @access  Private (Admin only)
router.post('/users', authenticateToken, requireAdmin, [
  require('express-validator').body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  require('express-validator').body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  require('express-validator').body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  require('express-validator').body('role').isIn(['student', 'admin']).withMessage('Invalid role')
], async (req, res) => {
  try {
    const { body, validationResult } = require('express-validator');
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, password, role } = req.body;

    // Check if user already exists
    const existingUser = await dataStore.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Hash password
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await dataStore.createUser({
      name,
      email,
      password: hashedPassword,
      role
    });

    const { password: _, ...userResponse } = newUser;
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: userResponse
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
});

// @route   DELETE /api/admin/enrollments/:id
// @desc    Delete an enrollment (admin only)
// @access  Private (Admin only)
router.delete('/enrollments/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const enrollments = await dataStore.getEnrollments();
    const enrollmentIndex = enrollments.findIndex(e => e.id === req.params.id);

    if (enrollmentIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    const enrollment = enrollments[enrollmentIndex];

    // Remove enrollment
    await dataStore.deleteEnrollment(enrollment.id);

    // Update course student count
    const course = await dataStore.getCourseById(enrollment.courseId);
    if (course) {
      await dataStore.updateCourse(enrollment.courseId, {
        students: Math.max(0, course.students - 1)
      });
    }

    res.json({
      success: true,
      message: 'Enrollment deleted successfully'
    });

  } catch (error) {
    console.error('Delete enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete enrollment'
    });
  }
});

module.exports = router;