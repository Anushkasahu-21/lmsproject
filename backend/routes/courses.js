const express = require('express');
const { body, validationResult } = require('express-validator');
const dataStore = require('../models/DataStore');
const { authenticateToken, requireStudent, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Validation middleware
const validateCourse = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Title must be 3-200 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('author').trim().isLength({ min: 2, max: 100 }).withMessage('Author must be 2-100 characters'),
  body('duration').trim().exists().withMessage('Duration is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category').optional().trim().isLength({ min: 2 }).withMessage('Category must be at least 2 characters'),
  body('level').optional().isIn(['Beginner', 'Intermediate', 'Advanced']).withMessage('Invalid level')
];

// @route   GET /api/courses
// @desc    Get all courses with search and filter
// @access  Public
router.get('/', async (req, res) => {
  try {
    const query = req.query;
    const courses = await dataStore.searchCourses(query);

    // For public access, only show approved courses
    const publicCourses = courses.filter(course => course.status === 'approved');

    res.json({
      success: true,
      courses: publicCourses,
      total: publicCourses.length
    });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses'
    });
  }
});

// @route   GET /api/courses/search
// @desc    Advanced course search
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const { q, category, level, minPrice, maxPrice, sortBy, sortOrder, page = 1, limit = 10 } = req.query;

    const query = { q, sortBy, sortOrder };
    const filters = {
      category,
      level,
      priceMin: minPrice ? parseFloat(minPrice) : undefined,
      priceMax: maxPrice ? parseFloat(maxPrice) : undefined
    };

    const courses = await dataStore.searchCourses(query, filters);

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedCourses = courses.slice(startIndex, endIndex);

    res.json({
      success: true,
      courses: paginatedCourses,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: courses.length,
        pages: Math.ceil(courses.length / limit)
      }
    });
  } catch (error) {
    console.error('Search courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search courses'
    });
  }
});

// @route   GET /api/courses/:id
// @desc    Get course by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const course = await dataStore.getCourseById(req.params.id);

    if (!course || !course.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      course
    });
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course'
    });
  }
});

// @route   POST /api/courses
// @desc    Create a new course
// @access  Private (Admin only)
router.post('/', authenticateToken, requireAdmin, validateCourse, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const courseData = {
      ...req.body,
      rating: 0,
      students: 0
    };

    const newCourse = await dataStore.createCourse(courseData);

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      course: newCourse
    });

  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create course'
    });
  }
});

// @route   PUT /api/courses/:id
// @desc    Update a course
// @access  Private (Admin only)
router.put('/:id', authenticateToken, requireAdmin, validateCourse, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const updatedCourse = await dataStore.updateCourse(req.params.id, req.body);

    if (!updatedCourse) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      message: 'Course updated successfully',
      course: updatedCourse
    });

  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update course'
    });
  }
});

// @route   DELETE /api/courses/:id
// @desc    Delete a course
// @access  Private (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const deleted = await dataStore.deleteCourse(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      message: 'Course deleted successfully'
    });

  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete course'
    });
  }
});

// @route   POST /api/courses/:id/enroll
// @desc    Enroll in a course
// @access  Private (Students and Admins)
router.post('/:id/enroll', authenticateToken, requireStudent, [
  body('paymentMethod').isIn(['credit_card', 'paypal', 'bank_transfer']).withMessage('Invalid payment method')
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

    const courseId = req.params.id;
    const userId = req.user.id;
    const { paymentMethod } = req.body;

    // Check if course exists
    const course = await dataStore.getCourseById(courseId);
    if (!course || !course.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Check if already enrolled
    const existingEnrollment = await dataStore.getEnrollment(userId, courseId);
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }

    // Create enrollment
    const enrollment = await dataStore.createEnrollment({
      userId,
      courseId,
      paymentMethod,
      amount: course.price
    });

    // Update course student count
    await dataStore.updateCourse(courseId, {
      students: course.students + 1
    });

    res.status(201).json({
      success: true,
      message: `Enrollment confirmed with ${paymentMethod.replace('_', ' ')}. Enjoy your course!`,
      enrollment
    });

  } catch (error) {
    console.error('Enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to enroll in course'
    });
  }
});

// @route   GET /api/courses/:id/enrollments
// @desc    Get course enrollments
// @access  Private (Admin only)
router.get('/:id/enrollments', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const enrollments = await dataStore.getEnrollmentsByCourse(req.params.id);

    // Get user details for each enrollment
    const enrollmentsWithUsers = await Promise.all(
      enrollments.map(async (enrollment) => {
        const user = await dataStore.getUserById(enrollment.userId);
        return {
          ...enrollment,
          user: user ? { id: user.id, name: user.name, email: user.email } : null
        };
      })
    );

    res.json({
      success: true,
      enrollments: enrollmentsWithUsers
    });

  } catch (error) {
    console.error('Get enrollments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrollments'
    });
  }
});

// @route   GET /api/courses/enrolled
// @desc    Get user's enrolled courses with progress
// @access  Private (Students and Admins)
router.get('/enrolled', authenticateToken, requireStudent, async (req, res) => {
  try {
    const enrollments = await dataStore.getEnrollmentsByUser(req.user.id);

    // Get course details and progress for each enrollment
    const enrolledCourses = await Promise.all(
      enrollments.map(async (enrollment) => {
        const course = await dataStore.getCourseById(enrollment.courseId);
        const progress = await dataStore.getEnrollmentProgress(enrollment.id);

        return {
          ...course,
          enrollment: {
            id: enrollment.id,
            enrolledAt: enrollment.enrolledAt,
            paymentMethod: enrollment.paymentMethod,
            amount: enrollment.amount,
            status: enrollment.status || 'active'
          },
          progress
        };
      })
    );

    res.json({
      success: true,
      courses: enrolledCourses
    });

  } catch (error) {
    console.error('Get enrolled courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch enrolled courses'
    });
  }
});

// @route   POST /api/courses/:enrollmentId/progress
// @desc    Update course progress
// @access  Private (Students and Admins)
router.post('/:enrollmentId/progress', authenticateToken, requireStudent, [
  body('moduleId').exists().withMessage('Module ID is required'),
  body('completed').isBoolean().withMessage('Completed must be boolean'),
  body('timeSpent').optional().isInt({ min: 0 }).withMessage('Time spent must be positive integer')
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

    const { enrollmentId } = req.params;
    const { moduleId, completed, timeSpent = 0 } = req.body;

    // Verify enrollment belongs to user
    const enrollment = await dataStore.getEnrollmentById(enrollmentId);
    if (!enrollment || enrollment.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    const progress = await dataStore.updateProgress(enrollmentId, moduleId, completed, timeSpent);
    const enrollmentProgress = await dataStore.getEnrollmentProgress(enrollmentId);

    // Log progress update
    await dataStore.logActivity({
      userId: req.user.id,
      action: 'progress_updated',
      resource: 'progress',
      resourceId: progress.id,
      details: `Progress updated for module ${moduleId}: ${completed ? 'completed' : 'in progress'}`,
      level: 'info'
    });

    res.json({
      success: true,
      message: 'Progress updated successfully',
      progress: enrollmentProgress
    });

  } catch (error) {
    console.error('Update progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update progress'
    });
  }
});

// @route   GET /api/courses/:enrollmentId/progress
// @desc    Get course progress
// @access  Private (Students and Admins)
router.get('/:enrollmentId/progress', authenticateToken, requireStudent, async (req, res) => {
  try {
    const { enrollmentId } = req.params;

    // Verify enrollment belongs to user
    const enrollment = await dataStore.getEnrollmentById(enrollmentId);
    if (!enrollment || enrollment.userId !== req.user.id) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found'
      });
    }

    const progress = await dataStore.getProgressByEnrollment(enrollmentId);
    const enrollmentProgress = await dataStore.getEnrollmentProgress(enrollmentId);

    res.json({
      success: true,
      progress,
      summary: enrollmentProgress
    });

  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch progress'
    });
  }
});

// @route   POST /api/courses/:id/submit
// @desc    Submit course for approval
// @access  Private (Admin only - for instructors submitting courses)
router.post('/:id/submit', authenticateToken, async (req, res) => {
  try {
    const courseId = req.params.id;

    // Check if user has permission to submit courses
    const hasPermission = await dataStore.hasPermission(req.user.id, 'write');
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    const course = await dataStore.submitCourseForApproval(courseId, req.user.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      message: 'Course submitted for approval',
      course
    });

  } catch (error) {
    console.error('Submit course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit course'
    });
  }
});

// @route   POST /api/courses/:id/approve
// @desc    Approve a course
// @access  Private (Admin only)
router.post('/:id/approve', authenticateToken, requireAdmin, [
  body('adminNotes').optional().trim().isLength({ max: 500 }).withMessage('Admin notes too long')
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

    const courseId = req.params.id;
    const { adminNotes } = req.body;

    const course = await dataStore.approveCourse(courseId, req.user.id, adminNotes);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      message: 'Course approved successfully',
      course
    });

  } catch (error) {
    console.error('Approve course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve course'
    });
  }
});

// @route   POST /api/courses/:id/reject
// @desc    Reject a course
// @access  Private (Admin only)
router.post('/:id/reject', authenticateToken, requireAdmin, [
  body('rejectionReason').trim().isLength({ min: 10, max: 500 }).withMessage('Rejection reason must be 10-500 characters')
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

    const courseId = req.params.id;
    const { rejectionReason } = req.body;

    const course = await dataStore.rejectCourse(courseId, req.user.id, rejectionReason);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      message: 'Course rejected',
      course
    });

  } catch (error) {
    console.error('Reject course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject course'
    });
  }
});

// @route   GET /api/courses/pending
// @desc    Get pending courses for approval
// @access  Private (Admin only)
router.get('/admin/pending', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const courses = await dataStore.getCourses();
    const pendingCourses = courses.filter(course => course.status === 'pending');

    res.json({
      success: true,
      courses: pendingCourses
    });

  } catch (error) {
    console.error('Get pending courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending courses'
    });
  }
});

module.exports = router;