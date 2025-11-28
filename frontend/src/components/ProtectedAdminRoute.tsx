import React from "react";
import { Navigate } from "react-router-dom";

interface Props {
  children: React.ReactElement;
}

const ProtectedAdminRoute: React.FC<Props> = ({ children }) => {
  try {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "admin")
      return <Navigate to="/admin/login" replace />;
    return children;
  } catch (e) {
    return <Navigate to="/admin/login" replace />;
  }
};

export default ProtectedAdminRoute;
