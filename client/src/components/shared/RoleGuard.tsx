import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { roleHomePath, useAuth } from '../../lib/auth';
import type { UserRole } from '../../types/api';
import { PageLoader } from './PageLoader';

interface RoleGuardProps {
  allowed?: UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowed, children }: RoleGuardProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader forceShow />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (allowed && !allowed.includes(user.role)) {
    return <Navigate to={roleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}
