'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Shield,
  KeyRound,
  Mail,
  User as UserIcon,
  Download,
  Upload,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Fingerprint
} from 'lucide-react';
import { generateKeyPair, generateProof } from '@/lib/crypto';
import { useAuthStore } from '@/lib/store';
import { apiFetch } from '@/lib/api';

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Zustand store
  const { setAuth, setLocalKeys, privateKey: savedPrivateKey, publicKey: savedPublicKey } = useAuthStore();

  // URL query mode (default: login)
  const modeParam = searchParams.get('mode');
  const [isRegister, setIsRegister] = useState(modeParam === 'register');

  // Input states
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  // Status states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Registration backup state
  const [registeredKeypair, setRegisteredKeypair] = useState<{
    email: string;
    name: string;
    privateKey: string;
    publicKey: string;
  } | null>(null);

  useEffect(() => {
    setIsRegister(modeParam === 'register');
    setError(null);
    setSuccess(null);
  }, [modeParam]);

  // Generate simple device fingerprint
  const getDeviceFingerprint = () => {
    if (typeof window === 'undefined') return 'unknown';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'canvas-blocked';
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('ZKAuth_Fingerprint_Salt', 2, 2);
    const textData = canvas.toDataURL();
    // Return hash of canvas data URL
    let hash = 0;
    for (let i = 0; i < textData.length; i++) {
      hash = (hash << 5) - hash + textData.charCodeAt(i);
      hash |= 0;
    }
    return 'DFP-' + Math.abs(hash).toString(16);
  };

  const getDeviceName = () => {
    if (typeof window === 'undefined') return 'Unknown Browser';
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return 'Chrome Browser';
    if (ua.includes('Safari')) return 'Safari Browser';
    if (ua.includes('Firefox')) return 'Firefox Browser';
    return 'Standard Browser';
  };

  // Handle Registration
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // 1. Generate ECC keys locally
      const { privateKey, publicKey } = generateKeyPair();

      // 2. Submit public details to server
      await apiFetch('/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, publicKey }),
      });

      // 3. Save locally
      setLocalKeys(privateKey, publicKey);

      // Keep keys in state to prompt download
      setRegisteredKeypair({ email, name, privateKey, publicKey });
      setSuccess('Account created successfully! Please download your Recovery Key below to continue.');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Handle key download during registration
  const downloadBackupKey = () => {
    if (!registeredKeypair) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(registeredKeypair, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `zkauth_key_${registeredKeypair.email}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    // Redirect to login or auto-login
    setIsRegister(false);
    setRegisteredKeypair(null);
    setSuccess('Backup key downloaded. You can now login using your security proof.');
  };

  // Handle File Upload for device recovery
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const keyData = JSON.parse(event.target?.result as string);
        if (keyData.privateKey && keyData.publicKey && keyData.email) {
          setLocalKeys(keyData.privateKey, keyData.publicKey);
          setEmail(keyData.email);
          setSuccess('Recovery key imported successfully! Proceeding to authenticate.');
        } else {
          setError('Invalid key file format.');
        }
      } catch (err) {
        setError('Error reading JSON key file.');
      }
    };
    reader.readAsText(file);
  };

  // Handle Login Authentication via Schnorr NIZKP
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    // Verify key exists
    if (!savedPrivateKey || !savedPublicKey) {
      setError('Cryptographic key missing. Upload your downloaded Recovery Key to log in.');
      setLoading(false);
      return;
    }

    try {
      // 1. Generate Schnorr proof
      const proof = await generateProof(email, savedPrivateKey, savedPublicKey);

      const fingerprint = getDeviceFingerprint();
      const deviceName = getDeviceName();

      // 2. Transmit proof
      const response = await apiFetch('/authenticate', {
        method: 'POST',
        body: JSON.stringify({
          email,
          challenge: proof.challenge,
          response: proof.response,
          timestamp: proof.timestamp,
          deviceName,
          deviceFingerprint: fingerprint,
        }),
      });

      // 3. Save auth details in store
      setAuth(response.user, response.accessToken, response.refreshToken);
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('zkauth_last_risk', String(response.riskScore));
      }

      setSuccess('Proof verified! Identity Authenticated.');
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Cryptographic proof is invalid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full space-y-8 glass-card p-8 rounded-2xl relative z-10">
      {/* Brand Logo */}
      <div className="flex flex-col items-center">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-10 w-10 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
            <Shield className="h-5.5 w-5.5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            ZKAuth
          </span>
        </Link>
        <h2 className="mt-6 text-center text-xl font-bold text-white">
          {isRegister ? 'Create Secure Account' : 'Zero Knowledge Login'}
        </h2>
        <p className="mt-2 text-center text-xs text-slate-400">
          {isRegister
            ? 'Passwordless registration generates keys inside your browser'
            : 'Verifies proof of key ownership without transmitting secrets'}
        </p>
      </div>

      {/* Global Feedback Messages */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm flex gap-2 items-start">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-sm flex gap-2 items-start">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Forms Flow */}
      {registeredKeypair ? (
        <div className="space-y-6 text-center">
          <div className="p-4 bg-indigo-950/40 rounded-lg border border-indigo-500/20 font-mono text-xs text-left text-slate-300">
            <div className="text-indigo-400 font-semibold mb-1">// Generated SECP256K1 Key Details</div>
            <div>Public Key (Y): {registeredKeypair.publicKey.substring(0, 16)}...</div>
            <div>Private Key (x): ********************************</div>
          </div>
          <button
            onClick={downloadBackupKey}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg transition-all"
          >
            <Download className="h-5 w-5" /> Download Recovery Key File
          </button>
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong>CRITICAL WARNING:</strong> We do not store your private keys. If you lose this backup file, you will never be able to access your account again.
          </p>
        </div>
      ) : isRegister ? (
        <form className="space-y-5" onSubmit={handleRegister}>
          <div className="space-y-1">
            <label htmlFor="name" className="text-xs text-slate-400 font-medium">Full Name</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="name"
                type="text"
                required
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="email" className="text-xs text-slate-400 font-medium">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> Generating Keys...
              </>
            ) : (
              <>
                Generate Keys & Register <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center text-sm text-slate-400">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => setIsRegister(false)}
              className="text-indigo-400 hover:underline"
            >
              Sign In
            </button>
          </div>
        </form>
      ) : (
        <form className="space-y-5" onSubmit={handleLogin}>
          <div className="space-y-1">
            <label htmlFor="email" className="text-xs text-slate-400 font-medium">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {(!savedPrivateKey || !savedPublicKey) ? (
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex flex-col items-center justify-center gap-3 text-center">
              <div className="h-9 w-9 rounded-full bg-indigo-500/10 flex items-center justify-center">
                <Fingerprint className="h-5 w-5 text-indigo-400" />
              </div>
              <div className="text-xs text-slate-400">
                No local cryptographic key found for this browser.
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 py-1.5 px-3 rounded-lg border border-slate-700/50 transition-colors">
                <Upload className="h-3.5 w-3.5" /> Upload Recovery Key File
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="p-3 bg-indigo-950/20 border border-indigo-500/10 rounded-xl flex items-center gap-3">
              <div className="h-7 w-7 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                <KeyRound className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-200">Device Securely Bonded</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Public Key: {savedPublicKey.substring(0, 16)}...
                </div>
              </div>
              <label className="ml-auto cursor-pointer text-[10px] text-indigo-400 hover:underline">
                Change Key
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (!savedPrivateKey || !savedPublicKey)}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> Verifying ZKP...
              </>
            ) : (
              <>
                Generate ZK Proof & Login <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center text-sm text-slate-400">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => setIsRegister(true)}
              className="text-indigo-400 hover:underline"
            >
              Register
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-slate-950">
      {/* Background Orbs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />
      <Suspense fallback={
        <div className="max-w-md w-full glass-card p-8 rounded-2xl flex flex-col items-center justify-center min-h-[300px]">
          <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
          <span className="text-xs text-slate-400 mt-3 font-mono">Loading Cryptographic Sandbox...</span>
        </div>
      }>
        <AuthContent />
      </Suspense>
    </div>
  );
}
