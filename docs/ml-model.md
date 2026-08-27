# Machine Learning Pipeline & Explainable AI

This document details the Machine Learning pipeline, feature engineering steps, risk calculations, and Explainable AI (XAI) implementations.

---

## 1. Primary Model: Isolation Forest

The system implements an unsupervised **Isolation Forest** classifier to detect previously unseen anomalous behavior.
* **Why Isolation Forest?**: Unlike supervised classifiers, Isolation Forest is highly effective at identifying outliers without requiring labels, making it ideal for Zero-Day/Unknown threat detection where signatures are absent.
* **Mechanism**: It isolates anomalies by randomly partitioning features. Since anomalies require fewer splits to be isolated, they appear closer to the root of decision trees.
* **Score normalization**: The raw Isolation Forest decision score ($[-0.5, 0.5]$ where negative is anomalous) is normalized to a $[0, 1]$ indicator range where higher is more anomalous.

---

## 2. Feature Engineering & Preprocessing

The training pipeline implements these data cleaning steps:
1. **Missing values**: Null values and missing columns are filled using the column average or defaulted to `0.0`.
2. **Infinities**: Replaces `inf` and `-inf` with `NaN` before filling with column averages.
3. **Categorical features**: Non-numeric columns (like `protocol` strings `"TCP"`, `"UDP"`, `"ICMP"`) are dynamically encoded into standard numeric codes (6.0, 17.0, 1.0).
4. **Standardization Scaling**: Numerical features are scaled to zero-mean and unit-variance using `StandardScaler`.

---

## 3. Heuristic Risk Scoring Engine

Calculated using a configurable weighted formula:

$$\text{Risk} = (S_{\text{ML}} \times W_{\text{ML}}) + (S_{\text{Beh}} \times W_{\text{Beh}}) + (S_{\text{Trf}} \times W_{\text{Trf}}) + (S_{\text{Prt}} \times W_{\text{Prt}}) + (S_{\text{Frq}} \times W_{\text{Frq}})$$

* **ML Anomaly ($W_{\text{ML}} = 50\%$)**: Normalized Isolation Forest score mapped to $0\text{--}100$.
* **Behavioral ($W_{\text{Beh}} = 20\%$)**: Flags suspicious subnet footprints or protocol mismatches.
* **Traffic ($W_{\text{Trf}} = 15\%$)**: Analyzes flow volume (exfiltration packet size/DDoS packet floods).
* **Port/Protocol ($W_{\text{Prt}} = 10\%$)**: Flags target service ports (e.g. SMB port 445, Telnet port 23).
* **Frequency ($W_{\text{Frq}} = 5\%$)**: Evaluates scan sweep velocities.

The final score ($0\text{--}100$) maps to severity tiers:
* `0 - 24`: Low
* `25 - 49`: Medium
* `50 - 74`: High
* `75 - 100`: Critical

---

## 4. Explainable AI: Feature Deviation System

To keep explanations simple and fast without the performance overhead of SHAP, the system computes the **Z-Score Deviation** for each feature during analysis:

$$Z_f = \frac{x_f - \mu_f}{\sigma_f}$$

Where:
* $x_f$ is the feature value of the analyzed packet.
* $\mu_f$ is the baseline mean of that feature calculated from normal training traffic.
* $\sigma_f$ is the standard deviation of that feature.

If $|Z_f| > 2.0$, the feature is flagged as a statistical outlier. The Explanation Service translates the highest deviating features into natural language insights (e.g., "Flow packets/s is higher than baseline (15000 vs normal avg 10.5)").
