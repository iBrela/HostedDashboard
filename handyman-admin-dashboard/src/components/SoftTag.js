import React from "react";
import { Button } from "react-bootstrap";

const TONES = Object.freeze({
  blue: { backgroundColor: "#eef7fb", borderColor: "#cfe7f1", color: "#276f87" },
  mint: { backgroundColor: "#e9f8f2", borderColor: "#c7eadc", color: "#23765f" },
  amber: { backgroundColor: "#fff7e8", borderColor: "#f1deaa", color: "#8a6416" },
  red: { backgroundColor: "#fff0ec", borderColor: "#f0cec5", color: "#a14838" },
  grey: { backgroundColor: "#f4f6f5", borderColor: "#dfe5e2", color: "#66716d" },
});

export default function SoftTag({ tone = "grey", children }) {
  return (
    <span className="d-inline-flex align-items-center fw-semibold border text-nowrap"
      style={{ ...TONES[tone], borderRadius: 12, fontSize: "0.78rem", lineHeight: 1, padding: "7px 10px" }}>
      {children}
    </span>
  );
}

export function SoftActionButton({ tone = "grey", children, ...props }) {
  return (
    <Button {...props} size="sm" variant="light" className="fw-semibold border text-nowrap"
      style={{ ...TONES[tone], borderRadius: 12 }}>
      {children}
    </Button>
  );
}
