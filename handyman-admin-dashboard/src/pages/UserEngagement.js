import React from "react";
import { Alert, Spinner, Table } from "react-bootstrap";
import { FaBriefcase, FaChartLine, FaCheckCircle, FaHistory, FaUserPlus, FaUsers } from "react-icons/fa";
import StickyHeader from "../components/StickyHeader";
import useApi from "../useApi";
import { monthName } from "../utils/months";

const COLUMNS = [
  ["Active people", (m) => m.activePeople],
  ["New", (m) => m.newCustomers + m.newHandymen],
  ["Returning", (m) => m.returningPeople],
  ["Jobs posted", (m) => m.jobsPosted],
  ["Jobs completed", (m) => m.jobsCompleted],
];

export default function UserEngagement() {
  const { data, error } = useApi("/admin/reports");
  const current = data?.months[data.months.length - 1];
  const cards = data && [
    [<FaChartLine className="text-primary me-2" />, "Active today", data.activeToday],
    [<FaUsers className="text-info me-2" />, "Active this month", current.activePeople],
    [<FaUserPlus className="text-success me-2" />, "New this month", current.newCustomers + current.newHandymen],
    [<FaHistory className="text-warning me-2" />, "Returning this month", current.returningPeople],
    [<FaBriefcase className="text-secondary me-2" />, "Jobs posted this month", current.jobsPosted],
    [<FaCheckCircle className="text-success me-2" />, "Jobs completed this month", current.jobsCompleted],
  ];
  return (
    <div className="container mt-4" style={{ maxWidth: 1000 }}>
      <StickyHeader pageTitle="User Engagement" />
      {error && <Alert variant="danger" className="mt-4">{error.message}</Alert>}
      {!data && !error && <Spinner animation="border" className="mt-4" />}
      {data && (
        <>
          <p className="text-muted mt-3">
            "Active" means someone did something, such as posting, applying for or finishing a job. Only opening the
            app isn't counted.
          </p>
          <div className="row mb-4">
            {cards.map(([icon, label, value]) => (
              <div className="col-md-4 mb-3" key={label}>
                <div className="border rounded p-3 shadow-sm h-100 bg-white d-flex align-items-start">
                  <div className="fs-4">{icon}</div>
                  <div>
                    <div className="text-muted">{label}</div>
                    <div className="fw-semibold fs-5">{value}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Table bordered hover responsive className="text-center align-middle bg-white">
            <thead className="table-light">
              <tr><th>Month</th>{COLUMNS.map(([title]) => <th key={title}>{title}</th>)}</tr>
            </thead>
            <tbody>
              {[...data.months].reverse().map((month) => (
                <tr key={month.month}>
                  <td>{monthName(month.month)}</td>
                  {COLUMNS.map(([title, value]) => <td key={title}>{value(month)}</td>)}
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </div>
  );
}
