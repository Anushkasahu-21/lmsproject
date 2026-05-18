import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import StatsCard from '../../components/StatsCard';
import { client } from '../../services/api';

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await client.get('/admin/dashboard');
        if (response.data.success) {
          setStats(response.data.stats);
        } else {
          setError('Failed to load dashboard data');
        }
      } catch (err) {
        console.error('Dashboard fetch error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <section className="page-section admin-page">
        <div className="section-header">
          <div>
            <span className="eyebrow">Admin panel</span>
            <h1>Admin dashboard</h1>
            <p>Loading dashboard data...</p>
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
            <span className="eyebrow">Admin panel</span>
            <h1>Admin dashboard</h1>
            <p className="alert alert-error">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section admin-page">
      <div className="section-header">
        <div>
          <span className="eyebrow">Admin panel</span>
          <h1>Admin dashboard</h1>
          <p>Manage courses, users, and site settings from a clean overview.</p>
        </div>
        <div className="header-meta">
          <span className="role-badge">Admin account</span>
          <Link className="btn btn-outline" to="/dashboard">
            View student dashboard
          </Link>
        </div>
      </div>
      <div className="dashboard-cards">
        <StatsCard
          title="Total courses"
          value={stats?.totalCourses || 0}
          description="Live and draft classes"
        />
        <StatsCard
          title="Students"
          value={stats?.activeUsers || 0}
          description="Active learner accounts"
        />
        <StatsCard
          title="Total enrollments"
          value={stats?.totalEnrollments || 0}
          description="Course registrations"
        />
        <StatsCard
          title="Revenue"
          value={`$${stats?.totalRevenue || 0}`}
          description="Total earnings"
        />
      </div>
      <div className="admin-actions">
        <Link className="btn btn-primary" to="/admin/courses">Manage courses</Link>
        <Link className="btn btn-outline" to="/admin/users">Manage users</Link>
      </div>
      <div className="feature-card">
        <h2>Available admin pages</h2>
        <ul className="admin-page-list">
          <li>Course management dashboard</li>
          <li>User administration and approvals</li>
          <li>Site settings and content updates</li>
        </ul>
      </div>
    </section>
  );
}

export default AdminDashboard;
