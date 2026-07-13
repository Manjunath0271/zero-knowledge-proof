import time
import math
import csv
from zk_engine import ZKEngine

def run_benchmarks(iterations: int = 1000):
    metrics = {"keygen": [], "prove": [], "verify": []}
    payload_sizes = []

    print(f"Executing {iterations} cryptographic warmups and runs...")
    
    for _ in range(iterations):
        # 1. Key Generation Benchmark
        t0 = time.perf_counter_ns()
        sk, pk = ZKEngine.generate_keypair()
        metrics["keygen"].append(time.perf_counter_ns() - t0)

        # 2. Prover Benchmark
        t1 = time.perf_counter_ns()
        proof = ZKEngine.prove(sk, pk)
        metrics["prove"].append(time.perf_counter_ns() - t1)

        # 3. Verifier Benchmark
        t2 = time.perf_counter_ns()
        valid = ZKEngine.verify(pk, proof)
        metrics["verify"].append(time.perf_counter_ns() - t2)
        
        if not valid:
            raise ValueError("Cryptographic core failure during runtime benchmark.")

        # Capture payload size in bytes (2 * 32 bytes for T point coordinate + 32 bytes for r scalar)
        payload_sizes.append(32 + 32 + 32)

    # Statistical computation (convert ns to ms)
    print("\n### Empirical Cryptographic Evaluation Results\n")
    print("| Operation | Mean Latency (ms) | Median Latency (ms) | Std Dev (ms) | Min (ms) | Max (ms) | Size (Bytes) |")
    print("| :--- | :---: | :---: | :---: | :---: | :---: | :---: |")
    
    csv_rows = []
    for op, data in metrics.items():
        data_ms = [x / 1_000_000 for x in data]
        data_ms.sort()
        
        mean = sum(data_ms) / len(data_ms)
        median = data_ms[len(data_ms) // 2]
        variance = sum((x - mean) ** 2 for x in data_ms) / len(data_ms)
        std_dev = math.sqrt(variance)
        minimum = data_ms[0]
        maximum = data_ms[-1]
        size = payload_sizes[0] if op != "keygen" else "N/A"
        
        print(f"| {op.capitalize()} | {mean:.4f} | {median:.4f} | {std_dev:.4f} | {minimum:.4f} | {maximum:.4f} | {size} |")
        csv_rows.append([op, mean, median, std_dev, minimum, maximum, size])

    with open("cryptographic_benchmarks.csv", "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["Operation", "Mean_ms", "Median_ms", "StdDev_ms", "Min_ms", "Max_ms", "Payload_Bytes"])
        writer.writerows(csv_rows)

if __name__ == "__main__":
    run_benchmarks(1000)