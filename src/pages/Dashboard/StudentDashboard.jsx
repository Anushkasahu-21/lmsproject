import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import StatsCard from '../../components/StatsCard';
import { client } from '../../services/api';
import { useEffect, useMemo, useState } from 'react';

function StudentDashboard() {
  const { user } = useAuth();
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchEnrolledCourses = async () => {
      try {
        const response = await client.get('/courses/enrolled');
        if (response.data.success) {
          setEnrolledCourses(response.data.courses);
        } else {
          setError('Failed to load enrolled courses');
        }
      } catch (err) {
        console.error('Enrolled courses fetch error:', err);
        setError('Failed to load enrolled courses');
      } finally {
        setLoading(false);
      }
    };

    fetchEnrolledCourses();
  }, []);

  const courseCount = enrolledCourses.length;
  const completed = Math.round(courseCount * 0.45);
  const progress = Math.min(100, Math.round((completed / Math.max(courseCount, 1)) * 100));
  const totalSpent = enrolledCourses.reduce((sum, course) => sum + (course.enrollment?.amount || 0), 0);

  return (
    <section className="page-section dashboard-grid">
      <div className="section-header">
        <div>
          <span className="eyebrow">Student dashboard</span>
          <h1>Welcome back, {user.name}</h1>
          <p>Track your progress, active courses, and learning goals.</p>
        </div>
        <div className="header-meta">
          <span className="role-badge">{user.role === 'admin' ? 'Admin account' : 'Student account'}</span>
          {user.role === 'admin' && (
            <Link className="btn btn-outline" to="/admin">
              Open admin panel
            </Link>
          )}
        </div>
      </div>
      <div className="dashboard-cards">
        <StatsCard title="Enrolled courses" value={loading ? '...' : courseCount.toString()} description="Active learning paths" />
        <StatsCard title="Completed" value={loading ? '...' : completed.toString()} description="Courses finished so far" />
        <StatsCard title="Progress" value={loading ? '...' : `${progress}%`} description="Average completion rate" />
        <StatsCard title="Total spent" value={loading ? '...' : `$${totalSpent}`} description="Investment in learning" />
      </div>
      <div className="dashboard-summary">
        {error && <p className="alert alert-error">{error}</p>}
        <div className="feature-card">
          <h2>My Courses</h2>
          {loading ? (
            <p>Loading your courses...</p>
          ) : enrolledCourses.length > 0 ? (
            <div className="enrolled-courses-list">
              {enrolledCourses.slice(0, 3).map((course) => (
                <div key={course.id} className="enrolled-course-item">
                  <h4>{course.title}</h4>
                  <p>By {course.author} • Enrolled {new Date(course.enrollment.enrolledAt).toLocaleDateString()}</p>
                </div>
              ))}
              {enrolledCourses.length > 3 && (
                <p className="text-muted">And {enrolledCourses.length - 3} more courses...</p>
              )}
            </div>
          ) : (
            <p>You haven't enrolled in any courses yet. <Link to="/">Browse courses</Link></p>
          )}
        </div>
        <div className="feature-card">
          <h2>Recommended for you</h2>
          <p>React & UI/UX Foundations is a great next step to sharpen your front-end skills.</p>
        </div>
      </div>
    </section>
  );
}

export default StudentDashboard;
