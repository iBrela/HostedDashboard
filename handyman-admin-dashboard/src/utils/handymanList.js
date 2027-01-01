export const LIST_STATUS = {
  not_joined: { label: "Not joined", tone: "grey" },
  joined: { label: "Joined", tone: "green" },
  blocked: { label: "Blocked", tone: "red" },
};

// The backend finds columns by these titles (app/handyman_list.py).
export const TEMPLATE_COLUMNS = [
  "Full name", "Phone number", "National ID number", "Type of work", "Years of experience",
];

export const RESULTS = {
  new: { label: "New", tone: "green" },
  update: { label: "Will change", tone: "blue" },
  unchanged: { label: "No change", tone: "grey" },
  error: { label: "Problem", tone: "red" },
};

export const countResults = (rows) => rows.reduce(
  (counts, { result }) => ({ ...counts, [result]: counts[result] + 1 }),
  { new: 0, update: 0, unchanged: 0, error: 0 }
);

const people = (count) => `${count} ${count === 1 ? "handyman" : "handymen"}`;

/** What the save button will do, or null when there is nothing to save. */
export function saveLabel(counts) {
  const parts = [counts.new && `Add ${people(counts.new)}`, counts.update && `update ${people(counts.update)}`];
  const text = parts.filter(Boolean).join(" and ");
  return text ? text[0].toUpperCase() + text.slice(1) : null;
}
