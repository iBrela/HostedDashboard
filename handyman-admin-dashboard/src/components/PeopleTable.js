import React, { useState } from "react";
import { Alert, Button, Form, Spinner, Table } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { getAll } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import { categoryName } from "../constants/jobCategories";
import { formatDate, formatDateTime } from "../utils/jobPresentation";
import { formatAddress, profileOf, VERIFICATION } from "../utils/people";
import ExportReportButton from "./ExportReportButton";
import PaginationControls from "./PaginationControls";
import PersonModal from "./PersonModal";
import SoftTag from "./SoftTag";

const Provided = ({ yes, children }) => (
  <div className={`text-nowrap ${yes ? "" : "text-muted"}`}>
    <i className={`bi bi-${yes ? "check-lg" : "dash-lg"}`} aria-hidden="true" /> {yes ? children : `No ${children}`}
  </div>
);

/** People with one role, with search, filters, export and a details window. */
export default function PeopleTable({ role, reportName }) {
  const [search, setSearch] = useState("");
  const [params] = useSearchParams();
  const [verification, setVerification] = useState(params.get("verification") || "");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const q = useDebounced(search.trim());
  const filters = { role, q, verification, status, joined_from: from, joined_to: to };
    const { data, error, loading } = useApi(
    "/admin/people", { ...filters, limit: pageSize, offset: (page - 1) * pageSize }, ["person.updated"]
  );
  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };
  const verificationOf = (person) => VERIFICATION[profileOf(person, role).verification].label;

  return (
    <>
      <div className="filters">
        <Form.Control type="search" aria-label="Search people" placeholder="Search by name, email or phone" value={search}
          onChange={filter(setSearch)} />
        <Form.Select aria-label="Verification" value={verification} onChange={filter(setVerification)}>
          <option value="">Any verification</option>
          {Object.entries(VERIFICATION).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Account" value={status} onChange={filter(setStatus)}>
          <option value="">Any account</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </Form.Select>
        <div className="d-flex gap-2">
          <Form.Group controlId="joined-from">
            <Form.Label className="small mb-0">Joined from</Form.Label>
            <Form.Control type="date" value={from} max={to || undefined} onChange={filter(setFrom)} />
          </Form.Group>
          <Form.Group controlId="joined-to">
            <Form.Label className="small mb-0">to</Form.Label>
            <Form.Control type="date" value={to} min={from || undefined} onChange={filter(setTo)} />
          </Form.Group>
        </div>
        <Form.Select aria-label="People per page" value={pageSize}
          onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
          {[15, 30, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </Form.Select>
        <ExportReportButton
          load={() => getAll("/admin/people", filters)}
          fileName={reportName}
          columns={[
            { header: "#", value: (_, index) => index + 1 },
            { header: "Name", value: (p) => p.name },
            { header: "Email", value: (p) => p.email },
            { header: "Phone", value: (p) => p.phone },
            { header: "Phone verified", value: (p) => (p.phoneVerified ? "Yes" : "No") },
            { header: "Address", value: (p) => formatAddress(p.address) },
            ...(role === "handyman"
              ? [{ header: "Skills", value: (p) => profileOf(p, role).skills.map(categoryName).join(", ") }]
              : []),
            { header: "Verification", value: verificationOf },
            { header: "Account", value: (p) => p.status },
            { header: "Joined", value: (p) => formatDateTime(p.createdAt) },
          ]}
        />
      </div>

      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>
            <th>Name and contact</th>
            <th>Address</th>
            {role === "handyman" && <th>Skills</th>}
            <th>Provided</th>
            <th>Verification</th>
            <th>Joined</th>
            <th aria-label="Action" />
          </tr>
        </thead>
        <tbody>
          {data?.items.map((person) => {
            const profile = profileOf(person, role);
            const { label, tone } = VERIFICATION[profile.verification];
            return (
              <tr key={person.id}>
                <td>
                  <button type="button" className="row-title" onClick={() => setOpenId(person.id)}>{person.name}</button>
                  {[person.email, person.phone].filter(Boolean).map((contact) => (
                    <div key={contact} className="small text-muted" style={{ overflowWrap: "anywhere" }}>{contact}</div>
                  ))}
                </td>
                <td>{formatAddress(person.address) || "—"}</td>
                {role === "handyman" && <td>{profile.skills.map(categoryName).join(", ") || "—"}</td>}
                <td>
                  <div className="small">
                    <Provided yes={person.phoneVerified}>verified phone</Provided>
                    <Provided yes={person.hasNid}>national ID</Provided>
                    <Provided yes={person.hasIdPhoto}>ID photo</Provided>
                  </div>
                </td>
                <td>
                  <div className="d-flex flex-column align-items-start gap-1">
                    <SoftTag tone={tone}>{label}</SoftTag>
                    {person.status !== "active" && <SoftTag tone="red">Suspended</SoftTag>}
                  </div>
                </td>
                <td className="text-nowrap">{formatDate(person.createdAt)}</td>
                <td className="text-end">
                  <Button size="sm" variant={profile.verification === "pending" ? "primary" : "outline-primary"}
                    onClick={() => setOpenId(person.id)}>
                    {profile.verification === "pending" ? "Review" : "View"}
                  </Button>
                </td>
              </tr>
            );
          })}
          {!data?.items.length && (
            <tr>
              <td colSpan={role === "handyman" ? 7 : 6} className="text-center text-muted py-4">
                {loading ? <Spinner animation="border" size="sm" /> : !error && "Nobody matches these filters."}
              </td>
            </tr>
          )}
        </tbody>
      </Table>

      <PaginationControls totalItems={data?.total} entriesPerPage={pageSize} currentPage={page} setCurrentPage={setPage} />
      {openId && <PersonModal key={openId} id={openId} role={role} onHide={() => setOpenId(null)} />}
    </>
  );
}
