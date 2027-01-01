import React, { useEffect } from "react";
import Logo from "./Logo";

/** The frame of the pages people see before they are logged in. */
export default function AuthLayout({ title, children }) {
  useEffect(() => { document.title = `${title} · Handyman`; }, [title]);
  return (
    <div className="auth">
      <div className="auth-brand"><Logo height={104} /><p>Every job, in good hands.</p></div>
      <main className="auth-form"><div><h1 className="mb-2">{title}</h1>{children}</div></main>
    </div>
  );
}
