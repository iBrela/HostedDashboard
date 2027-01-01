import React, { useState } from "react";
import { Alert, Button, Form, Modal, Spinner, Table } from "react-bootstrap";
import { patch, post, sendPasswordCode } from "../api";
import useApi from "../useApi";
import PageHeader from "../components/PageHeader";
import SoftTag from "../components/SoftTag";
import { useUser } from "../context/UserContext";
import { formatDate } from "../utils/jobPresentation";
import { canManage, isAdmin, ROLES, rolesToGive } from "../utils/roles";

const NEW = { firstName: "", lastName: "", email: "", staffRole: "staff", status: "active" };

const accessOf = ({ status, invite }) => {
  if (status !== "active") return { label: "No access", tone: "grey" };
  if (invite === "pending") return { label: "Invited", tone: "amber" };
  if (invite === "expired") return { label: "Invitation expired", tone: "grey" };
  return { label: "Active", tone: "green" };
};

function StaffModal({ member, onHide, onSaved }) {
  const { currentUser } = useUser();
  const [form, setForm] = useState(member || NEW);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isMe = member?.id === currentUser.id;
  const field = (name) => ({
    value: form[name],
    isInvalid: Boolean(error?.fields?.[name]),
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  const run = async (action, done) => {
    setSaving(true);
    setError(null);
    try {
      await action();
      onSaved(done);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  };

  const save = (event) => {
    event.preventDefault();
    const { firstName, lastName, email, staffRole: role, status } = form;
    if (!member) {
      run(() => post("/admin/staff", { firstName, lastName, email, role }),
        `We've emailed ${email} an invitation. They can log in once they set a password.`);
    } else {
      run(() => patch(`/admin/staff/${member.id}`, { firstName, lastName, ...(!isMe && { role, status }) }),
        "Changes saved.");
    }
  };

  return (
    <Modal show onHide={onHide} centered>
      <Form onSubmit={save}>
        <Modal.Header closeButton><Modal.Title>{member ? "Edit staff member" : "Invite staff member"}</Modal.Title></Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{Object.values(error.fields || {})[0] || error.message}</Alert>}
          {[["firstName", "First name"], ["lastName", "Last name"]].map(([name, label]) => (
            <Form.Group className="mb-3" key={name} controlId={`staff-${name}`}>
              <Form.Label>{label}</Form.Label>
              <Form.Control required maxLength={80} {...field(name)} />
            </Form.Group>
          ))}
          <Form.Group className="mb-3" controlId="staff-email">
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" required disabled={Boolean(member)} {...field("email")} />
          </Form.Group>
          <Form.Group className="mb-3" controlId="staff-role">
            <Form.Label>Role</Form.Label>
            <Form.Select disabled={isMe} {...field("staffRole")}>
              {Object.keys(ROLES).filter((role) => role === form.staffRole || rolesToGive(currentUser).includes(role))
                .map((role) => <option key={role} value={role}>{ROLES[role].label}</option>)}
            </Form.Select>
            {form.staffRole === "owner" && !isMe && (
              <Form.Text>Once they join, only the super admin can change or remove an owner.</Form.Text>
            )}
          </Form.Group>
          {member && (
            <Form.Group className="mb-3" controlId="staff-status">
              <Form.Label>Access</Form.Label>
              <Form.Select disabled={isMe} {...field("status")}>
                <option value="active">Active</option>
                <option value="suspended">No access</option>
              </Form.Select>
            </Form.Group>
          )}
          {isMe && <Form.Text>You can't change your own role or access.</Form.Text>}
          {member?.invite && member.status === "active" && (
            <Button variant="outline-secondary" size="sm" disabled={saving}
              onClick={() => run(() => post(`/admin/staff/${member.id}/invite`),
                `We've emailed ${member.email} a new link. The old one no longer works.`)}>
              Send a new invitation
            </Button>
          )}
          {member && !member.invite && member.status === "active" && (
            <Button variant="outline-secondary" size="sm" disabled={saving}
              onClick={() => run(() => sendPasswordCode(member.email),
                `We've emailed ${member.email} a code. They can also ask for one with "Forgot password".`)}>
              Email a password code
            </Button>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onHide}>Cancel</Button>
          <Button type="submit" disabled={saving}>{member ? "Save changes" : "Send invitation"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

function StaffList() {
  const { currentUser } = useUser();
  const { data, error, reload } = useApi("/admin/staff");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // a member, or "new"
  const [message, setMessage] = useState("");
  const rows = (data || []).filter((member) => (
    `${member.firstName} ${member.lastName} ${member.email}`.toLowerCase().includes(search.trim().toLowerCase())
    && (!role || member.staffRole === role) && (!status || member.status === status)
  ));

  return (
    <>
      <PageHeader title="Staff" text="Who can use this dashboard. New people get an email with a link to set their password.">
        <Button onClick={() => setEditing("new")}>Invite staff member</Button>
      </PageHeader>
      {message && <Alert variant="success" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <div className="filters">
        <Form.Control type="search" aria-label="Search staff" placeholder="Search by name or email" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <Form.Select aria-label="Role" value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="">Any role</option>
          {Object.entries(ROLES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Access" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">Any access</option><option value="active">Active</option>
          <option value="suspended">No access</option>
        </Form.Select>
      </div>
      {error && <Alert variant="danger">{error.message}</Alert>}
      {!data && !error && <Spinner animation="border" />}
      {data && (
        <Table hover responsive className="align-middle">
          <thead><tr>{["Name and email", "Role", "Access", "Added", ""].map((t) => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {rows.map((member) => (
              <tr key={member.id}>
                <td>
                  <span className="fw-semibold">{member.firstName} {member.lastName}</span>
                  {member.id === currentUser.id && " (you)"}
                  <div className="small text-muted">{member.email}</div>
                </td>
                <td><SoftTag tone={ROLES[member.staffRole].tone}>{ROLES[member.staffRole].label}</SoftTag></td>
                <td><SoftTag tone={accessOf(member).tone}>{accessOf(member).label}</SoftTag></td>
                <td>{formatDate(member.createdAt)}</td>
                <td className="text-end">
                  {canManage(currentUser, member) && (
                    <Button size="sm" variant="outline-primary" onClick={() => setEditing(member)}>Edit</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {editing && (
        <StaffModal member={editing === "new" ? null : editing} onHide={() => setEditing(null)}
          onSaved={(text) => { setEditing(null); setMessage(text); reload(); }} />
      )}
    </>
  );
}

export default function AdminSettings() {
  const { currentUser } = useUser();
  if (isAdmin(currentUser)) return <StaffList />;
  return <><PageHeader title="Staff" /><p>Only admins can see this page.</p></>;
}
