import { canAssign, canCancel, canWithdrawOffer, jobStatusLabel } from "./jobStatus";

test("uses a friendly label", () => expect(jobStatusLabel("in_progress")).toBe("In Progress"));

test.each([
  ["open", true, false, true],
  ["offered", false, true, true],
  ["accepted", false, true, true],
  ["in_progress", false, false, true],
  ["awaiting_payment", false, false, true],
  ["done", false, false, false],
  ["cancelled", false, false, false],
])("knows what staff can do with a job that is %s", (status, assign, withdraw, cancel) => {
  const job = { status };
  expect([canAssign(job), canWithdrawOffer(job), canCancel(job)]).toEqual([assign, withdraw, cancel]);
});
