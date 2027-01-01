import React, { useState } from "react";
import { Alert, Badge, Button, Card, Form, Modal, Spinner, Table } from "react-bootstrap";
import { getAll, patch, post } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import ExportReportButton from "../components/ExportReportButton";
import PaginationControls from "../components/PaginationControls";
import StickyHeader from "../components/StickyHeader";
import { formatDateTime } from "../utils/jobPresentation";

const STATUSES = {
  open: { label: "Open", bg: "primary" },
  in_progress: { label: "In Progress", bg: "warning", text: "dark" },
  resolved: { label: "Resolved", bg: "success" },
};
// The choices in the app's support form.
const CATEGORIES = [
  "Technical Issue", "Billing & Payments", "Account Management", "Feature Request", "General Inquiry",
];
const PAGE_SIZE = 10;

const StatusBadge = ({ status }) => (
  <Badge bg={STATUSES[status].bg} text={STATUSES[status].text}>{STATUSES[status].label}</Badge>
);

function TicketModal({ ticket, onHide, onChanged }) {
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const run = async (action, done) => {
    setSaving(true);
    setNotice(null);
    try {
      onChanged(await action());
      setNotice({ variant: "success", text: done });
      return true;
    } catch (err) {
      setNotice({ variant: "danger", text: err.message });
      return false;
    } finally {
      setSaving(false);
    }
  };
  const reply = async (event) => {
    event.preventDefault();
    if (await run(() => post(`/admin/support/${ticket.id}/replies`, { message }),
      ticket.email ? `Saved. ${ticket.email} will get it in the app and by email.` : "Saved. They will get it in the app.")) setMessage("");
  };

  return (
    <Modal show onHide={onHide} centered scrollable>
      <Modal.Header closeButton><Modal.Title>{ticket.subject}</Modal.Title></Modal.Header>
      <Modal.Body>
        <div className="mb-2"><strong>From:</strong> {ticket.name || "No account"}{ticket.email && ` (${ticket.email})`}</div>
        <div className="mb-2"><strong>Category:</strong> {ticket.category}</div>
        <div className="mb-2"><strong>Sent:</strong> {formatDateTime(ticket.createdAt)}</div>
        <div className="mb-3 p-2 bg-light border rounded" style={{ whiteSpace: "pre-wrap" }}>{ticket.message}</div>
        {ticket.replies.map((item) => (
          <Card key={item.createdAt + item.message} className={`mb-2 ${item.fromStaff ? "ms-4" : "me-4"}`}>
            <Card.Body className="p-2">
              <div className="small text-muted">{item.authorName} · {formatDateTime(item.createdAt)}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{item.message}</div>
            </Card.Body>
          </Card>
        ))}
        <hr />
        <Form.Group className="mb-3" controlId="ticket-status">
          <Form.Label>Status</Form.Label>
          <Form.Select value={ticket.status} disabled={saving}
            onChange={(event) => run(() => patch(`/admin/support/${ticket.id}`, { status: event.target.value }),
              "Status changed.")}>
            {Object.entries(STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </Form.Select>
        </Form.Group>
        <Form onSubmit={reply}>
          <Form.Group className="mb-3" controlId="ticket-reply">
            <Form.Label>Reply</Form.Label>
            <Form.Control as="textarea" rows={4} required maxLength={5000} value={message}
              onChange={(event) => setMessage(event.target.value)} />
          </Form.Group>
          {notice && <Alert variant={notice.variant}>{notice.text}</Alert>}
          <Button type="submit" className="w-100" disabled={saving || !message.trim()}>Send reply</Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
}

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
    <div className="p-4">
      <StickyHeader pageTitle="Support & Feedback" />
      <div className="d-flex align-items-center flex-wrap gap-3 my-4">
        <Form.Control aria-label="Search requests" placeholder="Search by person, email, subject or ID" value={search}
          onChange={filter(setSearch)} style={{ width: 320 }} />
        <Form.Select aria-label="Status" value={status} onChange={filter(setStatus)} style={{ width: 170 }}>
          <option value="">Any status</option>
          {Object.entries(STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Category" value={category} onChange={filter(setCategory)} style={{ width: 210 }}>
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
            { header: "Status", value: (t) => STATUSES[t.status].label },
            { header: "Created", value: (t) => formatDateTime(t.createdAt) },
          ]}
        />
      </div>
      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>{["User", "Subject", "Category", "Status", "Created", "Action"].map((t) => <th key={t}>{t}</th>)}</tr>
        </thead>
        <tbody>
          {data?.items.map((item) => (
            <tr key={item.id}>
              <td>{item.name || item.email}</td>
              <td>{item.subject}</td>
              <td>{item.category}</td>
              <td><StatusBadge status={item.status} /></td>
              <td>{formatDateTime(item.createdAt)}</td>
              <td><Button size="sm" onClick={() => setOpened(item)}>View</Button></td>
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
    </div>
  );
}
