import React, { useState } from "react";
import { Alert, Badge, Button, Form, InputGroup, Spinner, Table } from "react-bootstrap";
import { getAll } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import { categoryName } from "../constants/jobCategories";
import { formatDate, formatDateTime } from "../utils/jobPresentation";
import { formatAddress, profileOf, VERIFICATION } from "../utils/people";
import ExportReportButton from "./ExportReportButton";
import PaginationControls from "./PaginationControls";
import PersonModal from "./PersonModal";

const YesNo = ({ yes, children }) => (
  <Badge bg={yes ? "success" : "light"} text={yes ? undefined : "dark"} className="border">{children}</Badge>
);

/** People with one role, with search, filters, export and a details window. */
export default function PeopleTable({ role, reportName, toolbar }) {
  const [search, setSearch] = useState("");
  const [verification, setVerification] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const q = useDebounced(search.trim());
  const filters = { role, q, verification, status, joined_from: from, joined_to: to };
  const startIndex = (page - 1) * pageSize;
  const { data, error, loading } = useApi(
    "/admin/people", { ...filters, limit: pageSize, offset: startIndex }, ["person.updated"]
  );
  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };
  const verificationOf = (person) => VERIFICATION[profileOf(person, role).verification].label;

  return (
    <>
      <div className="d-flex align-items-end flex-wrap gap-3 mt-4 mb-3">
        {toolbar}
        <InputGroup style={{ width: 300 }}>
          <Form.Control aria-label="Search people" placeholder="Search by name, email or phone" value={search}
            onChange={filter(setSearch)} />
        </InputGroup>
        <Form.Select aria-label="Verification" value={verification} onChange={filter(setVerification)}
          style={{ width: 170 }}>
          <option value="">Any verification</option>
          {Object.entries(VERIFICATION).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Account" value={status} onChange={filter(setStatus)} style={{ width: 150 }}>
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
        <Form.Select aria-label="People per page" value={pageSize} style={{ width: 145 }}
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
            <th>#</th>
            <th>Name</th>
            <th>Contact</th>
            <th>Address</th>
            {role === "handyman" && <th>Skills</th>}
            <th>Provided</th>
            <th>Verification</th>
            <th>Account</th>
            <th>Joined</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {data?.items.map((person, index) => {
            const profile = profileOf(person, role);
            const { label, bg, text } = VERIFICATION[profile.verification];
            return (
              <tr key={person.id}>
                <td>{startIndex + index + 1}</td>
                <td>{person.name}</td>
                <td>
                  <div style={{ overflowWrap: "anywhere", minWidth: 150 }}>{person.email || "No email"}</div>
                  <div className="small text-muted">{person.phone || "No phone"}</div>
                </td>
                <td>{formatAddress(person.address) || "—"}</td>
                {role === "handyman" && <td>{profile.skills.map(categoryName).join(", ") || "—"}</td>}
                <td>
                  <div className="d-flex flex-wrap gap-1">
                    <YesNo yes={person.phoneVerified}>Phone</YesNo>
                    <YesNo yes={person.hasNid}>NID</YesNo>
                    <YesNo yes={person.hasIdPhoto}>ID photo</YesNo>
                  </div>
                </td>
                <td><Badge bg={bg} text={text}>{label}</Badge></td>
                <td>
                  <Badge bg={person.status === "active" ? "secondary" : "danger"} className="text-capitalize">
                    {person.status}
                  </Badge>
                </td>
                <td>{formatDate(person.createdAt)}</td>
                <td>
                  <Button size="sm" variant="outline-primary" onClick={() => setOpenId(person.id)}>View</Button>
                </td>
              </tr>
            );
          })}
          {!data?.items.length && (
            <tr>
              <td colSpan="10" className="text-center text-muted py-4">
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
