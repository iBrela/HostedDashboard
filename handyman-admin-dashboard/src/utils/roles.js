export const ROLES = {
  staff: { label: "Staff", bg: "info" },
  admin: { label: "Admin", bg: "danger" },
  owner: { label: "Owner", bg: "dark" },
};

export const isAdmin = (user) => ["admin", "owner"].includes(user.staffRole);

/** Nobody changes a joined owner but themselves. The backend enforces this too. */
export const canManage = (me, member) => (
  member.staffRole !== "owner" || member.id === me.id || (me.staffRole === "owner" && Boolean(member.invite))
);

export const rolesToGive = (me) => Object.keys(ROLES).filter((role) => role !== "owner" || me.staffRole === "owner");
