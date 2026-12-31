import React, { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { can, canStudentAccessRoute, isStudentActive } from '../data/projectStore';
import { PortalLayout } from './PortalLayout';
import { StudentGuardSkeleton } from './StudentGuardSkeleton';
import { StudentWaitingPage } from '../pages/StudentWaitingPage';
import { HomePage } from '../pages/HomePage';
import { TasksPage } from '../pages/TasksPage';
import { NewTaskPage } from '../pages/NewTaskPage';
import { SubmissionsPage } from '../pages/SubmissionsPage';
import { FeedbackPage } from '../pages/FeedbackPage';
import { MeetingsPage } from '../pages/MeetingsPage';
import { ChatPage } from '../pages/ChatPage';
import { RequestsPage } from '../pages/RequestsPage';
import { RegistrationPage } from '../pages/RegistrationPage';
import { CalendarPage } from '../pages/CalendarPage';
import { ProfilePage } from '../pages/ProfilePage';

export function StudentRouteGuard({ cleanPath }: { cleanPath: string }) {
  const { state, effectiveUser, navigate, showToast } = useStore();
  const [guardChecked, setGuardChecked] = useState(false);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setGuardChecked(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const isStudentRole = Boolean(effectiveUser && effectiveUser.role === 'student');
  const active = isStudentActive(effectiveUser, state);
  const routeAllowed = canStudentAccessRoute(cleanPath, effectiveUser, state);
  const hasAnyPortalBaseAccess =
    Boolean(effectiveUser) &&
    (can(effectiveUser, 'tasks.start', state.rolePermissions) ||
      can(effectiveUser, 'submissions.upload', state.rolePermissions) ||
      can(effectiveUser, 'feedback.view', state.rolePermissions) ||
      can(effectiveUser, 'chat.use', state.rolePermissions) ||
      cleanPath === '/student' ||
      cleanPath === '/student/tasks' ||
      cleanPath === '/student/calendar' ||
      cleanPath === '/student/meetings');

  useEffect(() => {
    if (!guardChecked || !isStudentRole) return;

    if (!active) {
      if (cleanPath !== '/student/waiting') {
        navigate('/student/waiting', true);
      }
      return;
    }

    if (cleanPath === '/student/waiting') {
      navigate('/student', true);
      return;
    }

    if (!routeAllowed) {
      showToast('error', 'ليست لديك صلاحية الوصول إلى هذه الصفحة.');
      navigate('/student', true);
    }
  }, [guardChecked, isStudentRole, active, cleanPath, routeAllowed, navigate, showToast]);

  if (!effectiveUser || !isStudentRole) {
    return null;
  }

  // Prevent any flicker of protected student portal content before guard check completes
  if (!guardChecked) {
    return <StudentGuardSkeleton />;
  }

  // Inactive / unapproved students only see the full-screen waiting screen (no sidebar, no portal pages)
  if (!active) {
    return <StudentWaitingPage />;
  }

  if (cleanPath === '/student/waiting' || !routeAllowed || !hasAnyPortalBaseAccess) {
    return <StudentGuardSkeleton />;
  }

  let content: React.ReactNode = <HomePage />;
  if (cleanPath === '/student') content = <HomePage />;
  else if (cleanPath === '/student/registration') content = <RegistrationPage />;
  else if (cleanPath === '/student/tasks') content = <TasksPage />;
  else if (cleanPath === '/student/new-task') content = <NewTaskPage />;
  else if (cleanPath === '/student/submissions') content = <SubmissionsPage />;
  else if (cleanPath === '/student/requests') content = <RequestsPage />;
  else if (cleanPath === '/student/feedback') content = <FeedbackPage />;
  else if (cleanPath === '/student/meetings') content = <MeetingsPage />;
  else if (cleanPath === '/student/calendar') content = <CalendarPage />;
  else if (cleanPath === '/student/chat') content = <ChatPage />;
  else if (cleanPath === '/student/profile') content = <ProfilePage />;

  return <PortalLayout>{content}</PortalLayout>;
}
