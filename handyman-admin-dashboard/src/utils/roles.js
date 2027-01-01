export const ROLES = {
  staff: { label: "Staff", tone: "grey" },
  admin: { label: "Admin", tone: "blue" },
  owner: { label: "Owner", tone: "purple" },
  super_admin: { label: "Super admin", tone: "amber" },
};

export const isAdmin = (user) => ["admin", "owner", "super_admin"].includes(user.staffRole);

/**
 * The super admin manages everyone. Nobody else changes the super admin, or an owner who has joined.
 * The backend enforces this too.
 */
export const canManage = (me, member) => {
  if (member.id === me.id || me.staffRole === "super_admin") return true;
  if (member.staffRole === "super_admin") return false;
  return member.staffRole !== "owner" || (me.staffRole === "owner" && Boolean(member.invite));
};

/** The super admin isn't here: that role only comes from the server's settings. */
export const rolesToGive = (me) => (
  ["owner", "super_admin"].includes(me.staffRole) ? ["staff", "admin", "owner"] : ["staff", "admin"]
);
