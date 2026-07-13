#!/usr/bin/env bash
set -e

echo "[*] Cleaning legacy artifacts..."
rm -f core/cryptographic_benchmarks.csv

echo "[*] Launching cryptographic verification tests..."
python3 -m pytest core/tests/ -v

echo "[*] Running 1,000 iterations of empirical mathematical execution..."
python3 core/benchmarks.py

echo "[*] Success. Results exported cleanly to core/cryptographic_benchmarks.csv"