import React, { useState } from "react";
import { Form } from "react-bootstrap";
import PeopleTable from "../components/PeopleTable";
import StickyHeader from "../components/StickyHeader";

export default function UserManagement() {
  const [role, setRole] = useState("customer");
  return (
    <div className="p-4">
      <StickyHeader pageTitle="User Management" />
      <PeopleTable
        key={role}
        role={role}
        reportName="User_Management_Summary_Report"
        toolbar={(
          <Form.Select aria-label="Show" value={role} onChange={(event) => setRole(event.target.value)}
            style={{ width: 150 }}>
            <option value="customer">Customers</option>
            <option value="handyman">Handymen</option>
          </Form.Select>
        )}
      />
    </div>
  );
}
