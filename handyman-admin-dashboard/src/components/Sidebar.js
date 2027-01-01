import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { isAdmin, ROLES } from "../utils/roles";
import Logo from "./Logo";

// Each item opens its first page. The others are tabs on it (see PageHeader).
const ITEMS = [
  ["Home", "house-door", ["/dashboard"]],
  ["Jobs", "briefcase", ["/job-management"]],
  ["Verification", "shield-check", ["/handyman-verification", "/user-verification"]],
  ["People", "people", ["/handyman-list", "/user-management"]],
  ["Support", "chat-left-text", ["/support-feedback"]],
  ["Reports", "bar-chart", ["/service-analytics", "/user-engagement"]],
  ["Staff", "person-gear", ["/admin-settings"]],
];

export default function Sidebar() {
  const { currentUser, logout } = useUser();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false); // only matters on small screens
  useEffect(() => setOpen(false), [pathname]);

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-top">
        <div className="brand"><Logo /> Handyman</div>
        <button type="button" className="menu-button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <i className={`bi bi-${open ? "x-lg" : "list"}`} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Main">
        {ITEMS.filter(([name]) => name !== "Staff" || isAdmin(currentUser)).map(([name, icon, paths]) => {
          const active = paths.includes(pathname);
          return (
            <Link key={name} to={paths[0]} className={`nav-item-link ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}>
              <i className={`bi bi-${icon}`} aria-hidden="true" /> {name}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-me">
        <strong>{currentUser.firstName} {currentUser.lastName}</strong>
        <small>{ROLES[currentUser.staffRole]?.label}</small>
        <button type="button" onClick={logout}><i className="bi bi-box-arrow-right" aria-hidden="true" /> Log out</button>
      </div>
    </aside>
  );
}
