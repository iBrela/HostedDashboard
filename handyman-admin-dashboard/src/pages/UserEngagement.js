import React from "react";
import { Alert, Spinner, Table } from "react-bootstrap";
import PageHeader, { REPORT_TABS } from "../components/PageHeader";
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
  return (
    <>
      <PageHeader title="Reports" tabs={REPORT_TABS} />
      {error && <Alert variant="danger">{error.message}</Alert>}
      {!data && !error && <Spinner animation="border" role="status" />}
      {data && (
        <>
          <p className="text-muted">
            "Active" means someone did something, such as posting, applying for or finishing a job. Only opening the
            app isn't counted.
          </p>
          <dl className="figures mb-4">
            <div><dt>Active today</dt><dd>{data.activeToday}</dd></div>
            {COLUMNS.map(([title, value]) => (
              <div key={title}><dt>{title} this month</dt><dd>{value(current)}</dd></div>
            ))}
          </dl>
          <Table hover responsive className="align-middle">
            <thead><tr><th>Month</th>{COLUMNS.map(([title]) => <th key={title} className="text-end">{title}</th>)}</tr></thead>
            <tbody>
              {[...data.months].reverse().map((month) => (
                <tr key={month.month}>
                  <td>{monthName(month.month)}</td>
                  {COLUMNS.map(([title, value]) => <td key={title} className="text-end">{value(month)}</td>)}
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </>
  );
}
