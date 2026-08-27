import React, { useState, useEffect } from "react";
import { Sliders, HelpCircle, Save, AlertTriangle, ShieldCheck } from "lucide-react";
import type { SettingsResponse } from "../types";
import api from "../services/api";

export const Settings: React.FC = () => {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Local state for weights
  const [mlAnomaly, setMlAnomaly] = useState(0.5);
  const [behavior, setBehavior] = useState(0.2);
  const [traffic, setTraffic] = useState(0.15);
  const [portProtocol, setPortProtocol] = useState(0.1);
  const [frequency, setFrequency] = useState(0.05);

  // Local state for thresholds
  const [low, setLow] = useState(25);
  const [medium, setMedium] = useState(50);
  const [high, setHigh] = useState(75);

  // Alert settings
  const [alertAutoCreate, setAlertAutoCreate] = useState(true);
  const [alertMinSeverity, setAlertMinSeverity] = useState("High");

  useEffect(() => {
    const loadSettings = async () => {
      setIsLoading(true);
      try {
        const data = await api.getSettings();
        setSettings(data);
        
        // Populate local states
        setMlAnomaly(data.risk_weights.ml_anomaly);
        setBehavior(data.risk_weights.behavior);
        setTraffic(data.risk_weights.traffic);
        setPortProtocol(data.risk_weights.port_protocol);
        setFrequency(data.risk_weights.frequency);

        setLow(data.risk_thresholds.low);
        setMedium(data.risk_thresholds.medium);
        setHigh(data.risk_thresholds.high);

        setAlertAutoCreate(data.alert_auto_create);
        setAlertMinSeverity(data.alert_min_severity);
      } catch (err) {
        console.error("Failed to load configuration settings:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadSettings();
  }, []);

  const totalWeights = mlAnomaly + behavior + traffic + portProtocol + frequency;
  const isWeightValid = Math.abs(totalWeights - 1.0) < 0.001;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isWeightValid) {
      alert("Weights must sum up to exactly 1.0 (100%) before saving.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<SettingsResponse> = {
        risk_weights: {
          ml_anomaly: mlAnomaly,
          behavior,
          traffic,
          port_protocol: portProtocol,
          frequency,
        },
        risk_thresholds: {
          low,
          medium,
          high,
        },
        alert_auto_create: alertAutoCreate,
        alert_min_severity: alertMinSeverity,
      };

      await api.updateSettings(payload);
      alert("Settings saved successfully.");
    } catch (err) {
      console.error("Failed to save settings:", err);
      alert("Failed to update settings database.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !settings) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-2">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyber-neon" />
        <span className="text-xs font-mono text-slate-400">RETRIEVING RUNTIME PARAMS...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Risk System Settings</h2>
        <p className="text-slate-400 text-sm mt-1">
          Fine-tune the risk calculation weights and alert triggers. Changes apply dynamically to incoming flows.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Section: Config boxes */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card: Risk engine weights */}
          <div className="cyber-card">
            <div className="flex justify-between items-center mb-6 border-b border-cyber-dark/30 pb-3">
              <div className="flex items-center space-x-2.5">
                <Sliders className="h-5 w-5 text-cyber-neon" />
                <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider">
                  Risk Heuristic Weights
                </h3>
              </div>
              <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-bold uppercase border ${
                isWeightValid
                  ? "bg-cyber-green/5 text-cyber-green border-cyber-green/20"
                  : "bg-cyber-red/5 text-cyber-red border-cyber-red/20 animate-pulse"
              }`}>
                <span>SUM: {(totalWeights * 100).toFixed(0)}%</span>
              </div>
            </div>

            <div className="space-y-5 font-mono text-xs">
              
              {/* ML Anomaly */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">ML Anomaly weight (Isolation Forest)</span>
                  <span className="text-cyber-neon font-bold">{(mlAnomaly * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={mlAnomaly}
                  onChange={(e) => setMlAnomaly(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Behavior */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Behavioral Indicators (IP sweeps, protocols mismatch)</span>
                  <span className="text-cyber-neon font-bold">{(behavior * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={behavior}
                  onChange={(e) => setBehavior(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Traffic */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Traffic Intensity (Packet volumes, byte rates)</span>
                  <span className="text-cyber-neon font-bold">{(traffic * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={traffic}
                  onChange={(e) => setTraffic(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Port Protocol */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Port & Service Risks (Dangerous service port targets)</span>
                  <span className="text-cyber-neon font-bold">{(portProtocol * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={portProtocol}
                  onChange={(e) => setPortProtocol(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Frequency */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Burst Connection Frequency (Scan sweeping speeds)</span>
                  <span className="text-cyber-neon font-bold">{(frequency * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Card: Risk Threshold brackets */}
          <div className="cyber-card">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-6 border-b border-cyber-dark/30 pb-2">
              Risk Severity Thresholds
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Medium severity boundary</span>
                  <span className="text-cyber-yellow font-bold">{medium}</span>
                </div>
                <input
                  type="number"
                  min={low + 1}
                  max={high - 1}
                  value={medium}
                  onChange={(e) => setMedium(Number(e.target.value))}
                  className="w-full bg-cyber-darkest border border-cyber-dark px-3 py-2 rounded-lg text-slate-200 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">High severity boundary</span>
                  <span className="text-cyber-orange font-bold">{high}</span>
                </div>
                <input
                  type="number"
                  min={medium + 1}
                  max="99"
                  value={high}
                  onChange={(e) => setHigh(Number(e.target.value))}
                  className="w-full bg-cyber-darkest border border-cyber-dark px-3 py-2 rounded-lg text-slate-200 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Critical severity boundary</span>
                  <span className="text-cyber-red font-bold">100</span>
                </div>
                <div className="w-full bg-cyber-darkest/40 border border-cyber-dark/40 px-3 py-2 rounded-lg text-slate-500 font-bold select-none">
                  Risk &gt;= {high}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Section: Alert escalations and submit controls */}
        <div className="space-y-6">
          
          {/* Card: Escalation settings */}
          <div className="cyber-card">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-6 border-b border-cyber-dark/30 pb-2">
              Alert Trigger Settings
            </h3>

            <div className="space-y-4 font-mono text-xs">
              {/* Auto Create */}
              <div className="flex items-center justify-between border-b border-cyber-dark/30 pb-3">
                <span className="text-slate-400">Auto-Escalate Alerts:</span>
                <input
                  type="checkbox"
                  checked={alertAutoCreate}
                  onChange={(e) => setAlertAutoCreate(e.target.checked)}
                  className="h-4 w-4 rounded accent-cyber-neon border-cyber-dark bg-cyber-darkest focus:ring-0 cursor-pointer"
                />
              </div>

              {/* Min Severity */}
              <div className="flex flex-col space-y-1">
                <span className="text-slate-400">Minimum Severity to Trigger Alert:</span>
                <select
                  value={alertMinSeverity}
                  onChange={(e) => setAlertMinSeverity(e.target.value)}
                  className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-slate-300 focus:outline-none"
                >
                  <option value="Low">Low (Any event)</option>
                  <option value="Medium">Medium or higher</option>
                  <option value="High">High or higher (Default)</option>
                  <option value="Critical">Critical only</option>
                </select>
              </div>
            </div>
          </div>

          {/* Form Save Button */}
          <button
            type="submit"
            disabled={isSaving || !isWeightValid}
            className="w-full py-3 bg-cyber-neon text-cyber-darkest font-black rounded-lg font-mono text-xs uppercase flex items-center justify-center space-x-2 shadow-neon-glow disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>SAVE CONFIGURATIONS</span>
          </button>

          {/* Alert weights info */}
          {!isWeightValid && (
            <div className="cyber-card border border-cyber-red/20 bg-cyber-red/5 flex items-start space-x-3 p-4">
              <AlertTriangle className="h-4 w-4 text-cyber-red shrink-0 animate-bounce" />
              <div>
                <h4 className="text-xs font-bold font-mono text-cyber-red uppercase tracking-wider">
                  Weight Constraint Failure
                </h4>
                <p className="text-[10px] font-mono text-slate-500 mt-1 leading-normal">
                  Heuristic weights must sum to exactly 1.0 (100%). Adjust sliders to balance the engine.
                </p>
              </div>
            </div>
          )}

          {isWeightValid && (
            <div className="cyber-card border border-cyber-green/10 bg-cyber-green/5 flex items-start space-x-3 p-4">
              <ShieldCheck className="h-4 w-4 text-cyber-green shrink-0" />
              <div>
                <h4 className="text-xs font-bold font-mono text-cyber-green uppercase tracking-wider">
                  Weights Validated
                </h4>
                <p className="text-[10px] font-mono text-slate-500 mt-1 leading-normal">
                  Risk heuristics weights add up to exactly 100%. System is ready to apply coefficients.
                </p>
              </div>
            </div>
          )}
        </div>

      </form>
    </div>
  );
};
export default Settings;
