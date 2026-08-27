import axios from "axios";
import type {
  DashboardSummary,
  AnalyticsResponse,
  SecurityEvent,
  EventDetailResponse,
  Alert,
  ModelStatusResponse,
  ModelListResponse,
  SimulationStatus,
  SettingsResponse,
} from "../types";

// Base API URL pointing to the FastAPI backend port
const API_BASE_URL = "http://localhost:8000/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const api = {
  // Health
  getHealth: async () => {
    const res = await apiClient.get("/health");
    return res.data;
  },

  // Dashboard Summary
  getDashboardSummary: async (): Promise<DashboardSummary> => {
    const res = await apiClient.get("/dashboard/summary");
    return res.data;
  },

  // Events
  getEvents: async (filters: Record<string, any> = {}): Promise<SecurityEvent[]> => {
    const res = await apiClient.get("/events", { params: filters });
    return res.data;
  },

  getEventDetail: async (id: number): Promise<EventDetailResponse> => {
    const res = await apiClient.get(`/events/${id}`);
    return res.data;
  },

  analyzeEvent: async (eventData: any): Promise<EventDetailResponse> => {
    const res = await apiClient.post("/events/analyze", { event: eventData, explain: true });
    return res.data;
  },

  // Alerts
  getAlerts: async (filters: Record<string, any> = {}): Promise<Alert[]> => {
    const res = await apiClient.get("/alerts", { params: filters });
    return res.data;
  },

  acknowledgeAlert: async (id: number, userName: string): Promise<Alert> => {
    const res = await apiClient.patch(`/alerts/${id}/acknowledge`, { acknowledged_by: userName });
    return res.data;
  },

  getAlertSummary: async () => {
    const res = await apiClient.get("/alerts/summary");
    return res.data;
  },

  // Analytics
  getAnalytics: async (): Promise<AnalyticsResponse> => {
    const res = await apiClient.get("/analytics/summary");
    return res.data;
  },

  // Machine Learning Model
  getModelStatus: async (): Promise<ModelStatusResponse> => {
    const res = await apiClient.get("/ml/status");
    return res.data;
  },

  getModelList: async (): Promise<ModelListResponse> => {
    const res = await apiClient.get("/ml/list");
    return res.data;
  },

  trainModel: async (params: {
    contamination: number;
    n_estimators: number;
    max_samples: string;
    dataset_path?: string;
  }) => {
    const res = await apiClient.post("/ml/train", params);
    return res.data;
  },

  getModelMetrics: async () => {
    const res = await apiClient.get("/ml/metrics");
    return res.data;
  },

  // Simulation Controls
  getSimulationStatus: async (): Promise<SimulationStatus> => {
    const res = await apiClient.get("/simulation/status");
    return res.data;
  },

  startSimulation: async (profile: string, intervalMs: number = 1000) => {
    const res = await apiClient.post("/simulation/start", {
      profile,
      interval_ms: intervalMs,
      max_events: 1000,
    });
    return res.data;
  },

  stopSimulation: async () => {
    const res = await apiClient.post("/simulation/stop");
    return res.data;
  },

  // Settings
  getSettings: async (): Promise<SettingsResponse> => {
    const res = await apiClient.get("/settings");
    return res.data;
  },

  updateSettings: async (settings: Partial<SettingsResponse>): Promise<SettingsResponse> => {
    const res = await apiClient.patch("/settings", settings);
    return res.data;
  },
};
export default api;
