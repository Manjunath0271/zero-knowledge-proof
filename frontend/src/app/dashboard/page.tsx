'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Shield,
  KeyRound,
  LogOut,
  RefreshCw,
  Fingerprint,
  User as UserIcon,
  Laptop,
  Clock,
  ShieldAlert,
  Sliders,
  TrendingUp,
  Activity,
  AlertTriangle,
  UserCheck,
  CheckCircle,
  FileText,
  Trash2,
  Lock,
  ChevronRight,
  Download
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { apiFetch } from '@/lib/api';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

type TabType = 'overview' | 'security' | 'analytics' | 'admin';

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // Zustand auth state
  const { user, accessToken, logout } = useAuthStore();
  const [lastRisk, setLastRisk] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
    if (!accessToken) {
      router.push('/auth');
    }
    // Load last login risk
    if (typeof window !== 'undefined') {
      const risk = localStorage.getItem('zkauth_last_risk');
      if (risk) setLastRisk(Number(risk));
    }
  }, [accessToken, router]);

  // Query: User profile
  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => apiFetch('/profile'),
    enabled: !!accessToken,
  });

  // Query: Registered devices
  const { data: devices } = useQuery({
    queryKey: ['devices'],
    queryFn: () => apiFetch('/devices'),
    enabled: !!accessToken,
  });

  // Query: Active sessions
  const { data: sessions } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => apiFetch('/sessions'),
    enabled: !!accessToken,
  });

  // Queries: Admin / Security / Analytics data (conditioned on roles)
  const isElevatedRole = !!(profile && ['SUPER_ADMIN', 'SECURITY_ADMIN', 'AUDITOR'].includes(profile.role));
  const isSuperAdmin = !!(profile && profile.role === 'SUPER_ADMIN');
  const isSecurityAdmin = !!(profile && ['SUPER_ADMIN', 'SECURITY_ADMIN'].includes(profile.role));
  const isAuditor = !!(profile && ['SUPER_ADMIN', 'AUDITOR'].includes(profile.role));

  const { data: analytics } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => apiFetch('/analytics'),
    enabled: !!accessToken && isElevatedRole,
  });

  const { data: securityEvents } = useQuery({
    queryKey: ['security-events'],
    queryFn: () => apiFetch('/security-events'),
    enabled: !!accessToken && isSecurityAdmin,
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => apiFetch('/audit-logs'),
    enabled: !!accessToken && isAuditor,
  });

  const { data: adminUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiFetch('/admin/users'),
    enabled: !!accessToken && isSuperAdmin,
  });

  // Mutation: Logout
  const logoutMutation = useMutation({
    mutationFn: () => apiFetch('/logout', { method: 'POST' }),
    onSuccess: () => {
      logout();
      router.push('/auth');
    },
  });

  // Mutation: Revoke session (Admin)
  const revokeSessionMutation = useMutation({
    mutationFn: (sessionId: string) => apiFetch(`/admin/sessions/${sessionId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });

  // Mutation: Update user role (Admin)
  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      apiFetch(`/admin/users/${userId}/role`, {
        method: 'POST',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  if (!mounted || !profile) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-950">
        <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  // Dashboard calculations based on role and analytics response
  const metrics = analytics?.metrics || {
    successRate: 100,
    totalLogins: 1,
    activeSessions: sessions?.length || 1,
    registeredDevices: devices?.length || 1,
    averageLatencyMs: 8.5,
    threatLevel: 'LOW',
    securityScore: 100,
  };

  const getThreatColor = (level: string) => {
    switch (level) {
      case 'CRITICAL':
        return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'HIGH':
        return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
      case 'MEDIUM':
        return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
      default:
        return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    }
  };

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="flex-1 flex flex-col bg-slate-950 text-slate-100 min-h-screen">
      {/* Dashboard Header */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-900 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Shield className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">ZKAuth Portal</span>
          <span className="text-xs bg-slate-900 border border-slate-800 text-indigo-400 px-2 py-0.5 rounded font-semibold">
            {profile.role}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-semibold text-slate-200">{profile.name}</div>
            <div className="text-xs text-slate-500">{profile.email}</div>
          </div>
          <button
            onClick={() => logoutMutation.mutate()}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white bg-slate-900/60 border border-slate-850 hover:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </header>

      {/* Tabs Navigation */}
      <div className="max-w-7xl mx-auto w-full px-6 py-6 flex-1 flex flex-col gap-6">
        <div className="flex border-b border-slate-900 gap-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Laptop className="h-4.5 w-4.5" /> User Overview
          </button>

          {isSecurityAdmin && (
            <button
              onClick={() => setActiveTab('security')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
                activeTab === 'security'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="h-4.5 w-4.5" /> Security Center
            </button>
          )}

          {isElevatedRole && (
            <button
              onClick={() => setActiveTab('analytics')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
                activeTab === 'analytics'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="h-4.5 w-4.5" /> System Analytics
            </button>
          )}

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab('admin')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 ${
                activeTab === 'admin'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sliders className="h-4.5 w-4.5" /> Admin Panel
            </button>
          )}
        </div>

        {/* Tab Contents */}
        <div className="flex-1">
          {/* TAB 1: USER OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Top Widgets Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="glass-card p-5 rounded-xl flex flex-col gap-1">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Security Score</div>
                  <div className="text-3xl font-extrabold text-emerald-400 font-mono mt-1">
                    {metrics.securityScore}/100
                  </div>
                  <div className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> Key pairing healthy
                  </div>
                </div>

                <div className="glass-card p-5 rounded-xl flex flex-col gap-1">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Device Threat Level</div>
                  <div className="text-3xl font-extrabold font-mono mt-1 text-slate-100 flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded border ${getThreatColor(metrics.threatLevel)}`}>
                      {metrics.threatLevel}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-2">
                    {lastRisk !== null ? `Last auth risk: ${lastRisk}%` : 'No anomalies detected'}
                  </div>
                </div>

                <div className="glass-card p-5 rounded-xl flex flex-col gap-1">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Bonded Devices</div>
                  <div className="text-3xl font-extrabold text-indigo-400 font-mono mt-1">
                    {devices?.length || 0}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">Active hardware key pairs</div>
                </div>

                <div className="glass-card p-5 rounded-xl flex flex-col gap-1">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Sessions</div>
                  <div className="text-3xl font-extrabold text-indigo-400 font-mono mt-1">
                    {sessions?.length || 0}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">Current authenticated scopes</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Device List */}
                <div className="glass-card p-6 rounded-xl space-y-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Laptop className="h-5 w-5 text-indigo-400" /> Registered Devices
                  </h3>
                  <div className="divide-y divide-slate-900 space-y-3">
                    {devices && devices.length > 0 ? (
                      devices.map((device: any) => (
                        <div key={device.id} className="pt-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-slate-900 flex items-center justify-center border border-slate-800">
                              <Laptop className="h-4.5 w-4.5 text-indigo-400" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-slate-200">{device.deviceName}</div>
                              <div className="text-[10px] text-slate-500 font-mono">{device.deviceFingerprint}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-slate-400">Last Active</div>
                            <div className="text-[10px] text-slate-500">
                              {new Date(device.lastLogin).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-slate-500 py-4">No bonded devices.</div>
                    )}
                  </div>
                </div>

                {/* Active Sessions */}
                <div className="glass-card p-6 rounded-xl space-y-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock className="h-5 w-5 text-indigo-400" /> Active Sessions
                  </h3>
                  <div className="divide-y divide-slate-900 space-y-3">
                    {sessions && sessions.length > 0 ? (
                      sessions.map((session: any) => (
                        <div key={session.id} className="pt-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                              <Lock className="h-4.5 w-4.5 text-emerald-400" />
                            </div>
                            <div>
                              <div className="text-sm font-semibold text-slate-200">JWT Authentication Session</div>
                              <div className="text-[10px] text-slate-500 font-mono">Token SHA-256 bonded</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-slate-400">Expires</div>
                            <div className="text-[10px] text-slate-500">
                              {new Date(session.expiresAt).toLocaleTimeString()}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-slate-500 py-4">No active sessions.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SECURITY CENTER */}
          {activeTab === 'security' && isSecurityAdmin && (
            <div className="space-y-6">
              {/* Security Alerts Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-5 rounded-xl border-l-4 border-l-red-500 flex gap-4">
                  <ShieldAlert className="h-10 w-10 text-red-400 shrink-0" />
                  <div>
                    <h4 className="font-bold text-white">Replay Attack Monitoring</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Stateless challenge token hashing active. Double-submission blocks instantly.
                    </p>
                  </div>
                </div>

                <div className="glass-card p-5 rounded-xl border-l-4 border-l-yellow-500 flex gap-4">
                  <AlertTriangle className="h-10 w-10 text-yellow-400 shrink-0" />
                  <div>
                    <h4 className="font-bold text-white">IP Velocity & Subnets</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Evaluates subnets velocity. Multiple geolocation hops flag risk score instantly.
                    </p>
                  </div>
                </div>

                <div className="glass-card p-5 rounded-xl border-l-4 border-l-indigo-500 flex gap-4">
                  <Fingerprint className="h-10 w-10 text-indigo-400 shrink-0" />
                  <div>
                    <h4 className="font-bold text-white">Hardware Key Isolation</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      ECC keys generate locally. Server database stores 0 hashes or passwords.
                    </p>
                  </div>
                </div>
              </div>

              {/* Security Events List */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-red-400" /> Real-time Security Incident Log
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-400">
                        <th className="pb-3 font-semibold">Incident Type</th>
                        <th className="pb-3 font-semibold">Severity</th>
                        <th className="pb-3 font-semibold">Details</th>
                        <th className="pb-3 font-semibold">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {securityEvents && securityEvents.length > 0 ? (
                        securityEvents.map((event: any) => (
                          <tr key={event.id} className="text-slate-300">
                            <td className="py-3 font-bold text-white">{event.eventType}</td>
                            <td className="py-3">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  event.severity === 'CRITICAL' || event.severity === 'HIGH'
                                    ? 'text-red-400 border-red-500/20 bg-red-500/10'
                                    : 'text-yellow-400 border-yellow-500/20 bg-yellow-500/10'
                                }`}
                              >
                                {event.severity}
                              </span>
                            </td>
                            <td className="py-3 text-slate-400 max-w-xs truncate">{event.details}</td>
                            <td className="py-3 text-slate-500 font-mono text-xs">
                              {new Date(event.createdAt).toLocaleTimeString()}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="py-4 text-slate-500 text-center">
                            No security incidents logged. System is operating normally.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SYSTEM ANALYTICS */}
          {activeTab === 'analytics' && isElevatedRole && analytics && (
            <div className="space-y-6">
              {/* Performance Metrics Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-5 rounded-xl text-center">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Verification Latency</div>
                  <div className="text-3xl font-extrabold text-indigo-400 font-mono mt-1">
                    {metrics.averageLatencyMs} ms
                  </div>
                  <div className="text-xs text-slate-500 mt-2">SECP256K1 Point Verify Speed</div>
                </div>

                <div className="glass-card p-5 rounded-xl text-center">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Verification Success Rate</div>
                  <div className="text-3xl font-extrabold text-emerald-400 font-mono mt-1">
                    {metrics.successRate}%
                  </div>
                  <div className="text-xs text-slate-500 mt-2">Valid vs Forged Cryptographic Proofs</div>
                </div>

                <div className="glass-card p-5 rounded-xl text-center">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Total Audited Authentications</div>
                  <div className="text-3xl font-extrabold text-white font-mono mt-1">
                    {metrics.totalLogins}
                  </div>
                  <div className="text-xs text-slate-500 mt-2">Logs aggregate</div>
                </div>
              </div>

              {/* Recharts Graphics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Daily Logins */}
                <div className="lg:col-span-8 glass-card p-6 rounded-xl space-y-4">
                  <h4 className="font-bold text-white flex items-center gap-2">
                    <Activity className="h-5 w-5 text-indigo-400" /> Daily Authentication Volume
                  </h4>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.dailyLogins}>
                        <defs>
                          <linearGradient id="colorLogins" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }} />
                        <Area type="monotone" dataKey="logins" stroke="#6366f1" fillOpacity={1} fill="url(#colorLogins)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Device Distribution */}
                <div className="lg:col-span-4 glass-card p-6 rounded-xl space-y-4">
                  <h4 className="font-bold text-white">Device Architecture Breakdown</h4>
                  <div className="h-[200px] w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.deviceDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {analytics.deviceDistribution.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {analytics.deviceDistribution.map((entry: any, index: number) => (
                      <div key={entry.name} className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-slate-400 truncate max-w-[120px]">{entry.name} ({entry.value}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Latency History */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Clock className="h-5 w-5 text-indigo-400" /> Proof Verification Latency (Time-series)
                </h4>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.verificationLatencyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#0f172a" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                      <YAxis label={{ value: 'ms', angle: -90, position: 'insideLeft', fill: '#64748b' }} stroke="#64748b" fontSize={10} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }} />
                      <Line type="monotone" dataKey="latency" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMIN PANEL */}
          {activeTab === 'admin' && isSuperAdmin && (
            <div className="space-y-6">
              {/* User management list */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-indigo-400" /> User Role & Device Control
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-400">
                        <th className="pb-3 font-semibold">User</th>
                        <th className="pb-3 font-semibold">Role</th>
                        <th className="pb-3 font-semibold">Public Key (Compressed)</th>
                        <th className="pb-3 font-semibold">Devices Bonded</th>
                        <th className="pb-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {adminUsers && adminUsers.length > 0 ? (
                        adminUsers.map((u: any) => (
                          <tr key={u.id} className="text-slate-300">
                            <td className="py-3.5">
                              <div className="font-semibold text-white">{u.name}</div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                            </td>
                            <td className="py-3.5">
                              <select
                                value={u.role}
                                onChange={(e) => updateRoleMutation.mutate({ userId: u.id, role: e.target.value })}
                                className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                              >
                                <option value="USER">USER</option>
                                <option value="AUDITOR">AUDITOR</option>
                                <option value="SECURITY_ADMIN">SECURITY_ADMIN</option>
                                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                              </select>
                            </td>
                            <td className="py-3.5 font-mono text-[10px] text-slate-400">
                              {u.publicKey.substring(0, 24)}...
                            </td>
                            <td className="py-3.5 text-xs text-slate-400">
                              {u.devices.map((d: any) => d.deviceName).join(', ') || 'No devices'}
                            </td>
                            <td className="py-3.5">
                              <button
                                disabled={u.id === profile.id}
                                className="text-red-400 hover:text-red-300 disabled:opacity-30 text-xs font-semibold flex items-center gap-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Deactivate
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-4 text-slate-500 text-center">
                            No users registered.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Audit Logs list (for auditors / super-admins) */}
              <div className="glass-card p-6 rounded-xl space-y-4">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-400" /> System Audit Trail (Last 100 Actions)
                </h3>
                <div className="overflow-x-auto max-h-[400px]">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-400">
                        <th className="pb-3 font-semibold">User Context</th>
                        <th className="pb-3 font-semibold">Action</th>
                        <th className="pb-3 font-semibold">Status</th>
                        <th className="pb-3 font-semibold">IP Address</th>
                        <th className="pb-3 font-semibold">Date/Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {auditLogs && auditLogs.length > 0 ? (
                        auditLogs.map((log: any) => (
                          <tr key={log.id} className="text-slate-300 text-xs">
                            <td className="py-2.5">
                              {log.user ? (
                                <div>
                                  <span className="font-semibold text-white">{log.user.name}</span>
                                  <span className="text-[10px] text-slate-500 ml-1">({log.user.email})</span>
                                </div>
                              ) : (
                                <span className="text-slate-500 font-mono">Unauthenticated</span>
                              )}
                            </td>
                            <td className="py-2.5 font-mono text-[11px] text-slate-200">{log.action}</td>
                            <td className="py-2.5">
                              <span
                                className={`font-semibold ${
                                  log.status === 'SUCCESS' ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                {log.status}
                              </span>
                            </td>
                            <td className="py-2.5 text-slate-400 font-mono">{log.ipAddress}</td>
                            <td className="py-2.5 text-slate-500 font-mono">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-4 text-slate-500 text-center">
                            No logs found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
