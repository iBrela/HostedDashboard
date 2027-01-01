import { countResults, saveLabel } from "./handymanList";

const rows = (...results) => results.map((result) => ({ result }));

test("says what saving an upload will do", () => {
  expect(saveLabel(countResults(rows("new", "new", "error")))).toBe("Add 2 handymen");
  expect(saveLabel(countResults(rows("update", "unchanged")))).toBe("Update 1 handyman");
  expect(saveLabel(countResults(rows("new", "update", "update")))).toBe("Add 1 handyman and update 2 handymen");
  expect(saveLabel(countResults(rows("error", "unchanged")))).toBeNull();
});
