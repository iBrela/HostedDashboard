import React, { useState } from "react";
import PageHeader, { PEOPLE_TABS } from "../components/PageHeader";
import PeopleTable from "../components/PeopleTable";

export default function UserManagement() {
  const [role, setRole] = useState("customer");
  return (
    <>
      <PageHeader title="People" tabs={PEOPLE_TABS} text="Everyone with an account in the app." />
      <div className="pills">
        {[["customer", "Customers"], ["handyman", "Handymen"]].map(([key, name]) => (
          <button type="button" key={key} className="pill" aria-pressed={role === key} onClick={() => setRole(key)}>{name}</button>
        ))}
      </div>
      <PeopleTable key={role} role={role} reportName="User_Management_Summary_Report" />
    </>
  );
}
