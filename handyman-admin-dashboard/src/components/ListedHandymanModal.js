import React, { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { patch, post, remove } from "../api";
import JOB_CATEGORIES from "../constants/jobCategories";

const NEW = { name: "", phone: "", nid: "", skills: [], experienceYears: "" };

/** Adds one handyman to the list, or changes, blocks or removes one. */
export default function ListedHandymanModal({ entry, onHide, onSaved }) {
  const [form, setForm] = useState(entry ? { ...NEW, ...entry, nid: "", experienceYears: entry.experienceYears ?? "" } : NEW);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const path = `/admin/handyman-list${entry ? `/${entry.id}` : ""}`;
  const joined = Boolean(entry?.userId);
  const blocked = entry?.status === "blocked";

  const run = async (action, done) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onSaved(done);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const save = (event) => {
    event.preventDefault();
    if (!form.skills.length) {
      setError({ message: "Choose at least one type of work." });
      return;
    }
    const body = {
      name: form.name, phone: form.phone, skills: form.skills,
      experienceYears: form.experienceYears === "" ? null : Number(form.experienceYears),
      ...(form.nid.trim() && { nid: form.nid }),
    };
    run(() => (entry ? patch(path, body) : post(path, body)),
      entry ? "Changes saved." : `${form.name.trim()} can now join in the app.`);
  };

  const field = (name) => ({
    value: form[name],
    isInvalid: Boolean(error?.fields?.[name]),
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  const toggle = (key) => setForm({
    ...form, skills: form.skills.includes(key) ? form.skills.filter((s) => s !== key) : [...form.skills, key],
  });

  return (
    <Modal show onHide={onHide} centered scrollable>
      <Modal.Header closeButton><Modal.Title>{entry ? entry.name : "Add handyman"}</Modal.Title></Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{Object.values(error.fields || {})[0] || error.message}</Alert>}
        <Form id="listed-form" onSubmit={save}>
          <Form.Group className="mb-3" controlId="listed-name">
            <Form.Label>Full name</Form.Label>
            <Form.Control required maxLength={80} {...field("name")} />
          </Form.Group>
          <Form.Group className="mb-3" controlId="listed-phone">
            <Form.Label>Phone number</Form.Label>
            <Form.Control required type="tel" placeholder="01712345678" {...field("phone")} />
            <Form.Text>
              {joined ? "They log in with this number. Changing it logs them out." : "They will log in with this number."}
            </Form.Text>
          </Form.Group>
          <Form.Group className="mb-3" controlId="listed-nid">
            <Form.Label>National ID number</Form.Label>
            <Form.Control required={!entry} inputMode="numeric" autoComplete="off"
              placeholder={entry ? `Ends in ${entry.nidEnding}. Leave empty to keep it.` : "10, 13 or 17 digits"}
              {...field("nid")} />
          </Form.Group>
          <fieldset className="mb-3">
            <legend className="form-label fs-6">Type of work</legend>
            <div style={{ columns: 2 }}>
              {Object.entries(JOB_CATEGORIES).map(([key, label]) => (
                <Form.Check key={key} id={`listed-${key}`} type="checkbox" label={label}
                  checked={form.skills.includes(key)} onChange={() => toggle(key)} />
              ))}
            </div>
          </fieldset>
          <Form.Group controlId="listed-experience">
            <Form.Label>Years of experience (optional)</Form.Label>
            <Form.Control type="number" min={0} max={70} {...field("experienceYears")} />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        {confirming ? (
          <>
            <span className="me-auto">Remove {entry.name} from the list?</span>
            <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>Keep</Button>
            <Button variant="danger" disabled={busy}
              onClick={() => run(() => remove(path), `${entry.name} was removed.`)}>Remove</Button>
          </>
        ) : (
          <>
            {entry && (
              <Button variant={blocked ? "outline-success" : "outline-danger"} disabled={busy}
                onClick={() => run(() => patch(path, { blocked: !blocked }),
                  blocked ? `${entry.name} can use the app again.` : `${entry.name} can't use the app any more.`)}>
                {blocked ? "Unblock" : "Block"}
              </Button>
            )}
            {entry && !joined && (
              <Button variant="outline-danger" disabled={busy} onClick={() => setConfirming(true)}>Remove</Button>
            )}
            <Button variant="secondary" className="ms-auto" onClick={onHide}>Cancel</Button>
            <Button type="submit" form="listed-form" variant="success" disabled={busy}>
              {entry ? "Save changes" : "Add handyman"}
            </Button>
          </>
        )}
      </Modal.Footer>
    </Modal>
  );
}
