import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';
import AdminDashboard from './AdminDashboard';
import StudentProfile from './StudentProfile';
import TeacherProfile from './TeacherProfile';
import DepartmentDashboard from './DepartmentDashboard';
import SignupPage from './SignupPage';

import { isAuthenticated } from './lib/auth';
import './index.css';

const pathname = window.location.pathname;

const protectedRoutes = ['/admin', '/student', '/teacher', '/department'];
const routeRoles: Record<string, string> = {
  '/admin': 'Admin',
  '/student': 'Student',
  '/teacher': 'Teacher',
  '/department': 'DepartmentUser',
};
const roleHome: Record<string, string> = {
  Admin: '/admin',
  Student: '/student',
  Teacher: '/teacher',
  DepartmentUser: '/department',
};

if (protectedRoutes.includes(pathname) && !isAuthenticated()) {
  window.location.replace('/');
} else if (protectedRoutes.includes(pathname)) {
  const currentRole = localStorage.getItem('role') ?? '';
  const requiredRole = routeRoles[pathname];

  if (requiredRole && currentRole !== requiredRole) {
    window.location.replace(roleHome[currentRole] ?? '/');
  } else {
    ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
      <React.StrictMode>
        {pathname === '/admin' && <AdminDashboard />}
        {pathname === '/student' && <StudentProfile />}
        {pathname === '/teacher' && <TeacherProfile />}
        {pathname === '/department' && <DepartmentDashboard />}
      </React.StrictMode>
    );
  }
} else {
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      {pathname === '/' && <App />}
      {pathname === '/signup' && <SignupPage />}
    </React.StrictMode>
  );
}
