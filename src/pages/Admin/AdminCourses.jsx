import { useEffect, useState } from 'react';
import { client } from '../../services/api';
import StatsCard from '../../components/StatsCard';

function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await client.get('/admin/courses');
      if (response.data.success) {
        setCourses(response.data.courses);
      } else {
        setError('Failed to load courses');
      }
    } catch (err) {
      console.error('Courses fetch error:', err);
      setError('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;

    try {
      await client.delete(`/courses/${courseId}`);
      setCourses(courses.filter(course => course.id !== courseId));
    } catch (err) {
      console.error('Delete course error:', err);
      alert('Failed to delete course');
    }
  };

  const toggleCourseStatus = async (courseId, currentStatus) => {
    try {
      await client.put(`/courses/${courseId}`, {
        isActive: !currentStatus
      });
      setCourses(courses.map(course =>
        course.id === courseId
          ? { ...course, isActive: !currentStatus }
          : course
      ));
    } catch (err) {
      console.error('Toggle course status error:', err);
      alert('Failed to update course status');
    }
  };

  if (loading) {
    return (
      <section className="page-section admin-page">
        <div className="section-header">
          <div>
            <span className="eyebrow">Course management</span>
            <h1>Manage courses</h1>
            <p>Loading courses...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="page-section admin-page">
        <div className="section-header">
          <div>
            <span className="eyebrow">Course management</span>
            <h1>Manage courses</h1>
            <p className="alert alert-error">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  const activeCourses = courses.filter(course => course.isActive);
  const draftCourses = courses.filter(course => !course.isActive);

  return (
    <section className="page-section admin-page">
      <div className="section-header">
        <div>
          <span className="eyebrow">Course management</span>
          <h1>Manage courses</h1>
          <p>Review course details, update status, and keep the catalog refreshed.</p>
        </div>
      </div>
      <div className="dashboard-cards">
        <StatsCard title="Total courses" value={courses.length.toString()} description="All courses" />
        <StatsCard title="Published" value={activeCourses.length.toString()} description="Active courses" />
        <StatsCard title="Drafts" value={draftCourses.length.toString()} description="Inactive courses" />
        <StatsCard title="Revenue" value={`$${courses.reduce((sum, course) => sum + (course.revenue || 0), 0)}`} description="Total earnings" />
      </div>
      <div className="course-grid admin-course-grid">
        {courses.map((course) => (
          <article key={course.id} className="course-card admin-card">
            <div>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
              <div className="course-meta">
                <span>By {course.author}</span>
                <span>{course.duration}</span>
                <span>${course.price}</span>
              </div>
              <div className="course-stats">
                <span>{course.enrollmentCount || 0} students</span>
                <span>${course.revenue || 0} revenue</span>
              </div>
            </div>
            <div className="course-card-footer admin-footer">
              <button
                className={`btn ${course.isActive ? 'btn-outline' : 'btn-secondary'}`}
                onClick={() => toggleCourseStatus(course.id, course.isActive)}
              >
                {course.isActive ? 'Unpublish' : 'Publish'}
              </button>
              <button className="btn btn-secondary">Edit</button>
              <button
                className="btn btn-outline"
                onClick={() => handleDeleteCourse(course.id)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default AdminCourses;
