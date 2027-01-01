import React from "react";
import { Alert, Button, Spinner } from "react-bootstrap";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import { useUser } from "./context/UserContext";
import AcceptInvite from "./pages/AcceptInvite";
import AdminSettings from "./pages/AdminSettings";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import HandymanList from "./pages/HandymanList";
import HandymanVerification from "./pages/HandymanVerification";
import JobManagement from "./pages/JobManagement";
import Login from "./pages/Login";
import ServiceAnalytics from "./pages/ServiceAnalytics";
import SupportFeedback from "./pages/SupportFeedback";
import UserEngagement from "./pages/UserEngagement";
import UserManagement from "./pages/UserManagement";
import UserVerification from "./pages/UserVerification";

function StaffOnly() {
  const { currentUser, checking, error, retry } = useUser();
  if (checking) return <div className="text-center mt-5"><Spinner animation="border" role="status" /></div>;
  if (error) {
    return (
      <Alert variant="warning" className="m-4">
        {error} <Button size="sm" variant="outline-dark" className="ms-2" onClick={retry}>Try again</Button>
      </Alert>
    );
  }
  if (!currentUser) return <Navigate to="/" replace />;
  return (
    <div className="d-flex">
      <Sidebar />
      <div className="flex-grow-1" style={{ minWidth: 0 }}><Outlet /></div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/accept-invite" element={<AcceptInvite />} />
      <Route element={<StaffOnly />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/handyman-list" element={<HandymanList />} />
        <Route path="/handyman-verification" element={<HandymanVerification />} />
        <Route path="/user-verification" element={<UserVerification />} />
        <Route path="/user-management" element={<UserManagement />} />
        <Route path="/job-management" element={<JobManagement />} />
        <Route path="/service-analytics" element={<ServiceAnalytics />} />
        <Route path="/user-engagement" element={<UserEngagement />} />
        <Route path="/admin-settings" element={<AdminSettings />} />
        <Route path="/support-feedback" element={<SupportFeedback />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
