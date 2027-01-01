// The backend's job statuses, in order. tone: see StatusTag.
export const JOB_STATUSES = Object.freeze({
  open: { label: "Open", tone: "amber" },
  offered: { label: "Offered", tone: "blue" },
  accepted: { label: "Accepted", tone: "blue" },
  in_progress: { label: "In Progress", tone: "blue" },
  awaiting_payment: { label: "Awaiting Payment", tone: "blue" },
  done: { label: "Done", tone: "mint" },
  cancelled: { label: "Cancelled", tone: "red" },
});

export const jobStatusLabel = (status) => JOB_STATUSES[status]?.label || status;
export const jobStatusTone = (status) => JOB_STATUSES[status]?.tone || "grey";

export const canAssign = (job) => job.status === "open";
export const canEdit = (job) => job.status === "open";
export const canWithdrawOffer = (job) => ["offered", "accepted"].includes(job.status);
export const canCancel = (job) => !["done", "cancelled"].includes(job.status);
