import React from 'react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import {
  Activity,
  Zap,
  TrendingDown,
  TrendingUp,
  Radio,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Play,
  Square,
  RefreshCw,
  Server,
  BrainCircuit,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

export default function DashboardPage() {
  const {
    dashboardData,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    setActivePage,
    cloudServers,
    pingServer,
    acknowledgeAlert
  } = useApp();

  const currentLat = dashboardData?.current_latency_ms ?? 0;
  const avgLat = dashboardData?.avg_latency_ms ?? 0;
  const minLat = dashboardData?.min_latency_ms ?? 0;
  const maxLat = dashboardData?.max_latency_ms ?? 0;
  const packetLoss = dashboardData?.packet_loss_pct ?? 0;
  const jitter = dashboardData?.jitter_ms ?? 0;
  const perfStatus = dashboardData?.performance_status ?? 'optimal';
  const stability = dashboardData?.stability_score ?? 95.0;
  const downloadSpeed = dashboardData?.download_speed_mbps ?? 120.0;
  const history = dashboardData?.history ?? [];
  const predictions = dashboardData?.predictions?.predictions ?? [];
  const congestionRisk = dashboardData?.predictions?.congestion_risk_pct ?? 12.5;
  const recentAlerts = dashboardData?.recent_alerts ?? [];

  // Format chart data
  const chartData = history.map((item, idx) => {
    let timeLabel = `T-${history.length - idx}`;
    if (item.timestamp) {
      try {
        const d = new Date(item.timestamp);
        timeLabel = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
      } catch (e) {}
    }
    return {
      time: timeLabel,
      latency: item.latency_ms,
      jitter: item.jitter_ms,
      packetLoss: item.packet_loss_pct,
      isSimulated: item.is_simulated
    };
  });

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Network Operations Dashboard
            </h1>
            <Badge variant={perfStatus} size="md">
              {perfStatus}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time telemetry streaming and ML predictive latency forecasting across endpoints.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {isMonitoring ? (
            <button
              onClick={() => stopMonitoring()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold hover:bg-rose-500/25 transition-all shadow-sm shadow-rose-950"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>Stop Active Probe</span>
            </button>
          ) : (
            <button
              onClick={() => startMonitoring()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-semibold hover:from-emerald-400 hover:to-teal-500 transition-all shadow-md shadow-emerald-950"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Active Probe</span>
            </button>
          )}

          <button
            onClick={() => setActivePage('prediction')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl glass-panel text-slate-200 hover:text-cyan-300 hover:border-cyan-500/40 text-xs font-semibold transition-all"
          >
            <BrainCircuit className="w-4 h-4 text-purple-400" />
            <span className="hidden sm:inline">Prediction Center</span>
          </button>
        </div>
      </div>

      {/* KPI Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Current Latency"
          value={currentLat}
          unit="ms"
          icon={Activity}
          glowColor={currentLat > 100 ? 'rose' : currentLat > 50 ? 'amber' : 'cyan'}
          status={perfStatus}
          subtitle="Real-time measured RTT"
          isLive={isMonitoring}
        />

        <StatCard
          title="Average Latency"
          value={avgLat}
          unit="ms"
          icon={Clock}
          glowColor="blue"
          subtitle={`Min: ${minLat} ms | Max: ${maxLat} ms`}
        />

        <StatCard
          title="Packet Loss"
          value={packetLoss}
          unit="%"
          icon={ShieldCheck}
          glowColor={packetLoss > 2 ? 'rose' : 'emerald'}
          status={packetLoss === 0 ? 'optimal' : packetLoss > 5 ? 'critical' : 'warning'}
          subtitle="Transmission success rate"
        />

        <StatCard
          title="Network Jitter"
          value={jitter}
          unit="ms"
          icon={Zap}
          glowColor="purple"
          subtitle={`Stability Index: ${stability}/100`}
        />
      </div>

      {/* Predictive Glance Row */}
      <div className="rounded-2xl glass-panel p-5 border border-purple-500/20 bg-gradient-to-r from-slate-900/90 via-purple-950/20 to-slate-900/90 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-100 flex items-center gap-2">
                ML Predictive Latency Horizon
                <Badge variant="purple" size="sm">Random Forest</Badge>
              </div>
              <div className="text-xs text-slate-400">
                120-tree regression ensemble trained on historical time-series lags
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-[11px] text-slate-400 uppercase font-mono">Congestion Risk</div>
              <div className="text-sm font-bold text-cyan-300 font-mono">{congestionRisk}%</div>
            </div>
            <button
              onClick={() => setActivePage('prediction')}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
            >
              <span>Full ML Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3 Horizon Forecast Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {predictions.length > 0 ? (
            predictions.map((p, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center justify-between hover:border-purple-500/30 transition-all"
              >
                <div>
                  <div className="text-xs font-mono font-medium text-purple-300 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-purple-400" />
                    +{p.horizon_minutes} Minutes
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-slate-100 mt-1">
                    {p.predicted_latency_ms} <span className="text-xs text-slate-400">ms</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Interval: {p.lower_bound_ms} - {p.upper_bound_ms} ms
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <Badge variant={p.status_color} size="sm">
                    {p.classification}
                  </Badge>
                  <div className="text-[10px] text-cyan-400 font-mono">
                    {p.confidence_pct}% conf.
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-3 text-center py-4 text-xs text-slate-400 font-mono">
              Generating predictive inference...
            </div>
          )}
        </div>
      </div>

      {/* Main Charts & Telemetry Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-Time Latency Area Chart (2 Cols) */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <span>Real-Time Latency & Jitter Stream</span>
                {chartData.some(d => d.isSimulated) && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                    Historical Benchmark
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                Continuous round-trip delay with warning (80ms) and critical (150ms) thresholds.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-cyan-400">
                <span className="w-2.5 h-0.5 bg-cyan-400 rounded-full"></span> Latency (ms)
              </span>
              <span className="flex items-center gap-1.5 text-purple-400">
                <span className="w-2.5 h-0.5 bg-purple-400 rounded-full"></span> Jitter (ms)
              </span>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="jitterGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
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
                <ReferenceLine y={80} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Warning 80ms', fill: '#f59e0b', fontSize: 10 }} />
                <ReferenceLine y={150} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: 'Critical 150ms', fill: '#f43f5e', fontSize: 10 }} />
                <Area type="monotone" dataKey="latency" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#latencyGradient)" name="Latency (ms)" />
                <Area type="monotone" dataKey="jitter" stroke="#a855f7" strokeWidth={1.5} fillOpacity={1} fill="url(#jitterGradient)" name="Jitter (ms)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Multi-Cloud Latency & Recent Alerts (1 Col) */}
        <div className="space-y-6">
          {/* Cloud Server Quick Latency */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                <Server className="w-3.5 h-3.5 text-cyan-400" />
                Multi-Cloud Endpoints
              </h3>
              <button
                onClick={() => setActivePage('servers')}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                View All
              </button>
            </div>

            <div className="space-y-2.5">
              {cloudServers.slice(0, 4).map((srv) => (
                <div
                  key={srv.id}
                  className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-xs"
                >
                  <div className="truncate pr-2">
                    <div className="font-semibold text-slate-200 truncate">{srv.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{srv.provider} • {srv.region}</div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-cyan-400">
                      {srv.last_latency_ms} <span className="text-[10px] text-slate-400">ms</span>
                    </span>
                    <button
                      onClick={() => pingServer(srv.id)}
                      className="p-1 rounded bg-slate-800 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300"
                      title="Ping Server"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Alerts Feed */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                Active Alerts
              </h3>
              <button
                onClick={() => setActivePage('alerts')}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                All Alerts
              </button>
            </div>

            <div className="space-y-2">
              {recentAlerts.length > 0 ? (
                recentAlerts.slice(0, 3).map((a) => (
                  <div
                    key={a.id}
                    className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant={a.level} size="sm">{a.level}</Badge>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-200 text-[11px] truncate">{a.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{a.message}</div>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-xl bg-slate-900/40 text-center text-xs text-slate-500">
                  No active warnings. Network running smoothly.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

