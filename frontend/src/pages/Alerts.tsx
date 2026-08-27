import React, { useState, useEffect } from "react";
import { AlertCircle, ShieldAlert, CheckCircle, Search, SlidersHorizontal } from "lucide-react";
import { Alert, AlertStatus, EventSeverity } from "../types";
import api from "../services/api";

interface AlertsProps {
  onInvestigate: (id: number) => void;
}

export const Alerts: React.FC<AlertsProps> = ({ onInvestigate }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Filter states
  const [status, setStatus] = useState<string>("active");
  const [severity, setSeverity] = useState<string>("");

  const loadAlerts = async () => {
    setIsLoading(true);
    try {
      const filters: Record<string, any> = {};
      if (status) filters.status = status;
      if (severity) filters.severity = severity;

      const data = await api.getAlerts(filters);
      setAlerts(data);
    } catch (err) {
      console.error("Failed to fetch active alerts list:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [status, severity]);

  const handleAcknowledge = async (alertId: number) => {
    try {
      // Direct acknowledgment using Administrator profile
      await api.acknowledgeAlert(alertId, "SOC_Operator");
      // Reload alerts
      loadAlerts();
    } catch (err) {
      console.error("Acknowledgment request failed:", err);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Alert Center</h2>
        <p className="text-slate-400 text-sm mt-1">Escalated threats requiring immediate analyst review and containment.</p>
      </div>

      {/* 2. Status & Filter Selection panel */}
      <div className="cyber-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <SlidersHorizontal className="h-4 w-4 text-cyber-neon" />
            <span className="text-xs font-semibold tracking-wider font-mono text-slate-300 uppercase">
              Filter Control Room
            </span>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            {/* Status filters buttons */}
            <div className="flex bg-cyber-darkest border border-cyber-dark/40 rounded-lg p-1">
              {[
                { id: "active", label: "Active" },
                { id: "acknowledged", label: "Acknowledged" },
                { id: "", label: "All Alerts" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-md font-mono text-[10px] font-bold uppercase transition-all ${
                    status === tab.id
                      ? "bg-cyber-neon/10 text-cyber-neon"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Severity selector */}
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-slate-300 focus:outline-none focus:border-cyber-neon/60"
            >
              <option value="">All Severities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Alerts Card Feed */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-44 space-y-3">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-cyber-neon" />
          <span className="text-xs font-mono text-slate-400">RETRIEVING ALERT QUEUE...</span>
        </div>
      ) : alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-44 text-center border border-dashed border-cyber-dark/30 rounded-xl bg-cyber-darker/10">
          <CheckCircle className="h-8 w-8 text-cyber-green mb-2 opacity-60 animate-bounce" />
          <span className="text-slate-400 font-medium text-sm">No alerts require action.</span>
          <span className="text-xs text-slate-500 mt-0.5">Everything is normal. Ensure Simulator is running if testing.</span>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => {
            let glow = "border-cyber-green/20 shadow-neon-green hover:border-cyber-green/40";
            let strip = "bg-cyber-green";
            if (alert.severity === "Medium") {
              glow = "border-cyber-yellow/20 shadow-neon-yellow hover:border-cyber-yellow/40";
              strip = "bg-cyber-yellow";
            } else if (alert.severity === "High") {
              glow = "border-cyber-orange/20 shadow-neon-orange hover:border-cyber-orange/40";
              strip = "bg-cyber-orange";
            } else if (alert.severity === "Critical") {
              glow = "border-cyber-red/20 shadow-neon-red hover:border-cyber-red/40";
              strip = "bg-cyber-red";
            }

            return (
              <div
                key={alert.id}
                className={`cyber-card border rounded-xl flex flex-col md:flex-row md:items-center justify-between p-5 gap-4 relative overflow-hidden transition-all ${glow}`}
              >
                {/* Left accent strip */}
                <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${strip}`} />

                {/* Left section: Info */}
                <div className="pl-2 space-y-1.5 max-w-2xl">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 text-[9px] font-black font-mono rounded border uppercase ${
                      alert.severity === "Critical"
                        ? "text-cyber-red border-cyber-red/30 bg-cyber-red/5"
                        : alert.severity === "High"
                        ? "text-cyber-orange border-cyber-orange/30 bg-cyber-orange/5"
                        : alert.severity === "Medium"
                        ? "text-cyber-yellow border-cyber-yellow/30 bg-cyber-yellow/5"
                        : "text-cyber-green border-cyber-green/30 bg-cyber-green/5"
                    }`}>
                      {alert.severity} SEVERITY
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(alert.created_at).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="text-slate-100 font-bold text-sm tracking-wide">{alert.title}</h3>
                  <p className="text-slate-400 text-xs leading-relaxed font-mono">{alert.message}</p>
                  
                  {alert.status === "acknowledged" && (
                    <div className="text-[10px] font-mono text-slate-500 flex items-center space-x-1.5 pt-1">
                      <CheckCircle className="h-3 w-3 text-cyber-green" />
                      <span>Acknowledged by <strong className="text-slate-400">{alert.acknowledged_by}</strong></span>
                    </div>
                  )}
                </div>

                {/* Right section: Action Buttons */}
                <div className="flex items-center space-x-3 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => onInvestigate(alert.event_id)}
                    className="px-3.5 py-1.5 bg-cyber-dark/50 hover:bg-cyber-dark border border-cyber-dark/80 hover:border-cyber-neon/40 hover:text-cyber-neon rounded-lg font-mono text-[10px] font-bold tracking-wider uppercase transition-all duration-200"
                  >
                    INVESTIGATE
                  </button>
                  {alert.status === "active" && (
                    <button
                      onClick={() => handleAcknowledge(alert.id)}
                      className="px-3.5 py-1.5 bg-cyber-neon/10 hover:bg-cyber-neon/20 border border-cyber-neon text-cyber-neon rounded-lg font-mono text-[10px] font-bold tracking-wider uppercase transition-all duration-200 shadow-neon-glow"
                    >
                      ACKNOWLEDGE
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default Alerts;
