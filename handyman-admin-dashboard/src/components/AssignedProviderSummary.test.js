import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import AssignedProviderSummary from "./AssignedProviderSummary";

const assignment = {
  handymanId: "h1", handymanName: "Rafi Khan", assignedBy: null, method: "auto", overrideReason: null,
  createdAt: "2026-10-03T10:00:00.000Z",
  suggestion: {
    issueSummary: "Leaking kitchen pipe", rank: 1, totalScore: 0.84,
    scoreBreakdown: { relevantExperience: 0.9 },
    evidence: {
      profileExperience: { recorded: true, valid: true, yearsExperience: 10 },
      categoryExperience: { categoryId: "plumbing", completedJobs: 12 },
    },
  },
};

test("shows why the handyman was picked and opens their profile", () => {
  const onViewProvider = jest.fn();
  render(<AssignedProviderSummary assignment={assignment} onViewProvider={onViewProvider} />);
  expect(screen.getByText(/Assigned automatically/)).toBeTruthy();
  expect(screen.getByText("84% match")).toBeTruthy();
  expect(screen.getByText("10.0 years · 12 completed plumbing jobs")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Profile" }));
  expect(onViewProvider).toHaveBeenCalledWith({ handymanId: "h1", name: "Rafi Khan" });
});

test("shows the reason for a pick made by hand", () => {
  render(<AssignedProviderSummary onViewProvider={() => {}} assignment={{
    ...assignment, method: "manual", assignedBy: "Sam Staff", overrideReason: "Customer asked", suggestion: null,
  }} />);
  expect(screen.getByText(/Assigned by Sam Staff/)).toBeTruthy();
  expect(screen.getByText("Reason given: Customer asked")).toBeTruthy();
});
