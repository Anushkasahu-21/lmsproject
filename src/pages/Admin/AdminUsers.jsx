import { useEffect, useState } from 'react';
import { client } from '../../services/api';
import StatsCard from '../../components/StatsCard';

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await client.get('/admin/users');
      if (response.data.success) {
        setUsers(response.data.users);
      } else {
        setError('Failed to load users');
      }
    } catch (err) {
      console.error('Users fetch error:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to delete user "${userName}"?`)) return;

    try {
      await client.delete(`/users/${userId}`);
      setUsers(users.filter(user => user.id !== userId));
    } catch (err) {
      console.error('Delete user error:', err);
      alert('Failed to delete user');
    }
  };

  const toggleUserStatus = async (userId, currentStatus) => {
    try {
      await client.put(`/users/${userId}`, {
        isActive: !currentStatus
      });
      setUsers(users.map(user =>
        user.id === userId
          ? { ...user, isActive: !currentStatus }
          : user
      ));
    } catch (err) {
      console.error('Toggle user status error:', err);
      alert('Failed to update user status');
    }
  };

  const changeUserRole = async (userId, newRole) => {
    try {
      await client.put(`/users/${userId}`, {
        role: newRole
      });
      setUsers(users.map(user =>
        user.id === userId
          ? { ...user, role: newRole }
          : user
      ));
    } catch (err) {
      console.error('Change user role error:', err);
      alert('Failed to update user role');
    }
  };

  if (loading) {
    return (
      <section className="page-section admin-page">
        <div className="section-header">
          <div>
            <span className="eyebrow">User administration</span>
            <h1>Manage users</h1>
            <p>Loading users...</p>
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
            <span className="eyebrow">User administration</span>
            <h1>Manage users</h1>
            <p className="alert alert-error">{error}</p>
          </div>
        </div>
      </section>
    );
  }

  const activeUsers = users.filter(user => user.isActive);
  const inactiveUsers = users.filter(user => !user.isActive);
  const adminUsers = users.filter(user => user.role === 'admin');
  const studentUsers = users.filter(user => user.role === 'student');

  return (
    <section className="page-section admin-page">
      <div className="section-header">
        <div>
          <span className="eyebrow">User administration</span>
          <h1>Manage users</h1>
          <p>Approve student access, review profiles, and keep the community healthy.</p>
        </div>
      </div>
      <div className="dashboard-cards">
        <StatsCard title="Total users" value={users.length.toString()} description="All registered users" />
        <StatsCard title="Active users" value={activeUsers.length.toString()} description="Active accounts" />
        <StatsCard title="Admins" value={adminUsers.length.toString()} description="Administrator accounts" />
        <StatsCard title="Students" value={studentUsers.length.toString()} description="Student accounts" />
      </div>

      <div className="user-management-section">
        <h2>All Users</h2>
        <div className="user-grid">
          {users.map((user) => (
            <div key={user.id} className="user-card admin-card">
              <div className="user-info">
                <h3>{user.name}</h3>
                <p>{user.email}</p>
                <div className="user-meta">
                  <span className={`role-badge ${user.role}`}>{user.role}</span>
                  <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="user-stats">
                  <span>{user.enrollmentCount || 0} enrollments</span>
                  <span>${user.totalSpent || 0} spent</span>
                </div>
              </div>
              <div className="user-actions">
                <select
                  value={user.role}
                  onChange={(e) => changeUserRole(user.id, e.target.value)}
                  className="role-select"
                >
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  className={`btn ${user.isActive ? 'btn-outline' : 'btn-secondary'}`}
                  onClick={() => toggleUserStatus(user.id, user.isActive)}
                >
                  {user.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => handleDeleteUser(user.id, user.name)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default AdminUsers;
