import React from "react";
import PeopleTable from "../components/PeopleTable";
import StickyHeader from "../components/StickyHeader";

export default function HandymanVerification() {
  return (
    <div className="p-4">
      <StickyHeader pageTitle="Handyman Verification" />
      <PeopleTable role="handyman" reportName="Handyman_Verification_Report" />
    </div>
  );
}
