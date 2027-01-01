import React, { useState } from "react";
import { Alert, Badge, Button, Form, Modal, Spinner, Table } from "react-bootstrap";
import { patch, post, sendPasswordCode } from "../api";
import useApi from "../useApi";
import StickyHeader from "../components/StickyHeader";
import { useUser } from "../context/UserContext";
import { formatDate } from "../utils/jobPresentation";
import { canManage, isAdmin, ROLES, rolesToGive } from "../utils/roles";

const NEW = { firstName: "", lastName: "", email: "", staffRole: "staff", status: "active" };

const accessOf = ({ status, invite }) => {
  if (status !== "active") return { label: "No access", bg: "secondary" };
  if (invite === "pending") return { label: "Invited", bg: "warning", text: "dark" };
  if (invite === "expired") return { label: "Invitation expired", bg: "light", text: "dark" };
  return { label: "Active", bg: "success" };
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
              <Form.Text>Once they join, nobody can change or remove an owner, not even another owner.</Form.Text>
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
          <Button variant="secondary" onClick={onHide}>Cancel</Button>
          <Button type="submit" variant="success" disabled={saving}>{member ? "Save changes" : "Send invitation"}</Button>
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
      {message && <Alert variant="success" className="mt-3" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <div className="d-flex flex-wrap gap-3 my-4">
        <Form.Control aria-label="Search staff" placeholder="Search by name or email" value={search}
          onChange={(event) => setSearch(event.target.value)} style={{ width: 280 }} />
        <Form.Select aria-label="Role" value={role} onChange={(event) => setRole(event.target.value)} style={{ width: 150 }}>
          <option value="">Any role</option>
          {Object.entries(ROLES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Access" value={status} onChange={(event) => setStatus(event.target.value)}
          style={{ width: 150 }}>
          <option value="">Any access</option><option value="active">Active</option>
          <option value="suspended">No access</option>
        </Form.Select>
        <Button variant="success" className="ms-auto" onClick={() => setEditing("new")}>+ Invite staff member</Button>
      </div>
      {error && <Alert variant="danger">{error.message}</Alert>}
      {!data && !error && <Spinner animation="border" />}
      {data && (
        <Table hover responsive className="align-middle">
          <thead><tr>{["Name", "Email", "Role", "Access", "Added", ""].map((t) => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {rows.map((member) => (
              <tr key={member.id}>
                <td>{member.firstName} {member.lastName}</td>
                <td>{member.email}</td>
                <td>
                  <Badge bg={ROLES[member.staffRole].bg}>{ROLES[member.staffRole].label}</Badge>
                </td>
                <td>
                  <Badge bg={accessOf(member).bg} text={accessOf(member).text}>{accessOf(member).label}</Badge>
                </td>
                <td>{formatDate(member.createdAt)}</td>
                <td>
                  {canManage(currentUser, member) && (
                    <Button size="sm" onClick={() => setEditing(member)}>Edit</Button>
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
  return (
    <div className="container mt-4">
      <StickyHeader pageTitle="Admin Settings" />
      {isAdmin(currentUser)
        ? <StaffList />
        : <p className="text-danger mt-3">Access denied. Only admins can view this page.</p>}
    </div>
  );
}
