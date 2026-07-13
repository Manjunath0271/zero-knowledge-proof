import { generateKeyPair, verifyProof, mod } from '../backend/src/common/crypto';
import * as secp from '@noble/secp256k1';
import { createHash } from 'crypto';
import { performance } from 'perf_hooks';
import * as fs from 'fs';
import * as path from 'path';

// Parse command line arguments
const args = process.argv.slice(2);
let iterations = 1000;
const iterIndex = args.indexOf('--iterations');
if (iterIndex !== -1 && args[iterIndex + 1]) {
  iterations = parseInt(args[iterIndex + 1], 10);
} else {
  const nIndex = args.indexOf('-n');
  if (nIndex !== -1 && args[nIndex + 1]) {
    iterations = parseInt(args[nIndex + 1], 10);
  }
}

console.log(`Starting Cryptographic Benchmark Suite (${iterations} iterations)...`);

// Helper to compute standard deviation
function getStdDev(values: number[], mean: number): number {
  if (values.length <= 1) return 0;
  const sumOfSquares = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0);
  return Math.sqrt(sumOfSquares / (values.length - 1));
}

// Helper to compute median
function getMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

interface MetricResult {
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
}

function analyze(values: number[]): MetricResult {
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / values.length;
  const median = getMedian(values);
  const stdDev = getStdDev(values, mean);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { mean, median, stdDev, min, max };
}

// Data structures to hold benchmark metrics
const keyGenTimes: number[] = [];
const proofGenTimes: number[] = [];
const proofVerTimes: number[] = [];
let payloadSizeBytes = 0;

const email = 'benchmark-user@example.com';

for (let i = 0; i < iterations; i++) {
  // 1. Key Pair Generation
  const tKeyGenStart = performance.now();
  const { privateKey, publicKey } = generateKeyPair();
  const tKeyGenEnd = performance.now();
  keyGenTimes.push(tKeyGenEnd - tKeyGenStart);

  // 2. Proof Generation (Simulated Client Flow)
  const tProofGenStart = performance.now();
  const timestamp = Date.now();
  // Generate random ephemeral secret (nonce) v
  const vBytes = secp.utils.randomSecretKey();
  const v = BigInt(`0x${secp.etc.bytesToHex(vBytes)}`);
  const T = secp.Point.BASE.multiply(v);
  const tHex = T.toHex(true);

  // Compute challenge c = H(ID || Y || T || Timestamp) mod n
  const message = `${email}:${publicKey}:${tHex}:${timestamp}`;
  const hashHex = createHash('sha256').update(message).digest('hex');
  const c = mod(BigInt(`0x${hashHex}`));

  // Compute response r = v - c * x mod n
  const x = BigInt(`0x${privateKey}`);
  const r = mod(v - c * x);

  const challengeHex = c.toString(16);
  const responseHex = r.toString(16);
  const tProofGenEnd = performance.now();
  proofGenTimes.push(tProofGenEnd - tProofGenStart);

  // Measure Payload Size once (representative structure)
  if (i === 0) {
    const payload = JSON.stringify({
      email,
      publicKey,
      challenge: challengeHex,
      response: responseHex,
      timestamp,
    });
    payloadSizeBytes = Buffer.byteLength(payload, 'utf8');
  }

  // 3. Proof Verification (Server flow)
  const tProofVerStart = performance.now();
  const isValid = verifyProof(
    email,
    publicKey,
    challengeHex,
    responseHex,
    timestamp
  );
  const tProofVerEnd = performance.now();
  
  if (!isValid) {
    console.error(`Verification failed at iteration ${i}!`);
  }
  
  proofVerTimes.push(tProofVerEnd - tProofVerStart);
}

// Analyze metrics
const keyGenStats = analyze(keyGenTimes);
const proofGenStats = analyze(proofGenTimes);
const proofVerStats = analyze(proofVerTimes);

// 1. Output Markdown Table to Console
const markdownTable = `
| Cryptographic Operation | Mean Latency (ms) | Median Latency (ms) | Std Dev (ms) | Min Latency (ms) | Max Latency (ms) | Payload Size (Bytes) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Key Pair Generation** | ${keyGenStats.mean.toFixed(4)} | ${keyGenStats.median.toFixed(4)} | ${keyGenStats.stdDev.toFixed(4)} | ${keyGenStats.min.toFixed(4)} | ${keyGenStats.max.toFixed(4)} | N/A |
| **Proof Generation** | ${proofGenStats.mean.toFixed(4)} | ${proofGenStats.median.toFixed(4)} | ${proofGenStats.stdDev.toFixed(4)} | ${proofGenStats.min.toFixed(4)} | ${proofGenStats.max.toFixed(4)} | ${payloadSizeBytes} |
| **Proof Verification** | ${proofVerStats.mean.toFixed(4)} | ${proofVerStats.median.toFixed(4)} | ${proofVerStats.stdDev.toFixed(4)} | ${proofVerStats.min.toFixed(4)} | ${proofVerStats.max.toFixed(4)} | ${payloadSizeBytes} |
`;

console.log('\n### Empirical Benchmarking Results');
console.log(markdownTable);

// 2. Output CSV File for reproducible scripting exports
const csvHeader = 'Operation,Mean_ms,Median_ms,StdDev_ms,Min_ms,Max_ms,PayloadSize_bytes\n';
const csvContent = [
  `KeyPairGen,${keyGenStats.mean.toFixed(4)},${keyGenStats.median.toFixed(4)},${keyGenStats.stdDev.toFixed(4)},${keyGenStats.min.toFixed(4)},${keyGenStats.max.toFixed(4)},0`,
  `ProofGen,${proofGenStats.mean.toFixed(4)},${proofGenStats.median.toFixed(4)},${proofGenStats.stdDev.toFixed(4)},${proofGenStats.min.toFixed(4)},${proofGenStats.max.toFixed(4)},${payloadSizeBytes}`,
  `ProofVer,${proofVerStats.mean.toFixed(4)},${proofVerStats.median.toFixed(4)},${proofVerStats.stdDev.toFixed(4)},${proofVerStats.min.toFixed(4)},${proofVerStats.max.toFixed(4)},${payloadSizeBytes}`
].join('\n');

const csvPath = path.join(process.cwd(), 'results.csv');
fs.writeFileSync(csvPath, csvHeader + csvContent + '\n', 'utf8');
console.log(`Results successfully exported to: ${csvPath}\n`);
