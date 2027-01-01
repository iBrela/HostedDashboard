// The backend's job statuses, in order. tone: see SoftTag.
export const JOB_STATUSES = Object.freeze({
  open: { label: "Open", tone: "amber" },
  offered: { label: "Offered", tone: "purple" },
  accepted: { label: "Accepted", tone: "blue" },
  in_progress: { label: "In Progress", tone: "teal" },
  awaiting_payment: { label: "Awaiting Payment", tone: "amber" },
  done: { label: "Done", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "red" },
});

export const jobStatusLabel = (status) => JOB_STATUSES[status]?.label || status;
export const jobStatusTone = (status) => JOB_STATUSES[status]?.tone || "grey";

export const canAssign = (job) => job.status === "open";
export const canEdit = (job) => job.status === "open";
export const canWithdrawOffer = (job) => ["offered", "accepted"].includes(job.status);
export const canCancel = (job) => !["done", "cancelled"].includes(job.status);
