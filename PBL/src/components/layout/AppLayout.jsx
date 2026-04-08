import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const AppLayout = ({ children, headerRight = null }) => {
  const navigate = useNavigate();
  const userRole = sessionStorage.getItem('user_role');
  const userName = sessionStorage.getItem('user_name');

  // Navigation based on role
  const getNavItems = () => {
    if (userRole === 'student') {
      return [
        { to: '/student-dashboard', label: 'Dashboard' }
      ];
    } else if (userRole === 'teacher') {
      return [
        { to: '/teacher-dashboard', label: 'Dashboard' },
        { to: '/event-management', label: 'Assignments' },
        { to: '/analytics', label: 'Analytics' }
      ];
    }
    return [];
  };

  const handleLogout = () => {
    sessionStorage.removeItem('user_role');
    sessionStorage.removeItem('user_name');
    sessionStorage.removeItem('student_id');
    sessionStorage.removeItem('student_name');
    sessionStorage.removeItem('teacher_name');
    navigate('/login');
  };

  const navItems = getNavItems();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/70 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 shadow flex items-center justify-center text-white font-bold">
              C
            </div>
            <div className="leading-tight">
              <div className="font-bold text-lg text-slate-900">
                CampusAI
              </div>
              <div className="text-xs text-slate-600">
                {userRole === 'student' ? 'Student Portal' : 'Teacher Portal'}
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 text-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    'px-3 py-2 rounded-xl font-medium transition-colors',
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:block text-right min-w-[220px]">
            {headerRight ? (
              headerRight
            ) : (
              <div className="space-y-1">
                <div className="text-sm font-medium text-slate-900">
                  {userName}
                </div>
                <div className="text-xs text-slate-500">
                  {userRole === 'student' ? 'Student' : 'Teacher'}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-600 transition-colors"
            title="Logout"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>

      <footer className="mx-auto max-w-7xl px-4 pb-6 pt-2">
        <div className="text-xs text-slate-500">
          PBL UI Revamp - CampusAI {userRole && `• ${userRole === 'student' ? 'Student' : 'Teacher'} Mode`}
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;