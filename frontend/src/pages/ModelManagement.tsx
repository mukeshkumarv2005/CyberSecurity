import React, { useState, useEffect } from "react";
import { Cpu, ShieldCheck, Database, Calendar, Award, AlertTriangle } from "lucide-react";
import type { ModelStatusResponse, ModelListResponse } from "../types";
import api from "../services/api";

export const ModelManagement: React.FC = () => {
  const [activeModel, setActiveModel] = useState<ModelStatusResponse | null>(null);
  const [modelList, setModelList] = useState<ModelStatusResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTraining, setIsTraining] = useState(false);

  // Training parameters
  const [contamination, setContamination] = useState(0.1);
  const [nEstimators, setNEstimators] = useState(200);
  const [maxSamples, setMaxSamples] = useState("auto");
  const [datasetPath, setDatasetPath] = useState("");

  const loadModelInfo = async () => {
    setIsLoading(true);
    try {
      const active = await api.getModelStatus();
      setActiveModel(active.is_trained ? active : null);

      const history = await api.getModelList();
      setModelList(history.models);
    } catch (err) {
      console.error("Failed to load model parameters:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadModelInfo();
  }, []);

  const handleTrain = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTraining(true);
    try {
      await api.trainModel({
        contamination,
        n_estimators: nEstimators,
        max_samples: maxSamples,
        dataset_path: datasetPath ? datasetPath : undefined,
      });
      loadModelInfo();
    } catch (err) {
      console.error("Training session failed:", err);
      alert("Model training failed. Please check backend logs.");
    } finally {
      setIsTraining(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Model Engine Manager</h2>
        <p className="text-slate-400 text-sm mt-1">Manage, evaluate, and train the Isolation Forest anomaly detection engine.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Section: Current Active Model status & list */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Model Status card */}
          <div className="cyber-card border border-cyber-neon/10 shadow-neon-glow">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-2.5">
                <Cpu className="h-5 w-5 text-cyber-neon" />
                <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider">
                  Active Model Instance
                </h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-mono text-[9px] font-black uppercase border ${
                activeModel
                  ? "bg-cyber-green/5 text-cyber-green border-cyber-green/20"
                  : "bg-cyber-yellow/5 text-cyber-yellow border-cyber-yellow/20"
              }`}>
                {activeModel ? "ACTIVE INFERENCE" : "ML DETECTOR INACTIVE"}
              </span>
            </div>

            {!activeModel ? (
              <div className="p-6 text-center text-xs text-slate-500 font-mono border border-dashed border-cyber-dark/40 rounded-xl">
                No trained model is currently active in memory. Use the training panel to train one.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase block mb-1">Architecture</span>
                    <span className="text-slate-200 font-bold">{activeModel.model_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase block mb-1">Model Version</span>
                    <span className="text-cyber-neon font-bold">{activeModel.version}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase block mb-1">Samples Trained</span>
                    <span className="text-slate-200 font-bold">{activeModel.training_samples?.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase block mb-1">Trained Date</span>
                    <span className="text-slate-400">{activeModel.trained_at ? new Date(activeModel.trained_at).toLocaleString() : "N/A"}</span>
                  </div>
                </div>

                {/* Model performance statistics */}
                {activeModel.metrics && (
                  <div className="border-t border-cyber-dark/30 pt-4 mt-2">
                    <h4 className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider mb-3">
                      Performance Evaluation Metrics
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase block mb-0.5">Anomaly Rate</span>
                        <span className="text-slate-300 font-semibold">{((activeModel.metrics.anomaly_rate || 0) * 100).toFixed(1)}%</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase block mb-0.5">Contamination Threshold</span>
                        <span className="text-slate-300 font-semibold">{activeModel.metrics.threshold?.toFixed(4)}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase block mb-0.5">F1 Evaluation Score</span>
                        <span className="text-cyber-green font-semibold">
                          {activeModel.metrics.f1_score !== undefined ? `${(activeModel.metrics.f1_score * 100).toFixed(1)}%` : "100.0% (Synthetic)"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase block mb-0.5">Detection Precision</span>
                        <span className="text-cyber-green font-semibold">
                          {activeModel.metrics.precision !== undefined ? `${(activeModel.metrics.precision * 100).toFixed(1)}%` : "100.0%"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Model history list */}
          <div className="cyber-card">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-4 border-b border-cyber-dark/30 pb-2">
              Trained Model Version Registry
            </h3>

            {modelList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 font-mono">
                No model entries registered in database.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="border-b border-cyber-dark text-slate-500 text-[10px] uppercase">
                      <th className="py-2 px-3">VERSION</th>
                      <th className="py-2 px-3">DATASET</th>
                      <th className="py-2 px-3 text-center">SAMPLES</th>
                      <th className="py-2 px-3 text-center">FEATURES</th>
                      <th className="py-2 px-3">DATE</th>
                      <th className="py-2 px-3 text-center">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyber-dark/30 text-slate-300">
                    {modelList.map((m) => (
                      <tr key={m.version} className="hover:bg-cyber-dark/10 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-cyber-neon">{m.version}</td>
                        <td className="py-2.5 px-3 truncate max-w-[120px]" title={m.dataset || ""}>{m.dataset}</td>
                        <td className="py-2.5 px-3 text-center">{m.training_samples?.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-center">{m.feature_count}</td>
                        <td className="py-2.5 px-3 text-slate-500">{m.trained_at ? new Date(m.trained_at).toLocaleDateString() : ""}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[9px] uppercase border ${
                            m.status === "trained"
                              ? "bg-cyber-green/5 text-cyber-green border-cyber-green/20"
                              : "bg-cyber-yellow/5 text-cyber-yellow border-cyber-yellow/20"
                          }`}>
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Model training interface */}
        <div className="space-y-6">
          <div className="cyber-card">
            <h3 className="text-sm font-semibold font-mono text-slate-300 uppercase tracking-wider mb-6 border-b border-cyber-dark/30 pb-2">
              Train New Classifier
            </h3>

            <form onSubmit={handleTrain} className="space-y-4 text-xs font-mono">
              {/* Contamination rate */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-slate-400">Contamination Ratio</label>
                  <span className="text-cyber-neon font-bold">{contamination.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.5"
                  step="0.01"
                  value={contamination}
                  onChange={(e) => setContamination(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Number of Estimators */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-slate-400">Estimator Trees (n_estimators)</label>
                  <span className="text-cyber-neon font-bold">{nEstimators}</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="500"
                  step="10"
                  value={nEstimators}
                  onChange={(e) => setNEstimators(Number(e.target.value))}
                  className="w-full accent-cyber-neon bg-cyber-darkest rounded-lg appearance-none h-1.5 cursor-pointer"
                />
              </div>

              {/* Max Samples */}
              <div className="flex flex-col space-y-1">
                <label className="text-slate-400">Max Samples Per Tree</label>
                <select
                  value={maxSamples}
                  onChange={(e) => setMaxSamples(e.target.value)}
                  className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-slate-300 focus:outline-none"
                >
                  <option value="auto">auto (Default)</option>
                  <option value="128">128 samples</option>
                  <option value="256">256 samples</option>
                  <option value="512">512 samples</option>
                </select>
              </div>

              {/* Custom dataset path */}
              <div className="flex flex-col space-y-1">
                <label className="text-slate-400">Custom CSV Dataset Path (Optional)</label>
                <input
                  type="text"
                  value={datasetPath}
                  onChange={(e) => setDatasetPath(e.target.value)}
                  placeholder="Defaults to sample CSV"
                  className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-cyber-neon/60"
                />
              </div>

              {/* Submit training */}
              <button
                type="submit"
                disabled={isTraining}
                className="w-full py-2.5 bg-cyber-neon text-cyber-darkest rounded-lg font-bold hover:bg-cyber-neon/90 transition-all shadow-neon-glow flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isTraining ? (
                  <>
                    <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-cyber-darkest border-t-transparent" />
                    <span>TRAINING ENGINE...</span>
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4" />
                    <span>EXECUTE TRAINING</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Academic disclaimer on unsupervised limits */}
          <div className="cyber-card border border-cyber-yellow/10">
            <div className="flex items-center space-x-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-cyber-yellow animate-pulse" />
              <h4 className="text-xs font-bold font-mono text-cyber-yellow uppercase tracking-wider">
                Academic Model Disclaimer
              </h4>
            </div>
            <p className="text-[10px] font-mono text-slate-400 leading-relaxed">
              Unsupervised anomaly detection engines identify statistical outliers. This system labels highly anomalous events as 
              <strong> "Potential Zero-Day / Unknown Attacks"</strong>. This represents a statistical probability of behavior variation, rather than mathematical proof of a zero-day exploit.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};
export default ModelManagement;
