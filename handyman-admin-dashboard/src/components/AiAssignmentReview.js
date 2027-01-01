import React, { useEffect, useState } from "react";
import { Alert, Button, ProgressBar, Spinner } from "react-bootstrap";
import {
  humanize,
} from "../domain/assignmentPresentation";
import ProviderMatchCard from "./ProviderMatchCard";
import SoftTag from "./SoftTag";

const MATCHING_STAGES = [
  {
    title: "Understanding the request",
    detail: "Reading the selected service category and customer description.",
    startsAt: 0,
  },
  {
    title: "Retrieving service guidance",
    detail: "Finding relevant internal examples and service rules.",
    startsAt: 4,
  },
  {
    title: "Checking provider eligibility",
    detail: "Applying verification, availability, capacity and distance rules.",
    startsAt: 9,
  },
  {
    title: "Ranking the best matches",
    detail: "Comparing experience, job history, reviews, workload and distance.",
    startsAt: 15,
  },
];

const urgencyTone = (urgency) => urgency === "CRITICAL" ? "red" : urgency === "HIGH" ? "amber" : "green";

function AiMatchingLoader() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeStage = MATCHING_STAGES.reduce(
    (latest, stage, index) => elapsedSeconds >= stage.startsAt ? index : latest,
    0
  );
  const progress = Math.min(92, 16 + elapsedSeconds * 4);

  return (
    <section
      aria-label="AI matching progress"
      aria-live="polite"
      className="panel mb-3"
    >
      <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2 fw-semibold" style={{ color: "#43279f" }}>
            <Spinner animation="border" size="sm" />
            Smart matching in progress
          </div>
          <div className="small text-muted mt-1">
            AI is analysing the request and comparing eligible providers.
          </div>
        </div>
        <span className="small fw-semibold text-nowrap" style={{ color: "#5f5a78" }}>
          {elapsedSeconds}s
        </span>
      </div>

      <ProgressBar
        animated
        now={progress}
        aria-label="Smart matching progress"
        style={{ height: 7 }}
        className="mb-3"
      />

      <div className="d-grid gap-2">
        {MATCHING_STAGES.map((stage, index) => {
          const completed = index < activeStage;
          const active = index === activeStage;
          return (
            <div
              key={stage.title}
              className="d-flex align-items-start gap-2 rounded-3 px-2 py-1"
              style={{
                backgroundColor: active ? "#e3dbfa" : "transparent",
                color: index <= activeStage ? "#33207a" : "#5f5a78",
              }}
            >
              <span
                className="d-inline-flex justify-content-center align-items-center flex-shrink-0 rounded-circle"
                style={{
                  width: 22,
                  height: 22,
                  backgroundColor: completed ? "#5b3bd1" : "#fff",
                  border: `1px solid ${active ? "#5b3bd1" : "#d5ccf0"}`,
                  color: completed ? "#fff" : "#43279f",
                  fontSize: ".72rem",
                  fontWeight: 700,
                }}
              >
                {completed ? "✓" : active ? <Spinner animation="grow" size="sm" /> : index + 1}
              </span>
              <div>
                <div className="small fw-semibold">{stage.title}</div>
                {active && <div className="small text-muted">{stage.detail}</div>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="small text-muted mt-3">
        Local models may take a little longer. You can keep this window open while matching completes.
      </div>
    </section>
  );
}

export default function AiAssignmentReview({
  review,
  loading,
  error,
  providers,
  selectedProviderId,
  onSelectProvider,
  onViewProvider,
  onRetry,
}) {
  if (loading) {
    return <AiMatchingLoader />;
  }
  if (error) {
    return <Alert variant="warning">{error} <Button size="sm" variant="outline-primary" className="ms-2" onClick={onRetry}>Retry</Button></Alert>;
  }
  if (!review) return null;

  const { triage, ranking } = review;
  const providerMap = Object.fromEntries(providers.map((provider) => [provider.handymanId, provider]));
  const assignable = triage.triageStatus === "READY_FOR_ASSIGNMENT";
  const provisional = triage.triageStatus === "NEEDS_INFO";
  const alternatives = ranking.alternatives || [];
  const showingAlternatives = ranking.candidates.length === 0 && alternatives.length > 0;
  const displayedCandidates = showingAlternatives ? alternatives : ranking.candidates;
  const candidateSelectable = assignable && !showingAlternatives;

  return (
    <section aria-label="AI assignment review">
      <div className="d-flex flex-wrap gap-2 mb-3">
        <SoftTag tone="blue">Category: {triage.categoryId ? humanize(triage.categoryId) : "unclear"}</SoftTag>
        <SoftTag tone={urgencyTone(triage.urgency)}>Urgency: {humanize(triage.urgency)}</SoftTag>
        <SoftTag tone={assignable ? "green" : "amber"}>Status: {humanize(triage.triageStatus)}</SoftTag>
      </div>

      <div className="panel mb-3">
        <div className="fw-semibold">AI interpretation</div>
        <div>{triage.issueSummary || "No summary returned."}</div>
      </div>

      {triage.missingFields?.length > 0 && (
        <Alert variant="warning" className="py-2">
          Limited job details: {triage.missingFields.map(humanize).join(", ")}.
          {assignable && " Broad-category providers are still recommended; confirm the exact work with the customer."}
        </Alert>
      )}

      <div className="d-flex justify-content-between gap-3 mb-2">
        <strong>
          {showingAlternatives
            ? `Alternative Top ${Math.min(5, displayedCandidates.length)} providers`
            : `${provisional ? "Provisional " : ""}Top ${Math.min(5, displayedCandidates.length)} providers`}
        </strong>
        <span className="small text-muted">
          {candidateSelectable ? "Select a card to assign" : "Preview only"}
        </span>
      </div>

      {showingAlternatives && (
        <Alert variant="warning" className="py-2">
          These providers pass verification, availability, capacity, and required-skill checks. Distance could not be confirmed or is outside their recorded service radius, so they cannot be assigned from this recommendation.
        </Alert>
      )}

      {displayedCandidates.length === 0 ? (
        <Alert variant="light">
          {provisional
            ? "No provider meets the hard eligibility rules for the information currently available."
            : "No provider meets the hard eligibility rules for this job."}
        </Alert>
      ) : displayedCandidates.slice(0, 5).map((candidate) => {
        const provider = providerMap[candidate.providerId];
        const selected = selectedProviderId === candidate.providerId;
        const providerName = provider?.name || "Unknown handyman";
        return (
          <ProviderMatchCard
            key={candidate.providerId}
            candidate={candidate}
            provider={provider}
            providerName={providerName}
            selected={selected}
            selectable={candidateSelectable}
            alternative={showingAlternatives}
            onSelectProvider={onSelectProvider}
            onViewProvider={onViewProvider}
          />
        );
      })}
    </section>
  );
}
