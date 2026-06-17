'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  KeyRound,
  Zap,
  Database,
  Lock,
  ArrowRight,
  Fingerprint,
  Cpu,
  RefreshCw,
  Activity,
  Globe,
  Check,
  ChevronDown
} from 'lucide-react';
import EccVisualizer from '@/components/EccVisualizer';

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header / Navbar */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
              ZKAuth
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-slate-400 hover:text-white transition-colors">Features</a>
            <a href="#security" className="text-sm text-slate-400 hover:text-white transition-colors">Security</a>
            <a href="#performance" className="text-sm text-slate-400 hover:text-white transition-colors">Performance</a>
            <a href="#pricing" className="text-sm text-slate-400 hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="text-sm text-slate-400 hover:text-white transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/auth" className="text-sm text-slate-300 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link
              href="/auth?mode=register"
              className="text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg shadow-lg shadow-indigo-600/20 transition-all hover:shadow-indigo-600/30 hover:-translate-y-0.5"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-24 pb-20 md:pt-32 md:pb-28">
          {/* Background Gradient Orbs */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute top-1/3 left-1/4 w-[300px] h-[300px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Text Area */}
              <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold text-indigo-300">
                  <Fingerprint className="h-3.5 w-3.5" />
                  Passwordless Cryptographic Identity
                </div>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-tight">
                  Zero Knowledge <br />
                  <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-indigo-200 bg-clip-text text-transparent">
                    Authentication
                  </span>
                </h1>
                <p className="text-lg text-slate-300 max-w-xl mx-auto lg:mx-0">
                  Authenticate users securely without ever transmitting or storing passwords. Build on secp256k1 Elliptic Curves and Schnorr Non-Interactive Proofs.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <Link
                    href="/auth?mode=register"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30 transition-all hover:shadow-indigo-600/40 hover:-translate-y-0.5"
                  >
                    Deploy ZKAuth Free <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#features"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 border border-slate-800 hover:bg-slate-800/80 text-slate-300 hover:text-white px-6 py-3 rounded-xl transition-all"
                  >
                    Read Whitepaper
                  </a>
                </div>
              </div>

              {/* Graphic Visualizer */}
              <div className="lg:col-span-5 w-full">
                <EccVisualizer />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 border-t border-slate-900 bg-slate-950/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Next-Generation Cryptographic Core
              </h2>
              <p className="text-slate-400">
                ZKAuth leverages non-interactive zero-knowledge proofs (NIZKP) and Fiat-Shamir heuristics to verify identity securely.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-16">
              {[
                {
                  icon: KeyRound,
                  title: 'Passwordless Access',
                  desc: 'Eliminate database password storage completely. Users authenticate with their device-specific private keys.',
                },
                {
                  icon: Shield,
                  title: 'Zero Knowledge Proofs',
                  desc: 'Verify proof of ownership of the private key without the server ever obtaining or learning the key.',
                },
                {
                  icon: Fingerprint,
                  title: 'Secure Device Bonding',
                  desc: 'Keypairs are generated inside browser environments and bonded locally to authenticated browser storage.',
                },
                {
                  icon: Zap,
                  title: 'Microsecond Verification',
                  desc: 'Cryptographic proof verification averages under 10 milliseconds, making ZKAuth faster than password hashing.',
                },
              ].map((feat, index) => (
                <div key={index} className="glass-card glass-card-hover p-6 rounded-xl flex flex-col gap-4 text-left">
                  <div className="h-10 w-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                    <feat.icon className="h-5 w-5 text-indigo-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{feat.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section id="security" className="py-20 border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5 space-y-6">
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                  Hardened Against the <br />
                  Most Sophisticated Threats
                </h2>
                <p className="text-slate-400">
                  Authentication parameters are hashed along with precise user coordinates and timestamps. This enforces immunity to common vector attacks.
                </p>
                <div className="space-y-4">
                  {[
                    { title: 'Replay Attack Prevention', desc: 'Used challenges are recorded in high-performance Redis cache; timestamps skew-validated to prevent proof re-sending.' },
                    { title: 'Database Breach Immunity', desc: 'If your user database is fully leaked, attackers get public keys, which cannot be used to forge authentication proofs.' },
                    { title: 'Phishing Resistance', desc: 'Proofs are context-bound using the application domain and unique browser device parameters.' }
                  ].map((item, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="mt-1 h-5 w-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-white">{item.title}</h4>
                        <p className="text-slate-400 text-sm mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 glass-card p-8 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[60px] pointer-events-none" />
                <h3 className="text-lg font-bold text-indigo-400 font-mono mb-4">NIZKP Cryptographic Flow</h3>
                
                <div className="space-y-6 text-sm font-mono">
                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <span className="text-emerald-400">{'// Client: Private Key x, generates Nonce v'}</span>
                    <div className="text-slate-300 mt-1">1. Commitment: T = v * G</div>
                    <div className="text-slate-300">2. Challenge: c = SHA256(ID || Y || T || Timestamp)</div>
                    <div className="text-slate-300">3. Response: r = v - c * x (mod n)</div>
                  </div>
                  
                  <div className="flex justify-center text-slate-500">
                    <ArrowRight className="h-5 w-5 transform rotate-90" />
                  </div>

                  <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
                    <span className="text-indigo-400">{'// Server: Public Key Y, verifies proof (c, r)'}</span>
                    <div className="text-slate-300 mt-1">1. Reconstruct: T&apos; = r * G + c * Y</div>
                    <div className="text-slate-300">2. Rehash: c&apos; = SHA256(ID || Y || T&apos; || Timestamp)</div>
                    <div className="text-slate-300">3. Match: verify c&apos; == c</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Performance Section */}
        <section id="performance" className="py-20 border-t border-slate-900 bg-slate-950/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Engineered for Infinite Scale
              </h2>
              <p className="text-slate-400">
                Designed to handle millions of authentications per second with negligible computation overhead.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 text-center">
              {[
                { metric: '< 10ms', title: 'Verification Latency', desc: 'Verify proofs instantaneously using CPU-optimized WebAssembly and Elliptic Curve math.' },
                { metric: '33 bytes', title: 'Public Key Size', desc: 'Store only compressed hex public keys, saving database storage over bulky password hashes.' },
                { metric: '100k+', title: 'Auth Requests/sec', desc: 'Easily scale stateless verifications horizontally across cloud endpoints.' }
              ].map((perf, index) => (
                <div key={index} className="glass-card p-8 rounded-xl flex flex-col gap-2">
                  <div className="text-4xl font-extrabold text-indigo-400 font-mono">{perf.metric}</div>
                  <div className="font-bold text-white mt-2">{perf.title}</div>
                  <div className="text-slate-400 text-sm mt-1">{perf.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="py-20 border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Simple, Developer-First Pricing
              </h2>
              <p className="text-slate-400">
                Deploy passwordless security for personal projects, scaling SaaS platforms, or global enterprise infrastructures.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 max-w-5xl mx-auto">
              {[
                { name: 'Starter', price: '$0', desc: 'For testing and small side-projects.', features: ['Up to 1,000 monthly active users', 'Standard Schnorr ECC Auth', 'Standard Analytics Dashboard', 'Community support'] },
                { name: 'Pro', price: '$49', desc: 'For growing production SaaS applications.', features: ['Up to 50,000 monthly active users', 'AI Security Engine Risk Scoring', 'Device Fingerprinting & Profiling', 'Prioritized 24/7 Slack support'], popular: true },
                { name: 'Enterprise', price: 'Custom', desc: 'For banks, fintechs, and high-scale systems.', features: ['Unlimited monthly active users', 'Custom curves support (Curve25519)', 'On-premise HSM key deployment', '99.99% SLA guarantee'] }
              ].map((tier, idx) => (
                <div
                  key={idx}
                  className={`glass-card p-8 rounded-2xl flex flex-col gap-6 relative text-left ${
                    tier.popular ? 'border-indigo-500/50 shadow-indigo-500/5 glow-indigo' : ''
                  }`}
                >
                  {tier.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-indigo-600 text-xs font-bold text-white px-3 py-1 rounded-full border border-indigo-400">
                      Most Popular
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-bold text-white">{tier.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">{tier.desc}</p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-white">{tier.price}</span>
                    {tier.price !== 'Custom' && <span className="text-slate-400 text-sm">/ month</span>}
                  </div>
                  <ul className="space-y-3 flex-1">
                    {tier.features.map((feat, fidx) => (
                      <li key={fidx} className="flex gap-2.5 text-sm text-slate-300">
                        <Check className="h-4.5 w-4.5 text-indigo-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/auth?mode=register"
                    className={`w-full text-center font-bold py-2.5 rounded-lg transition-all ${
                      tier.popular
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:text-white'
                    }`}
                  >
                    Select Plan
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 border-t border-slate-900 bg-slate-950/50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center text-white mb-12">Frequently Asked Questions</h2>
            
            <div className="space-y-4">
              {[
                { q: "What is Zero-Knowledge Authentication?", a: "Zero-Knowledge Authentication is a way to prove that you know a secret (your private key) without showing the secret to the server. Under Schnorr NIZKP, the user combines a random ephemeral nonce with their private key and challenge hash, producing a response. The server can verify this math mathematically using only the public key." },
                { q: "Where is my private key stored?", a: "During registration, your private key is generated locally inside your browser and stored in encrypted local storage. It is never transmitted to the internet. We also provide a backup file download during registration so you can recover your key on other devices." },
                { q: "Is this immune to quantum computer cracking?", a: "While quantum computers may pose future risks to standard ECC, our Schnorr protocol is highly robust and uses secp256k1 curves, which is the exact same cryptographic core trusted by the Bitcoin and Ethereum networks for securing trillions of dollars in assets." },
                { q: "What happens if I lose my private key?", a: "If you lose your device and do not have your downloaded recovery key backup, your account cannot be accessed. Because we store no passwords, hashes, or backdoors, recovery is strictly possible only using your authorized backup file." }
              ].map((faq, idx) => (
                <div key={idx} className="glass-card rounded-lg border border-slate-800 overflow-hidden">
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left text-white font-bold hover:bg-slate-900/40 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4.5 w-4.5 text-slate-400 transition-transform duration-200 ${
                        activeFaq === idx ? 'transform rotate-180' : ''
                      }`}
                    />
                  </button>
                  {activeFaq === idx && (
                    <div className="px-6 pb-5 pt-1 text-sm text-slate-400 leading-relaxed border-t border-slate-900/60 bg-slate-950/35">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Shield className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">ZKAuth</span>
          </div>
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} ZKAuth Inc. All rights reserved. SECP256K1 Cryptographic Protocol.
          </p>
          <div className="flex gap-6 text-sm text-slate-500">
            <a href="#" className="hover:text-slate-300">Privacy</a>
            <a href="#" className="hover:text-slate-300">Terms</a>
            <a href="#" className="hover:text-slate-300">Status</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
