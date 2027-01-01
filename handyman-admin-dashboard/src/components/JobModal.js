import React, { useState } from "react";
import { Alert, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { put } from "../api";
import useApi from "../useApi";
import JOB_CATEGORIES, { categoryName } from "../constants/jobCategories";
import { formatBudget, formatDate, formatDateTime, formatTime } from "../utils/jobPresentation";
import { canAssign, canCancel, canEdit, canWithdrawOffer, jobStatusLabel, jobStatusTone } from "../utils/jobStatus";
import AssignedProviderSummary from "./AssignedProviderSummary";
import ProviderProfileModal from "./ProviderProfileModal";
import SoftTag from "./SoftTag";

const EVENTS = {
  created: "Job posted",
  edited: "Details changed",
  offered: "Offered to a handyman",
  accepted: "Handyman accepted",
  declined: "Handyman declined",
  offer_withdrawn: "Offer withdrawn",
  started: "Work started",
  finished: "Work finished",
  sent_back: "Customer said it isn't finished",
  cash_reported: "Customer said they paid in cash",
  paid: "Paid",
  cancelled: "Cancelled",
  auto_assign_skipped: "Automatic assignment left this to staff",
};

const Detail = ({ label, children, wide }) => (
  <Col md={wide ? 12 : 6} className="mb-3">
    <div className="small text-muted">{label}</div>
    <div>{children || "—"}</div>
  </Col>
);

const toForm = (job) => ({
  category: job.category,
  description: job.description,
  area: job.area,
  address: job.address,
  dateFrom: job.dateFrom || "",
  dateTo: job.dateTo || "",
  timeFrom: job.timeFrom?.slice(0, 5) || "",
  timeTo: job.timeTo?.slice(0, 5) || "",
  budgetMin: job.budgetMin ?? "",
  budgetMax: job.budgetMax ?? "",
  payPer: job.payPer,
});

const FIELDS = [
  ["area", "Area", "text", true],
  ["address", "Full address", "text", true],
  ["dateFrom", "Start date", "date"],
  ["dateTo", "End date", "date"],
  ["timeFrom", "Start time", "time"],
  ["timeTo", "End time", "time"],
  ["budgetMin", "Lowest budget (BDT)", "number"],
  ["budgetMax", "Highest budget (BDT)", "number"],
];

function EditForm({ job, onSaved, onCancel }) {
  const [form, setForm] = useState(() => toForm(job));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const field = (name) => ({
    value: form[name],
    isInvalid: Boolean(error?.fields[name]),
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  const Problem = ({ name }) => (
    <Form.Control.Feedback type="invalid">{error?.fields[name]}</Form.Control.Feedback>
  );

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const details = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value === "" ? null : value]));
      onSaved(await put(`/admin/jobs/${job.id}`, {
        ...details, latitude: job.latitude, longitude: job.longitude, expectedVersion: job.version,
      }));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  return (
    <Form id="job-form" onSubmit={save}>
      {error && <Alert variant="danger">{error.fields.form || error.message}</Alert>}
      <Row>
        <Form.Group as={Col} md={6} className="mb-3" controlId="job-category">
          <Form.Label>Category</Form.Label>
          <Form.Select {...field("category")}>
            {Object.entries(JOB_CATEGORIES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </Form.Select>
        </Form.Group>
        <Form.Group as={Col} md={6} className="mb-3" controlId="job-payPer">
          <Form.Label>Paid per</Form.Label>
          <Form.Select {...field("payPer")}><option value="job">Job</option><option value="day">Day</option></Form.Select>
        </Form.Group>
        <Form.Group as={Col} md={12} className="mb-3" controlId="job-description">
          <Form.Label>Description</Form.Label>
          <Form.Control as="textarea" rows={3} required {...field("description")} />
          <Problem name="description" />
        </Form.Group>
        {FIELDS.map(([name, label, type, required]) => (
          <Form.Group as={Col} md={6} className="mb-3" key={name} controlId={`job-${name}`}>
            <Form.Label>{label}</Form.Label>
            <Form.Control type={type} required={required} min={type === "number" ? 1 : undefined}
              step={type === "number" ? "0.01" : undefined} {...field(name)} />
            <Problem name={name} />
          </Form.Group>
        ))}
      </Row>
      <p className="small text-muted">Changing the address here doesn't move the pin on the map.</p>
      <div className="d-flex gap-2 justify-content-end">
        <Button variant="outline-secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
      </div>
    </Form>
  );
}

export default function JobModal({ job: initial, startEditing = false, onHide, onSaved, onAction }) {
  const live = useApi(`/jobs/${initial.id}`, {}, ["job.updated"]);
  const assignment = useApi(`/admin/jobs/${initial.id}/assignment`, {}, ["job.updated"]);
  const events = useApi(`/admin/jobs/${initial.id}/events`, {}, ["job.updated"]);
  const [editing, setEditing] = useState(startEditing);
  const [profileId, setProfileId] = useState(null);
  const job = live.data || initial;

  return (
    <>
      <Modal show={!profileId} onHide={onHide} size="lg" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title>{editing ? "Edit job" : categoryName(job.category)}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editing ? (
            // Not the live copy: saving must fail if someone else changed the job meanwhile.
            <EditForm job={initial} onCancel={() => setEditing(false)} onSaved={onSaved} />
          ) : (
            <>
              <div className="mb-3">
                <SoftTag tone={jobStatusTone(job.status)}>{jobStatusLabel(job.status)}</SoftTag>
              </div>
              <Row>
                <Detail label="Description" wide>{job.description}</Detail>
                <Detail label="Customer">{job.customer.name}</Detail>
                <Detail label="Handyman">{job.handyman?.name}</Detail>
                <Detail label="Area">{job.area}</Detail>
                <Detail label="Full address">{job.address}</Detail>
                <Detail label="Dates">{formatDate(job.dateFrom)} – {formatDate(job.dateTo)}</Detail>
                <Detail label="Times">{formatTime(job.timeFrom)} – {formatTime(job.timeTo)}</Detail>
                <Detail label="Budget">
                  {formatBudget(job.budgetMin)} – {formatBudget(job.budgetMax)} per {job.payPer}
                </Detail>
                <Detail label="Final amount">{job.finalAmount && formatBudget(job.finalAmount)}</Detail>
                <Detail label="Applied">{String(job.applicantCount)}</Detail>
                <Detail label="Job ID"><span className="font-monospace small">{job.id}</span></Detail>
              </Row>
              {job.photoUrls.length > 0 && (
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {job.photoUrls.map((url, index) => (
                    <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                      <img src={url} alt={`From the customer, ${index + 1}`} className="rounded border" height="110" />
                    </a>
                  ))}
                </div>
              )}
              {assignment.data && (
                <AssignedProviderSummary assignment={assignment.data}
                  onViewProvider={(provider) => setProfileId(provider.handymanId)} />
              )}
              <h6 className="border-bottom pb-1 mt-4">What happened</h6>
              {events.error && <Alert variant="danger">{events.error.message}</Alert>}
              {!events.data && !events.error && <Spinner animation="border" size="sm" />}
              <ul className="list-unstyled mb-0">
                {events.data?.map((event) => (
                  <li key={event.id} className="d-flex justify-content-between gap-3 py-1">
                    <span>
                      {EVENTS[event.action] || event.action.replaceAll("_", " ")}
                      {event.data.reason && ` (${event.data.reason})`}
                    </span>
                    <span className="text-muted small text-nowrap">
                      {event.actorName || "System"} · {formatDateTime(event.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Modal.Body>
        {!editing && (
          <Modal.Footer>
            {onAction && canCancel(job) && (
              <Button variant="outline-danger" className="me-auto" onClick={() => onAction("cancel", job)}>Cancel job</Button>
            )}
            <Button variant="outline-secondary" onClick={onHide}>Close</Button>
            {canEdit(job) && (
              <Button variant="outline-primary" disabled={job.version !== initial.version} onClick={() => setEditing(true)}>
                Edit
              </Button>
            )}
            {onAction && canWithdrawOffer(job) && (
              <Button variant="outline-primary" onClick={() => onAction("withdraw", job)}>Cancel assignment</Button>
            )}
            {onAction && canAssign(job) && <Button onClick={() => onAction("assign", job)}>Assign</Button>}
          </Modal.Footer>
        )}
      </Modal>
      {profileId && <ProviderProfileModal handymanId={profileId} onHide={() => setProfileId(null)} />}
    </>
  );
}
