"""Script to generate a synthetic cybersecurity dataset of normal and anomalous network flows for training and validation."""
import os
import random
import pandas as pd


def generate_dataset(output_path: str, num_samples: int = 5000):
    """Generate synthetic network flow dataset and write it to CSV."""
    data = []
    
    # 90% normal traffic, 10% anomalous traffic
    num_normal = int(num_samples * 0.9)
    num_anom = num_samples - num_normal
    
    # 1. Normal traffic generation
    for _ in range(num_normal):
        # Protocols: TCP=6 (70%), UDP=17 (25%), ICMP=1 (5%)
        proto_choice = random.choice([6.0, 6.0, 6.0, 17.0, 1.0])
        
        # Standard destination ports
        if proto_choice == 1.0:
            dest_port = 0
        else:
            dest_port = random.choice([80, 443, 53, 22, 123])
            
        flow_duration = random.randint(100, 3000)
        fwd_pkts = random.randint(1, 10)
        bwd_pkts = random.randint(1, 10)
        fwd_len = random.randint(40, 500)
        bwd_len = random.randint(40, 500)
        
        pkts_mean = (fwd_len + bwd_len) / 2.0
        pkts_std = random.uniform(5.0, 50.0)
        
        total_pkts = fwd_pkts + bwd_pkts
        total_bytes = (fwd_len * fwd_pkts) + (bwd_len * bwd_pkts)
        
        flow_bytes_s = (total_bytes / (flow_duration / 1000.0)) if flow_duration > 0 else 0.0
        flow_pkts_s = (total_pkts / (flow_duration / 1000.0)) if flow_duration > 0 else 0.0
        
        data.append({
            "flow_duration": float(flow_duration),
            "total_forward_packets": float(fwd_pkts),
            "total_backward_packets": float(bwd_pkts),
            "forward_packet_length": float(fwd_len),
            "backward_packet_length": float(bwd_len),
            "packet_length_mean": float(pkts_mean),
            "packet_length_std": float(pkts_std),
            "flow_bytes_s": float(flow_bytes_s),
            "flow_packets_s": float(flow_pkts_s),
            "destination_port": float(dest_port),
            "source_port": float(random.randint(49152, 65535)),
            "protocol": float(proto_choice),
            "idle_time": float(random.randint(0, 500)),
            "active_time": float(flow_duration),
            "connection_frequency": float(random.randint(1, 4)),
            "label": 0,  # Normal
        })

    # 2. Anomalous traffic generation
    for _ in range(num_anom):
        # Scan, DOS, or Exfiltration behaviors
        anomaly_type = random.choice(["scan", "dos", "exfil"])
        
        if anomaly_type == "scan":
            # Fast scan targeting unusual ports
            dest_port = random.randint(1025, 45000)
            flow_duration = random.randint(5, 50)  # Very fast
            fwd_pkts = 1
            bwd_pkts = 0
            fwd_len = 40
            bwd_len = 0
            flow_bytes_s = 8000.0
            flow_pkts_s = 200.0
            conn_freq = random.randint(50, 100)  # High frequency
            proto = 6.0  # TCP SYN scan
            
        elif anomaly_type == "dos":
            # Flooding traffic
            dest_port = random.choice([80, 443])
            flow_duration = random.randint(5000, 15000)
            fwd_pkts = random.randint(1000, 5000)  # Massive
            bwd_pkts = 0
            fwd_len = random.randint(1000, 1500)
            bwd_len = 0
            flow_bytes_s = 5000000.0  # ~5MB/s
            flow_pkts_s = 10000.0
            conn_freq = random.randint(90, 150)
            proto = 17.0  # UDP flood
            
        else:  # exfil
            # Slow data theft targeting random high port
            dest_port = random.choice([1433, 3306, 8080])
            flow_duration = random.randint(20000, 80000)  # Long duration
            fwd_pkts = random.randint(500, 1500)
            bwd_pkts = random.randint(500, 1500)
            fwd_len = random.randint(1400, 1500)  # Large packet size
            bwd_len = random.randint(40, 100)
            flow_bytes_s = 2000000.0
            flow_pkts_s = 500.0
            conn_freq = random.randint(10, 20)
            proto = 6.0
            
        pkts_mean = (fwd_len + bwd_len) / 2.0
        pkts_std = random.uniform(100.0, 500.0)
        
        data.append({
            "flow_duration": float(flow_duration),
            "total_forward_packets": float(fwd_pkts),
            "total_backward_packets": float(bwd_pkts),
            "forward_packet_length": float(fwd_len),
            "backward_packet_length": float(bwd_len),
            "packet_length_mean": float(pkts_mean),
            "packet_length_std": float(pkts_std),
            "flow_bytes_s": float(flow_bytes_s),
            "flow_packets_s": float(flow_pkts_s),
            "destination_port": float(dest_port),
            "source_port": float(random.randint(49152, 65535)),
            "protocol": float(proto),
            "idle_time": float(random.randint(5000, 20000)),
            "active_time": float(flow_duration * 0.8),
            "connection_frequency": float(conn_freq),
            "label": 1,  # Anomaly
        })

    # Shuffle dataset
    random.shuffle(data)
    
    # Save to DataFrame and write CSV
    df = pd.DataFrame(data)
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"Generated {num_samples} samples successfully at: {output_path}")


if __name__ == "__main__":
    generate_dataset("./data/sample/sample_dataset.csv", num_samples=3000)
