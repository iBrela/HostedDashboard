import React, { useState } from "react";
import { Alert, Badge, Button, Form, Modal, Spinner, Table } from "react-bootstrap";
import { saveAs } from "file-saver";
import { upload } from "../api";
import JOB_CATEGORIES from "../constants/jobCategories";
import { countResults, RESULTS, saveLabel, TEMPLATE_COLUMNS } from "../utils/handymanList";

const PATH = "/admin/handyman-list/upload";

const downloadTemplate = () => saveAs(
  // The mark at the start makes Excel show Bangla names correctly.
  new Blob([`\uFEFF${TEMPLATE_COLUMNS.join(",")}\r\n`], { type: "text/csv;charset=utf-8" }), "handymen.csv"
);

/** Checks a CSV file first, and saves only after the admin has seen what will happen. */
export default function UploadHandymenModal({ onHide, onSaved }) {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState(null);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (chosen, apply) => {
    setBusy(true);
    setError("");
    try {
      const result = await upload(PATH, chosen, { apply });
      if (!apply) {
        setRows(result.rows);
        setOnlyProblems(false);
        return;
      }
      const saved = countResults(result.rows);
      onSaved(`Saved. ${saved.new} added, ${saved.update} updated${saved.error ? `, ${saved.error} skipped` : ""}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const choose = (event) => {
    const chosen = event.target.files[0];
    setRows(null);
    setError("");
    setFile(chosen || null);
    if (chosen) send(chosen, false);
  };

  const counts = rows && countResults(rows);
  const label = counts && saveLabel(counts);
  const shown = rows?.filter((row) => !onlyProblems || row.problems.length || row.warnings.length);

  return (
    <Modal show onHide={onHide} size="lg" centered scrollable backdrop="static">
      <Modal.Header closeButton><Modal.Title>Upload handymen</Modal.Title></Modal.Header>
      <Modal.Body>
        <ol className="mb-3">
          <li>
            <Button variant="link" className="p-0 align-baseline" onClick={downloadTemplate}>Download the template</Button>
            {" "}and add one handyman per line. Only years of experience can be left empty.
          </li>
          <li>In Excel, set the phone and national ID columns to <strong>Text</strong> before typing, so numbers stay complete.</li>
          <li>Save it as <strong>CSV UTF-8</strong> and choose it here. Nothing is saved until you confirm.</li>
        </ol>
        <details className="mb-3">
          <summary>What to write under "Type of work"</summary>
          <p className="small mb-0 mt-2">
            {Object.values(JOB_CATEGORIES).join(" · ")}. For more than one, put a semicolon between them.
          </p>
        </details>
        <Form.Group controlId="handymen-file" className="mb-3">
          <Form.Label>CSV file</Form.Label>
          {/* Cleared on click, so choosing a corrected file with the same name checks it again. */}
          <Form.Control type="file" accept=".csv,text/csv" disabled={busy} onChange={choose}
            onClick={(event) => { event.target.value = ""; choose(event); }} />
        </Form.Group>

        {error && <Alert variant="danger">{error}</Alert>}
        {busy && !rows && <div><Spinner animation="border" size="sm" role="status" /> Checking…</div>}
        {rows && (
          <>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2" role="status">
              {Object.entries(RESULTS).filter(([key]) => counts[key]).map(([key, { label: name, bg, text }]) => (
                <Badge key={key} bg={bg} text={text} className="border">{name}: {counts[key]}</Badge>
              ))}
              {shown.length < rows.length || rows.some((row) => row.problems.length || row.warnings.length) ? (
                <Form.Check id="only-problems" type="switch" label="Show only problems" className="ms-auto"
                  checked={onlyProblems} onChange={(event) => setOnlyProblems(event.target.checked)} />
              ) : null}
            </div>
            {counts.error > 0 && (
              <Alert variant="warning" className="py-2">
                Lines with a problem are skipped. You can fix them in the file and upload it again.
              </Alert>
            )}
            <Table size="sm" responsive className="align-middle">
              <thead><tr><th>Line</th><th>Name</th><th>Phone</th><th>Result</th></tr></thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.line}>
                    <td>{row.line}</td>
                    <td>{row.name || "—"}</td>
                    <td>{row.phone || "—"}</td>
                    <td>
                      <Badge bg={RESULTS[row.result].bg} text={RESULTS[row.result].text} className="border">
                        {RESULTS[row.result].label}
                      </Badge>
                      {row.problems.map((text) => <div key={text} className="small text-danger">{text}</div>)}
                      {row.warnings.map((text) => <div key={text} className="small text-muted">{text}</div>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Modal.Body>
      <Modal.Footer>
        {rows && !label && <span className="me-auto text-muted">There is nothing to save in this file.</span>}
        <Button variant="secondary" onClick={onHide}>Cancel</Button>
        {label && <Button variant="success" disabled={busy} onClick={() => send(file, true)}>{label}</Button>}
      </Modal.Footer>
    </Modal>
  );
}
