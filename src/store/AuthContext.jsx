import { createContext, useEffect, useState } from 'react';
import { loginUser } from '../services/api';

export const AuthContext = createContext(null);

const initialUser = {
  name: null,
  email: null,
  role: null,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(initialUser);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('lms_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = async (credentials) => {
    setLoading(true);
    try {
      const response = await loginUser(credentials);

      if (!response.success) {
        throw new Error(response.message || 'Login failed');
      }

      const payload = {
        name: response.user.name,
        email: response.user.email,
        role: response.user.role,
      };
      localStorage.setItem('lms_user', JSON.stringify(payload));
      if (response.token) {
        localStorage.setItem('lms_token', response.token);
      }
      setUser(payload);
      return { success: true, role: payload.role };
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Login failed';
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('lms_user');
    localStorage.removeItem('lms_token');
    setUser(initialUser);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
