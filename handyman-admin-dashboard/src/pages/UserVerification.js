import React from "react";
import PeopleTable from "../components/PeopleTable";
import StickyHeader from "../components/StickyHeader";

export default function UserVerification() {
  return (
    <div className="p-4">
      <StickyHeader pageTitle="User Verification" />
      <PeopleTable role="customer" reportName="User_Verification_Report" />
    </div>
  );
}
