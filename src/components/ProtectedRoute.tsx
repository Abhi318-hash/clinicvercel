import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}

export default function ProtectedRoute({ children, requireSuperAdmin = false }: ProtectedRouteProps) {
  const { authenticatedClinicId, isSuperAdmin } = useAuth();
  const { clinicId } = useParams<{ clinicId: string }>();

  // Super Admin Access
  if (requireSuperAdmin) {
    if (!isSuperAdmin) {
      return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
  }

  // Clinic Admin Access
  // Must be either Super Admin OR authenticated for THIS specific clinic
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  if (authenticatedClinicId && authenticatedClinicId === clinicId) {
    return <>{children}</>;
  }

  // Not authorized
  return <Navigate to={`/login/${clinicId || ''}`} replace />;
}
