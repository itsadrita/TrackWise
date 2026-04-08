import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';

const Login = () => {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState('student');
  const [formData, setFormData] = useState({
    name: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Dummy teacher credentials
  const DUMMY_TEACHERS = ['Admin', 'Teacher', 'Prof. Smith'];

  const authenticateStudent = async (name, password) => {
    try {
      const response = await fetch('http://localhost:8000/students/upload');
      const data = await response.json();

      if (!data.students) {
        setError('No student data available. Please upload student data first.');
        return false;
      }

      // Find student by name
      const student = data.students.find(s => s.name.toLowerCase() === name.toLowerCase());

      if (!student) {
        setError('Student not found. Please check your name.');
        return false;
      }

      // For now, accept any password (can be enhanced with proper hashing later)
      if (!password) {
        setError('Please enter a password.');
        return false;
      }

      // Store student login in sessionStorage
      sessionStorage.setItem('user_role', 'student');
      sessionStorage.setItem('student_id', student.student_id);
      sessionStorage.setItem('student_name', student.name);
      sessionStorage.setItem('user_name', student.name);

      return true;
    } catch (err) {
      setError(`Authentication error: ${err.message}`);
      return false;
    }
  };

  const authenticateTeacher = (name) => {
    // Check if name matches any dummy teacher
    if (DUMMY_TEACHERS.some(t => t.toLowerCase() === name.toLowerCase())) {
      // Store teacher login in sessionStorage
      sessionStorage.setItem('user_role', 'teacher');
      sessionStorage.setItem('teacher_name', name);
      sessionStorage.setItem('user_name', name);
      return true;
    }

    setError('Teacher not found. Valid teachers: ' + DUMMY_TEACHERS.join(', '));
    return false;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    setError('');
  };

  const handleRoleChange = (role) => {
    setLoginType(role);
    setFormData({ name: '', password: '' });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!formData.name.trim()) {
      setError('Please enter your name.');
      setLoading(false);
      return;
    }

    let authenticated = false;

    if (loginType === 'student') {
      authenticated = await authenticateStudent(formData.name, formData.password);
    } else {
      authenticated = authenticateTeacher(formData.name);
    }

    setLoading(false);

    if (authenticated) {
      // Redirect based on role
      if (loginType === 'student') {
        navigate('/student-dashboard');
      } else {
        navigate('/teacher-dashboard');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 shadow flex items-center justify-center text-white font-bold">
            C
          </div>
          <div className="text-center leading-tight">
            <div className="font-bold text-xl text-slate-900">CampusAI</div>
            <div className="text-xs text-slate-600">College Planner & Events</div>
          </div>
        </div>

        {/* Login Card */}
        <Card>
          <h2 className="text-center text-2xl sm:text-3xl font-extrabold text-slate-900">
            Sign in
          </h2>

          {/* Role Selection */}
          <div className="mt-6 flex gap-3 mb-6">
            <button
              type="button"
              onClick={() => handleRoleChange('student')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                loginType === 'student'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => handleRoleChange('teacher')}
              className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition-all ${
                loginType === 'teacher'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Teacher
            </button>
          </div>

          {/* Form */}
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {loginType === 'student' ? 'Student Name' : 'Teacher Name'}
              </label>
              <input
                name="name"
                type="text"
                required
                placeholder={loginType === 'student' ? 'e.g., John Doe' : 'e.g., Admin'}
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            {loginType === 'student' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            )}

            {loginType === 'teacher' && (
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  <strong>Demo Teachers:</strong> Admin, Teacher, Prof. Smith
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              variant="primary"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Help Text */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-600 text-center">
              {loginType === 'student'
                ? 'Use your name and password registered in the system'
                : 'Use a valid teacher name to access the teacher dashboard'}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;