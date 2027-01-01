import React from "react";
import PageHeader, { VERIFICATION_TABS } from "../components/PageHeader";
import PeopleTable from "../components/PeopleTable";

export default function UserVerification() {
  return (
    <>
      <PageHeader title="Verification" tabs={VERIFICATION_TABS} text="Check the national ID and photo of customers, then approve or decline them." />
      <PeopleTable role="customer" reportName="User_Verification_Report" />
    </>
  );
}
