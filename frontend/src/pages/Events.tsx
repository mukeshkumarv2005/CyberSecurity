import React, { useState, useEffect } from "react";
import { Filter, RotateCcw, ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { SecurityEvent, EventSeverity, EventClassification } from "../types";
import api from "../services/api";

interface EventsProps {
  onInvestigate: (id: number) => void;
}

export const Events: React.FC<EventsProps> = ({ onInvestigate }) => {
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [hasMore, setHasMore] = useState(true);

  // Filter parameters
  const [sourceIp, setSourceIp] = useState("");
  const [destIp, setDestIp] = useState("");
  const [severity, setSeverity] = useState<string>("");
  const [classification, setClassification] = useState<string>("");
  const [protocol, setProtocol] = useState("");
  const [minRisk, setMinRisk] = useState<number | "">("");

  const loadEvents = async (pageNumber = 1) => {
    setIsLoading(true);
    try {
      const filters: Record<string, any> = {
        page: pageNumber,
        page_size: pageSize,
      };

      if (sourceIp) filters.source_ip = sourceIp.trim();
      if (destIp) filters.destination_ip = destIp.trim();
      if (severity) filters.severity = severity;
      if (classification) filters.classification = classification;
      if (protocol) filters.protocol = protocol;
      if (minRisk !== "") filters.min_risk_score = Number(minRisk);

      const data = await api.getEvents(filters);
      setEvents(data);
      // If the page returned is less than page_size, we reached the end of the collection
      setHasMore(data.length === pageSize);
    } catch (err) {
      console.error("Failed to load historical security events:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents(page);
  }, [page, pageSize]);

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadEvents(1);
  };

  const handleResetFilters = () => {
    setSourceIp("");
    setDestIp("");
    setSeverity("");
    setClassification("");
    setProtocol("");
    setMinRisk("");
    setPage(1);
    // Reloads events
    setTimeout(() => loadEvents(1), 50);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-100">Security Events Log</h2>
        <p className="text-slate-400 text-sm mt-1">Deep analysis search engine for security flow records.</p>
      </div>

      {/* 2. Filter Form Box */}
      <div className="cyber-card">
        <form onSubmit={handleApplyFilters} className="space-y-4">
          <div className="flex items-center space-x-2 border-b border-cyber-dark/30 pb-2 mb-4">
            <SlidersHorizontal className="h-4 w-4 text-cyber-neon" />
            <span className="text-xs font-semibold tracking-wider font-mono text-slate-300 uppercase">
              Filter Parameters
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {/* Source IP */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Source IP</label>
              <input
                type="text"
                value={sourceIp}
                onChange={(e) => setSourceIp(e.target.value)}
                placeholder="e.g. 192.168.1.1"
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyber-neon/60 font-mono"
              />
            </div>

            {/* Destination IP */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Dest IP</label>
              <input
                type="text"
                value={destIp}
                onChange={(e) => setDestIp(e.target.value)}
                placeholder="e.g. 10.0.0.1"
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyber-neon/60 font-mono"
              />
            </div>

            {/* Severity */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyber-neon/60"
              >
                <option value="">All Severities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            {/* Classification */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Classification</label>
              <select
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyber-neon/60"
              >
                <option value="">All Classes</option>
                <option value="Normal">Normal</option>
                <option value="Suspicious">Suspicious</option>
                <option value="Known Attack Pattern">Known Attack</option>
                <option value="Potential Zero-Day / Unknown Attack">Potential Zero-Day</option>
              </select>
            </div>

            {/* Protocol */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Protocol</label>
              <select
                value={protocol}
                onChange={(e) => setProtocol(e.target.value)}
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-cyber-neon/60"
              >
                <option value="">All</option>
                <option value="TCP">TCP</option>
                <option value="UDP">UDP</option>
                <option value="ICMP">ICMP</option>
              </select>
            </div>

            {/* Min Risk */}
            <div className="flex flex-col space-y-1">
              <label className="text-[10px] font-mono text-slate-400 uppercase">Min Risk Score</label>
              <input
                type="number"
                value={minRisk}
                onChange={(e) => setMinRisk(e.target.value === "" ? "" : Number(e.target.value))}
                min="0"
                max="100"
                placeholder="0-100"
                className="bg-cyber-darkest border border-cyber-dark/50 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyber-neon/60 font-mono"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 border border-cyber-dark hover:border-slate-500 rounded-lg text-xs text-slate-400 font-semibold font-mono flex items-center space-x-1.5 transition-all"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>RESET</span>
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-cyber-neon/10 hover:bg-cyber-neon/20 border border-cyber-neon text-cyber-neon rounded-lg text-xs font-bold font-mono flex items-center space-x-1.5 transition-all shadow-neon-glow"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>APPLY FILTERS</span>
            </button>
          </div>
        </form>
      </div>

      {/* 3. Table Log Display */}
      <div className="cyber-card">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyber-neon" />
            <span className="text-xs font-mono text-slate-400 tracking-wider">RETRIEVING SECURITY LOGS...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-44 text-center">
            <Search className="h-8 w-8 text-slate-600 mb-2" />
            <span className="text-slate-400 font-medium text-sm">No events matches search filters.</span>
            <span className="text-xs text-slate-500 mt-0.5">Try widening filters or start simulation logs.</span>
          </div>
        ) : (
          <div className="space-y-4">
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
                <tbody className="divide-y divide-cyber-dark/30 text-xs text-slate-300">
                  {events.map((event) => {
                    let badgeColor = "text-cyber-green bg-cyber-green/5 border-cyber-green/20";
                    if (event.severity === "Medium") badgeColor = "text-cyber-yellow bg-cyber-yellow/5 border-cyber-yellow/20";
                    if (event.severity === "High") badgeColor = "text-cyber-orange bg-cyber-orange/5 border-cyber-orange/20";
                    if (event.severity === "Critical") badgeColor = "text-cyber-red bg-cyber-red/5 border-cyber-red/20";

                    return (
                      <tr key={event.id} className="hover:bg-cyber-dark/10 transition-colors group">
                        <td className="py-3 px-4 font-mono text-[10px] text-slate-400">
                          {new Date(event.timestamp).toLocaleString()}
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
                        <td className="py-3 px-4 font-medium">
                          <span className={`${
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

            {/* Pagination panel */}
            <div className="flex items-center justify-between border-t border-cyber-dark/30 pt-4 mt-2">
              <div className="text-xs font-mono text-slate-500">
                Page Size:
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="ml-2 bg-cyber-darkest border border-cyber-dark/50 rounded px-1.5 py-0.5 text-slate-400 focus:outline-none"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  className="px-3 py-1.5 border border-cyber-dark hover:border-slate-500 rounded disabled:opacity-40 disabled:hover:border-cyber-dark text-xs text-slate-400 flex items-center space-x-1 transition-all"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>PREV</span>
                </button>
                <span className="text-xs font-mono font-semibold text-slate-300">
                  PAGE <span className="text-cyber-neon">{page}</span>
                </span>
                <button
                  disabled={!hasMore}
                  onClick={() => setPage(page + 1)}
                  className="px-3 py-1.5 border border-cyber-dark hover:border-slate-500 rounded disabled:opacity-40 disabled:hover:border-cyber-dark text-xs text-slate-400 flex items-center space-x-1 transition-all"
                >
                  <span>NEXT</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default Events;
