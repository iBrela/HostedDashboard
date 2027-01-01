import React, { useState } from "react";
import { Alert, Badge, Button, Col, Form, Modal, Row, Spinner } from "react-bootstrap";
import { patch, post } from "../api";
import useApi from "../useApi";
import { categoryName } from "../constants/jobCategories";
import { useUser } from "../context/UserContext";
import { isAdmin } from "../utils/roles";
import { formatDateTime } from "../utils/jobPresentation";
import { formatAddress, profileOf, VERIFICATION } from "../utils/people";

const Detail = ({ label, children }) => (
  <Col md={6} className="mb-3">
    <div className="small text-muted">{label}</div>
    <div>{children || "—"}</div>
  </Col>
);

const Picture = ({ label, url }) => (
  <Col md={6} className="mb-3">
    <div className="small text-muted mb-1">{label}</div>
    {url ? (
      <a href={url} target="_blank" rel="noopener noreferrer">
        <img src={url} alt={label} className="img-fluid rounded border" style={{ maxHeight: 260 }} />
      </a>
    ) : "Not provided"}
  </Col>
);

const EDITABLE = [["firstName", "First name"], ["lastName", "Last name"], ["email", "Email"], ["phone", "Phone"]];

/** One person's details and documents. Opening it is recorded, because it shows their ID. */
export default function PersonModal({ id, role, onHide }) {
  const { currentUser } = useUser();
  const loaded = useApi(`/admin/people/${id}`);
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const person = saved || loaded.data;
  const profile = profileOf(person, role);
  const admin = isAdmin(currentUser);

  const run = async (action, done) => {
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      setSaved(await action());
      setMessage(done);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const decide = async (decision) => {
    const ok = await run(
      () => post(`/admin/people/${id}/verification`, { role, decision, note: note.trim() }),
      `Marked as ${VERIFICATION[decision].label.toLowerCase()}.`
    );
    if (ok) setNote("");
  };

  const save = async (event) => {
    event.preventDefault();
    const changes = Object.fromEntries(
      Object.entries(form).filter(([key, value]) => value !== (person[key] || "") && value !== "")
    );
    if (form.maxActiveJobs) {
      if (Number(form.maxActiveJobs) === profile.maxActiveJobs) delete changes.maxActiveJobs;
      else changes.maxActiveJobs = Number(form.maxActiveJobs);
    }
    if (await run(() => patch(`/admin/people/${id}`, changes), "Changes saved.")) setForm(null);
  };

  const toggleAccount = () => {
    const status = person.status === "active" ? "suspended" : "active";
    run(
      () => patch(`/admin/people/${id}`, { status }),
      status === "suspended" ? "Suspended. They've been logged out." : "They can log in again."
    );
  };

  return (
    <Modal show onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton><Modal.Title>{person?.name || "Loading…"}</Modal.Title></Modal.Header>
      <Modal.Body>
        {loaded.error && !person && <Alert variant="danger">{loaded.error.message}</Alert>}
        {!person && !loaded.error && <Spinner animation="border" role="status" />}
        {error && <Alert variant="danger">{Object.values(error.fields || {})[0] || error.message}</Alert>}
        {message && <Alert variant="success">{message}</Alert>}
        {person && (
          <>
            {form ? (
              <Form id="person-form" onSubmit={save}>
                <Row>
                  {EDITABLE.map(([key, label]) => {
                    const locked = ["email", "phone"].includes(key) && !admin;
                    return (
                      <Form.Group as={Col} md={6} className="mb-3" key={key} controlId={`person-${key}`}>
                        <Form.Label>{label}</Form.Label>
                        <Form.Control value={form[key]} disabled={locked} required={Boolean(person[key]) || key === "firstName"}
                          onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
                        {locked && <Form.Text>Only admins can change how someone logs in.</Form.Text>}
                      </Form.Group>
                    );
                  })}
                  {role === "handyman" && (
                    <Form.Group as={Col} md={6} className="mb-3" controlId="person-max-jobs">
                      <Form.Label>Most jobs at once</Form.Label>
                      <Form.Control type="number" min={1} max={20} required value={form.maxActiveJobs}
                        onChange={(event) => setForm({ ...form, maxActiveJobs: event.target.value })} />
                    </Form.Group>
                  )}
                </Row>
              </Form>
            ) : (
              <Row>
                <Detail label="Email">{person.email}</Detail>
                <Detail label="Phone">
                  {person.phone && `${person.phone} (${person.phoneVerified ? "verified" : "not verified"})`}
                </Detail>
                <Detail label="Address">{formatAddress(person.address)}</Detail>
                <Detail label="Address notes">{person.address.notes}</Detail>
                <Detail label="Joined">{formatDateTime(person.createdAt)}</Detail>
                <Detail label="Account"><span className="text-capitalize">{person.status}</span></Detail>
                {role === "handyman" && (
                  <>
                    <Detail label="Skills">{profile.skills.map(categoryName).join(", ")}</Detail>
                    <Detail label="Experience">
                      {profile.experienceYears !== null && `${profile.experienceYears} years`}
                    </Detail>
                    <Detail label="Most jobs at once">{profile.maxActiveJobs}</Detail>
                    <Detail label="About">{profile.bio}</Detail>
                  </>
                )}
              </Row>
            )}

            <h6 className="border-bottom pb-1 mt-2">Documents</h6>
            <Row>
              <Detail label="National ID number"><span className="font-monospace fs-5">{person.nid}</span></Detail>
              <Col md={6} />
              <Picture label="ID photo" url={person.idPhotoUrl} />
              {role === "handyman" && <Picture label="Certificate" url={person.certificateUrl} />}
            </Row>

            <h6 className="border-bottom pb-1 mt-2">
              Verification{" "}
              <Badge bg={VERIFICATION[profile.verification].bg} text={VERIFICATION[profile.verification].text}>
                {VERIFICATION[profile.verification].label}
              </Badge>
            </h6>
            {profile.verificationNote && <p className="mb-2">Last note: {profile.verificationNote}</p>}
            <Form.Group controlId="verification-note" className="mb-2">
              <Form.Label className="small">Note to the person (needed when declining)</Form.Label>
              <Form.Control as="textarea" rows={2} maxLength={1000} value={note}
                onChange={(event) => setNote(event.target.value)} />
            </Form.Group>
            <div className="d-flex gap-2">
              {profile.verification !== "approved" && (
                <Button variant="success" disabled={busy} onClick={() => decide("approved")}>Approve</Button>
              )}
              {profile.verification !== "declined" && (
                <Button variant="outline-danger" disabled={busy || !note.trim()} onClick={() => decide("declined")}>
                  Decline
                </Button>
              )}
              {profile.verification !== "pending" && (
                <Button variant="outline-secondary" disabled={busy} onClick={() => decide("pending")}>
                  Back to pending
                </Button>
              )}
            </div>
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        {person && !form && (
          <>
            <Button variant={person.status === "active" ? "outline-danger" : "outline-success"} className="me-auto"
              disabled={busy} onClick={toggleAccount}>
              {person.status === "active" ? "Suspend account" : "Reactivate account"}
            </Button>
            <Button variant="outline-primary" onClick={() => setForm({
              ...Object.fromEntries(EDITABLE.map(([key]) => [key, person[key] || ""])),
              ...(role === "handyman" && { maxActiveJobs: String(profile.maxActiveJobs) }),
            })}>
              Edit
            </Button>
          </>
        )}
        {form && (
          <>
            <Button variant="outline-secondary" onClick={() => { setForm(null); setError(null); }}>Cancel</Button>
            <Button type="submit" form="person-form" disabled={busy}>Save changes</Button>
          </>
        )}
        <Button variant="secondary" onClick={onHide}>Close</Button>
      </Modal.Footer>
    </Modal>
  );
}
