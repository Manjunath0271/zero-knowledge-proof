import * as promClient from 'prom-client';

// Collect default system metrics
promClient.collectDefaultMetrics({ prefix: 'zkauth_' });

export const authLatencyHistogram = new promClient.Histogram({
  name: 'zkauth_auth_latency_seconds',
  help: 'Latency of authentication flow in seconds',
  labelNames: ['status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

export const verificationLatencyHistogram = new promClient.Histogram({
  name: 'zkauth_verification_latency_seconds',
  help: 'Latency of Schnorr proof verification in seconds',
  labelNames: ['status'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5],
});

export const securityEventsCounter = new promClient.Counter({
  name: 'zkauth_security_events_total',
  help: 'Total count of security events detected',
  labelNames: ['event_type', 'severity'],
});

export const activeUsersGauge = new promClient.Gauge({
  name: 'zkauth_active_users',
  help: 'Current count of active authenticated users in the system',
});
