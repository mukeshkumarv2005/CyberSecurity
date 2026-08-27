export type EventSeverity = "Low" | "Medium" | "High" | "Critical";

export type EventClassification = 
  | "Normal" 
  | "Suspicious" 
  | "Known Attack Pattern" 
  | "Potential Zero-Day / Unknown Attack";

export type EventStatus = 
  | "new" 
  | "investigating" 
  | "acknowledged" 
  | "resolved" 
  | "false_positive";

export type AlertStatus = "active" | "acknowledged" | "resolved" | "dismissed";

export interface SecurityEvent {
  id: number;
  timestamp: string;
  source_ip: string;
  destination_ip: string;
  source_port: number | null;
  destination_port: number | null;
  protocol: string | null;
  features: Record<string, number> | null;
  anomaly_score: number | null;
  prediction: number | null;
  risk_score: number | null;
  severity: EventSeverity | null;
  classification: EventClassification | null;
  explanation: string | null;
  status: EventStatus;
  created_at: string;
  processed_at: string | null;
}

export interface Alert {
  id: number;
  event_id: number;
  severity: EventSeverity;
  title: string;
  message: string;
  status: AlertStatus;
  acknowledged_at: string | null;
  acknowledged_by: string | null;
  created_at: string;
  updated_at: string;
  event?: SecurityEvent | null;
}

export interface RiskBreakdown {
  ml_anomaly: number;
  behavior: number;
  traffic: number;
  port_protocol: number;
  frequency: number;
  total: number;
}

export interface FeatureDeviation {
  feature: string;
  value: number;
  baseline_mean: number | null;
  baseline_std: number | null;
  deviation_score: number;
  description: string;
}

export interface EventDetailResponse {
  event: SecurityEvent;
  risk_breakdown: RiskBreakdown;
  feature_deviations: FeatureDeviation[];
  is_anomalous: boolean;
  confidence: number;
}

export interface ModelMetrics {
  n_samples: number;
  n_features: number;
  anomaly_rate: number;
  threshold: number;
  precision?: number;
  recall?: number;
  f1_score?: number;
  roc_auc?: number;
  pr_auc?: number;
  true_positive?: number;
  true_negative?: number;
  false_positive?: number;
  false_negative?: number;
}

export interface ModelStatusResponse {
  is_trained: boolean;
  model_name: string;
  version: string | null;
  trained_at: string | null;
  dataset: string | null;
  training_samples: number | null;
  feature_count: number | null;
  model_path: string | null;
  status: string;
  metrics: ModelMetrics | null;
}

export interface ModelListResponse {
  models: ModelStatusResponse[];
  active_version: string | null;
}

export interface DashboardSummary {
  total_events: number;
  suspicious_events: number;
  critical_alerts: number;
  avg_risk_score: number;
  model_status: string;
  active_alerts_count: number;
}

export interface TrafficPoint {
  time: string;
  total_count: number;
  anomalous_count: number;
}

export interface RiskPoint {
  bucket: string;
  count: number;
}

export interface SeverityPoint {
  severity: string;
  count: number;
}

export interface ProtocolPoint {
  protocol: string;
  count: number;
}

export interface ClassificationPoint {
  classification: string;
  count: number;
}

export interface TopIPPoint {
  ip: string;
  count: number;
}

export interface TopPortPoint {
  port: number;
  count: number;
}

export interface AnalyticsResponse {
  traffic: TrafficPoint[];
  risk_distribution: RiskPoint[];
  severity_distribution: SeverityPoint[];
  protocol_distribution: ProtocolPoint[];
  classification_distribution: ClassificationPoint[];
  top_sources: TopIPPoint[];
  top_destinations: TopPortPoint[];
  detection_rate: number;
}

export interface SimulationConfig {
  profile: string;
  interval_ms: number;
  max_events: number;
}

export interface SimulationStatus {
  is_running: boolean;
  active_profile: string | null;
  events_generated: number;
  avg_risk_score: number;
  interval_ms: number;
}

export interface RiskWeights {
  ml_anomaly: number;
  behavior: number;
  traffic: number;
  port_protocol: number;
  frequency: number;
}

export interface RiskThresholds {
  low: number;
  medium: number;
  high: number;
}

export interface SettingsResponse {
  risk_weights: RiskWeights;
  risk_thresholds: RiskThresholds;
  anomaly_threshold: number;
  simulation_enabled: boolean;
  simulation_interval_ms: number;
  alert_auto_create: boolean;
  alert_min_severity: string;
}
