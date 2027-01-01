import React from "react";
import { Button, ProgressBar } from "react-bootstrap";

import {
  FACTOR_KEYS,
  FACTOR_LABELS,
  factorEvidence,
  progressVariant,
} from "../domain/assignmentPresentation";
import SoftTag from "./SoftTag";

const MatchPill = ({ value, alternative }) => (
  <SoftTag tone={value >= 0.8 ? "green" : value >= 0.6 ? "amber" : "red"}>
    {Math.round(value * 100)}% {alternative ? "relative fit" : "match"}
  </SoftTag>
);

export default function ProviderMatchCard({
  candidate,
  provider,
  providerName,
  selected = false,
  selectable = false,
  alternative = false,
  showSelect = true,
  onSelectProvider,
  onViewProvider,
}) {
  const selectProvider = () => {
    if (selectable && provider && onSelectProvider) onSelectProvider(provider);
  };

  return (
    <div
      role={selectable ? "button" : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-pressed={selectable ? selected : undefined}
      className={`choice ${selected ? "selected" : ""}`}
      style={{ cursor: selectable ? "pointer" : "default" }}
      onClick={selectProvider}
      onKeyDown={(event) => {
        if (selectable && ["Enter", " "].includes(event.key)) {
          event.preventDefault();
          selectProvider();
        }
      }}
    >
      <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
        <div className="fw-semibold">#{candidate.rank} {providerName}</div>
        <div className="d-flex align-items-center gap-2">
          <MatchPill value={candidate.totalScore} alternative={alternative} />
          {onViewProvider && (
            <Button
              size="sm"
              variant="outline-secondary"
              onClick={(event) => {
                event.stopPropagation();
                if (provider) onViewProvider(provider);
              }}
              disabled={!provider}
            >
              Profile
            </Button>
          )}
          {showSelect && (
            <Button
              size="sm"
              variant={selected ? "primary" : "outline-primary"}
              onClick={(event) => {
                event.stopPropagation();
                selectProvider();
              }}
              disabled={!selectable}
            >
              {!selectable ? "Preview" : selected ? "Selected" : "Select"}
            </Button>
          )}
        </div>
      </div>
      <div className="row g-2">
        {FACTOR_KEYS.filter((name) => candidate.scoreBreakdown?.[name] !== undefined).map((name) => (
          <div className="col-md-6" key={name}>
            <div className="d-flex justify-content-between small">
              <span>{FACTOR_LABELS[name]}</span>
              <span>{Math.round(candidate.scoreBreakdown[name] * 100)}%</span>
            </div>
            <ProgressBar
              variant={progressVariant(candidate.scoreBreakdown[name])}
              now={candidate.scoreBreakdown[name] * 100}
              style={{ height: 6 }}
            />
            <div className="small text-muted mt-1">
              {factorEvidence(name, candidate.evidence)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
