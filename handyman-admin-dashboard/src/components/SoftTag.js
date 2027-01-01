import React from "react";

/** tone: amber, purple, blue, teal, green, red or grey. */
export default function SoftTag({ tone = "grey", children }) {
  return <span className={`soft-tag tone-${tone}`}>{children}</span>;
}
