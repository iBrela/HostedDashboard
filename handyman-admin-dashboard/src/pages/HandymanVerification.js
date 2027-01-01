import React from "react";
import PageHeader, { VERIFICATION_TABS } from "../components/PageHeader";
import PeopleTable from "../components/PeopleTable";

export default function HandymanVerification() {
  return (
    <>
      <PageHeader title="Verification" tabs={VERIFICATION_TABS} text="Check the national ID and photo of handymen, then approve or decline them." />
      <PeopleTable role="handyman" reportName="Handyman_Verification_Report" />
    </>
  );
}
