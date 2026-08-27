"""Unit tests for the Machine Learning service."""
import os
import pandas as pd
from app.services.ml_service import MLService, FEATURE_COLUMNS


def test_encode_protocol():
    """Verify numeric protocol mapping."""
    service = MLService()
    assert service._encode_protocol("tcp") == 6.0
    assert service._encode_protocol("UDP") == 17.0
    assert service._encode_protocol("ICMP") == 1.0
    assert service._encode_protocol("unknown") == 0.0


def test_clean_and_prepare_df():
    """Verify dynamic dataset cleaning works with missing columns and NaNs."""
    service = MLService()
    
    # Missing columns, infs, and nan values
    df_raw = pd.DataFrame([
        {"flow_duration": 100.0, "protocol": "tcp", "total_forward_packets": float("inf")},
        {"flow_duration": 200.0, "protocol": "udp", "flow_bytes_s": float("nan")},
    ])
    
    df_clean, labels = service.clean_and_prepare_df(df_raw, FEATURE_COLUMNS)
    
    # Missing columns should default to 0.0
    assert "connection_frequency" in df_clean.columns
    assert df_clean["connection_frequency"].iloc[0] == 0.0
    
    # Infs and NaNs should be filled
    assert not df_clean.isna().any().any()
    assert df_clean["protocol"].iloc[0] == 6.0
    assert df_clean["protocol"].iloc[1] == 17.0
