import React, { useState, useEffect } from "react";
import { Layout } from "./layouts/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Events } from "./pages/Events";
import { EventDetail } from "./pages/EventDetail";
import { Alerts } from "./pages/Alerts";
import { Analytics } from "./pages/Analytics";
import { ModelManagement } from "./pages/ModelManagement";
import { Simulation } from "./pages/Simulation";
import { Settings } from "./pages/Settings";
import { useWebSocket } from "./hooks/useWebSocket";
import api from "./services/api";
import type { SecurityEvent, DashboardSummary, TrafficPoint, SeverityPoint } from "./types";

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  // Global telemetry states
  const [systemStatus, setSystemStatus] = useState<"healthy" | "degraded" | "disconnected">("disconnected");
  const [activeModel, setActiveModel] = useState<string | null>(null);
  
  // Dashboard indicators
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [traffic, setTraffic] = useState<TrafficPoint[]>([]);
  const [severity, setSeverity] = useState<SeverityPoint[]>([]);
  const [recentEvents, setRecentEvents] = useState<SecurityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load telemetry stats on mount
  const loadDashboardData = async () => {
    try {
      const health = await api.getHealth();
      setSystemStatus(health.status === "healthy" ? "healthy" : "degraded");
      
      if (health.ml_model.is_loaded) {
        setActiveModel(health.ml_model.active_version);
      } else {
        setActiveModel(null);
      }

      // Fetch overview summary KPIs
      const stats = await api.getDashboardSummary();
      setSummary(stats);

      // Fetch recent historical events for feed table
      const historicalEvents = await api.getEvents({ page_size: 20 });
      setRecentEvents(historicalEvents);

      // Fetch analytics trends
      const analytics = await api.getAnalytics();
      setTraffic(analytics.traffic);
      setSeverity(analytics.severity_distribution);
    } catch (err) {
      console.error("Failed to load initial console telemetry:", err);
      setSystemStatus("disconnected");
    }
  };

  useEffect(() => {
    setIsLoading(true);
    loadDashboardData().finally(() => setIsLoading(false));

    // Reload dashboard summary indicators every 10 seconds
    const interval = setInterval(loadDashboardData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Handle incoming live WebSocket telemetry
  const handleWebSocketMessage = React.useCallback((message: { type: string; data: any }) => {
    if (message.type === "NEW_EVENT") {
      const newEvent = message.data as SecurityEvent;
      
      // 1. Prepend to live events table feed
      setRecentEvents((prev) => {
        const updated = [newEvent, ...prev];
        return updated.slice(0, 30); // Cap list size at 30 items
      });

      // 2. Increment summary counters
      setSummary((prev) => {
        if (!prev) return null;
        const total = prev.total_events + 1;
        const suspicious = newEvent.classification !== "Normal" ? prev.suspicious_events + 1 : prev.suspicious_events;
        const activeAlerts = newEvent.severity === "Critical" || newEvent.severity === "High" ? prev.active_alerts_count + 1 : prev.active_alerts_count;
        const critical = newEvent.severity === "Critical" ? prev.critical_alerts + 1 : prev.critical_alerts;
        const avgRisk = (prev.avg_risk_score * prev.total_events + (newEvent.risk_score || 0)) / total;
        
        return {
          ...prev,
          total_events: total,
          suspicious_events: suspicious,
          active_alerts_count: activeAlerts,
          critical_alerts: critical,
          avg_risk_score: avgRisk,
        };
      });

      // 3. Update charts locally for immediate responsiveness
      setTraffic((prev) => {
        if (prev.length === 0) return prev;
        const lastPoint = { ...prev[prev.length - 1] };
        lastPoint.total_count += 1;
        if (newEvent.prediction === -1) {
          lastPoint.anomalous_count += 1;
        }
        return [...prev.slice(0, -1), lastPoint];
      });

      if (newEvent.severity) {
        setSeverity((prev) => {
          return prev.map((item) => {
            if (item.severity === newEvent.severity) {
              return { ...item, count: item.count + 1 };
            }
            return item;
          });
        });
      }
    } else if (message.type === "NEW_ALERT") {
      // Increment alert header badge count
      setSummary((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          active_alerts_count: prev.active_alerts_count + 1,
        };
      });
    } else if (message.type === "ALERT_UPDATED") {
      // Decrement alert header badge count if acknowledged
      const updatedAlert = message.data;
      if (updatedAlert.status === "acknowledged") {
        setSummary((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            active_alerts_count: Math.max(0, prev.active_alerts_count - 1),
          };
        });
      }
    }
  }, []);

  // Initialize socket listener hook
  const { isConnected: wsConnected } = useWebSocket(handleWebSocketMessage);

  // Investigate detail routing action
  const handleInvestigate = (id: number) => {
    setSelectedEventId(id);
    setActiveTab("event-detail");
  };

  const handleBackToLogs = () => {
    setSelectedEventId(null);
    setActiveTab("events");
  };

  // Render view router based on tab selections
  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard
            summary={summary}
            traffic={traffic}
            severity={severity}
            recentEvents={recentEvents}
            onInvestigate={handleInvestigate}
            isLoading={isLoading}
          />
        );
      case "events":
        return <Events onInvestigate={handleInvestigate} />;
      case "event-detail":
        return selectedEventId ? (
          <EventDetail eventId={selectedEventId} onBack={handleBackToLogs} />
        ) : (
          <Events onInvestigate={handleInvestigate} />
        );
      case "alerts":
        return <Alerts onInvestigate={handleInvestigate} />;
      case "analytics":
        return <Analytics />;
      case "model":
        return <ModelManagement />;
      case "simulation":
        return <Simulation wsConnected={wsConnected} />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard summary={summary} traffic={traffic} severity={severity} recentEvents={recentEvents} onInvestigate={handleInvestigate} isLoading={isLoading} />;
    }
  };

  return (
    <Layout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      wsConnected={wsConnected}
      systemStatus={systemStatus}
      activeModel={activeModel}
      activeAlertsCount={summary?.active_alerts_count || 0}
    >
      {renderContent()}
    </Layout>
  );
};
export default App;
