import { canManage, isAdmin, rolesToGive } from "./roles";

const owner = { id: "1", staffRole: "owner" };
const other = { id: "2", staffRole: "owner", invite: null };
const admin = { id: "3", staffRole: "admin" };

test("owners can't manage other owners, except to fix an invitation", () => {
  expect(canManage(owner, other)).toBe(false);
  expect(canManage(owner, owner)).toBe(true);
  expect(canManage(owner, admin)).toBe(true);
  expect(canManage(owner, { ...other, invite: "pending" })).toBe(true);
  expect(canManage(admin, { ...other, invite: "pending" })).toBe(false);
});

test("only owners can make owners", () => {
  expect(rolesToGive(owner)).toContain("owner");
  expect(rolesToGive(admin)).not.toContain("owner");
  expect(isAdmin(owner) && isAdmin(admin)).toBe(true);
  expect(isAdmin({ staffRole: "staff" })).toBe(false);
});

test("the super admin manages everyone, and nobody else manages them", () => {
  const boss = { id: "4", staffRole: "super_admin" };
  expect(isAdmin(boss)).toBe(true);
  expect(canManage(boss, other) && canManage(boss, boss)).toBe(true);
  expect(canManage(owner, { ...boss, invite: null })).toBe(false);
  expect(rolesToGive(boss)).toEqual(["staff", "admin", "owner"]);
});
