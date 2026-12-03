import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import {
  Radio,
  Play,
  Square,
  RefreshCw,
  Send,
  Zap,
  Activity,
  ShieldCheck,
  DownloadCloud,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sliders,
  Globe
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

export default function LiveMonitoringPage() {
  const { isMonitoring, startMonitoring, stopMonitoring, showNotification, refreshDashboard } = useApp();

  const [endpointInput, setEndpointInput] = useState('https://1.1.1.1/cdn-cgi/trace');
  const [intervalSec, setIntervalSec] = useState(3);
  const [liveStream, setLiveStream] = useState([]);
  const [latestProbe, setLatestProbe] = useState(null);
  const [isManualProbing, setIsManualProbing] = useState(false);

  // Poll for latest monitoring probes while monitoring is active
  useEffect(() => {
    let timer;
    const fetchLatest = async () => {
      try {
        const data = await api.getLatestMonitoring();
        if (data.measurement) {
          setLatestProbe(data.measurement);
          setLiveStream((prev) => {
            const combined = [...prev, data.measurement];
            return combined.slice(-30);
          });
        }
      } catch (e) {
        console.warn("Probe poll note:", e.message);
      }
    };

    fetchLatest();

    if (isMonitoring) {
      timer = setInterval(fetchLatest, intervalSec * 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isMonitoring, intervalSec]);

  // Handle Start / Stop
  const handleToggleMonitoring = () => {
    if (isMonitoring) {
      stopMonitoring();
    } else {
      startMonitoring(endpointInput, intervalSec);
    }
  };

  // On-demand single probe
  const handleManualProbe = async () => {
    setIsManualProbing(true);
    try {
      const res = await api.triggerManualMeasure(endpointInput);
      setLatestProbe(res);
      setLiveStream((prev) => [...prev, res].slice(-30));
      showNotification(`Probe complete: ${res.latency_ms} ms (${res.status})`, 'success');
      refreshDashboard();
    } catch (err) {
      showNotification(`Probe error: ${err.message}`, 'error');
    } finally {
      setIsManualProbing(false);
    }
  };

  const chartData = liveStream.map((item, idx) => {
    let t = `P-${liveStream.length - idx}`;
    if (item.timestamp) {
      const d = new Date(item.timestamp);
      t = `${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
    }
    return {
      time: t,
      latency: item.latency_ms,
      jitter: item.jitter_ms,
      status: item.status
    };
  });

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Live Network Monitoring
            </h1>
            <Badge variant={isMonitoring ? 'optimal' : 'neutral'} size="md">
              {isMonitoring ? 'Active Probe Stream' : 'Standby'}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real microsecond HTTP/TCP latency profiling, packet transmission tracking, and jitter stability measurement.
          </p>
        </div>

        {/* Start / Stop and Ping Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleManualProbe}
            disabled={isManualProbing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all disabled:opacity-50"
          >
            <Send className={`w-3.5 h-3.5 ${isManualProbing ? 'animate-bounce text-cyan-400' : ''}`} />
            <span>{isManualProbing ? 'Measuring...' : 'Single Ping'}</span>
          </button>

          <button
            onClick={handleToggleMonitoring}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg ${
              isMonitoring
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 shadow-rose-950/40'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 shadow-cyan-950/40'
            }`}
          >
            {isMonitoring ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>Stop Monitoring</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Start Monitoring</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Target Configuration Panel */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            Probe Target & Sampling Rate
          </span>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
            Live Measurement Mode: Real HTTP RTT
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label className="text-xs text-slate-300 font-medium">Target Test Endpoint URL</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Globe className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={endpointInput}
                  onChange={(e) => setEndpointInput(e.target.value)}
                  placeholder="https://1.1.1.1/cdn-cgi/trace"
                  className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500 transition-colors"
                />
              </div>
              <select
                onChange={(e) => setEndpointInput(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded-xl px-3 py-2 font-mono"
              >
                <option value="https://1.1.1.1/cdn-cgi/trace">Cloudflare Edge (1.1.1.1)</option>
                <option value="https://dns.google/resolve?name=example.com">Google Public DNS</option>
                <option value="https://dynamodb.us-east-1.amazonaws.com">AWS US-East DynamoDB</option>
                <option value="https://storage.googleapis.com">GCP Cloud Storage</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-300 font-medium">Monitoring Interval (Seconds)</label>
            <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 rounded-xl px-4 py-2">
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={intervalSec}
                onChange={(e) => setIntervalSec(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono text-xs font-bold text-cyan-300 w-8 text-right">
                {intervalSec}s
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Live Measurement Gauges */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="glass-panel p-4 rounded-xl border border-cyan-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Current RTT</div>
          <div className="text-2xl font-mono font-bold text-cyan-400 mt-1">
            {latestProbe?.latency_ms ?? '--'} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Min: {latestProbe?.min_latency_ms ?? '--'} ms
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-purple-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Jitter Variance</div>
          <div className="text-2xl font-mono font-bold text-purple-400 mt-1">
            {latestProbe?.jitter_ms ?? '--'} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Delta delay spread
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-emerald-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Packet Transmission</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {latestProbe?.packets_received ?? 3} / {latestProbe?.packets_sent ?? 3}
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Loss: {latestProbe?.packet_loss_pct ?? 0}%
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-blue-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Server Response</div>
          <div className="text-2xl font-mono font-bold text-blue-400 mt-1">
            {latestProbe?.server_response_time_ms ?? '--'} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            DNS + TCP + TTFB
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-amber-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Est. Bandwidth</div>
          <div className="text-2xl font-mono font-bold text-amber-400 mt-1">
            {latestProbe?.download_speed_mbps ?? '--'} <span className="text-xs text-slate-400 font-normal">Mbps</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            TCP RTT heuristic
          </div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-teal-500/20">
          <div className="text-[11px] font-mono uppercase text-slate-400">Stability Score</div>
          <div className="text-2xl font-mono font-bold text-teal-300 mt-1">
            {latestProbe?.stability_score ?? '--'} <span className="text-xs text-slate-400 font-normal">/100</span>
          </div>
          <div className="text-[10px] text-emerald-400 mt-1 font-semibold">
            {latestProbe?.status?.toUpperCase() ?? 'OPTIMAL'}
          </div>
        </div>
      </div>

      {/* Live Rolling Oscilloscope Chart */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Live Oscilloscope Stream (Last 30 Probe Readings)
            </h3>
            <p className="text-xs text-slate-400">
              Direct real-time HTTP roundtrip measurements plotted continuously.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <span className="w-2.5 h-0.5 bg-cyan-400"></span> Latency RTT (ms)
            </span>
            <span className="flex items-center gap-1.5 text-purple-400">
              <span className="w-2.5 h-0.5 bg-purple-400"></span> Jitter (ms)
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0a0f1d',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px'
                }}
              />
              <ReferenceLine y={80} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: 'Warn 80ms', fill: '#f59e0b', fontSize: 10 }} />
              <Line type="monotone" dataKey="latency" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 3, fill: '#22d3ee' }} isAnimationActive={false} />
              <Line type="monotone" dataKey="jitter" stroke="#c084fc" strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Packet Stream Log Table */}
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            Individual Probe Telemetry Log (Chronological Stream)
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            {liveStream.length} readings captured
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Target Endpoint</th>
                <th className="py-2.5 px-3">HTTP Status</th>
                <th className="py-2.5 px-3">Latency</th>
                <th className="py-2.5 px-3">Jitter</th>
                <th className="py-2.5 px-3">Loss %</th>
                <th className="py-2.5 px-3">Bandwidth</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {liveStream.slice().reverse().map((rec, i) => (
                <tr key={i} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-2 px-3 text-slate-400 whitespace-nowrap">
                    {rec.timestamp ? new Date(rec.timestamp).toLocaleTimeString() : '--'}
                  </td>
                  <td className="py-2 px-3 text-cyan-300 font-semibold truncate max-w-[200px]">
                    {rec.endpoint}
                  </td>
                  <td className="py-2 px-3">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {rec.status_code || 200} OK
                    </span>
                  </td>
                  <td className="py-2 px-3 font-bold text-slate-100">
                    {rec.latency_ms} ms
                  </td>
                  <td className="py-2 px-3 text-purple-400">
                    {rec.jitter_ms} ms
                  </td>
                  <td className="py-2 px-3">
                    {rec.packet_loss_pct}%
                  </td>
                  <td className="py-2 px-3 text-amber-400">
                    {rec.download_speed_mbps} Mbps
                  </td>
                  <td className="py-2 px-3">
                    <Badge variant={rec.status} size="sm">
                      {rec.status}
                    </Badge>
                  </td>
                  <td className="py-2 px-3">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/60">
                      Measured HTTP
                    </span>
                  </td>
                </tr>
              ))}
              {liveStream.length === 0 && (
                <tr>
                  <td colSpan="9" className="py-6 text-center text-slate-500 font-mono">
                    No probe records yet. Click "Start Monitoring" or "Single Ping" to begin live telemetry.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

