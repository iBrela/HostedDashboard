import React, { useState } from "react";
import { Alert, Badge, Button, Form, Spinner, Table } from "react-bootstrap";
import ListedHandymanModal from "../components/ListedHandymanModal";
import PaginationControls from "../components/PaginationControls";
import PersonModal from "../components/PersonModal";
import StickyHeader from "../components/StickyHeader";
import UploadHandymenModal from "../components/UploadHandymenModal";
import JOB_CATEGORIES, { categoryName } from "../constants/jobCategories";
import { useUser } from "../context/UserContext";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import { LIST_STATUS } from "../utils/handymanList";
import { VERIFICATION } from "../utils/people";
import { isAdmin } from "../utils/roles";

const PAGE_SIZE = 25;

/** The handymen the organisation has added. Nobody else can join as one. */
export default function HandymanList() {
  const { currentUser } = useUser();
  const admin = isAdmin(currentUser);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // a row, or "new"
  const [uploading, setUploading] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState("");

  const q = useDebounced(search.trim());
  const { data, error, loading, reload } = useApi(
    "/admin/handyman-list", { q, status, category, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, ["person.updated"]
  );
  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };
  const saved = (text) => {
    setEditing(null);
    setUploading(false);
    setMessage(text);
    reload();
  };
  const filtered = q || status || category;

  return (
    <div className="p-4">
      <StickyHeader pageTitle="Handyman List" />
      <p className="text-muted mt-3 mb-0">
        Only people on this list can join the app as a handyman, with their phone and national ID number. After they
        join, approve them before they can take jobs.
      </p>
      {message && <Alert variant="success" className="mt-3" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <div className="d-flex flex-wrap gap-3 my-4">
        <Form.Control aria-label="Search handymen" placeholder="Search by name, phone or full national ID" value={search}
          onChange={filter(setSearch)} style={{ width: 330 }} />
        <Form.Select aria-label="Status" value={status} onChange={filter(setStatus)} style={{ width: 150 }}>
          <option value="">Any status</option>
          {Object.entries(LIST_STATUS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Type of work" value={category} onChange={filter(setCategory)} style={{ width: 230 }}>
          <option value="">Any type of work</option>
          {Object.entries(JOB_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        {admin && (
          <div className="ms-auto d-flex gap-2">
            <Button variant="outline-primary" onClick={() => setEditing("new")}>Add handyman</Button>
            <Button onClick={() => setUploading(true)}>Upload CSV</Button>
          </div>
        )}
      </div>

      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>
            <th>Name and phone</th><th>National ID</th><th>Type of work</th>
            <th>Status</th><th>Action</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((row) => {
            const { label, bg, text } = LIST_STATUS[row.status];
            const approval = VERIFICATION[row.verification];
            return (
              <tr key={row.id}>
                <td>{row.name}<div className="small text-muted">{row.phone}</div></td>
                <td className="text-nowrap">•••• {row.nidEnding}</td>
                <td>
                  {row.skills.map(categoryName).join(", ")}
                  {row.experienceYears !== null && (
                    <div className="small text-muted">Experience: {row.experienceYears} {row.experienceYears === 1 ? "year" : "years"}</div>
                  )}
                </td>
                <td>
                  <div className="d-flex flex-column align-items-start gap-1">
                    <Badge bg={bg} text={text} className="border">{label}</Badge>
                    {approval && <Badge bg={approval.bg} text={approval.text}>{approval.label}</Badge>}
                  </div>
                </td>
                <td>
                  <div className="d-flex gap-2">
                    {row.userId && (
                      <Button size="sm" variant={row.verification === "pending" ? "primary" : "outline-primary"}
                        onClick={() => setOpenId(row.userId)}>
                        {row.verification === "pending" ? "Review" : "View"}
                      </Button>
                    )}
                    {admin && <Button size="sm" variant="outline-secondary" onClick={() => setEditing(row)}>Edit</Button>}
                  </div>
                </td>
              </tr>
            );
          })}
          {!data?.items.length && (
            <tr>
              <td colSpan="5" className="text-center text-muted py-4">
                {loading ? <Spinner animation="border" size="sm" />
                  : !error && (filtered ? "Nobody matches these filters." : "No handymen yet. Upload a CSV file to add them.")}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <PaginationControls totalItems={data?.total} entriesPerPage={PAGE_SIZE} currentPage={page} setCurrentPage={setPage} />

      {uploading && <UploadHandymenModal onHide={() => setUploading(false)} onSaved={saved} />}
      {editing && (
        <ListedHandymanModal entry={editing === "new" ? null : editing} onHide={() => setEditing(null)} onSaved={saved} />
      )}
      {openId && <PersonModal key={openId} id={openId} role="handyman" onHide={() => setOpenId(null)} />}
    </div>
  );
}
