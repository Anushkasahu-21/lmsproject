import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';
console.log('API_BASE_URL =', API_BASE_URL, 'import.meta.env.VITE_API_BASE_URL =', import.meta.env.VITE_API_BASE_URL);
const useMockAuth = false;

export const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 7000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('lms_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle API errors consistently
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_user');
      window.location.href = '/auth/login';
    }
    return Promise.reject(error);
  }
);

const defaultUsers = [
  {
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Student User',
    email: 'student@example.com',
    password: 'Student@123',
    role: 'student',
  },
];

const getMockUsers = () => {
  const stored = localStorage.getItem('lms_mock_users');
  return stored ? JSON.parse(stored) : defaultUsers;
};

const saveMockUsers = (users) => {
  localStorage.setItem('lms_mock_users', JSON.stringify(users));
};

const mockLogin = async (credentials) => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const users = getMockUsers();
  const user = users.find((item) => item.email === credentials.email && item.password === credentials.password);
  if (!user) {
    const error = new Error('Invalid email or password');
    error.response = { data: { message: 'Invalid email or password' } };
    throw error;
  }
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    token: 'mocked-jwt-token',
  };
};

const mockRegister = async (payload) => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const users = getMockUsers();
  if (users.some((item) => item.email === payload.email)) {
    const error = new Error('Email already registered');
    error.response = { data: { message: 'Email already registered' } };
    throw error;
  }

  const nextUser = {
    name: payload.name,
    email: payload.email,
    password: payload.password,
    role: payload.role || 'student',
  };
  saveMockUsers([...users, nextUser]);
  return { success: true, message: 'Registration successful' };
};

const mockRequestPasswordReset = async (email) => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const users = getMockUsers();
  if (!users.some((item) => item.email === email)) {
    const error = new Error('Email not found');
    error.response = { data: { message: 'Email not found' } };
    throw error;
  }
  return { success: true, message: `Password reset link sent to ${email}` };
};

export const fetchCourses = async () => {
  return [
    {
      id: '1',
      title: 'Introduction to Web Development',
      author: 'Jane Doe',
      duration: '8 weeks',
      rating: 4.8,
      students: 1284,
      price: 149,
      description:
        'Build a modern responsive website using HTML, CSS, and JavaScript. Learn layout, forms, and browser APIs.',
    },
    {
      id: '2',
      title: 'React & UI/UX Foundations',
      author: 'Alex Smith',
      duration: '6 weeks',
      rating: 4.9,
      students: 964,
      price: 199,
      description:
        'Learn React basics, component design, and polished UI patterns for student-centered web applications.',
    },
    {
      id: '3',
      title: 'Data Analytics for Education',
      author: 'Priya Patel',
      duration: '5 weeks',
      rating: 4.7,
      students: 742,
      price: 179,
      description:
        'Understand analytics, course metrics, and dashboards that support better learning outcomes.',
    },
  ];
};

export const fetchCourseById = async (id) => {
  const courses = await fetchCourses();
  return courses.find((course) => course.id === id);
};

export const loginUser = async (credentials) => {
  if (useMockAuth) {
    return mockLogin(credentials);
  }
  const response = await client.post('/auth/login', credentials);
  return response.data; // { success, message, user, token }
};

export const registerUser = async (payload) => {
  if (useMockAuth) {
    return mockRegister(payload);
  }
  const response = await client.post('/auth/register', payload);
  return response.data; // { success, message, user, token }
};

export const requestPasswordReset = async (email) => {
  if (useMockAuth) {
    return mockRequestPasswordReset(email);
  }
  const response = await client.post('/auth/forgot-password', { email });
  return response.data; // { success, message }
};

export const enrollInCourse = async ({ courseId, paymentMethod }) => {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return {
    success: true,
    courseId,
    paymentMethod,
    message: `Enrollment confirmed with ${paymentMethod}. Enjoy your course!`,
  };
};
