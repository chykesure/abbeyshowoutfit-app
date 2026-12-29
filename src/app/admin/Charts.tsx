"use client";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";

const tooltipStyle = {
  background: "#141414",
  border: "1px solid rgba(212,160,23,0.4)",
  borderRadius: 10,
  color: "#F5F1E8",
  fontSize: 12,
};

export function RevenueTrend({ data }: { data: Array<{ day: string; revenue: number; orders: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D4A017" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#D4A017" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="day" tick={{ fill: "#9C9488", fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: "#9C9488", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value: number | string, name: string) => [name === "revenue" ? `₦${Number(value).toLocaleString()}` : value, name === "revenue" ? "Revenue" : "Orders"]} />
        <Area type="monotone" dataKey="revenue" stroke="#D4A017" strokeWidth={2} fill="url(#goldGrad)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BranchBar({ data }: { data: Array<{ branch: string; revenue: number; orders: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="branch" tick={{ fill: "#9C9488", fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: "#9C9488", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : `${Math.round(v / 1000)}k`)} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(212,160,23,0.08)" }} formatter={(value: number | string, name: string) => [name === "revenue" ? `₦${Number(value).toLocaleString()}` : value, name === "revenue" ? "Revenue" : "Orders"]} />
        <Bar dataKey="revenue" fill="#D4A017" radius={[6, 6, 0, 0]} maxBarSize={46} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const STATUS_COLORS: Record<string, string> = {
  DELIVERED: "#27AE60", READY: "#2ECC71", IN_PRODUCTION: "#D4A017",
  QUALITY_CHECK: "#9B59B6", CONFIRMED: "#4A90D9", PENDING: "#F5A623", CANCELLED: "#E74C3C",
};

export function StatusPie({ data }: { data: Array<{ name: string; value: number }> }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
          {data.map((entry, i) => <Cell key={i} fill={STATUS_COLORS[entry.name] ?? "#555"} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11, color: "#9C9488" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ChannelPie({ data }: { data: Array<{ name: string; value: number }> }) {
  const colors = ["#D4A017", "#C8102E", "#4A90D9"];
  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
          {data.map((entry, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: 11, color: "#9C9488" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
