import React from "react";
import {
  Shield,
  Activity,
  AlertTriangle,
  TrendingDown,
  ChevronRight,
  ShieldCheck,
  Cpu,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { DashboardSummary, TrafficPoint, SeverityPoint, SecurityEvent } from "../types";

interface DashboardProps {
  summary: DashboardSummary | null;
  traffic: TrafficPoint[];
  severity: SeverityPoint[];
  recentEvents: SecurityEvent[];
  onInvestigate: (id: number) => void;
  isLoading: boolean;
}

const COLORS = ["#10b981", "#f59e0b", "#f97316", "#ef4444"]; // Emerald, Amber, Orange, Red

export const Dashboard: React.FC<DashboardProps> = ({
  summary,
  traffic,
  severity,
  recentEvents,
  onInvestigate,
  isLoading,
}) => {
  if (isLoading || !summary) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyber-neon" />
        <span className="text-sm font-mono text-slate-400 tracking-wider">LOADING SECURE SOC METRICS...</span>
      </div>
    );
  }

  // Top cards mapping
  const cards = [
    {
      title: "Events Analyzed",
      value: summary.total_events.toLocaleString(),
      icon: Activity,
      color: "text-cyber-neon bg-cyber-neon/5 border-cyber-neon/10",
      description: "Aggregated flow records",
    },
    {
      title: "Suspicious Events",
      value: summary.suspicious_events.toLocaleString(),
      icon: AlertTriangle,
      color: "text-cyber-yellow bg-cyber-yellow/5 border-cyber-yellow/10",
      description: "Flagged deviations & triggers",
    },
    {
      title: "Active Alerts",
      value: summary.active_alerts_count.toLocaleString(),
      icon: Shield,
      color: "text-cyber-red bg-cyber-red/5 border-cyber-red/10",
      description: "High/Critical threat warnings",
    },
    {
      title: "Average Risk Score",
      value: `${summary.avg_risk_score.toFixed(1)}/100`,
      icon: TrendingDown,
      color: "text-cyber-orange bg-cyber-orange/5 border-cyber-orange/10",
      description: "Mean heuristic weight",
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Header Banner */}
      <div className="flex items-center justify-between border-b border-cyber-dark/30 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100">SOC Overview Console</h2>
          <p className="text-slate-400 text-sm mt-1">Real-time behavior inspection and risk predictions feed.</p>
        </div>
        <div className="flex items-center space-x-2 bg-cyber-darker px-3 py-1 border border-cyber-dark/50 rounded-lg text-xs font-mono text-slate-400">
          <span className="h-2 w-2 rounded-full bg-cyber-green animate-pulse" />
          <span>IDS STATUS: MONITORING</span>
        </div>
      </div>

      {/* 2. Top KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((c, index) => {
          const Icon = c.icon;
          return (
            <div
              key={index}
              className={`border rounded-xl p-5 flex flex-col justify-between h-36 bg-cyber-darker transition-all hover:scale-[1.02] ${c.color.split(" ")[2]}`}
            >
              <div className="flex justify-between items-start">
                <span className="text-xs font-medium text-slate-400 font-mono tracking-wider uppercase">
                  {c.title}
                </span>
                <div className={`p-2 rounded-lg ${c.color.split(" ")[1]} border ${c.color.split(" ")[2]}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-3xl font-extrabold tracking-tight text-slate-100">
                  {c.value}
                </span>
                <p className="text-[10px] text-slate-500 mt-1 font-mono">{c.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Main Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Traffic Timeline Chart */}
        <div className="cyber-card lg:col-span-2 flex flex-col justify-between h-[360px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase">
              Traffic Analysis (Timeline)
            </h3>
            <p className="text-xs text-slate-500 mt-1">Timeline representation of total vs anomalous event flows.</p>
          </div>
          <div className="h-56 mt-4 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={traffic}>
                <defs>
                  <linearGradient id="totalColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ffcc" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#00ffcc" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anomColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="time"
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  labelStyle={{ color: "#94a3b8", fontFamily: "monospace", fontSize: 11 }}
                  itemStyle={{ fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="total_count"
                  name="Total Flows"
                  stroke="#00ffcc"
                  fillOpacity={1}
                  fill="url(#totalColor)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="anomalous_count"
                  name="Anomalous"
                  stroke="#ef4444"
                  fillOpacity={1}
                  fill="url(#anomColor)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Distribution Donut Chart */}
        <div className="cyber-card flex flex-col justify-between h-[360px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase">
              Threat Severity Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-1">Breakdown of warning levels across flagged triggers.</p>
          </div>
          <div className="h-44 flex items-center justify-center relative mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severity}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="severity"
                >
                  {severity.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  itemStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center label */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-xs text-slate-500 font-mono">SEVERITIES</span>
              <span className="text-xl font-extrabold text-slate-200">
                {severity.reduce((sum, item) => sum + item.count, 0)}
              </span>
            </div>
          </div>
          {/* Legend Grid */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs mt-4">
            {severity.map((item, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className={`h-2.5 w-2.5 rounded-full mb-1`} style={{ backgroundColor: COLORS[idx] }} />
                <span className="text-slate-400 font-medium text-[10px] uppercase font-mono">{item.severity}</span>
                <span className="text-slate-200 font-bold text-xs mt-0.5">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Recent Threat Feed Table */}
      <div className="cyber-card">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase">
              Real-Time Security Event Feed
            </h3>
            <p className="text-xs text-slate-500 mt-1">Scrolling list of recent network analysis predictions.</p>
          </div>
        </div>

        {recentEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-44 border border-dashed border-cyber-dark/40 rounded-xl bg-cyber-darker/10">
            <ShieldCheck className="h-10 w-10 text-cyber-green mb-2 opacity-60" />
            <span className="text-slate-400 font-medium text-sm">No security threats detected. Network is clean.</span>
            <span className="text-xs text-slate-500 mt-1">Start Simulation mode to generate activity.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-cyber-dark text-slate-400 font-mono text-[10px] tracking-wider uppercase">
                  <th className="py-3 px-4">TIMESTAMP</th>
                  <th className="py-3 px-4">SOURCE IP</th>
                  <th className="py-3 px-4">DESTINATION IP</th>
                  <th className="py-3 px-4">PORT / PROTO</th>
                  <th className="py-3 px-4 text-center">RISK</th>
                  <th className="py-3 px-4 text-center">SEVERITY</th>
                  <th className="py-3 px-4">CLASSIFICATION</th>
                  <th className="py-3 px-4 text-center">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-dark/30">
                {recentEvents.slice(0, 10).map((event) => {
                  let badgeColor = "text-cyber-green bg-cyber-green/5 border-cyber-green/20";
                  if (event.severity === "Medium") badgeColor = "text-cyber-yellow bg-cyber-yellow/5 border-cyber-yellow/20";
                  if (event.severity === "High") badgeColor = "text-cyber-orange bg-cyber-orange/5 border-cyber-orange/20";
                  if (event.severity === "Critical") badgeColor = "text-cyber-red bg-cyber-red/5 border-cyber-red/20";

                  return (
                    <tr
                      key={event.id}
                      className="hover:bg-cyber-dark/10 transition-colors group text-xs text-slate-300"
                    >
                      <td className="py-3 px-4 font-mono text-[10px] text-slate-400">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-300">{event.source_ip}</td>
                      <td className="py-3 px-4 font-mono text-slate-300">{event.destination_ip}</td>
                      <td className="py-3 px-4 font-mono">
                        {event.destination_port} / <span className="text-slate-500 font-semibold">{event.protocol}</span>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                        {event.risk_score?.toFixed(0)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 font-mono text-[10px] font-bold rounded-full border ${badgeColor}`}>
                          {event.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`font-medium ${
                          event.classification === "Potential Zero-Day / Unknown Attack"
                            ? "text-cyber-neon font-bold"
                            : event.classification === "Normal"
                            ? "text-slate-400"
                            : "text-slate-200"
                        }`}>
                          {event.classification}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => onInvestigate(event.id)}
                          className="px-2.5 py-1 bg-cyber-dark/50 border border-cyber-dark hover:border-cyber-neon/40 hover:text-cyber-neon rounded transition-all duration-200 flex items-center space-x-1 mx-auto text-[10px] font-semibold tracking-wider font-mono uppercase"
                        >
                          <span>INVESTIGATE</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
export default Dashboard;
