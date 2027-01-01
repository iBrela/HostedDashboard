import React from "react";
import { formatDateTime } from "../utils/jobPresentation";
import ProviderMatchCard from "./ProviderMatchCard";

/** Who the job was offered to, by whom and why. */
export default function AssignedProviderSummary({ assignment, onViewProvider }) {
  const { suggestion } = assignment;
  const provider = { handymanId: assignment.handymanId, name: assignment.handymanName };
  return (
    <section className="mt-3">
      <div className="small text-muted">
        {assignment.method === "auto" ? "Assigned automatically" : `Assigned by ${assignment.assignedBy || "staff"}`}
        {" · "}{formatDateTime(assignment.createdAt)}
      </div>
      {assignment.overrideReason && <div className="mt-2">Reason given: {assignment.overrideReason}</div>}
      {suggestion ? (
        <>
          {suggestion.issueSummary && <div className="mt-2">{suggestion.issueSummary}</div>}
          <div className="fw-semibold mt-3 mb-2">What the AI said about this handyman</div>
          <ProviderMatchCard candidate={suggestion} provider={provider} providerName={provider.name} selected
            showSelect={false} onViewProvider={onViewProvider} />
        </>
      ) : (
        <button type="button" className="btn btn-link p-0 mt-1" onClick={() => onViewProvider(provider)}>
          {provider.name}
        </button>
      )}
    </section>
  );
}
