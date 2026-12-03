import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import {
  LineChart as LineChartIcon,
  Calendar,
  Download,
  Zap,
  ShieldCheck,
  TrendingUp,
  Activity,
  Clock,
  Flame,
  Award
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';

export default function AnalyticsPage() {
  const { showNotification } = useApp();

  const [timeRange, setTimeRange] = useState(24); // 1 | 6 | 24 | 168
  const [analyticsData, setAnalyticsData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchAnalytics = async (hours) => {
    setIsLoading(true);
    try {
      const data = await api.getAnalytics(hours);
      setAnalyticsData(data);
    } catch (err) {
      showNotification(`Analytics load failed: ${err.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(timeRange);
  }, [timeRange]);

  const stats = analyticsData?.stats || {
    avg_latency_ms: 32.4,
    min_latency_ms: 14.2,
    max_latency_ms: 118.5,
    p95_latency_ms: 64.2,
    avg_jitter_ms: 3.1,
    avg_packet_loss_pct: 0.12,
    overall_stability_score: 94.6
  };

  const records = (analyticsData?.records || []).map((r, i) => {
    let t = `R-${i}`;
    if (r.timestamp) {
      const d = new Date(r.timestamp);
      t = timeRange > 24
        ? `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`
        : `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    }
    return {
      time: t,
      latency: r.latency_ms,
      jitter: r.jitter_ms,
      packetLoss: r.packet_loss_pct
    };
  });

  const hourlyTrends = analyticsData?.hourly_trends || [];

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Network Performance Analytics
            </h1>
            <Badge variant="info" size="md">Telemetry Telemetry Deep-Dive</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Historical distribution, jitter volatility, peak-hour bottlenecks, and longitudinal stability indices.
          </p>
        </div>

        {/* Time-Range Filters & Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl glass-panel p-1 border border-slate-800">
            {[
              { label: '1 Hour', value: 1 },
              { label: '6 Hours', value: 6 },
              { label: '24 Hours', value: 24 },
              { label: '7 Days', value: 168 }
            ].map((btn) => (
              <button
                key={btn.value}
                onClick={() => setTimeRange(btn.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                  timeRange === btn.value
                    ? 'bg-cyan-500 text-white font-bold shadow-md shadow-cyan-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <a
            href={api.getExportUrl('csv')}
            download="netpulse_telemetry_export.csv"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>

          <a
            href={api.getExportUrl('json')}
            download="netpulse_telemetry_export.json"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </a>
        </div>
      </div>

      {/* Analytics KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="glass-panel p-4 rounded-xl border border-cyan-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400">Mean Latency</div>
          <div className="text-2xl font-mono font-bold text-cyan-400 mt-1">
            {stats.avg_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Range window avg</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-rose-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <Flame className="w-3 h-3 text-rose-400" />
            Peak Spike
          </div>
          <div className="text-2xl font-mono font-bold text-rose-400 mt-1">
            {stats.max_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Highest recorded RTT</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-blue-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400">95th Percentile</div>
          <div className="text-2xl font-mono font-bold text-blue-300 mt-1">
            {stats.p95_latency_ms} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">SLA P95 envelope</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-purple-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400">Mean Jitter</div>
          <div className="text-2xl font-mono font-bold text-purple-400 mt-1">
            {stats.avg_jitter_ms} <span className="text-xs text-slate-400 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Variance deviation</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-amber-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400">Avg Packet Loss</div>
          <div className="text-2xl font-mono font-bold text-amber-400 mt-1">
            {stats.avg_packet_loss_pct}%
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Drop ratio</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-emerald-500/20">
          <div className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
            <Award className="w-3 h-3 text-emerald-400" />
            Stability Index
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {stats.overall_stability_score} <span className="text-xs text-slate-400 font-normal">/100</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Composite stability</div>
        </div>
      </div>

      {/* Latency History Graph */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              Historical Latency Trendline ({timeRange === 168 ? '7 Days' : `${timeRange} Hours`})
            </h3>
            <p className="text-xs text-slate-400">
              Complete chronological profile capturing diurnal traffic patterns and congestion peaks.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-cyan-400 flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-cyan-400"></span> Latency (ms)
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={records} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsLatencyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[0, 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0a0f1d',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '11px'
                }}
              />
              <Area type="monotone" dataKey="latency" stroke="#06b6d4" strokeWidth={2} fill="url(#analyticsLatencyGrad)" name="Latency (ms)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Diurnal Peak Hours Analysis & Jitter Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Diurnal Bottleneck Identification */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Diurnal Peak Latency Identification
              </h3>
              <p className="text-[11px] text-slate-400">Average RTT grouped by hour of the day (UTC)</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              Peak Traffic: 13:00 - 18:00
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0f1d',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '11px'
                  }}
                />
                <Bar dataKey="avg_latency" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Avg Latency (ms)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Jitter & Packet Loss Longitudinal Analysis */}
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                Jitter Volatility & Packet Loss (%)
              </h3>
              <p className="text-[11px] text-slate-400">Delay variation spread and transmission drop spikes</p>
            </div>
            <span className="text-[10px] font-mono text-purple-400">
              Avg: {stats.avg_jitter_ms} ms
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={records} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0f1d',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '11px'
                  }}
                />
                <Line type="monotone" dataKey="jitter" stroke="#a855f7" strokeWidth={1.5} dot={false} name="Jitter (ms)" />
                <Line type="monotone" dataKey="packetLoss" stroke="#f43f5e" strokeWidth={1.5} dot={false} name="Packet Loss (%)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

