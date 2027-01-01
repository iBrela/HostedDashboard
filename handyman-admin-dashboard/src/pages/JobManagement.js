import React, { useState } from "react";
import { Alert, Form, Spinner, Table } from "react-bootstrap";
import { post, put } from "../api";
import useApi from "../useApi";
import useDebounced from "../useDebounced";
import AssignModal from "../components/AssignModal";
import ConfirmModal from "../components/ConfirmModal";
import JobModal from "../components/JobModal";
import PaginationControls from "../components/PaginationControls";
import SoftTag, { SoftActionButton } from "../components/SoftTag";
import StickyHeader from "../components/StickyHeader";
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
      <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap border rounded-3 p-3 mt-4"
        style={{ backgroundColor: "#f5fcf9" }}>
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
          <SoftTag tone={automatic ? "mint" : "blue"}>{automatic ? "Auto" : "Manual"}</SoftTag>
          <Form.Check type="switch" aria-label="Automatic AI assignment" checked={automatic}
            disabled={!data || saving || !admin} onChange={change} />
        </div>
      </div>
      {error && <Alert variant="danger" className="py-2 mt-3 mb-0">{error}</Alert>}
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
      cancelText="Go back"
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

export default function JobManagement() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type, job }
  const [message, setMessage] = useState("");

  const q = useDebounced(search.trim());
  const { data, error, loading, reload } = useApi(
    "/admin/jobs", { q, status, category, limit: pageSize, offset: (page - 1) * pageSize }, ["job.updated"]
  );
  const filter = (set) => (event) => {
    set(event.target.value);
    setPage(1);
  };
  const open = (type, job) => {
    setMessage("");
    setDialog({ type, job });
  };
  const close = () => setDialog(null);
  const finished = (text) => {
    close();
    setMessage(text);
    reload();
  };

  return (
    <div className="p-4">
      <StickyHeader pageTitle="Job Management" />
      {message && <Alert variant="success" className="mt-3" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <AutomaticSwitch />

      <div className="d-flex align-items-center flex-wrap gap-3 my-4">
        <Form.Control aria-label="Search jobs" placeholder="Search by person, area, description or job ID"
          value={search} onChange={filter(setSearch)} style={{ width: 360 }} />
        <Form.Select aria-label="Status" value={status} onChange={filter(setStatus)} style={{ width: 190 }}>
          <option value="">Any status</option>
          {Object.entries(JOB_STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select aria-label="Category" value={category} onChange={filter(setCategory)} style={{ width: 240 }}>
          <option value="">Any category</option>
          {Object.entries(JOB_CATEGORIES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </Form.Select>
        <Form.Select aria-label="Jobs per page" value={pageSize} style={{ width: 140 }}
          onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
          {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </Form.Select>
      </div>

      {error && <Alert variant="danger">{error.message}</Alert>}
      <Table hover responsive className="align-middle" aria-busy={loading}>
        <thead>
          <tr>
            {["ID", "Category", "Description", "Customer", "Area", "Date", "Time", "Budget", "Status", "Handyman",
              "Applied", "Action"].map((title) => <th key={title}>{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {data?.items.map((job) => (
            <tr key={job.id}>
              <td className="font-monospace small">{job.id.slice(0, 8)}</td>
              <td>{categoryName(job.category)}</td>
              <td style={{ minWidth: 180 }}>
                {job.description.length > 90 ? `${job.description.slice(0, 90)}…` : job.description}
              </td>
              <td>{job.customer.name}</td>
              <td>{job.area}</td>
              <td>{formatDate(job.dateFrom)} – {formatDate(job.dateTo)}</td>
              <td>{formatTime(job.timeFrom)} – {formatTime(job.timeTo)}</td>
              <td>{formatBudget(job.budgetMin)} – {formatBudget(job.budgetMax)}</td>
              <td><SoftTag tone={jobStatusTone(job.status)}>{jobStatusLabel(job.status)}</SoftTag></td>
              <td>{job.handyman?.name || "—"}</td>
              <td>{job.applicantCount}</td>
              <td>
                <div className="d-flex flex-wrap gap-2">
                  <SoftActionButton tone="blue" onClick={() => open("view", job)}>View</SoftActionButton>
                  {canAssign(job) && (
                    <SoftActionButton tone="mint" onClick={() => open("assign", job)}>Assign</SoftActionButton>
                  )}
                  {canWithdrawOffer(job) && (
                    <SoftActionButton tone="amber" onClick={() => open("withdraw", job)}>Cancel assign</SoftActionButton>
                  )}
                  {canCancel(job) && (
                    <SoftActionButton tone="red" onClick={() => open("cancel", job)}>Cancel job</SoftActionButton>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {!data?.items.length && (
            <tr>
              <td colSpan="12" className="text-center text-muted py-4">
                {loading ? <Spinner animation="border" size="sm" /> : !error && "No jobs found."}
              </td>
            </tr>
          )}
        </tbody>
      </Table>
      <PaginationControls totalItems={data?.total} entriesPerPage={pageSize} currentPage={page} setCurrentPage={setPage} />

      {["view", "edit"].includes(dialog?.type) && (
        <JobModal key={dialog.type} job={dialog.job} startEditing={dialog.type === "edit"} onHide={close}
          onSaved={() => finished("Changes saved.")} />
      )}
      {dialog?.type === "assign" && (
        <AssignModal job={dialog.job} onHide={close} onAssigned={() => finished("The job was offered to the handyman.")}
          onReviewJob={() => open("edit", dialog.job)} />
      )}
      {ENDINGS[dialog?.type] && (
        <EndModal job={dialog.job} action={dialog.type} onHide={close} onDone={finished} />
      )}
    </div>
  );
}
