import React from "react";
import { Button } from "react-bootstrap";
import { useUser } from "../context/UserContext";

const AdminProfileHeader = () => {
  const { currentUser, logout } = useUser();
  return (
    <div className="admin-profile-header text-center mt-auto pt-3">
      <i className="bi bi-person-circle text-secondary" style={{ fontSize: 36 }} aria-hidden="true" />
      <div className="mt-2">
        <strong>{currentUser.firstName} {currentUser.lastName}</strong>
        <div className="text-muted small">{currentUser.email}</div>
        <div className="badge bg-secondary mt-1 text-capitalize">{currentUser.staffRole}</div>
        <Button variant="link" size="sm" className="d-block mx-auto" onClick={logout}>Log out</Button>
      </div>
    </div>
  );
};

export default AdminProfileHeader;
