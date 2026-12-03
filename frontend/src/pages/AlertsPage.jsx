import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import {
  AlertTriangle,
  ShieldAlert,
  Bell,
  CheckCircle2,
  Trash2,
  Sparkles,
  Radio,
  Clock,
  Filter,
  Zap
} from 'lucide-react';

export default function AlertsPage() {
  const { alerts, acknowledgeAlert, clearAlerts, showNotification, refreshAlerts } = useApp();

  const [filterLevel, setFilterLevel] = useState('all'); // 'all' | 'critical' | 'warning' | 'unacknowledged'
  const [isSimulating, setIsSimulating] = useState(false);

  // Filter alerts
  const filteredAlerts = alerts.filter((alert) => {
    if (filterLevel === 'unacknowledged') return !alert.acknowledged;
    if (filterLevel === 'critical') return alert.level === 'critical';
    if (filterLevel === 'warning') return alert.level === 'warning';
    return true;
  });

  const criticalCount = alerts.filter((a) => a.level === 'critical' && !a.acknowledged).length;
  const warningCount = alerts.filter((a) => a.level === 'warning' && !a.acknowledged).length;

  const handleTestAlert = async () => {
    setIsSimulating(true);
    try {
      await api.triggerTestAlert();
      await refreshAlerts();
      showNotification('Simulated high-latency warning triggered.', 'warning');
    } catch (err) {
      showNotification(`Test alert failed: ${err.message}`, 'error');
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Alerts & Incident Notifications
            </h1>
            <Badge variant={criticalCount > 0 ? 'critical' : warningCount > 0 ? 'warning' : 'optimal'} size="md">
              {criticalCount > 0 ? `${criticalCount} Critical` : warningCount > 0 ? `${warningCount} Warnings` : 'All Systems Nominal'}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time threshold breaches, high-jitter anomalies, and proactive ML-predicted congestion warnings.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleTestAlert}
            disabled={isSimulating}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass-panel text-slate-200 hover:text-amber-300 hover:border-amber-500/40 text-xs font-semibold transition-all disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Simulate Spike / Test Alert</span>
          </button>

          <button
            onClick={clearAlerts}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 text-xs font-semibold transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-rose-500/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Critical Incidents</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-rose-400 mt-2">
            {criticalCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Latency &gt; 150ms or severe packet loss</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-amber-500/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Warning Incidents</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-amber-400 mt-2">
            {warningCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Latency &gt; 80ms or high jitter</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-cyan-500/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase text-slate-400">Total Alert Log</span>
            <Bell className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-cyan-300 mt-2">
            {alerts.length}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Stored audit logs in database</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-xl glass-panel p-1 border border-slate-800 text-xs font-mono">
          {[
            { id: 'all', label: 'All Alerts' },
            { id: 'unacknowledged', label: 'Unacknowledged' },
            { id: 'critical', label: 'Critical' },
            { id: 'warning', label: 'Warnings' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterLevel(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                filterLevel === tab.id
                  ? 'bg-slate-800 text-cyan-300 font-bold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 font-mono hidden sm:inline">
          Showing {filteredAlerts.length} events
        </span>
      </div>

      {/* Alert Feed Table / Cards */}
      <div className="space-y-3">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`glass-panel rounded-2xl p-4 sm:p-5 border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                alert.acknowledged
                  ? 'border-slate-800/60 opacity-60'
                  : alert.level === 'critical'
                  ? 'border-rose-500/40 bg-rose-950/10'
                  : 'border-amber-500/30 bg-amber-950/10'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2 rounded-xl border shrink-0 mt-0.5 ${
                    alert.level === 'critical'
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                  }`}
                >
                  {alert.level === 'critical' ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-100 text-sm">{alert.title}</span>
                    <Badge variant={alert.level} size="sm">
                      {alert.level}
                    </Badge>
                    {alert.acknowledged && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                        Acknowledged
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                    {alert.message}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                    {alert.endpoint && (
                      <span className="text-cyan-400 truncate max-w-[200px]">
                        Target: {alert.endpoint}
                      </span>
                    )}
                    {alert.threshold && (
                      <span className="text-slate-400">
                        Threshold: {alert.threshold} ms
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!alert.acknowledged && (
                <button
                  onClick={() => acknowledgeAlert(alert.id)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-cyan-500/20 hover:border-cyan-500/40 text-xs font-semibold text-slate-200 hover:text-cyan-300 transition-all shrink-0 self-end sm:self-center"
                >
                  Acknowledge
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="font-bold text-slate-200 text-base">No Alerts In Queue</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Network metrics are running comfortably within your configured latency and jitter boundaries.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

