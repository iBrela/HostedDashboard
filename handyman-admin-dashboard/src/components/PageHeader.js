import React, { useEffect } from "react";
import { NavLink } from "react-router-dom";

export const VERIFICATION_TABS = [["/handyman-verification", "Handymen"], ["/user-verification", "Customers"]];
export const PEOPLE_TABS = [["/handyman-list", "Handyman list"], ["/user-management", "App accounts"]];
export const REPORT_TABS = [["/service-analytics", "Jobs and ratings"], ["/user-engagement", "Activity"]];

/** The title of a page, with buttons on the right and tabs to its sister pages below. */
export default function PageHeader({ title, text, tabs, children }) {
  useEffect(() => { document.title = `${title} · Handyman`; }, [title]);
  return (
    <>
      <header className="page-head">
        <div><h1>{title}</h1>{text && <p>{text}</p>}</div>
        {children && <div className="d-flex flex-wrap gap-2">{children}</div>}
      </header>
      {tabs && (
        <nav className="page-tabs" aria-label={title}>
          {tabs.map(([path, name]) => <NavLink key={path} to={path}>{name}</NavLink>)}
        </nav>
      )}
    </>
  );
}
