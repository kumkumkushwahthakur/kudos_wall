
import { Navigate, Outlet } from "react-router-dom";
import { getUserRole } from "../utils/auth";

function ProtectedRoute({ allowedRoles }) {
  const token = localStorage.getItem("token");
  const role = getUserRole();

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
