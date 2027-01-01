export const VERIFICATION = {
  pending: { label: "Pending", bg: "warning", text: "dark" },
  approved: { label: "Approved", bg: "success" },
  declined: { label: "Declined", bg: "danger" },
};

export const profileOf = (person, role) => person?.profiles.find((profile) => profile.role === role);

export const formatAddress = (address) => (
  ["houseNumber", "street", "area", "thana", "city", "district", "division", "postcode"]
    .map((key) => address[key])
    .filter((part, index, all) => part && all.indexOf(part) === index)
    .join(", ")
);
