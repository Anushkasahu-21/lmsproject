# Learning Management System (LMS)

A full-stack learning management system built with React, Vite, and Node.js/Express.

## Features

- **User Authentication**: JWT-based authentication with role-based access (Admin/Student)
- **Course Management**: Create, read, update, and delete courses
- **Enrollment System**: Students can enroll in courses
- **Admin Dashboard**: Manage users, courses, and view statistics
- **Student Dashboard**: View enrolled courses and progress
- **Dark/Light Theme**: Toggle between themes with persistence
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

### Frontend
- React 18 with Vite
- React Router for navigation
- Axios for API calls
- Custom CSS with CSS variables for theming
- Context API for state management

### Backend
- Node.js with Express
- JWT for authentication
- bcryptjs for password hashing
- JSON file-based storage (easily replaceable with database)
- Express Validator for input validation

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd lmsproject
```

2. Install dependencies:
```bash
npm run setup
```

This will install both frontend and backend dependencies.

### Running the Application

#### Development Mode (Frontend + Backend)
```bash
npm run dev:full
```

This will start both the frontend (http://localhost:5173) and backend (http://localhost:3000) servers.

#### Frontend Only
```bash
npm run dev
```

#### Backend Only
```bash
npm run dev:backend
```

### Environment Variables

Create a `.env` file in the backend directory:

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-here
NODE_ENV=development
```

Create a `.env` file in the root directory for frontend:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Password reset request
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/me` - Update user profile

### Courses
- `GET /api/courses` - Get all published courses
- `GET /api/courses/:id` - Get course details
- `POST /api/courses/enroll` - Enroll in a course
- `GET /api/courses/enrolled` - Get user's enrolled courses

### Admin Routes (Require admin role)
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/courses` - All courses (including unpublished)
- `POST /api/admin/courses` - Create new course
- `PUT /api/admin/courses/:id` - Update course
- `DELETE /api/admin/courses/:id` - Delete course
- `GET /api/admin/users` - All users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user

## Project Structure

```
lmsproject/
├── src/                    # Frontend source
│   ├── components/         # Reusable components
│   ├── pages/             # Page components
│   ├── services/          # API services
│   ├── store/             # Context providers
│   └── styles/            # CSS styles
├── backend/               # Backend source
│   ├── models/            # Data models
│   ├── routes/            # API routes
│   ├── middleware/        # Express middleware
│   └── server.js          # Server entry point
├── public/                # Static assets
└── package.json           # Frontend dependencies
```

## Default Users

After starting the server, you can login with these default accounts:

**Admin:**
- Email: admin@example.com
- Password: admin123

**Student:**
- Email: student@example.com
- Password: student123

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
