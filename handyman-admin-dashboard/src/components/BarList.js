import React from "react";

/** Compares a few named numbers. rows: [{ name, value, note }] */
export default function BarList({ rows, empty = "Nothing yet." }) {
  const most = Math.max(...rows.map(({ value }) => value), 0);
  if (!most) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="bar-list">
      {rows.map(({ name, value, note }) => (
        <li key={name}>
          <div className="line"><span>{name}</span><strong className="fw-semibold">{value}</strong></div>
          <div className="track"><div style={{ width: `${(value / most) * 100}%` }} /></div>
          {note && <div className="small text-muted mt-1">{note}</div>}
        </li>
      ))}
    </ul>
  );
}
