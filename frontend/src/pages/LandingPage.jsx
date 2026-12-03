import React from 'react';
import { useApp } from '../context/AppContext';
import NetworkCanvas from '../components/NetworkCanvas';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Radio,
  ShieldCheck,
  Zap,
  Server,
  LineChart,
  Cpu,
  Layers,
  Database,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles
} from 'lucide-react';
import Badge from '../components/Badge';

export default function LandingPage() {
  const { setActivePage, dashboardData, isMonitoring, startMonitoring } = useApp();

  const currentLat = dashboardData?.current_latency_ms ?? 24.8;
  const jitter = dashboardData?.jitter_ms ?? 2.4;
  const stability = dashboardData?.stability_score ?? 96.5;

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Background canvas and glow effect */}
      <NetworkCanvas />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-cyan-500/10 via-blue-600/15 to-purple-600/10 blur-[130px] rounded-full pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 space-y-24">
        
        {/* ================= 1. HERO SECTION ================= */}
        <section className="text-center space-y-8 pt-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300 text-xs font-mono tracking-wide shadow-lg shadow-cyan-500/10 animate-fade-in">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Next-Gen Cloud Network Intelligence & Forecasting</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-100 max-w-4xl mx-auto leading-tight sm:leading-none">
            Predict Network Problems <br />
            <span className="text-gradient-cyan">Before They Happen.</span>
          </h1>

          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            NetPulse couples microsecond HTTP network probing with Scikit-learn
            Random Forest regression to detect congestion spikes 5, 15, and 30 minutes in advance.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setActivePage('dashboard')}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white font-semibold text-sm shadow-xl shadow-cyan-500/25 hover:shadow-cyan-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <span>Launch Live Console</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActivePage('prediction')}
              className="flex items-center gap-2.5 px-7 py-3.5 rounded-xl glass-panel text-slate-200 hover:text-cyan-300 hover:border-cyan-500/40 font-semibold text-sm transition-all"
            >
              <BrainCircuit className="w-4 h-4 text-purple-400" />
              <span>Explore ML Model</span>
            </button>
          </div>

          {/* Interactive Live Preview Card */}
          <div className="max-w-4xl mx-auto mt-12 rounded-3xl p-1 bg-gradient-to-b from-cyan-500/30 via-slate-800 to-transparent shadow-2xl shadow-cyan-950/40">
            <div className="rounded-[22px] bg-[#090e1c] border border-slate-800/80 p-6 sm:p-8 backdrop-blur-2xl">
              <div className="flex flex-wrap items-center justify-between pb-6 border-b border-slate-800/80 gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      Cloud Endpoint Telemetry Stream
                      <Badge variant="optimal" size="sm">Active Probing</Badge>
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      Target: Cloudflare Global Anycast Edge (1.1.1.1)
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActivePage('live')}
                    className="px-3.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition-all"
                  >
                    View Real-Time Oscilloscope
                  </button>
                </div>
              </div>

              {/* Metric grid inside preview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-left">
                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="text-xs text-slate-400 font-medium">Measured Latency</div>
                  <div className="text-2xl font-mono font-bold text-cyan-400 mt-1">
                    {currentLat} <span className="text-xs text-slate-400">ms</span>
                  </div>
                  <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
                    <span>Optimal SLA</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="text-xs text-slate-400 font-medium">Jitter Variance</div>
                  <div className="text-2xl font-mono font-bold text-purple-400 mt-1">
                    {jitter} <span className="text-xs text-slate-400">ms</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">Low packet delay</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="text-xs text-slate-400 font-medium">+15m ML Forecast</div>
                  <div className="text-2xl font-mono font-bold text-blue-400 mt-1">
                    {dashboardData?.predictions?.predictions?.[1]?.predicted_latency_ms ?? 26.5} <span className="text-xs text-slate-400">ms</span>
                  </div>
                  <div className="text-[11px] text-cyan-400 mt-1 font-mono">94% Confidence</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="text-xs text-slate-400 font-medium">Stability Index</div>
                  <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
                    {stability} <span className="text-xs text-slate-400">/ 100</span>
                  </div>
                  <div className="text-[11px] text-emerald-400 mt-1">Zero Packet Drop</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 2. KEY CAPABILITIES ================= */}
        <section className="space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold">
              Autonomous Intelligence
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-100">
              Built for High-Throughput Cloud Workloads
            </h3>
            <p className="text-slate-400 text-sm max-w-xl mx-auto">
              Traditional monitoring tells you when a system is down. NetPulse predicts
              latency degradation before it impacts your end-users.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-panel p-6 rounded-2xl space-y-4 hover:border-cyan-500/40 transition-all">
              <div className="p-3 w-fit rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-100">
                Scikit-Learn Random Forest
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Trained on historical time-series lags, rolling standard deviations, and
                diurnal traffic cycles to forecast future network latency with confidence bounds.
              </p>
            </div>

            <div className="glass-panel p-6 rounded-2xl space-y-4 hover:border-blue-500/40 transition-all">
              <div className="p-3 w-fit rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Radio className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-100">
                Live HTTP/TCP Round-Trip Probing
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Active socket and HTTP measurements calculate packet transmission success,
                instantaneous jitter, and time-to-first-byte across cloud endpoints.
              </p>
            </div>

            <div className="glass-panel p-6 rounded-2xl space-y-4 hover:border-purple-500/40 transition-all">
              <div className="p-3 w-fit rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-100">
                Proactive Congestion Alerts
              </h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Configurable threshold triggers warn operations teams when predicted or
                measured latency surges, allowing route rerouting before customer impact.
              </p>
            </div>
          </div>
        </section>

        {/* ================= 3. HOW IT WORKS PIPELINE ================= */}
        <section className="glass-card-glow rounded-3xl p-8 sm:p-12 space-y-10">
          <div className="text-center space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-purple-400 font-bold">
              Under The Hood
            </h2>
            <h3 className="text-3xl font-extrabold text-slate-100">
              The NetPulse ML Architecture
            </h3>
            <p className="text-slate-400 text-sm max-w-xl mx-auto">
              How raw network packets become accurate forward-looking latency forecasts.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 relative">
              <div className="text-xs font-mono font-bold text-cyan-400">STAGE 01</div>
              <div className="text-base font-bold text-slate-100">Telemetry Ingestion</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Continuous microsecond round-trip time, packet loss percentages, and jitter are sampled from target endpoints.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 relative">
              <div className="text-xs font-mono font-bold text-blue-400">STAGE 02</div>
              <div className="text-base font-bold text-slate-100">Feature Engineering</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Transforms sequential measurements into lag vectors (t-1, t-2, t-3), rolling means, volatility, and cyclical time harmonics.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 relative">
              <div className="text-xs font-mono font-bold text-purple-400">STAGE 03</div>
              <div className="text-base font-bold text-slate-100">Random Forest Ensemble</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                120 decision trees evaluate non-linear congestion thresholds and compute prediction variance intervals.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3 relative">
              <div className="text-xs font-mono font-bold text-emerald-400">STAGE 04</div>
              <div className="text-base font-bold text-slate-100">Proactive Mitigation</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Generates +5m, +15m, and +30m forecasts, classifying severity (Low/Med/High) and triggering early warnings.
              </p>
            </div>
          </div>
        </section>

        {/* ================= 4. TECHNOLOGY STACK ================= */}
        <section className="space-y-8 text-center">
          <h3 className="text-xl font-bold text-slate-200">
            Powered by Enterprise Technologies
          </h3>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-slate-300">
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Python 3.13 + FastAPI</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel">
              <BrainCircuit className="w-4 h-4 text-purple-400" />
              <span>Scikit-Learn + NumPy</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel">
              <Activity className="w-4 h-4 text-blue-400" />
              <span>React 18 + Vite + Tailwind</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>MongoDB + In-Memory Fallback</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel">
              <LineChart className="w-4 h-4 text-amber-400" />
              <span>Recharts Visualization</span>
            </div>
          </div>
        </section>

        {/* ================= 5. FOOTER ================= */}
        <footer className="pt-12 border-t border-slate-800/80 text-center text-xs text-slate-500 space-y-3">
          <div className="flex items-center justify-center gap-2 font-bold text-slate-300">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>NetPulse Cloud Network Latency Analytics</span>
          </div>
          <p>© 2026 NetPulse Systems. Predictive Network Latency Analysis for Cloud-Based Applications.</p>
        </footer>

      </div>
    </div>
  );
}

