import React, { useState, useEffect } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from "recharts";
import { BarChart3, TrendingUp, ShieldAlert, Layers } from "lucide-react";
import { AnalyticsResponse } from "../types";
import api from "../services/api";

const COLORS = ["#10b981", "#f59e0b", "#f97316", "#ef4444", "#3b82f6", "#8b5cf6"];

export const Analytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadAnalytics = async () => {
      setIsLoading(true);
      try {
        const stats = await api.getAnalytics();
        setData(stats);
      } catch (err) {
        console.error("Failed to load analytics summaries:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyber-neon" />
        <span className="text-xs font-mono text-slate-400">COMPILING THREAT MATRIX STATS...</span>
      </div>
    );
  }

  const {
    traffic,
    risk_distribution,
    severity_distribution,
    protocol_distribution,
    classification_distribution,
    top_sources,
    top_destinations,
    detection_rate,
  } = data;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Page Header */}
      <div className="flex items-center justify-between border-b border-cyber-dark/30 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Traffic & Detection Analytics</h2>
          <p className="text-slate-400 text-sm mt-1">Deep threat intelligence reports and distribution models.</p>
        </div>
        <div className="bg-cyber-darker px-4 py-2 border border-cyber-dark/50 rounded-lg text-xs font-mono text-slate-300">
          DETECTION RATE: <strong className="text-cyber-neon">{(detection_rate * 100).toFixed(1)}%</strong>
        </div>
      </div>

      {/* 2. Main Row: Classification and Protocol */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Classification Pie Chart */}
        <div className="cyber-card flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase mb-4 border-b border-cyber-dark/30 pb-2">
              Event Classifications
            </h3>
          </div>
          <div className="h-44 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={classification_distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="classification"
                >
                  {classification_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  itemStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-[10px] mt-4 font-mono">
            {classification_distribution.map((item, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="h-2 w-2 rounded-full mb-1" style={{ backgroundColor: COLORS[idx] }} />
                <span className="text-slate-500 font-semibold truncate max-w-[120px]">{item.classification}</span>
                <span className="text-slate-300 font-bold mt-0.5">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Protocol Bar Chart */}
        <div className="cyber-card flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase mb-4 border-b border-cyber-dark/30 pb-2">
              Protocol Distribution
            </h3>
          </div>
          <div className="h-60 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={protocol_distribution} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="protocol" stroke="#475569" fontSize={11} tickLine={false} />
                <YAxis stroke="#475569" fontSize={11} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(30, 41, 59, 0.2)" }}
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  itemStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="count" name="Flow Count" fill="#00ffcc" radius={[4, 4, 0, 0]}>
                  {protocol_distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Second Row: Top IPs and Top Ports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Top Source IPs */}
        <div className="cyber-card flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase mb-4 border-b border-cyber-dark/30 pb-2">
              Top Attack Source IPs
            </h3>
          </div>
          <div className="h-60 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={top_sources}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <XAxis type="number" stroke="#475569" fontSize={10} tickLine={false} />
                <YAxis dataKey="ip" type="category" stroke="#475569" fontSize={10} tickLine={false} width={100} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  itemStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="count" name="Incidents" fill="#ef4444" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Destination Ports */}
        <div className="cyber-card flex flex-col justify-between h-[340px]">
          <div>
            <h3 className="text-sm font-semibold tracking-wider font-mono text-slate-300 uppercase mb-4 border-b border-cyber-dark/30 pb-2">
              Top Target Ports
            </h3>
          </div>
          <div className="h-60 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={top_destinations}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <XAxis type="number" stroke="#475569" fontSize={10} tickLine={false} />
                <YAxis
                  dataKey="port"
                  type="category"
                  stroke="#475569"
                  fontSize={10}
                  tickLine={false}
                  width={60}
                  tickFormatter={(port) => `Port ${port}`}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: "#121829", borderColor: "#1e293b", borderRadius: 8 }}
                  itemStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="count" name="Incidents" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Analytics;
