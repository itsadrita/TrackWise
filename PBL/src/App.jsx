import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import EventManagement from './pages/EventManagement';
import Analytics from './pages/Analytics';
// Global UI styles live in `index.css`

// Protected Route Component
const ProtectedRoute = ({ element, requiredRole = null }) => {
  const userRole = sessionStorage.getItem('user_role');

  if (!userRole) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && userRole !== requiredRole) {
    // Redirect to their appropriate dashboard
    return <Navigate to={userRole === 'student' ? '/student-dashboard' : '/teacher-dashboard'} replace />;
  }

  return element;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/student-dashboard" element={<ProtectedRoute element={<StudentDashboard />} requiredRole="student" />} />
      <Route path="/teacher-dashboard" element={<ProtectedRoute element={<TeacherDashboard />} requiredRole="teacher" />} />
      <Route path="/event-management" element={<ProtectedRoute element={<EventManagement />} requiredRole="teacher" />} />
      <Route path="/analytics" element={<ProtectedRoute element={<Analytics />} requiredRole="teacher" />} />
    </Routes>
  );
}

export default App;
