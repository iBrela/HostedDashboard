import React from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

const TEXT = { fontSize: 13, fill: "#5F5A78" };

/** Numbers per month. series: [[key, name, colour]]. A legend appears when there is more than one. */
export default function AnalyticsChart({ data, series, line, domain }) {
  const Chart = line ? LineChart : BarChart;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <Chart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} barGap={2}>
        <CartesianGrid vertical={false} stroke="#E6E1F3" />
        <XAxis dataKey="month" tick={TEXT} tickLine={false} axisLine={{ stroke: "#D5CCF0" }} minTickGap={12}
          tickFormatter={(month) => month.slice(0, 3)} />
        <YAxis tick={TEXT} tickLine={false} axisLine={false} allowDecimals={false} domain={domain} />
        <Tooltip cursor={line ? { stroke: "#A794EC" } : { fill: "#F1EDFD" }}
          contentStyle={{ borderRadius: 12, borderColor: "#D5CCF0" }} itemStyle={{ color: "#1F1B3A" }} />
        {series.length > 1 && <Legend formatter={(name) => <span style={{ color: "#1F1B3A" }}>{name}</span>} />}
        {series.map(([key, name, colour]) => (line
          ? <Line key={key} dataKey={key} name={name} stroke={colour} strokeWidth={2} dot={{ r: 4, fill: colour }}
              connectNulls isAnimationActive={false} />
          : <Bar key={key} dataKey={key} name={name} fill={colour} radius={[4, 4, 0, 0]} maxBarSize={28}
              isAnimationActive={false} />
        ))}
      </Chart>
    </ResponsiveContainer>
  );
}
