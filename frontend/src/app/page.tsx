"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, CheckCircle2, ChevronRight, Loader2, Code2, Activity } from "lucide-react";

export default function MacOSDashboard() {
  const [logs, setLogs] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const endOfLogsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfLogsRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const triggerTest = async () => {
    setIsRunning(true);
    setLogs(["[SYSTEM] Connecting to native cryptographic core..."]);
    setMetrics(null);

    try {
      const response = await fetch("http://localhost:3001/crypto/benchmark", { method: "POST" });
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No response body readable stream.");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n").filter(Boolean);

        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (data.log) {
              setLogs((prev) => [...prev, data.log]);
            }
            if (data.results) {
              setMetrics(data.results.summary);
            }
          } catch (e) {
            // ignore JSON parse errors
          }
        }
      }
    } catch (err) {
      setLogs((prev) => [...prev, `[ERROR] Execution failed: ${err instanceof Error ? err.message : "Unknown error"}`]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-slate-900 font-sans flex flex-col items-center py-20 px-4 relative overflow-hidden">
      {/* Subtle background ambient lights */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-100 rounded-full blur-[100px] opacity-60 pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-purple-100 rounded-full blur-[120px] opacity-60 pointer-events-none" />

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center">
        {/* Minimalist Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900 mb-3">
            Native Cryptography Engine
          </h1>
          <p className="text-slate-500 text-lg">
            High-performance Secp256k1 operations via V8 C++ Bindings
          </p>
        </div>

        {/* Action Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={triggerTest}
          disabled={isRunning}
          className={`mb-12 px-8 py-4 rounded-full font-medium text-lg flex items-center gap-3 transition-all duration-300 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-md border border-white/40 ${
            isRunning 
              ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
              : "bg-white/80 hover:bg-white text-blue-600"
          }`}
        >
          {isRunning ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Running Test...
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-current" />
              Run Test
            </>
          )}
        </motion.button>

        {/* MacOS Style Window for Results */}
        <div className="w-full rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.1)] bg-white/70 backdrop-blur-2xl border border-white/60">
          {/* Mac Window Title Bar */}
          <div className="h-12 bg-white/40 border-b border-slate-200/50 flex items-center px-4 relative">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]"></div>
              <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]"></div>
              <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Code2 className="w-3 h-3" />
                zk_core.node execution
              </span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row h-[400px]">
            {/* Terminal Logs Area */}
            <div className="flex-1 bg-slate-50/50 p-6 overflow-y-auto font-mono text-sm">
              {logs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400">
                  Ready to execute native C++ core.
                </div>
              ) : (
                <div className="space-y-2">
                  {logs.map((log, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-start gap-2 ${
                        log.includes("ERROR") ? "text-red-500" : "text-slate-700"
                      }`}
                    >
                      <ChevronRight className="w-4 h-4 shrink-0 mt-0.5 opacity-50" />
                      <span>{log}</span>
                    </motion.div>
                  ))}
                  <div ref={endOfLogsRef} />
                </div>
              )}
            </div>

            {/* Metrics Sidebar */}
            <div className="w-full md:w-64 bg-white/60 border-t md:border-t-0 md:border-l border-slate-200/50 p-6 flex flex-col justify-center">
              <AnimatePresence>
                {metrics ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-8"
                  >
                    <div className="flex items-center gap-2 text-emerald-600 font-medium mb-6">
                      <CheckCircle2 className="w-5 h-5" />
                      Test Complete
                    </div>
                    
                    <div>
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Execution Time
                      </div>
                      <div className="text-3xl font-light text-slate-900 tracking-tight">
                        {metrics.totalExecutionTimeMs} <span className="text-sm font-medium text-slate-500">ms</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Avg Verification
                      </div>
                      <div className="text-3xl font-light text-slate-900 tracking-tight">
                        {metrics.avgVerificationTimeMs} <span className="text-sm font-medium text-slate-500">ms</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Payload
                      </div>
                      <div className="text-lg font-medium text-slate-700">
                        {metrics.payloadSize}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                    <Activity className="w-8 h-8 text-slate-400 mb-3" />
                    <span className="text-sm text-slate-500">
                      Metrics will appear here after execution
                    </span>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
