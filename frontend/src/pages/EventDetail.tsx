import React, { useState, useEffect } from "react";
import { ChevronLeft, Info, HelpCircle, Activity, ShieldAlert, BadgeInfo } from "lucide-react";
import { EventDetailResponse } from "../types";
import api from "../services/api";

interface EventDetailProps {
  eventId: number;
  onBack: () => void;
}

export const EventDetail: React.FC<EventDetailProps> = ({ eventId, onBack }) => {
  const [detail, setDetail] = useState<EventDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const loadDetails = async () => {
      setIsLoading(true);
      try {
        const data = await api.getEventDetail(eventId);
        setDetail(data);
      } catch (err) {
        console.error("Failed to load security event details:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadDetails();
  }, [eventId]);

  if (isLoading || !detail) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyber-neon" />
        <span className="text-xs font-mono text-slate-400 tracking-wider">RETRIEVING AUDIT EVIDENCE...</span>
      </div>
    );
  }

  const { event, risk_breakdown, feature_deviations, is_anomalous, confidence } = detail;

  // Severity pill color mapping
  let badgeColor = "text-cyber-green bg-cyber-green/5 border-cyber-green/20";
  let borderGlow = "hover:border-cyber-green/30";
  if (event.severity === "Medium") {
    badgeColor = "text-cyber-yellow bg-cyber-yellow/5 border-cyber-yellow/20";
    borderGlow = "hover:border-cyber-yellow/30";
  } else if (event.severity === "High") {
    badgeColor = "text-cyber-orange bg-cyber-orange/5 border-cyber-orange/20";
    borderGlow = "hover:border-cyber-orange/30 border-cyber-orange/10 shadow-neon-orange";
  } else if (event.severity === "Critical") {
    badgeColor = "text-cyber-red bg-cyber-red/5 border-cyber-red/20";
    borderGlow = "hover:border-cyber-red/30 border-cyber-red/20 shadow-neon-red";
  }

  // Sub-scores for risk progress bars
  const riskBarItems = [
    { label: "ML Anomaly", value: risk_breakdown.ml_anomaly, max: 50, color: "bg-cyber-neon" },
    { label: "Behavioral Indicators", value: risk_breakdown.behavior, max: 20, color: "bg-cyber-yellow" },
    { label: "Traffic Volume", value: risk_breakdown.traffic, max: 15, color: "bg-cyber-orange" },
    { label: "Port & Service Targets", value: risk_breakdown.port_protocol, max: 10, color: "bg-purple-500" },
    { label: "Connection Frequency", value: risk_breakdown.frequency, max: 5, color: "bg-blue-500" },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Back button and title */}
      <div className="flex items-center space-x-4 border-b border-cyber-dark/30 pb-4">
        <button
          onClick={onBack}
          className="p-2 bg-cyber-darker hover:bg-cyber-dark border border-cyber-dark/50 rounded-lg text-slate-400 hover:text-slate-200 transition-all flex items-center space-x-1.5 text-xs font-semibold font-mono"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>BACK</span>
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-100">Incident Audit Report</h2>
          <p className="text-slate-400 text-xs mt-0.5">Event UUID: <span className="font-mono text-[10px] text-slate-500">{event.id}</span></p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Event parameters and explanation */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card: Core Parameters */}
          <div className={`cyber-card border transition-all ${borderGlow}`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider">
                Connection Parameters
              </h3>
              <span className={`px-3 py-1 font-mono text-[10px] font-bold rounded-full border uppercase ${badgeColor}`}>
                {event.severity} SEVERITY
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-xs border-b border-cyber-dark/30 pb-6 mb-6">
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Source IP</span>
                <span className="font-mono font-semibold text-slate-200 text-sm">{event.source_ip}</span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Destination IP</span>
                <span className="font-mono font-semibold text-slate-200 text-sm">{event.destination_ip}</span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Port / Protocol</span>
                <span className="font-mono text-slate-200 text-sm">
                  {event.destination_port} / <span className="text-slate-400 font-semibold">{event.protocol}</span>
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Timestamp</span>
                <span className="font-mono text-slate-400">{new Date(event.timestamp).toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">ML Prediction</span>
                <span className={`font-semibold font-mono text-sm ${is_anomalous ? "text-cyber-red" : "text-cyber-green"}`}>
                  {is_anomalous ? "ANOMALOUS (-1)" : "NORMAL (1)"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Heuristic Risk Score</span>
                <span className="font-semibold font-mono text-slate-200 text-sm">{event.risk_score?.toFixed(1)}/100</span>
              </div>
              <div>
                <span className="text-slate-500 font-mono text-[10px] uppercase block mb-1">Inference Confidence</span>
                <span className="font-semibold font-mono text-slate-200 text-sm">{(confidence * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Card: Why was this detected (Explanation) */}
          <div className="cyber-card">
            <div className="flex items-center space-x-2 mb-4 border-b border-cyber-dark/30 pb-2">
              <BadgeInfo className="h-4 w-4 text-cyber-neon" />
              <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider">
                Detection Reasoning
              </h3>
            </div>
            <div className="bg-cyber-darkest border border-cyber-dark/30 rounded-xl p-5 text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-line">
              {event.explanation || "No anomaly markers identified. Traffic corresponds with typical baselines."}
            </div>
          </div>
        </div>

        {/* Right column: Risk Breakdown & Feature Deviations */}
        <div className="space-y-6">
          
          {/* Card: Risk score component breakdowns */}
          <div className="cyber-card flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-6 border-b border-cyber-dark/30 pb-2">
                Risk Factor Breakdown
              </h3>
              
              <div className="space-y-4">
                {riskBarItems.map((item, idx) => {
                  const percentage = (item.value / item.max) * 100;
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400">{item.label}</span>
                        <span className="text-slate-200 font-bold">
                          {item.value.toFixed(1)} <span className="text-slate-500">/ {item.max}</span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-cyber-darkest rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-cyber-dark/40 pt-4 mt-6 flex justify-between items-center font-mono">
              <span className="text-xs font-semibold uppercase text-slate-400">Total Accumulation:</span>
              <span className={`text-2xl font-black ${
                event.severity === "Critical"
                  ? "text-cyber-red"
                  : event.severity === "High"
                  ? "text-cyber-orange"
                  : event.severity === "Medium"
                  ? "text-cyber-yellow"
                  : "text-cyber-green"
              }`}>
                {event.risk_score?.toFixed(0)} <span className="text-xs font-semibold text-slate-500">/100</span>
              </span>
            </div>
          </div>

          {/* Card: Classification status */}
          <div className="cyber-card text-center bg-gradient-to-br from-cyber-darker to-cyber-dark/20">
            <h3 className="text-xs font-semibold font-mono text-slate-500 uppercase tracking-wider mb-3">
              Event Threat Status
            </h3>
            <span className={`text-sm font-bold block py-2 px-4 rounded-xl border font-mono ${
              event.classification === "Potential Zero-Day / Unknown Attack"
                ? "bg-cyber-red/10 text-cyber-red border-cyber-red/20 shadow-neon-red animate-pulse"
                : event.classification === "Normal"
                ? "bg-cyber-green/5 text-cyber-green border-cyber-green/20"
                : "bg-cyber-yellow/5 text-cyber-yellow border-cyber-yellow/20"
            }`}>
              {event.classification}
            </span>
          </div>

        </div>
      </div>

    </div>
  );
};
export default EventDetail;
