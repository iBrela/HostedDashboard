import React, { useState } from "react";
import { Alert, Button, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import AssignModal from "../components/AssignModal";
import JobModal from "../components/JobModal";
import PageHeader from "../components/PageHeader";
import PersonModal from "../components/PersonModal";
import TicketModal from "../components/TicketModal";
import { categoryName } from "../constants/jobCategories";
import { useUser } from "../context/UserContext";
import useApi from "../useApi";
import { formatBudget, formatDate, timeSince } from "../utils/jobPresentation";

const SHOWN = 6;

const greeting = (hour) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

function Tile({ tone = "", count, title, oldest, to, action }) {
  return (
    <section className={`tile ${tone}`}>
      <strong>{count}</strong>
      <h2>{title}</h2>
      <span>{oldest ? `Oldest has waited ${timeSince(oldest)}` : count ? "" : "All done"}</span>
      <Link to={to}>{action} <i className="bi bi-chevron-right" aria-hidden="true" /></Link>
    </section>
  );
}

function Months({ months }) {
  const [key, setKey] = useState("jobs");
  const recent = months.slice(-6);
  const most = Math.max(1, ...recent.map((month) => month[key]));
  const monthOf = (month, style) => new Date(`${month}-15`).toLocaleDateString("en", { month: style });
  return (
    <section>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 className="section-title mb-0">{key === "jobs" ? "Jobs posted" : "New sign-ups"}</h2>
        <div className="segmented">
          {[["jobs", "Jobs"], ["signups", "Sign-ups"]].map(([value, name]) => (
            <button type="button" key={value} aria-pressed={key === value} onClick={() => setKey(value)}>{name}</button>
          ))}
        </div>
      </div>
      <div className="columns">
        {recent.map((month) => (
          <div key={month.month}>
            <strong className="fw-semibold">{month[key]}</strong>
            <div className="bar" style={{ height: `${(month[key] / most) * 165}px` }} />
            <span>{monthOf(month.month, "short")}</span>
          </div>
        ))}
      </div>
      <p className="text-muted small mt-2 mb-0">{monthOf(recent[recent.length - 1].month, "long")} is not over yet.</p>
    </section>
  );
}

export default function Dashboard() {
  const { currentUser } = useUser();
  const stats = useApi("/admin/stats", {}, ["job.updated", "person.updated", "ticket.updated"]);
  const people = useApi(
    "/admin/people", { role: "handyman", verification: "pending", oldest_first: true, limit: SHOWN }, ["person.updated"]
  );
  const tickets = useApi("/admin/support", { status: "open", oldest_first: true, limit: SHOWN }, ["ticket.updated"]);
  const [dialog, setDialog] = useState(null); // { type, item }
  const [message, setMessage] = useState("");

  const now = new Date();
  const close = () => setDialog(null);
  const error = stats.error || people.error || tickets.error;
  const { data } = stats;
  const head = (text) => (
    <PageHeader title={`${greeting(now.getHours())}, ${currentUser.firstName}`}
      text={`${now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}. ${text}`} />
  );
  if (!data) return <>{head("")}{error ? <Alert variant="danger">{error.message}</Alert> : <Spinner animation="border" role="status" />}</>;

  const { jobs } = data;
  const openJobs = jobs.open || 0;
  const todo = openJobs + data.handymenWaiting + data.ticketsOpen;
  const active = (jobs.offered || 0) + (jobs.accepted || 0) + (jobs.in_progress || 0) + (jobs.awaiting_payment || 0);
  const waiting = [
    ...data.longestWaiting.map((job) => ({
      type: "assign", item: job, icon: "briefcase", button: "Assign", title: job.description, since: job.createdAt,
      text: `${categoryName(job.category)}. No handyman yet${job.dateFrom ? `, wanted ${formatDate(job.dateFrom)}` : ""}`,
    })),
    ...(people.data?.items || []).map((person) => ({
      type: "person", item: person, icon: "shield-check", button: "Review", title: person.name,
      text: "Handyman waiting for approval", since: person.createdAt,
    })),
    ...(tickets.data?.items || []).map((ticket) => ({
      type: "ticket", item: ticket, icon: "chat-left-text", button: "Reply", title: ticket.subject,
      text: `Support request from ${ticket.name || ticket.email || "someone without an account"}`, since: ticket.createdAt,
    })),
  ].sort((a, b) => a.since.localeCompare(b.since)).slice(0, SHOWN);
  const figures = [
    ["Customers", data.customers], ["Handymen", data.handymen], ["Jobs under way", active], ["Jobs done", jobs.done || 0],
    ["Payments to check", data.paymentsToCheck], ["Paid in total", formatBudget(data.paidTotal)],
  ];

  return (
    <>
      {head(todo ? `${todo} ${todo === 1 ? "thing needs" : "things need"} you.` : "Nothing is waiting for you.")}
      {error && <Alert variant="warning">{error.message} These numbers may be out of date.</Alert>}
      {message && <Alert variant="success" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      <div className="tiles">
        <Tile tone="amber" count={openJobs} title="Jobs without a handyman" oldest={data.longestWaiting[0]?.createdAt}
          to="/job-management?status=open" action="Assign jobs" />
        <Tile tone="purple" count={data.handymenWaiting} title="Handymen to approve"
          oldest={people.data?.items[0]?.createdAt} to="/handyman-verification?verification=pending" action="Review them" />
        <Tile count={data.ticketsOpen} title="Support requests to answer" oldest={tickets.data?.items[0]?.createdAt}
          to="/support-feedback" action="Reply" />
      </div>
      <div className="split">
        <section>
          <h2 className="section-title">Waiting longest</h2>
          {waiting.length === 0 && <p className="text-muted">Nothing is waiting. New jobs, handymen and requests show up here.</p>}
          <ul className="waiting">
            {waiting.map(({ type, item, icon, button, title, text, since }) => (
              <li key={`${type}-${item.id}`}>
                <i className={`bi bi-${icon}`} aria-hidden="true" />
                <div className="what"><strong title={title}>{title}</strong><span>{text}</span></div>
                <span className="text-nowrap small">{timeSince(since)}</span>
                <Button size="sm" variant="outline-primary" aria-label={`${button}: ${title}`}
                  onClick={() => { setMessage(""); setDialog({ type, item }); }}>{button}</Button>
              </li>
            ))}
          </ul>
        </section>
        <Months months={data.months} />
      </div>
      <dl className="figures">
        {figures.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      </dl>

      {dialog?.type === "assign" && (
        <AssignModal job={dialog.item} onHide={close} onReviewJob={() => setDialog({ ...dialog, type: "edit" })}
          onAssigned={() => { close(); setMessage("The job was offered to the handyman."); stats.reload(); }} />
      )}
      {dialog?.type === "edit" && (
        <JobModal job={dialog.item} startEditing onHide={close}
          onSaved={() => { close(); setMessage("Changes saved."); stats.reload(); }} />
      )}
      {dialog?.type === "person" && <PersonModal id={dialog.item.id} role="handyman" onHide={close} />}
      {dialog?.type === "ticket" && (
        <TicketModal ticket={tickets.data?.items.find(({ id }) => id === dialog.item.id) || dialog.item} onHide={close}
          onChanged={(item) => { setDialog({ ...dialog, item }); tickets.reload(); stats.reload(); }} />
      )}
    </>
  );
}
