import React, { useState } from "react";
import { Alert, Button, Dropdown, Form, Spinner, Table } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { post, put } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import AssignModal from "../components/AssignModal";
import ConfirmModal from "../components/ConfirmModal";
import JobModal from "../components/JobModal";
import PageHeader from "../components/PageHeader";
import PaginationControls from "../components/PaginationControls";
import SoftTag from "../components/SoftTag";
import JOB_CATEGORIES, { categoryName } from "../constants/jobCategories";
import { useUser } from "../context/UserContext";
import { isAdmin } from "../utils/roles";
import { formatBudget, formatDate, formatTime } from "../utils/jobPresentation";
import { canAssign, canCancel, canWithdrawOffer, JOB_STATUSES, jobStatusLabel, jobStatusTone } from "../utils/jobStatus";

function AutomaticSwitch() {
  const { currentUser } = useUser();
  const { data, reload } = useApi("/admin/settings/assignment", {}, ["settings.updated"]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const automatic = data?.mode === "auto";
  const admin = isAdmin(currentUser);

  const change = async (event) => {
    setSaving(true);
    setError("");
    try {
      await put("/admin/settings/assignment", { mode: event.target.checked ? "auto" : "manual" });
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="panel d-flex justify-content-between align-items-center gap-3 flex-wrap mb-4">
        <div>
          <div className="fw-semibold">Automatic AI assignment</div>
          <div className="small text-muted">
            {automatic
              ? "New jobs are offered automatically when the AI is sure. The rest wait for staff."
              : "The AI suggests handymen and staff choose."}
            {!admin && " Only admins can change this."}
          </div>
        </div>
        <div className="d-flex align-items-center gap-3">
          <SoftTag tone={automatic ? "green" : "grey"}>{automatic ? "Auto" : "Manual"}</SoftTag>
          <Form.Check type="switch" aria-label="Automatic AI assignment" checked={automatic}
            disabled={!data || saving || !admin} onChange={change} />
        </div>
      </div>
      {error && <Alert variant="danger" className="py-2">{error}</Alert>}
    </>
  );
}

// Actions that end something: each asks for confirmation first.
const ENDINGS = {
  withdraw: {
    path: "withdraw-offer",
    title: "Cancel assignment",
    text: (job) => `Take this job back from ${job.handyman.name}? It becomes open again.`,
    button: "Cancel assignment",
    done: "The job is open again.",
  },
  cancel: {
    path: "cancel",
    title: "Cancel job",
    text: () => "Cancel this job for good? The customer and handyman will be told.",
    button: "Cancel job",
    done: "Job cancelled.",
    reasonNeeded: true,
  },
};

function EndModal({ job, action, onHide, onDone }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { path, title, text, button, done, reasonNeeded } = ENDINGS[action];
  const confirm = async () => {
    if (reasonNeeded && !reason.trim()) {
      setError("Please give a reason.");
      return;
    }
    setSaving(true);
    try {
      await post(`/${action === "withdraw" ? "admin/" : ""}jobs/${job.id}/${path}`, { reason: reason.trim() });
      onDone(done);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };
  return (
    <ConfirmModal show onHide={onHide} onConfirm={confirm} title={title} loading={saving} confirmText={button}
      cancelText="Go back" variant="danger"
      body={(
        <>
          <p>{text(job)}</p>
          <Form.Group controlId="end-reason">
            <Form.Label>Reason{reasonNeeded ? "" : " (optional)"}</Form.Label>
            <Form.Control value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
          </Form.Group>
          {error && <Alert variant="danger" className="py-2 mt-3 mb-0">{error}</Alert>}
        </>
      )}
    />
  );
}

const shorten = (text) => (text.length > 90 ? `${text.slice(0, 90)}…` : text);

export default function JobManagement() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(params.get("status") || "");
  const [category, setCategory] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, job }
  const [message, setMessage] = useState("");

  const q = useDebounced(search.trim());
  const { data, error, loading, reload } = useApi(
    "/admin/jobs", { q, status, category, limit: pageSize, offset: (page - 1) * pageSize }, ["job.updated"]
  );
  const stats = useApi("/admin/stats", {}, ["job.updated"]);
  const counts = stats.data?.jobs;
  const open = counts?.open || 0;

  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };
  const show = (type, job) => {
    setMessage("");
    setDialog({ type, job });
  };
  const close = () => setDialog(null);
  const finished = (text) => {
    close();
    setMessage(text);
    reload();
  };
  const total = counts && Object.values(counts).reduce((sum, count) => sum + count, 0);
  const pills = [["", "All", total], ...Object.entries(JOB_STATUSES).map(([key, { label }]) => [key, label, counts?.[key] || 0])];

  return (
    <>
      <PageHeader title="Jobs" text={counts && (open
        ? `${open} ${open === 1 ? "job needs" : "jobs need"} a handyman.` : "No job is waiting for a handyman.")} />
      {message && <Alert variant="success" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <AutomaticSwitch />

      <div className="pills" role="group" aria-label="Status">
        {pills.map(([key, name, count]) => (
          <button type="button" key={key} className="pill" aria-pressed={status === key}
            onClick={() => { setStatus(key); setPage(1); }}>
            {name}{counts && ` ${count}`}
          </button>
        ))}
      </div>
      <div className="filters">
        <Form.Control type="search" aria-label="Search jobs" placeholder="Search person, area, description or ID"
          value={search} onChange={filter(setSearch)} />
        <Form.Select aria-label="Type of work" value={category} onChange={filter(setCategory)}>
          <option value="">Any type of work</option>
          {Object.entries(JOB_CATEGORIES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </Form.Select>
        <Form.Select aria-label="Jobs per page" value={pageSize}
          onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
          {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </Form.Select>
      </div>

      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>{["Job", "Customer", "When", "Budget", "Handyman", "Status", ""].map((title) => <th key={title}>{title}</th>)}</tr>
        </thead>
        <tbody>
          {data?.items.map((job) => (
            <tr key={job.id}>
              <td style={{ minWidth: 220 }}>
                <button type="button" className="row-title" onClick={() => show("view", job)}>{shorten(job.description)}</button>
                <div className="small text-muted">{categoryName(job.category)}</div>
              </td>
              <td>{job.customer.name}<div className="small text-muted">{job.area}</div></td>
              <td className="text-nowrap">
                {formatDate(job.dateFrom)}{job.dateTo && job.dateTo !== job.dateFrom && ` – ${formatDate(job.dateTo)}`}
                <div className="small text-muted">{formatTime(job.timeFrom)} – {formatTime(job.timeTo)}</div>
              </td>
              <td>{formatBudget(job.budgetMin)} – {formatBudget(job.budgetMax)}</td>
              <td>
                {job.handyman?.name || <span className="text-muted">Not assigned</span>}
                {canAssign(job) && job.applicantCount > 0 && <div className="small text-muted">{job.applicantCount} applied</div>}
              </td>
              <td><SoftTag tone={jobStatusTone(job.status)}>{jobStatusLabel(job.status)}</SoftTag></td>
              <td>
                <div className="d-flex gap-2 justify-content-end">
                  {canAssign(job)
                    ? <Button size="sm" onClick={() => show("assign", job)}>Assign</Button>
                    : <Button size="sm" variant="outline-primary" onClick={() => show("view", job)}>View</Button>}
                  {canCancel(job) && (
                    <Dropdown align="end">
                      <Dropdown.Toggle size="sm" variant="outline-secondary" aria-label={`More for ${shorten(job.description)}`}>
                        More
                      </Dropdown.Toggle>
                      <Dropdown.Menu popperConfig={{ strategy: "fixed" }} renderOnMount>
                        {canAssign(job) && <Dropdown.Item onClick={() => show("view", job)}>View details</Dropdown.Item>}
                        {canAssign(job) && <Dropdown.Item onClick={() => show("edit", job)}>Edit</Dropdown.Item>}
                        {canWithdrawOffer(job) && (
                          <Dropdown.Item onClick={() => show("withdraw", job)}>Cancel assignment</Dropdown.Item>
                        )}
                        <Dropdown.Item className="text-danger" onClick={() => show("cancel", job)}>Cancel job</Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {!data?.items.length && (
            <tr>
              <td colSpan="7" className="text-center text-muted py-4">
                {loading ? <Spinner animation="border" size="sm" /> : !error && "No jobs found."}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <PaginationControls totalItems={data?.total} entriesPerPage={pageSize} currentPage={page} setCurrentPage={setPage} />

      {["view", "edit"].includes(dialog?.type) && (
        <JobModal key={dialog.type} job={dialog.job} startEditing={dialog.type === "edit"} onHide={close} onAction={show}
          onSaved={() => finished("Changes saved.")} />
      )}
      {dialog?.type === "assign" && (
        <AssignModal job={dialog.job} onHide={close} onAssigned={() => finished("The job was offered to the handyman.")}
          onReviewJob={() => show("edit", dialog.job)} />
      )}
      {ENDINGS[dialog?.type] && (
        <EndModal job={dialog.job} action={dialog.type} onHide={close} onDone={finished} />
      )}
    </>
  );
}
