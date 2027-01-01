import React, { useRef, useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { post } from "../api";
import useApi from "../useApi";
import { categoryName } from "../constants/jobCategories";
import { formatDate, formatTime } from "../utils/jobPresentation";
import AiAssignmentReview from "./AiAssignmentReview";
import ProviderProfileModal from "./ProviderProfileModal";
import SoftTag from "./SoftTag";

const WARNINGS = {
  skill: "Doesn't list this skill",
  unavailable: "Set as not available",
  distance: "Further than they usually travel",
};
// The backend insists on a reason for these. Distance is only a warning.
const NEEDS_REASON = ["skill", "unavailable"];

const newKey = () => window.crypto.randomUUID();

/** The AI's numbers for the chosen handyman, kept with the assignment so staff can look back at it. */
export function suggestionFor(review, handymanId) {
  const candidate = review?.ranking.candidates.find((item) => item.providerId === handymanId);
  return candidate && {
    issueSummary: review.triage.issueSummary || "",
    rank: candidate.rank,
    totalScore: candidate.totalScore,
    scoreBreakdown: candidate.scoreBreakdown || {},
    evidence: candidate.evidence || {},
  };
}

export default function AssignModal({ job, onHide, onAssigned, onReviewJob }) {
  const suggestions = useApi(`/admin/jobs/${job.id}/suggestions`);
  const choices = useApi(`/admin/jobs/${job.id}/handymen`);
  const [picked, setPicked] = useState(null); // { handymanId, byHand }
  const [reason, setReason] = useState("");
  const [profileId, setProfileId] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const requestKey = useRef(newKey()); // the same for retries, so a retry can't assign twice

  const review = suggestions.data?.review;
  const items = suggestions.data?.items || [];
  const choice = picked && choices.data?.find((item) => item.handymanId === picked.handymanId);
  const reasonNeeded = Boolean(choice?.warnings.some((warning) => NEEDS_REASON.includes(warning)));

  const pick = (handymanId, byHand) => {
    requestKey.current = newKey();
    setPicked(handymanId ? { handymanId, byHand } : null);
    setReason("");
    setError("");
  };

  const assign = async () => {
    setSaving(true);
    setError("");
    try {
      await post(`/admin/jobs/${job.id}/assign`, {
        handymanId: picked.handymanId,
        idempotencyKey: requestKey.current,
        expectedVersion: job.version,
        overrideReason: reason.trim() || null,
        suggestion: picked.byHand ? null : suggestionFor(review, picked.handymanId) || null,
      });
      onAssigned();
    } catch (err) {
      setError(Object.values(err.fields || {})[0] || err.message);
      setSaving(false);
    }
  };

  return (
    <>
      <Modal show={!profileId} onHide={onHide} size="lg" centered scrollable>
        <Modal.Header closeButton><Modal.Title>Review & Assign Job</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="mb-3">
            <strong>{categoryName(job.category)}</strong> — {job.description}
            <div className="text-muted small mt-1">
              {job.area} · {formatDate(job.dateFrom)} – {formatDate(job.dateTo)}
              {" · "}{formatTime(job.timeFrom)} – {formatTime(job.timeTo)}
            </div>
          </div>

          {(review || suggestions.loading || suggestions.error) && (
            <AiAssignmentReview
              review={review}
              loading={suggestions.loading}
              error={suggestions.error?.message}
              providers={[...(choices.data || []), ...items]}
              selectedProviderId={picked && !picked.byHand ? picked.handymanId : null}
              onSelectProvider={(provider) => pick(provider.handymanId, false)}
              onViewProvider={(provider) => setProfileId(provider.handymanId)}
              onRetry={suggestions.reload}
            />
          )}
          {review && review.triage.triageStatus !== "READY_FOR_ASSIGNMENT" && (
            <Alert variant="warning" className="d-flex justify-content-between align-items-center gap-3 py-2">
              The AI needs more information about this job. Check the details, or choose someone yourself below.
              <Button size="sm" variant="outline-dark" className="flex-shrink-0" onClick={onReviewJob}>
                Review job details
              </Button>
            </Alert>
          )}

          {suggestions.data?.source === "basic" && !suggestions.loading && (
            <section className="mb-3">
              <div className="fw-semibold">Suggested handymen</div>
              <div className="small text-muted mb-2">
                The AI service isn't available, so these are ranked by distance, rating and free time.
              </div>
              {items.length === 0 && <Alert variant="light" className="border">No handyman fits this job right now.</Alert>}
              {items.map((item) => {
                const selected = picked?.handymanId === item.handymanId && !picked.byHand;
                return (
                  <div key={item.handymanId}
                    className={`border rounded-3 p-3 mb-2 d-flex align-items-center gap-2 ${selected ? "border-success" : ""}`}>
                    <div className="me-auto">
                      <div className="fw-semibold">{item.name}</div>
                      <div className="small text-muted">
                        {item.distanceKm === null ? "Distance unknown" : `${item.distanceKm} km away`}
                        {" · "}{item.ratingCount ? `${item.rating.toFixed(1)} from ${item.ratingCount} reviews` : "No reviews yet"}
                        {" · "}{item.activeJobs} current jobs
                      </div>
                    </div>
                    <Button size="sm" variant="outline-info" onClick={() => setProfileId(item.handymanId)}>Profile</Button>
                    <Button size="sm" variant={selected ? "success" : "outline-success"}
                      onClick={() => pick(item.handymanId, false)}>
                      {selected ? "Selected" : "Select"}
                    </Button>
                  </div>
                );
              })}
            </section>
          )}

          <section className="border rounded-3 p-3" style={{ backgroundColor: "#f5fcf9" }}>
            <Form.Group controlId="manual-handyman">
              <Form.Label className="fw-semibold">Choose someone yourself</Form.Label>
              <div className="small text-muted mb-2">Everyone verified and active who has room for another job.</div>
              {choices.error && <Alert variant="danger">{choices.error.message}</Alert>}
              <Form.Select value={picked?.byHand ? picked.handymanId : ""} disabled={!choices.data}
                onChange={(event) => pick(event.target.value, true)}>
                <option value="">{choices.data?.length === 0 ? "Nobody is free" : "Choose a handyman"}</option>
                {choices.data?.map((item) => (
                  <option key={item.handymanId} value={item.handymanId}>
                    {item.name} — {item.skills.map(categoryName).join(", ") || "no skills listed"}
                    {" — "}{item.activeJobs} of {item.maxActiveJobs} jobs
                    {item.distanceKm !== null && ` — ${item.distanceKm} km`}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            {picked?.byHand && choice && (
              <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                {choice.warnings.length === 0 && <SoftTag tone="mint">Good match</SoftTag>}
                {choice.warnings.map((warning) => <SoftTag tone="amber" key={warning}>{WARNINGS[warning]}</SoftTag>)}
                <Button size="sm" variant="outline-info" className="ms-auto" onClick={() => setProfileId(choice.handymanId)}>
                  View profile
                </Button>
              </div>
            )}
          </section>
          {reasonNeeded && (
            <Form.Group controlId="assign-reason" className="mt-3">
              <Form.Label>Why are you choosing them anyway?</Form.Label>
              <Form.Control value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
            </Form.Group>
          )}
          {error && <Alert variant="danger" className="mt-3 mb-0">{error}</Alert>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>Cancel</Button>
          <Button variant="success" onClick={assign} disabled={saving || !picked || (reasonNeeded && !reason.trim())}>
            {saving ? "Assigning…" : "Assign"}
          </Button>
        </Modal.Footer>
      </Modal>
      {profileId && <ProviderProfileModal handymanId={profileId} onHide={() => setProfileId(null)} />}
    </>
  );
}
