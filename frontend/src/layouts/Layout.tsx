import React from "react";
import {
  LayoutDashboard,
  ShieldAlert,
  History,
  TrendingUp,
  Sliders,
  Cpu,
  Play,
  Activity,
  Unplug,
  Database,
} from "lucide-react";

interface LayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  wsConnected: boolean;
  systemStatus: "healthy" | "degraded" | "disconnected";
  activeModel: string | null;
  activeAlertsCount: number;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  setActiveTab,
  wsConnected,
  systemStatus,
  activeModel,
  activeAlertsCount,
  children,
}) => {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "events", label: "Events Log", icon: History },
    { id: "alerts", label: "Alert Center", icon: ShieldAlert, badge: activeAlertsCount },
    { id: "analytics", label: "Analytics", icon: TrendingUp },
    { id: "model", label: "ML Model", icon: Cpu },
    { id: "simulation", label: "Simulation", icon: Play },
    { id: "settings", label: "Risk Settings", icon: Sliders },
  ];

  return (
    <div className="flex h-screen w-screen bg-cyber-darkest overflow-hidden font-sans">
      {/* 1. Sidebar Navigation */}
      <aside className="w-64 bg-cyber-darker border-r border-cyber-dark/50 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-cyber-dark/30 flex items-center space-x-3">
            <div className="bg-cyber-neon/10 p-2 rounded-lg border border-cyber-neon/40 shadow-neon-glow">
              <Activity className="h-6 w-6 text-cyber-neon animate-pulse" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm text-slate-100 tracking-wider">AETHER SHIELD</h1>
              <span className="text-[10px] text-slate-400 font-mono tracking-widest font-semibold uppercase">Zero-Day IDS</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                    isActive
                      ? "bg-cyber-neon/10 text-cyber-neon border border-cyber-neon/30"
                      : "text-slate-400 hover:bg-cyber-dark/40 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyber-red/20 text-cyber-red border border-cyber-red/30 shadow-neon-red">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Brand info */}
        <div className="p-4 border-t border-cyber-dark/30 text-center text-xs text-slate-500 font-mono">
          <p>© 2026 AETHER SHIELD v1.0</p>
          <p className="text-[10px] text-slate-600 mt-1">Defense Academic Project</p>
        </div>
      </aside>

      {/* 2. Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Status Bar */}
        <header className="h-16 bg-cyber-darker border-b border-cyber-dark/50 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center space-x-3 text-sm font-medium">
            <span className="text-slate-400 font-mono uppercase text-xs tracking-wider">INVESTIGATION CONSOLE:</span>
            <span className="text-slate-200 capitalize font-semibold">{activeTab.replace("-", " ")}</span>
          </div>

          {/* KPI status pill bars */}
          <div className="flex items-center space-x-4">
            {/* Model Pill */}
            <div className="flex items-center space-x-2 bg-cyber-dark/30 px-3 py-1.5 rounded-lg border border-cyber-dark text-xs">
              <Database className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-slate-400">ML Model:</span>
              <span className={activeModel ? "text-cyber-green font-semibold" : "text-cyber-yellow font-semibold"}>
                {activeModel ? activeModel : "NOT TRAINED"}
              </span>
            </div>

            {/* Socket Pill */}
            <div className="flex items-center space-x-2 bg-cyber-dark/30 px-3 py-1.5 rounded-lg border border-cyber-dark text-xs">
              {wsConnected ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-cyber-green animate-ping" />
                  <span className="text-cyber-green font-bold uppercase tracking-wider">SOCKET: ACTIVE</span>
                </>
              ) : (
                <>
                  <Unplug className="h-3.5 w-3.5 text-cyber-yellow" />
                  <span className="text-cyber-yellow font-semibold uppercase tracking-wider">SOCKET: RECONNECTING</span>
                </>
              )}
            </div>

            {/* API Status Pill */}
            <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs ${
              systemStatus === "healthy"
                ? "bg-cyber-green/5 text-cyber-green border-cyber-green/20"
                : systemStatus === "degraded"
                ? "bg-cyber-yellow/5 text-cyber-yellow border-cyber-yellow/20"
                : "bg-cyber-red/5 text-cyber-red border-cyber-red/20"
            }`}>
              <span className={`h-2 w-2 rounded-full ${
                systemStatus === "healthy"
                  ? "bg-cyber-green"
                  : systemStatus === "degraded"
                  ? "bg-cyber-yellow"
                  : "bg-cyber-red"
              }`} />
              <span className="font-semibold uppercase tracking-wider">API: {systemStatus}</span>
            </div>
          </div>
        </header>

        {/* Content viewport */}
        <main className="flex-1 overflow-y-auto bg-cyber-darkest p-8">
          {children}
        </main>
      </div>
    </div>
  );
};
export default Layout;
