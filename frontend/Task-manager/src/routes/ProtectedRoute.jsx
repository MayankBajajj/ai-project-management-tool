import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";

// Global auth guard only — per-project role checks live in ProjectLayout/RoleGuard
// since roles are never global (ProjectMember.role is the only source of truth).
const ProtectedRoute = () => {
  const { isAuthenticated, initialized } = useAuth();

  if (!initialized) {
    return <div className="route-loading">Loading…</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
