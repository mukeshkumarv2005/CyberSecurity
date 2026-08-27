import React, { useState, useEffect } from "react";
import { Play, Square, Settings, ShieldAlert, Cpu, Network, CheckCircle } from "lucide-react";
import type { SimulationStatus } from "../types";
import api from "../services/api";

interface SimulationProps {
  wsConnected: boolean;
}

export const Simulation: React.FC<SimulationProps> = ({ wsConnected }) => {
  const [status, setStatus] = useState<SimulationStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [profile, setProfile] = useState("Normal");
  const [intervalMs, setIntervalMs] = useState(1000);

  const loadStatus = async () => {
    try {
      const state = await api.getSimulationStatus();
      setStatus(state);
    } catch (err) {
      console.error("Failed to load simulation status:", err);
    }
  };

  useEffect(() => {
    loadStatus();
    // Poll simulation status every 2 seconds
    const interval = setInterval(loadStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = async () => {
    setIsLoading(true);
    try {
      await api.startSimulation(profile, intervalMs);
      loadStatus();
    } catch (err) {
      console.error("Failed to start simulation:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStop = async () => {
    setIsLoading(true);
    try {
      await api.stopSimulation();
      loadStatus();
    } catch (err) {
      console.error("Failed to stop simulation:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!status) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-2">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyber-neon" />
        <span className="text-xs font-mono text-slate-400">RETRIEVING SIMULATION INTERRUPTS...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Safe Threat Simulator</h2>
        <p className="text-slate-400 text-sm mt-1">
          Academic simulation controls to safely trigger normal traffic baseline, scanning sweeps, and zero-day anomalies.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Simulator controls configuration */}
        <div className="cyber-card lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center mb-4 border-b border-cyber-dark/30 pb-3">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider">
              Simulation Parameters
            </h3>
            <span className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] font-black uppercase border ${
              status.is_running
                ? "bg-cyber-red/5 text-cyber-red border-cyber-red/20 animate-pulse"
                : "bg-slate-800 text-slate-500 border-slate-700"
            }`}>
              {status.is_running ? "GENERATOR ON" : "GENERATOR IDLE"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
            {/* Profile Selection */}
            <div className="space-y-2">
              <label className="text-slate-400 uppercase text-[10px]">Traffic Profile</label>
              <div className="flex flex-col space-y-2">
                {[
                  { id: "Normal", label: "Normal Baseline (Clean)", desc: "Standard Web / HTTP / DNS patterns" },
                  { id: "Suspicious", label: "Suspicious sweeps (Scanning)", desc: "Simulated horizontal and vertical port scans" },
                  { id: "Potential Zero-Day / Unknown Attack", label: "Zero-Day Attack (Anomaly)", desc: "High outlier flow properties to trigger Isolation Forest" },
                ].map((item) => (
                  <button
                    key={item.id}
                    disabled={status.is_running}
                    onClick={() => setProfile(item.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      profile === item.id
                        ? "bg-cyber-neon/10 border-cyber-neon text-cyber-neon"
                        : "bg-cyber-darkest border-cyber-dark/50 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <strong className="block font-bold">{item.label}</strong>
                    <span className="text-[10px] text-slate-500 mt-1 block">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Time settings */}
            <div className="space-y-6">
              {/* Interval slider */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-slate-400 uppercase text-[10px]">Generation Speed</label>
                  <span className="text-cyber-neon font-bold">{intervalMs} ms</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="5000"
                  step="100"
                  disabled={status.is_running}
                  value={intervalMs}
                  onChange={(e) => setIntervalMs(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer disabled:opacity-50"
                />
                <span className="text-[10px] text-slate-500 block leading-normal mt-1">
                  Interval delay between generated synthetic packets.
                </span>
              </div>

              {/* Action Buttons */}
              <div className="pt-8">
                {status.is_running ? (
                  <button
                    onClick={handleStop}
                    disabled={isLoading}
                    className="w-full py-3 bg-cyber-red/10 hover:bg-cyber-red/20 text-cyber-red border border-cyber-red font-bold rounded-lg font-mono text-xs uppercase flex items-center justify-center space-x-2 shadow-neon-red"
                  >
                    <Square className="h-4 w-4 fill-cyber-red" />
                    <span>TERMINATE SIMULATION</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStart}
                    disabled={isLoading}
                    className="w-full py-3 bg-cyber-neon text-cyber-darkest font-black rounded-lg font-mono text-xs uppercase flex items-center justify-center space-x-2 shadow-neon-glow"
                  >
                    <Play className="h-4 w-4 fill-cyber-darkest" />
                    <span>ENGAGE SIMULATION</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Simulator stats summary info */}
        <div className="space-y-6">
          <div className="cyber-card">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-6 border-b border-cyber-dark/30 pb-2">
              Simulator Telemetry
            </h3>

            <div className="space-y-4 font-mono text-xs">
              <div className="flex justify-between items-center border-b border-cyber-dark/30 pb-2">
                <span className="text-slate-500">WebSocket Tunnel:</span>
                <span className={wsConnected ? "text-cyber-green font-bold" : "text-cyber-yellow font-bold"}>
                  {wsConnected ? "ACTIVE" : "DISCONNECTED"}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-cyber-dark/30 pb-2">
                <span className="text-slate-500">Active Profile:</span>
                <span className="text-slate-300 font-bold">{status.active_profile || "None (Idle)"}</span>
              </div>
              <div className="flex justify-between items-center border-b border-cyber-dark/30 pb-2">
                <span className="text-slate-500">Incidents Generated:</span>
                <span className="text-slate-200 font-bold">{status.events_generated}</span>
              </div>
              <div className="flex justify-between items-center border-b border-cyber-dark/30 pb-2">
                <span className="text-slate-500">Mean Risk Generated:</span>
                <span className="text-slate-200 font-bold">{status.avg_risk_score.toFixed(1)}/100</span>
              </div>
            </div>
          </div>

          {/* Safety guarantee badge */}
          <div className="cyber-card border border-cyber-green/10">
            <div className="flex items-center space-x-2 mb-3">
              <CheckCircle className="h-4 w-4 text-cyber-green" />
              <h4 className="text-xs font-bold font-mono text-cyber-green uppercase tracking-wider">
                Defensive Guarantee
              </h4>
            </div>
            <p className="text-[10px] font-mono text-slate-400 leading-relaxed">
              All generated simulation behaviors remain fully synthetic, isolated, and harmless. The simulator does not execute real-world network attacks, scans, exploits, or payload containment tasks.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
export default Simulation;
