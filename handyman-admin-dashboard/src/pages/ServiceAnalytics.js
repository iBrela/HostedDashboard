import React from "react";
import { Alert, Spinner } from "react-bootstrap";
import AnalyticsChart from "../components/AnalyticsChart";
import BarList from "../components/BarList";
import PageHeader, { REPORT_TABS } from "../components/PageHeader";
import { categoryName } from "../constants/jobCategories";
import useApi from "../useApi";
import { JOB_STATUSES } from "../utils/jobStatus";
import { monthName } from "../utils/months";

const PURPLE = "#5B3BD1";
const AMBER = "#B97900"; // darker than the brand's amber, so it stands out on white

const Section = ({ title, children }) => <section><h2 className="section-title">{title}</h2>{children}</section>;

export default function ServiceAnalytics() {
  const stats = useApi("/admin/stats");
  const report = useApi("/admin/reports");
  const error = stats.error || report.error;
  const head = <PageHeader title="Reports" tabs={REPORT_TABS} />;
  if (!stats.data || !report.data) {
    return <>{head}{error ? <Alert variant="danger">{error.message}</Alert> : <Spinner animation="border" role="status" />}</>;
  }

  const { categories, areas, topHandymen, ratings } = report.data;
  const months = report.data.months.map((row) => ({ ...row, month: monthName(row.month) }));
  return (
    <>
      {head}
      {error && <Alert variant="warning">{error.message} These numbers may be out of date.</Alert>}
      <div className="report-grid mt-0">
        <Section title="New people, last 12 months">
          <AnalyticsChart data={months}
            series={[["newCustomers", "Customers", PURPLE], ["newHandymen", "Handymen", AMBER]]} />
        </Section>
        <Section title="Jobs completed, last 12 months">
          <AnalyticsChart data={months} series={[["jobsCompleted", "Jobs completed", PURPLE]]} />
        </Section>
        <Section title="Jobs by status">
          <BarList empty="No jobs yet." rows={Object.entries(JOB_STATUSES).map(([key, { label }]) => ({
            name: label, value: stats.data.jobs[key] || 0,
          }))} />
        </Section>
        <Section title="Jobs by type of work">
          <BarList empty="No jobs yet." rows={categories.map(({ category, active, applicants, total }) => ({
            name: categoryName(category), value: total, note: `${active} active, ${applicants} applications waiting`,
          }))} />
        </Section>
        <Section title="Areas with the most jobs">
          <BarList empty="No jobs yet." rows={areas.map(({ area, jobs }) => ({ name: area, value: jobs }))} />
        </Section>
        <Section title="Handymen with the most finished jobs">
          <BarList empty="No finished jobs yet." rows={topHandymen.map(({ name, rating, completedJobs }) => ({
            name, value: completedJobs, note: rating ? `Rated ${rating.toFixed(1)} out of 5` : "Not rated yet",
          }))} />
        </Section>
        <Section title="Average rating, last 12 months">
          {months.some(({ averageRating }) => averageRating)
            ? <AnalyticsChart line data={months} domain={[0, 5]} series={[["averageRating", "Average rating", PURPLE]]} />
            : <p className="text-muted">No ratings yet.</p>}
        </Section>
        <Section title="Ratings given to handymen">
          <BarList empty="No ratings yet." rows={[5, 4, 3, 2, 1].map((stars) => ({
            name: stars === 1 ? "1 star" : `${stars} stars`, value: ratings[stars] || 0,
          }))} />
        </Section>
      </div>
    </>
  );
}
