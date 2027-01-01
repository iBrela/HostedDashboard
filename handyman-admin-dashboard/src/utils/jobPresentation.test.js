import { timeSince } from "./jobPresentation";

test.each([[0, "0 minutes"], [60, "1 hour"], [1439, "23 hours"], [2880, "2 days"]])("says how long %d minutes are", (minutes, text) => {
  const now = Date.now();
  expect(timeSince(new Date(now - minutes * 60_000).toISOString(), now)).toBe(text);
});
