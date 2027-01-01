import React, { useState } from "react";
import { Alert, Button, Form, Spinner, Table } from "react-bootstrap";
import { getAll } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import ExportReportButton from "../components/ExportReportButton";
import PageHeader from "../components/PageHeader";
import PaginationControls from "../components/PaginationControls";
import SoftTag from "../components/SoftTag";
import TicketModal from "../components/TicketModal";
import { formatDateTime } from "../utils/jobPresentation";
import { TICKET_STATUSES } from "../utils/tickets";

// The choices in the app's support form.
const CATEGORIES = [
  "Technical Issue", "Billing & Payments", "Account Management", "Feature Request", "General Inquiry",
];
const PAGE_SIZE = 10;

export default function SupportFeedback() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState(null);
  const q = useDebounced(search.trim());
  const { data, error, loading, reload } = useApi(
    "/admin/support", { q, status, category, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, ["ticket.updated"]
  );
  const ticket = opened && (data?.items.find((item) => item.id === opened.id) || opened);
  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Support" text="Questions and problems people sent from the app." />
      <div className="filters">
        <Form.Control type="search" aria-label="Search requests" placeholder="Search by person, email, subject or ID" value={search}
          onChange={filter(setSearch)} />
        <Form.Select aria-label="Status" value={status} onChange={filter(setStatus)}>
          <option value="">Any status</option>
          {Object.entries(TICKET_STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Category" value={category} onChange={filter(setCategory)}>
          <option value="">Any category</option>
          {CATEGORIES.map((name) => <option key={name}>{name}</option>)}
        </Form.Select>
        <ExportReportButton
          load={() => getAll("/admin/support", { q, status, category })}
          fileName="SupportFeedbackReport"
          columns={[
            { header: "ID", value: (t) => t.id },
            { header: "User", value: (t) => t.name },
            { header: "Email", value: (t) => t.email },
            { header: "Subject", value: (t) => t.subject },
            { header: "Category", value: (t) => t.category },
            { header: "Status", value: (t) => TICKET_STATUSES[t.status].label },
            { header: "Created", value: (t) => formatDateTime(t.createdAt) },
          ]}
        />
      </div>
      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>{["Subject", "From", "Category", "Status", "Sent", ""].map((t) => <th key={t}>{t}</th>)}</tr>
        </thead>
        <tbody>
          {data?.items.map((item) => (
            <tr key={item.id}>
              <td><button type="button" className="row-title" onClick={() => setOpened(item)}>{item.subject}</button></td>
              <td>{item.name || item.email}</td>
              <td>{item.category}</td>
              <td><SoftTag tone={TICKET_STATUSES[item.status].tone}>{TICKET_STATUSES[item.status].label}</SoftTag></td>
              <td>{formatDateTime(item.createdAt)}</td>
              <td className="text-end">
                <Button size="sm" variant={item.status === "open" ? "primary" : "outline-primary"} onClick={() => setOpened(item)}>
                  {item.status === "open" ? "Reply" : "View"}
                </Button>
              </td>
            </tr>
          ))}
          {!data?.items.length && (
            <tr>
              <td colSpan="6" className="text-center text-muted py-4">
                {loading ? <Spinner animation="border" size="sm" /> : !error && "No support requests."}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <PaginationControls totalItems={data?.total} entriesPerPage={PAGE_SIZE} currentPage={page} setCurrentPage={setPage} />
      {ticket && (
        <TicketModal key={ticket.id} ticket={ticket} onHide={() => setOpened(null)}
          onChanged={(changed) => { setOpened(changed); reload(); }} />
      )}
    </>
  );
}
