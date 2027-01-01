import React, { useState } from "react";
import { Button, Dropdown } from "react-bootstrap";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

/** `load` fetches every matching row when someone asks for the report, not just the page on screen. */
function ExportReportButton({ load, columns, fileName = "Report" }) {
  const [status, setStatus] = useState("idle");

  const table = async () => {
    const rows = await load();
    return rows.map((row, index) => columns.map(({ value }) => value(row, index) ?? ""));
  };

  const toPDF = (head, body) => {
    const doc = new jsPDF({ orientation: "landscape" });
    autoTable(doc, {
      head: [head],
      body,
      styles: { fontSize: 8, cellPadding: 2.5, overflow: "linebreak", valign: "middle" },
      headStyles: { fillColor: [30, 108, 179], textColor: 255, fontSize: 9 },
      margin: { left: 8, right: 8 },
    });
    doc.save(`${fileName}.pdf`);
  };

  const toExcel = (head, body) => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([head, ...body]), "Sheet1");
    const file = XLSX.write(book, { bookType: "xlsx", type: "array" });
    saveAs(new Blob([file], { type: "application/octet-stream" }), `${fileName}.xlsx`);
  };

  const run = (save) => async () => {
    setStatus("working");
    try {
      save(columns.map(({ header }) => header), await table());
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };

  const label = { idle: "Export Report", working: "Preparing…", failed: "Export failed. Try again" }[status];
  return (
    <Dropdown className="d-flex align-items-center h-100 mb-0 mt-0">
      <Dropdown.Toggle as={Button} variant={status === "failed" ? "outline-danger" : "outline-primary"}
        disabled={status === "working"}>
        {label}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        <Dropdown.Item onClick={run(toPDF)}>Export to PDF</Dropdown.Item>
        <Dropdown.Item onClick={run(toExcel)}>Export to Excel</Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
}

export default ExportReportButton;
