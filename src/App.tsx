import React, { useEffect } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { PortalLayout } from './components/PortalLayout';
import { StudentGuardSkeleton } from './components/StudentGuardSkeleton';
import { StudentRouteGuard } from './components/StudentRouteGuard';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { TasksPage } from './pages/TasksPage';
import { NewTaskPage } from './pages/NewTaskPage';
import { SubmissionsPage } from './pages/SubmissionsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { ChatPage } from './pages/ChatPage';
import { RequestsPage } from './pages/RequestsPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { CalendarPage } from './pages/CalendarPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminHomePage } from './pages/admin/AdminHomePage';
import { AdminAccountsPage } from './pages/admin/AdminAccountsPage';
import { AdminPermissionsPage } from './pages/admin/AdminPermissionsPage';
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';
import {
  PermissionKey,
  RolePermissionMap,
  User,
  can as canHelper,
  isStudentActive,
} from './data/projectStore';
import { getPortalHomePath } from './utils/formatArabic';

const ADMIN_ROUTES = [
  '/admin',
  '/admin/accounts',
  '/admin/permissions',
  '/admin/teams',
  '/admin/registrations',
  '/admin/calendar',
  '/admin/audit',
  '/admin/profile',
];

function isStudentPath(cleanPath: string): boolean {
  return cleanPath === '/student' || cleanPath.startsWith('/student/');
}

function isRouteAllowed(
  cleanPath: string,
  effectiveUser: User,
  rolePermissions: RolePermissionMap,
  isPreviewMode: boolean
): boolean {
  if (effectiveUser.role === 'admin' && !isPreviewMode) {
    return ADMIN_ROUTES.includes(cleanPath);
  }

  const check = (key: PermissionKey) => canHelper(effectiveUser, key, rolePermissions);
  const prefix = getPortalHomePath(effectiveUser.role);

  if (cleanPath === prefix) return true;
  if (cleanPath === `${prefix}/registration`) return check('registration.submit');
  if (cleanPath === `${prefix}/tasks`) return true;
  if (cleanPath === `${prefix}/new-task`) return check('tasks.create');
  if (cleanPath === `${prefix}/submissions`) {
    return (
      check('submissions.upload') ||
      check('submissions.view_all') ||
      check('submissions.decide')
    );
  }
  if (cleanPath === `${prefix}/requests`) return check('requests.manage');
  if (cleanPath === `${prefix}/feedback`) return check('feedback.view');
  if (cleanPath === `${prefix}/meetings`) return true;
  if (cleanPath === `${prefix}/calendar`) return true;
  if (cleanPath === `${prefix}/chat`) return check('chat.use');
  if (cleanPath === `${prefix}/profile`) return true;

  return false;
}

function AppRoutes() {
  const {
    state,
    isLoading,
    currentUser,
    effectiveUser,
    isPreviewMode,
    needsRegistration,
    currentPath,
    navigate,
    showToast,
  } = useStore();

  const cleanPath = currentPath.replace(/\/+$/, '') || '/';
  const registrationPath = effectiveUser
    ? `${getPortalHomePath(effectiveUser.role)}/registration`
    : '/leader/registration';
  const studentRoute = isStudentPath(cleanPath);
  const isStudentRole = effectiveUser?.role === 'student';

  // Route guard for unauthenticated users, non-student portals, and cross-portal isolation
  useEffect(() => {
    if (isLoading) return;
    if (!currentUser || !effectiveUser) {
      if (
        cleanPath !== '/' &&
        cleanPath !== '/login/student' &&
        cleanPath !== '/login/leader' &&
        cleanPath !== '/login/doctor' &&
        cleanPath !== '/login/admin'
      ) {
        navigate('/', true);
      }
      return;
    }

    // Student portal routes (/student and /student/*) are exclusively guarded by StudentRouteGuard
    if (isStudentRole) {
      if (!studentRoute) {
        const target = isStudentActive(effectiveUser, state)
          ? '/student'
          : '/student/waiting';
        if (cleanPath !== '/' && !cleanPath.startsWith('/login')) {
          showToast('error', 'ليست لديك صلاحية الوصول إلى هذه الصفحة.');
        }
        navigate(target, true);
      }
      return;
    }

    if (needsRegistration && !isPreviewMode) {
      if (cleanPath !== registrationPath) {
        navigate(registrationPath, true);
      }
      return;
    }

    const ownHome =
      effectiveUser.role === 'admin' && !isPreviewMode
        ? '/admin'
        : getPortalHomePath(effectiveUser.role);

    if (!isRouteAllowed(cleanPath, effectiveUser, state.rolePermissions, isPreviewMode)) {
      if (cleanPath !== '/' && !cleanPath.startsWith('/login')) {
        showToast('error', 'ليست لديك صلاحية الوصول إلى هذه الصفحة.');
      }
      navigate(ownHome, true);
    }
  }, [
    isLoading,
    currentUser,
    effectiveUser,
    isPreviewMode,
    needsRegistration,
    registrationPath,
    isStudentRole,
    studentRoute,
    state,
    cleanPath,
    navigate,
    showToast,
  ]);

  if (isLoading) {
    return <StudentGuardSkeleton />;
  }

  if (!currentUser || !effectiveUser) {
    if (cleanPath === '/login/student') return <LoginPage role="student" />;
    if (cleanPath === '/login/leader') return <LoginPage role="leader" />;
    if (cleanPath === '/login/doctor') return <LoginPage role="doctor" />;
    if (cleanPath === '/login/admin') return <LoginPage role="admin" />;
    return <LandingPage />;
  }

  // Every /student route wraps inside the dedicated StudentRouteGuard (isStudentActive + can())
  if (isStudentRole) {
    if (!studentRoute) {
      return <StudentGuardSkeleton />;
    }
    return <StudentRouteGuard cleanPath={cleanPath} />;
  }

  if (needsRegistration && !isPreviewMode && cleanPath !== registrationPath) {
    return null;
  }

  if (!isRouteAllowed(cleanPath, effectiveUser, state.rolePermissions, isPreviewMode)) {
    return null;
  }

  let content: React.ReactNode = null;

  if (effectiveUser.role === 'admin' && !isPreviewMode) {
    if (cleanPath === '/admin') content = <AdminHomePage />;
    else if (cleanPath === '/admin/accounts') content = <AdminAccountsPage />;
    else if (cleanPath === '/admin/permissions') content = <AdminPermissionsPage />;
    else if (cleanPath === '/admin/teams') content = <AdminTeamsPage />;
    else if (cleanPath === '/admin/registrations') content = <AdminRegistrationsPage />;
    else if (cleanPath === '/admin/calendar') content = <CalendarPage />;
    else if (cleanPath === '/admin/audit') content = <AdminAuditPage />;
    else if (cleanPath === '/admin/profile') content = <ProfilePage />;
  } else {
    const prefix = getPortalHomePath(effectiveUser.role);
    if (cleanPath === prefix) content = <HomePage />;
    else if (cleanPath === `${prefix}/registration`) content = <RegistrationPage />;
    else if (cleanPath === `${prefix}/tasks`) content = <TasksPage />;
    else if (cleanPath === `${prefix}/new-task`) content = <NewTaskPage />;
    else if (cleanPath === `${prefix}/submissions`) content = <SubmissionsPage />;
    else if (cleanPath === `${prefix}/requests`) content = <RequestsPage />;
    else if (cleanPath === `${prefix}/feedback`) content = <FeedbackPage />;
    else if (cleanPath === `${prefix}/meetings`) content = <MeetingsPage />;
    else if (cleanPath === `${prefix}/calendar`) content = <CalendarPage />;
    else if (cleanPath === `${prefix}/chat`) content = <ChatPage />;
    else if (cleanPath === `${prefix}/profile`) content = <ProfilePage />;
  }

  return <PortalLayout>{content}</PortalLayout>;
}

export default function App() {
  return (
    <StoreProvider>
      <AppRoutes />
    </StoreProvider>
  );
}
