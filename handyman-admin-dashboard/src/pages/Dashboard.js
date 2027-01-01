import React from "react";
import { Alert, Spinner } from "react-bootstrap";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import StickyHeader from "../components/StickyHeader";
import { categoryName } from "../constants/jobCategories";
import "../styles/DashboardContent.css";
import useApi from "../useApi";
import { formatBudget } from "../utils/jobPresentation";
import { monthName } from "../utils/months";

const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6"];
const LIVE = ["job.updated", "person.updated", "ticket.updated", "payment.needs_attention"];

const MonthlyBars = ({ title, data, dataKey, name, fill }) => (
  <div className="chart-card">
    <h2 className="chart-title">{title}</h2>
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" tickFormatter={(month) => monthName(month).slice(0, 3)} />
        <YAxis allowDecimals={false} />
        <Tooltip labelFormatter={monthName} />
        <Bar isAnimationActive={false} dataKey={dataKey} name={name} fill={fill} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default function Dashboard() {
  const stats = useApi("/admin/stats", {}, LIVE);
  const report = useApi("/admin/reports", {}, LIVE);
  const error = stats.error || report.error;
  const header = <StickyHeader pageTitle="Dashboard Overview" />;

  if (!stats.data || !report.data) {
    return (
      <>
        {header}
        <div className="p-4">{error ? <Alert variant="danger">{error.message}</Alert> : <Spinner animation="border" />}</div>
      </>
    );
  }

  const { jobs } = stats.data;
  const { categories, areas, topHandymen } = report.data;
  const active = (jobs.offered || 0) + (jobs.accepted || 0) + (jobs.in_progress || 0) + (jobs.awaiting_payment || 0);
  const cards = [
    ["Customers", stats.data.customers],
    ["Handymen", stats.data.handymen],
    ["Waiting for verification", stats.data.handymenWaiting],
    ["Open jobs", jobs.open || 0],
    ["Jobs under way", active],
    ["Jobs done", jobs.done || 0],
    ["Support requests to answer", stats.data.ticketsOpen],
    ["Payments to check", stats.data.paymentsToCheck],
    ["Paid in total", formatBudget(stats.data.paidTotal)],
  ];

  return (
    <>
      {header}
      <div className="dashboard-container">
        {error && <Alert variant="warning">{error.message} These numbers may be out of date.</Alert>}
        <div className="stats-grid">
          {cards.map(([title, value]) => (
            <div className="stat-card" key={title}>
              <div className="stat-title">{title}</div>
              <div className="stat-value">{value}</div>
            </div>
          ))}
        </div>

        <div className="main-content">
          <div className="left-column">
            <div className="charts-grid">
              <MonthlyBars title="Jobs Per Month" data={stats.data.months} dataKey="jobs" name="Jobs" fill="#4f46e5" />
              <MonthlyBars title="User Registrations" data={stats.data.months} dataKey="signups" name="People"
                fill="#10b981" />
            </div>
            <div className="chart-card">
              <h2 className="chart-title">Jobs by Category</h2>
              {categories.length === 0 && <p className="text-muted">No jobs yet.</p>}
              {categories.map(({ category, active: now, applicants, total }, index) => (
                <div className="job-category-item" key={category}>
                  <div className="category-info">
                    <span className="category-rank">#{index + 1}</span>
                    <div className="category-name">{categoryName(category)}</div>
                  </div>
                  <div className="category-stats">{total} in total, {now} active, {applicants} applications waiting</div>
                </div>
              ))}
            </div>
          </div>

          <div className="right-column">
            <div className="chart-card">
              <h2 className="chart-title">Top Areas</h2>
              {areas.length === 0 ? <p className="text-muted">No jobs yet.</p> : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie isAnimationActive={false} data={areas} dataKey="jobs" nameKey="area" outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}`}>
                      {areas.map(({ area }, index) => <Cell key={area} fill={COLORS[index]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="chart-card">
              <h2 className="chart-title">Top Handymen</h2>
              {topHandymen.length === 0 && <p className="text-muted">No finished jobs yet.</p>}
              {topHandymen.map((person, index) => (
                <div className="performer-item" key={person.id}>
                  <div className="performer-info">
                    <span className="performer-rank">#{index + 1}</span> <span>{person.name}</span>
                  </div>
                  <div className="performer-rating">
                    {person.rating ? `${person.rating.toFixed(1)} ⭐` : "Not rated"} ({person.completedJobs} jobs)
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
