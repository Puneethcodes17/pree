import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import Badge from '../components/Badge';
import {
  Settings as SettingsIcon,
  Save,
  Sliders,
  Database,
  Download,
  Trash2,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  Server
} from 'lucide-react';

export default function SettingsPage() {
  const { settings, setSettings, showNotification, systemStatus, refreshDashboard } = useApp();

  const [formState, setFormState] = useState({
    warning_latency_threshold: 80,
    critical_latency_threshold: 150,
    jitter_threshold: 25,
    packet_loss_threshold: 5,
    monitoring_interval_sec: 3,
    default_endpoint: 'https://1.1.1.1/cdn-cgi/trace'
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormState({
        warning_latency_threshold: settings.warning_latency_threshold ?? 80,
        critical_latency_threshold: settings.critical_latency_threshold ?? 150,
        jitter_threshold: settings.jitter_threshold ?? 25,
        packet_loss_threshold: settings.packet_loss_threshold ?? 5,
        monitoring_interval_sec: settings.monitoring_interval_sec ?? 3,
        default_endpoint: settings.default_endpoint || 'https://1.1.1.1/cdn-cgi/trace'
      });
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updated = await api.updateSettings(formState);
      setSettings(updated);
      showNotification('Operational thresholds saved successfully.', 'success');
      refreshDashboard();
    } catch (err) {
      showNotification(`Failed to save settings: ${err.message}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSeedData = async () => {
    setIsSeeding(true);
    try {
      const res = await api.seedBenchmarkData(48);
      showNotification(`Seeded ${res.records_seeded} telemetry records and retrained ML models!`, 'success');
      refreshDashboard();
    } catch (err) {
      showNotification(`Seeding error: ${err.message}`, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  const dbStatus = systemStatus?.database;

  return (
    <div className="space-y-6 pb-12 animate-fade-in max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              System Settings & Thresholds
            </h1>
            <Badge variant="info" size="md">Configuration</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure alerting thresholds, default probe targets, sampling rates, and database telemetry storage.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Threshold Configuration Card */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Alert Trigger Thresholds
            </h3>
            <span className="text-xs text-slate-400 font-mono">Real-Time Evaluation</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Warning Latency Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Warning Latency Threshold</span>
                <span className="font-mono font-bold text-amber-400">
                  {formState.warning_latency_threshold} ms
                </span>
              </div>
              <input
                type="range"
                min="30"
                max="150"
                step="5"
                value={formState.warning_latency_threshold}
                onChange={(e) => setFormState({ ...formState, warning_latency_threshold: Number(e.target.value) })}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500">
                Triggers yellow warning alert and logs telemetry anomaly when RTT exceeds this level.
              </p>
            </div>

            {/* Critical Latency Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Critical Latency Threshold</span>
                <span className="font-mono font-bold text-rose-400">
                  {formState.critical_latency_threshold} ms
                </span>
              </div>
              <input
                type="range"
                min="80"
                max="300"
                step="10"
                value={formState.critical_latency_threshold}
                onChange={(e) => setFormState({ ...formState, critical_latency_threshold: Number(e.target.value) })}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500">
                Triggers red critical SLA breach warning and highlights urgent operational action.
              </p>
            </div>

            {/* Jitter Threshold */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Jitter Alert Threshold</span>
                <span className="font-mono font-bold text-purple-400">
                  {formState.jitter_threshold} ms
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="60"
                step="1"
                value={formState.jitter_threshold}
                onChange={(e) => setFormState({ ...formState, jitter_threshold: Number(e.target.value) })}
                className="w-full accent-purple-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500">
                Flags packet delay variance instability across consecutive probe packets.
              </p>
            </div>

            {/* Packet Loss Threshold */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300 font-medium">Packet Loss Threshold</span>
                <span className="font-mono font-bold text-emerald-400">
                  {formState.packet_loss_threshold}%
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="25"
                step="1"
                value={formState.packet_loss_threshold}
                onChange={(e) => setFormState({ ...formState, packet_loss_threshold: Number(e.target.value) })}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500">
                Maximum acceptable packet drop before triggering transmission failure warning.
              </p>
            </div>
          </div>
        </div>

        {/* Monitoring Sampling Parameters */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              Probing & Target Defaults
            </h3>
            <span className="text-xs text-slate-400 font-mono">Active Engine</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-medium">Default Test Endpoint URL</label>
              <input
                type="url"
                required
                value={formState.default_endpoint}
                onChange={(e) => setFormState({ ...formState, default_endpoint: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-300 font-medium">Default Polling Interval (Seconds)</label>
              <select
                value={formState.monitoring_interval_sec}
                onChange={(e) => setFormState({ ...formState, monitoring_interval_sec: Number(e.target.value) })}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
              >
                <option value={1}>1 Second (Intensive)</option>
                <option value={2}>2 Seconds</option>
                <option value={3}>3 Seconds (Standard Recommended)</option>
                <option value={5}>5 Seconds</option>
                <option value={10}>10 Seconds (Low Overhead)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs shadow-md shadow-cyan-950/40 hover:from-cyan-400 hover:to-blue-500 transition-all disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Database Connection & Seed Data Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Database Status Card */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Database Engine
            </h3>
            <Badge variant={dbStatus?.connected ? 'optimal' : 'info'} size="sm">
              {dbStatus?.mode || 'Local Fallback'}
            </Badge>
          </div>

          <div className="space-y-2 text-xs font-mono text-slate-300">
            <div className="flex justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Connection Mode:</span>
              <span className="text-cyan-300 font-bold">{dbStatus?.mode}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Database Name:</span>
              <span className="text-slate-200">{dbStatus?.database_name}</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            NetPulse supports dual database architecture: if MongoDB is available at{' '}
            <code className="text-cyan-400">MONGODB_URI</code>, it connects automatically.
            Otherwise, it uses the high-performance local JSON engine.
          </p>
        </div>

        {/* Data Seeding & Maintenance Card */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              Dataset Seeding & Maintenance
            </h3>
            <span className="text-[10px] font-mono text-purple-400">ML Ready</span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Populate database with 48 hours of simulated cloud telemetry logs containing diurnal cycles,
            sudden traffic bursts, and jitter anomalies. Automatically retrains Random Forest ML trees.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={handleSeedData}
              disabled={isSeeding}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-300 hover:bg-purple-600/30 text-xs font-bold transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
              <span>{isSeeding ? 'Seeding & Retraining...' : 'Seed 48h Sample Dataset'}</span>
            </button>

            <a
              href={api.getExportUrl('csv')}
              download="netpulse_export.csv"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:text-cyan-300 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

