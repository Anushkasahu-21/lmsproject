const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');

class DataStore {
  constructor() {
    this.initPromise = this.initialize();
  }

  getDbConfig() {
    return {
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'lms'
    };
  }

  async initialize() {
    const config = this.getDbConfig();
    const setupPool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      waitForConnections: true,
      connectionLimit: 1
    });

    const databaseName = config.database.replace(/[^a-zA-Z0-9_]/g, '_');
    await setupPool.execute(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await setupPool.end();

    this.pool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      waitForConnections: true,
      connectionLimit: 10,
      decimalNumbers: true
    });

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(30) NOT NULL,
        permissions TEXT,
        createdAt DATETIME,
        isActive BOOLEAN DEFAULT TRUE,
        lastLogin DATETIME
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS courses (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(100) NOT NULL,
        duration VARCHAR(100) NOT NULL,
        rating DECIMAL(3,2) DEFAULT 0,
        students INT DEFAULT 0,
        price DECIMAL(10,2) DEFAULT 0,
        description TEXT,
        category VARCHAR(100),
        level VARCHAR(50),
        tags TEXT,
        syllabus TEXT,
        prerequisites TEXT,
        createdAt DATETIME,
        updatedAt DATETIME,
        isActive BOOLEAN DEFAULT TRUE,
        status VARCHAR(50) DEFAULT 'approved',
        submittedBy VARCHAR(36),
        approvedBy VARCHAR(36),
        approvedAt DATETIME,
        rejectionReason TEXT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS enrollments (
        id VARCHAR(36) PRIMARY KEY,
        userId VARCHAR(36) NOT NULL,
        courseId VARCHAR(36) NOT NULL,
        paymentMethod VARCHAR(100),
        amount DECIMAL(10,2) DEFAULT 0,
        enrolledAt DATETIME,
        status VARCHAR(50) DEFAULT 'active',
        submittedAt DATETIME,
        approvedBy VARCHAR(36),
        approvedAt DATETIME
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS progress (
        id VARCHAR(36) PRIMARY KEY,
        enrollmentId VARCHAR(36) NOT NULL,
        userId VARCHAR(36),
        moduleId VARCHAR(100) NOT NULL,
        completed BOOLEAN DEFAULT FALSE,
        timeSpent INT DEFAULT 0,
        lastUpdated DATETIME
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(36) PRIMARY KEY,
        userId VARCHAR(36) NOT NULL,
        userAgent TEXT,
        ipAddress VARCHAR(45),
        createdAt DATETIME,
        lastActivity DATETIME,
        isActive BOOLEAN DEFAULT TRUE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    await this.pool.execute(
      `CREATE TABLE IF NOT EXISTS logs (
        id VARCHAR(36) PRIMARY KEY,
        timestamp DATETIME,
        userId VARCHAR(36),
        action VARCHAR(100),
        resource VARCHAR(100),
        resourceId VARCHAR(36),
        details TEXT,
        level VARCHAR(20)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );

    const [users] = await this.pool.execute('SELECT id FROM users LIMIT 1');
    if (!users.length) {
      const bcrypt = require('bcryptjs');
      const adminPassword = await bcrypt.hash('Admin@123', 10);
      const studentPassword = await bcrypt.hash('Student@123', 10);
      const now = new Date();
      await this.pool.execute(
        `INSERT INTO users (id, name, email, password, role, permissions, createdAt, isActive, lastLogin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?), (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          'Admin User',
          'admin@example.com',
          adminPassword,
          'admin',
          JSON.stringify(['read', 'write', 'delete', 'approve', 'manage_users', 'view_analytics']),
          now,
          1,
          null,
          uuidv4(),
          'Student User',
          'student@example.com',
          studentPassword,
          'student',
          JSON.stringify(['read', 'enroll', 'view_progress']),
          now,
          1,
          null
        ]
      );
    }
  }

  async requireInit() {
    if (this.initPromise) {
      await this.initPromise;
      this.initPromise = null;
    }
  }

  parseJson(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  formatDate(value) {
    if (!value) return null;
    return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
  }

  formatUser(row) {
    if (!row) return null;
    return {
      ...row,
      permissions: this.parseJson(row.permissions) || [],
      isActive: Boolean(row.isActive),
      createdAt: this.formatDate(row.createdAt),
      lastLogin: this.formatDate(row.lastLogin)
    };
  }

  formatCourse(row) {
    if (!row) return null;
    return {
      ...row,
      tags: this.parseJson(row.tags) || [],
      syllabus: this.parseJson(row.syllabus) || [],
      prerequisites: this.parseJson(row.prerequisites) || [],
      rating: Number(row.rating) || 0,
      students: Number(row.students) || 0,
      price: Number(row.price) || 0,
      isActive: Boolean(row.isActive),
      createdAt: this.formatDate(row.createdAt),
      updatedAt: this.formatDate(row.updatedAt),
      approvedAt: this.formatDate(row.approvedAt)
    };
  }

  formatEnrollment(row) {
    if (!row) return null;
    return {
      ...row,
      amount: Number(row.amount) || 0,
      enrolledAt: this.formatDate(row.enrolledAt),
      submittedAt: this.formatDate(row.submittedAt),
      approvedAt: this.formatDate(row.approvedAt)
    };
  }

  formatSession(row) {
    if (!row) return null;
    return {
      ...row,
      isActive: Boolean(row.isActive),
      createdAt: this.formatDate(row.createdAt),
      lastActivity: this.formatDate(row.lastActivity)
    };
  }

  formatLog(row) {
    if (!row) return null;
    return {
      ...row,
      timestamp: this.formatDate(row.timestamp)
    };
  }

  async queryRows(sql, params = []) {
    await this.requireInit();
    const [rows] = await this.pool.execute(sql, params);
    return rows;
  }

  async queryRow(sql, params = []) {
    const rows = await this.queryRows(sql, params);
    return rows[0] || null;
  }

  async createUser(userData) {
    const id = uuidv4();
    const createdAt = new Date();
    const permissions = JSON.stringify(userData.permissions || []);
    const isActive = userData.isActive === false ? 0 : 1;
    const lastLogin = userData.lastLogin || null;

    await this.pool.execute(
      `INSERT INTO users (id, name, email, password, role, permissions, createdAt, isActive, lastLogin)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userData.name,
        userData.email,
        userData.password,
        userData.role,
        permissions,
        createdAt,
        isActive,
        lastLogin
      ]
    );

    return this.getUserById(id);
  }

  async getUsers() {
    const rows = await this.queryRows('SELECT * FROM users');
    return rows.map((row) => this.formatUser(row));
  }

  async getUserById(id) {
    const row = await this.queryRow('SELECT * FROM users WHERE id = ?', [id]);
    return this.formatUser(row);
  }

  async getUserByEmail(email) {
    const row = await this.queryRow('SELECT * FROM users WHERE email = ?', [email]);
    return this.formatUser(row);
  }

  async updateUser(id, updateData) {
    if (!Object.keys(updateData).length) return null;
    const data = { ...updateData };
    if (data.permissions) data.permissions = JSON.stringify(data.permissions);
    if (typeof data.isActive === 'boolean') data.isActive = data.isActive ? 1 : 0;

    const keys = Object.keys(data);
    const values = keys.map((key) => data[key]);
    const setClause = keys.map((key) => `${key} = ?`).join(', ');

    await this.pool.execute(`UPDATE users SET ${setClause} WHERE id = ?`, [...values, id]);
    return this.getUserById(id);
  }

  async deleteUser(id) {
    const [result] = await this.pool.execute('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  async createCourse(courseData) {
    const id = uuidv4();
    const createdAt = new Date();
    const updatedAt = new Date();
    const tags = JSON.stringify(courseData.tags || []);
    const syllabus = JSON.stringify(courseData.syllabus || []);
    const prerequisites = JSON.stringify(courseData.prerequisites || []);
    const isActive = courseData.isActive === false ? 0 : 1;

    await this.pool.execute(
      `INSERT INTO courses (id, title, author, duration, rating, students, price, description, category, level, tags, syllabus, prerequisites, createdAt, updatedAt, isActive, status, submittedBy, approvedBy, approvedAt, rejectionReason)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        courseData.title,
        courseData.author,
        courseData.duration,
        courseData.rating || 0,
        courseData.students || 0,
        courseData.price || 0,
        courseData.description || null,
        courseData.category || null,
        courseData.level || null,
        tags,
        syllabus,
        prerequisites,
        createdAt,
        updatedAt,
        isActive,
        courseData.status || 'approved',
        courseData.submittedBy || null,
        courseData.approvedBy || null,
        courseData.approvedAt || null,
        courseData.rejectionReason || null
      ]
    );

    return this.getCourseById(id);
  }

  async getCourses() {
    const rows = await this.queryRows('SELECT * FROM courses');
    return rows.map((row) => this.formatCourse(row));
  }

  async getCourseById(id) {
    const row = await this.queryRow('SELECT * FROM courses WHERE id = ?', [id]);
    return this.formatCourse(row);
  }

  async updateCourse(id, updateData) {
    if (!Object.keys(updateData).length) return null;
    const data = { ...updateData };
    if (data.tags) data.tags = JSON.stringify(data.tags);
    if (data.syllabus) data.syllabus = JSON.stringify(data.syllabus);
    if (data.prerequisites) data.prerequisites = JSON.stringify(data.prerequisites);
    if (typeof data.isActive === 'boolean') data.isActive = data.isActive ? 1 : 0;

    const keys = Object.keys(data);
    const values = keys.map((key) => data[key]);
    const setClause = keys.map((key) => `${key} = ?`).join(', ');

    await this.pool.execute(`UPDATE courses SET ${setClause} WHERE id = ?`, [...values, id]);
    return this.getCourseById(id);
  }

  async deleteCourse(id) {
    const [result] = await this.pool.execute('DELETE FROM courses WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  async createEnrollment(enrollmentData) {
    const id = uuidv4();
    const enrolledAt = new Date();

    await this.pool.execute(
      `INSERT INTO enrollments (id, userId, courseId, paymentMethod, amount, enrolledAt, status, submittedAt, approvedBy, approvedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        enrollmentData.userId,
        enrollmentData.courseId,
        enrollmentData.paymentMethod || null,
        enrollmentData.amount || 0,
        enrolledAt,
        enrollmentData.status || 'active',
        enrollmentData.submittedAt || null,
        enrollmentData.approvedBy || null,
        enrollmentData.approvedAt || null
      ]
    );

    await this.pool.execute('UPDATE courses SET students = students + 1 WHERE id = ?', [enrollmentData.courseId]);
    return this.getEnrollmentById(id);
  }

  async getEnrollments() {
    const rows = await this.queryRows('SELECT * FROM enrollments');
    return rows.map((row) => this.formatEnrollment(row));
  }

  async getEnrollmentById(id) {
    const row = await this.queryRow('SELECT * FROM enrollments WHERE id = ?', [id]);
    return this.formatEnrollment(row);
  }

  async getEnrollmentsByUser(userId) {
    const rows = await this.queryRows('SELECT * FROM enrollments WHERE userId = ?', [userId]);
    return rows.map((row) => this.formatEnrollment(row));
  }

  async getEnrollmentsByCourse(courseId) {
    const rows = await this.queryRows('SELECT * FROM enrollments WHERE courseId = ?', [courseId]);
    return rows.map((row) => this.formatEnrollment(row));
  }

  async deleteEnrollment(id) {
    const [result] = await this.pool.execute('DELETE FROM enrollments WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  async getSessionById(id) {
    const row = await this.queryRow('SELECT * FROM sessions WHERE id = ? AND isActive = 1', [id]);
    return this.formatSession(row);
  }

  async getSessions() {
    const rows = await this.queryRows('SELECT * FROM sessions');
    return rows.map((row) => this.formatSession(row));
  }

  async createSession(sessionData) {
    const id = uuidv4();
    const now = new Date();
    await this.pool.execute(
      `INSERT INTO sessions (id, userId, userAgent, ipAddress, createdAt, lastActivity, isActive)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, sessionData.userId, sessionData.userAgent || null, sessionData.ipAddress || null, now, now, 1]
    );
    return this.getSessionById(id);
  }

  async updateSessionActivity(id) {
    const now = new Date();
    await this.pool.execute('UPDATE sessions SET lastActivity = ? WHERE id = ?', [now, id]);
    return this.getSessionById(id);
  }

  async invalidateSession(id) {
    await this.pool.execute('UPDATE sessions SET isActive = 0 WHERE id = ?', [id]);
    return this.getSessionById(id);
  }

  async invalidateUserSessions(userId) {
    await this.pool.execute('UPDATE sessions SET isActive = 0 WHERE userId = ?', [userId]);
  }

  async getLogs(filters = {}) {
    const conditions = [];
    const params = [];

    if (filters.userId) {
      conditions.push('userId = ?');
      params.push(filters.userId);
    }
    if (filters.action) {
      conditions.push('action = ?');
      params.push(filters.action);
    }
    if (filters.level) {
      conditions.push('level = ?');
      params.push(filters.level);
    }
    if (filters.startDate) {
      conditions.push('timestamp >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('timestamp <= ?');
      params.push(filters.endDate);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await this.queryRows(`SELECT * FROM logs ${whereClause} ORDER BY timestamp DESC`, params);
    return rows.map((row) => this.formatLog(row));
  }

  async logActivity(logData) {
    const id = uuidv4();
    const timestamp = new Date();
    await this.pool.execute(
      `INSERT INTO logs (id, timestamp, userId, action, resource, resourceId, details, level)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        timestamp,
        logData.userId || null,
        logData.action || null,
        logData.resource || null,
        logData.resourceId || null,
        logData.details || null,
        logData.level || 'info'
      ]
    );
    return this.getLogById(id);
  }

  async getLogById(id) {
    const row = await this.queryRow('SELECT * FROM logs WHERE id = ?', [id]);
    return this.formatLog(row);
  }

  async searchCourses(query = {}, filters = {}) {
    const conditions = [];
    const params = [];

    if (query.q) {
      const searchTerm = `%${query.q}%`;
      conditions.push('(title LIKE ? OR description LIKE ? OR author LIKE ? OR tags LIKE ?)');
      params.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }
    if (filters.category) {
      conditions.push('category = ?');
      params.push(filters.category);
    }
    if (filters.level) {
      conditions.push('level = ?');
      params.push(filters.level);
    }
    if (typeof filters.priceMin !== 'undefined') {
      conditions.push('price >= ?');
      params.push(filters.priceMin);
    }
    if (typeof filters.priceMax !== 'undefined') {
      conditions.push('price <= ?');
      params.push(filters.priceMax);
    }
    if (typeof filters.rating !== 'undefined') {
      conditions.push('rating >= ?');
      params.push(filters.rating);
    }
    if (query.status) {
      conditions.push('status = ?');
      params.push(query.status);
    }

    let sql = 'SELECT * FROM courses';
    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    const orderBy = [];
    const direction = query.sortOrder === 'desc' ? 'DESC' : 'ASC';
    if (query.sortBy === 'price') orderBy.push(`price ${direction}`);
    if (query.sortBy === 'rating') orderBy.push(`rating ${direction}`);
    if (query.sortBy === 'students') orderBy.push(`students ${direction}`);
    if (query.sortBy === 'createdAt') orderBy.push(`createdAt ${direction}`);

    if (orderBy.length) {
      sql += ` ORDER BY ${orderBy.join(', ')}`;
    }

    const rows = await this.queryRows(sql, params);
    return rows.map((row) => this.formatCourse(row));
  }

  async getUserPermissions(userId) {
    const user = await this.getUserById(userId);
    if (!user) return [];
    if (user.permissions && user.permissions.length) {
      return user.permissions;
    }
    const defaultPermissions = {
      admin: ['read', 'write', 'delete', 'approve', 'manage_users', 'view_analytics'],
      instructor: ['read', 'write', 'view_students', 'grade'],
      student: ['read', 'enroll', 'view_progress']
    };
    return defaultPermissions[user.role] || [];
  }

  async hasPermission(userId, permission) {
    const permissions = await this.getUserPermissions(userId);
    return permissions.includes(permission);
  }

  async updateUserPermissions(userId, permissions) {
    await this.pool.execute('UPDATE users SET permissions = ? WHERE id = ?', [JSON.stringify(permissions || []), userId]);
    const user = await this.getUserById(userId);
    await this.logActivity({
      userId,
      action: 'permissions_updated',
      resource: 'user',
      resourceId: userId,
      details: `Permissions updated: ${JSON.stringify(permissions || [])}`,
      level: 'info'
    });
    return user;
  }

  async getEnrollment(userId, courseId) {
    const row = await this.queryRow('SELECT * FROM enrollments WHERE userId = ? AND courseId = ? LIMIT 1', [userId, courseId]);
    return this.formatEnrollment(row);
  }

  async getProgress() {
    const rows = await this.queryRows('SELECT * FROM progress');
    return rows.map((row) => this.formatProgress(row));
  }

  async getProgressByEnrollment(enrollmentId) {
    const rows = await this.queryRows('SELECT * FROM progress WHERE enrollmentId = ?', [enrollmentId]);
    return rows.map((row) => this.formatProgress(row));
  }

  async updateProgress(enrollmentId, moduleId, completed, timeSpent = 0) {
    const enrollment = await this.getEnrollmentById(enrollmentId);
    if (!enrollment) return null;

    const existing = await this.queryRow('SELECT * FROM progress WHERE enrollmentId = ? AND moduleId = ? LIMIT 1', [enrollmentId, moduleId]);
    const now = new Date();

    if (existing) {
      const newTimeSpent = Number(existing.timeSpent || 0) + Number(timeSpent || 0);
      await this.pool.execute(
        'UPDATE progress SET completed = ?, timeSpent = ?, lastUpdated = ?, userId = ? WHERE id = ?',
        [completed ? 1 : 0, newTimeSpent, now, enrollment.userId, existing.id]
      );
      return this.formatProgress(await this.queryRow('SELECT * FROM progress WHERE id = ?', [existing.id]));
    }

    const id = uuidv4();
    await this.pool.execute(
      'INSERT INTO progress (id, enrollmentId, userId, moduleId, completed, timeSpent, lastUpdated) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, enrollmentId, enrollment.userId, moduleId, completed ? 1 : 0, timeSpent, now]
    );
    return this.formatProgress(await this.queryRow('SELECT * FROM progress WHERE id = ?', [id]));
  }

  async getEnrollmentProgress(enrollmentId) {
    const rows = await this.getProgressByEnrollment(enrollmentId);
    const totalModules = rows.length;
    const completedModules = rows.filter((progress) => progress.completed).length;
    const totalTimeSpent = rows.reduce((sum, progress) => sum + (progress.timeSpent || 0), 0);

    return {
      enrollmentId,
      totalModules,
      completedModules,
      progressPercentage: totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0,
      totalTimeSpent
    };
  }

  async submitCourseForApproval(courseId, submittedBy) {
    const course = await this.getCourseById(courseId);
    if (!course) return null;
    await this.updateCourse(courseId, {
      status: 'pending',
      submittedBy,
      updatedAt: new Date()
    });
    await this.logActivity({
      userId: submittedBy,
      action: 'course_submitted',
      resource: 'course',
      resourceId: courseId,
      details: 'Course submitted for approval',
      level: 'info'
    });
    return this.getCourseById(courseId);
  }

  async approveCourse(courseId, approvedBy, adminNotes = '') {
    const course = await this.getCourseById(courseId);
    if (!course) return null;
    await this.updateCourse(courseId, {
      status: 'approved',
      approvedBy,
      approvedAt: new Date(),
      updatedAt: new Date(),
      rejectionReason: null
    });
    await this.logActivity({
      userId: approvedBy,
      action: 'course_approved',
      resource: 'course',
      resourceId: courseId,
      details: `Course approved${adminNotes ? `: ${adminNotes}` : ''}`,
      level: 'info'
    });
    return this.getCourseById(courseId);
  }

  async rejectCourse(courseId, approvedBy, rejectionReason) {
    const course = await this.getCourseById(courseId);
    if (!course) return null;
    await this.updateCourse(courseId, {
      status: 'rejected',
      approvedBy,
      approvedAt: new Date(),
      updatedAt: new Date(),
      rejectionReason
    });
    await this.logActivity({
      userId: approvedBy,
      action: 'course_rejected',
      resource: 'course',
      resourceId: courseId,
      details: `Course rejected: ${rejectionReason}`,
      level: 'warning'
    });
    return this.getCourseById(courseId);
  }

  async getAnalytics() {
    const users = await this.getUsers();
    const courses = await this.getCourses();
    const enrollments = await this.getEnrollments();
    const totalUsers = users.length;
    const activeUsers = users.filter((user) => user.isActive).length;
    const totalCourses = courses.length;
    const publishedCourses = courses.filter((course) => course.status === 'approved').length;
    const totalEnrollments = enrollments.length;
    const totalRevenue = enrollments.reduce((sum, enrollment) => sum + (enrollment.amount || 0), 0);
    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers
      },
      courses: {
        total: totalCourses,
        published: publishedCourses,
        pending: courses.filter((course) => course.status === 'pending').length,
        rejected: courses.filter((course) => course.status === 'rejected').length
      },
      enrollments: {
        total: totalEnrollments,
        totalRevenue
      }
    };
  }
}

module.exports = new DataStore();
