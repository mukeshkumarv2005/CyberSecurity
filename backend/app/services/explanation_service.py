"""Explanation Service to generate human-readable security alert insights and z-score feature deviation breakdowns."""
from typing import Any, Dict, List
from app.models.security_event import EventSeverity, EventClassification


class ExplanationService:
    """Generates human-readable security explanations for analyzed network events."""

    def generate_explanation(
        self,
        event_data: Dict[str, Any],
        ml_prediction: int,
        ml_anomaly_score: float,
        risk_score: float,
        severity: EventSeverity,
        classification: EventClassification,
        deviations: List[Dict[str, Any]],
        risk_breakdown: Dict[str, float],
    ) -> str:
        """Analyze deviations and heuristics to create a descriptive bullet-point text explanation."""
        explanations = []

        # 1. Classification & ML Anomaly Statement
        if classification == EventClassification.POTENTIAL_UNKNOWN_ATTACK:
            explanations.append(
                f"• FLAG: Detected a Potential Zero-Day / Unknown Attack due to highly anomalous system behavior "
                f"(ML Anomaly Index: {ml_anomaly_score * 100:.1f}/100) that does not match standard signature footprints."
            )
        elif classification == EventClassification.KNOWN_ATTACK_PATTERN:
            explanations.append(
                f"• FLAG: Match identified for a Known Attack Pattern target service (Risk Assessment: {risk_score:.1f}/100)."
            )
        elif classification == EventClassification.SUSPICIOUS:
            explanations.append(
                f"• FLAG: Logged as Suspicious Activity. Network parameters are outside ordinary operational bounds."
            )

        # 2. Heuristic checks based on inputs
        protocol = str(event_data.get("protocol", "")).upper()
        dest_port = event_data.get("destination_port")
        src_ip = event_data.get("source_ip", "")

        # Target IP check
        suspicious_prefixes = ["192.0.2.", "198.51.100.", "203.0.113."]
        if any(src_ip.startswith(prefix) for prefix in suspicious_prefixes):
            explanations.append(
                f"• Origin Network: Source IP address '{src_ip}' originates from a simulated/test subnet reserved for experimental security evaluation."
            )

        # Port checks
        if dest_port == 445:
            explanations.append("• Port Alert: Event targets Active Directory SMB (Port 445), a high-value vector for worm propagation and ransomware lateral movement.")
        elif dest_port == 23:
            explanations.append("• Port Alert: Event targets unencrypted Telnet (Port 23), heavily scanned by botnets and legacy exploit utilities.")
        elif dest_port == 3389:
            explanations.append("• Port Alert: Remote Desktop Protocol (RDP Port 3389) target connection. Frequently targeted by credential guessing and remote code execution exploits.")

        # Protocol check
        if protocol == "ICMP":
            explanations.append("• Protocol Alert: Heavy ICMP echo usage detected. Typically indicates host sweep mapping or ping scanning behavior.")
        elif protocol == "UDP" and dest_port in [80, 443]:
            explanations.append("• Heuristic Alert: UDP protocol traffic targeting standard HTTP/HTTPS web ports, indicating possible spoofing or UDP flood DOS attempts.")

        # 3. Feature Deviation Statements (Z-Score outliers)
        # We only output the top 3 most significant deviations to avoid cluttering the dashboard.
        outliers = [d for d in deviations if d["deviation_score"] > 2.0]
        if outliers:
            explanations.append("\nAbnormal Baseline Deviations:")
            # Sort by deviation score desc
            outliers.sort(key=lambda x: x["deviation_score"], reverse=True)
            for out in outliers[:3]:
                feat_name = out["feature"].replace("_", " ").title()
                val = out["value"]
                mean = out["baseline_mean"]
                z_val = out["deviation_score"]
                direction = "higher" if val > mean else "lower"
                explanations.append(
                    f"• {feat_name} is {direction} than baseline ({val:.1f} vs normal avg {mean:.1f}, deviation: {z_val:.1f}σ)."
                )

        # In case the event is completely normal
        if not explanations:
            return "Event aligns with standard operational traffic baselines. No anomalies detected."

        return "\n".join(explanations)
