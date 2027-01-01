import React, { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { patch, post } from "../api";
import { formatDateTime } from "../utils/jobPresentation";
import { TICKET_STATUSES } from "../utils/tickets";

/** A support request with its replies. */
export default function TicketModal({ ticket, onHide, onChanged }) {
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
        <p className="text-muted">
          {ticket.name || "No account"}{ticket.email && ` (${ticket.email})`} · {ticket.category} · {formatDateTime(ticket.createdAt)}
        </p>
        <div className="panel mb-3" style={{ whiteSpace: "pre-wrap" }}>{ticket.message}</div>
        {ticket.replies.map((item) => (
          <div key={item.createdAt + item.message} className={`choice ${item.fromStaff ? "ms-4" : "me-4"}`}>
            <div className="small text-muted">{item.authorName} · {formatDateTime(item.createdAt)}</div>
            <div style={{ whiteSpace: "pre-wrap" }}>{item.message}</div>
          </div>
        ))}
        <hr />
        <Form.Group className="mb-3" controlId="ticket-status">
          <Form.Label>Status</Form.Label>
          <Form.Select value={ticket.status} disabled={saving}
            onChange={(event) => run(() => patch(`/admin/support/${ticket.id}`, { status: event.target.value }),
              "Status changed.")}>
            {Object.entries(TICKET_STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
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
