import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import CourseList from '../pages/Courses/CourseList';
import CourseDetails from '../pages/Courses/CourseDetails';
import StudentDashboard from '../pages/Dashboard/StudentDashboard';
import AdminDashboard from '../pages/Admin/AdminDashboard';
import AdminCourses from '../pages/Admin/AdminCourses';
import AdminUsers from '../pages/Admin/AdminUsers';

function AppRoutes() {
  const auth = useAuth();
  const user = auth?.user ?? null;

  return (
    <Routes>
      <Route path="/auth" element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot" element={<ForgotPassword />} />
      </Route>

      <Route path="/" element={<MainLayout />}>
        <Route index element={<CourseList />} />
        <Route path="courses/:id" element={<CourseDetails />} />
        <Route path="dashboard" element={user ? <StudentDashboard /> : <Navigate to="/auth/login" />} />
        <Route path="admin" element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/auth/login" />} />
        <Route path="admin/courses" element={user?.role === 'admin' ? <AdminCourses /> : <Navigate to="/auth/login" />} />
        <Route path="admin/users" element={user?.role === 'admin' ? <AdminUsers /> : <Navigate to="/auth/login" />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default AppRoutes;
