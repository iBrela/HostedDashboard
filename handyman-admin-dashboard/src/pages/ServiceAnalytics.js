import React from "react";
import { Alert, Spinner } from "react-bootstrap";
import {
  Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import AnalyticsChart from "../components/AnalyticsChart";
import StickyHeader from "../components/StickyHeader";
import "../styles/ServiceAnalytics.css";
import useApi from "../useApi";
import { JOB_STATUSES } from "../utils/jobStatus";
import { monthName } from "../utils/months";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

const Card = ({ title, children }) => (
  <div className="col-md-6 mb-4">
    <div className="chart-card h-100">
      <h4 className="text-center mb-3">{title}</h4>
      {children}
    </div>
  </div>
);

const Share = ({ title, data }) => (
  <Card title={title}>
    {data.every(({ value }) => !value) ? <p className="text-center text-muted">Nothing yet.</p> : (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie isAnimationActive={false} data={data.filter(({ value }) => value)} dataKey="value" outerRadius={80} labelLine={false}
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
            {data.filter(({ value }) => value).map(({ name }, index) => <Cell key={name} fill={COLORS[index]} />)}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    )}
  </Card>
);

const LINES = [
  ["newHandymen", "New Handymen", "#00C49F"],
  ["newCustomers", "New Customers", "#8884d8"],
  ["jobsCompleted", "Jobs Completed", "#FFBB28"],
  ["averageRating", "Average Rating", "#FF4444"],
];

export default function ServiceAnalytics() {
  const stats = useApi("/admin/stats");
  const report = useApi("/admin/reports");
  const error = stats.error || report.error;
  const header = <StickyHeader pageTitle="Service Analytics – last 12 months" />;
  if (!stats.data || !report.data) {
    return (
      <>
        {header}
        <div className="p-4">{error ? <Alert variant="danger">{error.message}</Alert> : <Spinner animation="border" />}</div>
      </>
    );
  }

  const months = report.data.months.map((row) => ({ ...row, month: monthName(row.month) }));
  const statuses = Object.entries(JOB_STATUSES).map(([key, { label }]) => ({
    name: label, value: stats.data.jobs[key] || 0,
  }));
  return (
    <>
      {header}
      <div className="dashboard-container">
        <div className="row">
          <Share title="Customers and Handymen" data={[
            { name: "Handymen", value: stats.data.handymen }, { name: "Customers", value: stats.data.customers },
          ]} />
          <Card title="Jobs by Status">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statuses} layout="vertical" margin={{ left: 40 }}>
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={110} />
                <Tooltip />
                <Bar isAnimationActive={false} dataKey="value" name="Jobs" fill="#4f46e5" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Share title="Ratings Given to Handymen" data={[5, 4, 3, 2, 1].map((stars) => ({
            name: stars === 1 ? "1 star" : `${stars} stars`, value: report.data.ratings[stars],
          }))} />
          <Card title="New People">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={months}>
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar isAnimationActive={false} dataKey="newCustomers" fill="#00C49F" name="Customers" />
                <Bar isAnimationActive={false} dataKey="newHandymen" fill="#FFBB28" name="Handymen" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
        <div className="charts-grid">
          {LINES.map(([key, label, colour]) => (
            <div className="chart-card" key={key}>
              <AnalyticsChart data={months} dataKey={key} stroke={colour} label={label} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
