import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Activity,
  Bell,
  Play,
  Square,
  RefreshCw,
  Server,
  Database,
  Radio,
  Cpu
} from 'lucide-react';
import Badge from './Badge';

export default function Navbar() {
  const {
    activePage,
    setActivePage,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    dashboardData,
    unreadAlertCount,
    systemStatus,
    refreshDashboard
  } = useApp();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshDashboard();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const currentLat = dashboardData?.current_latency_ms ?? '--';
  const targetEndpoint = dashboardData?.target_endpoint || 'https://1.1.1.1/cdn-cgi/trace';
  const displayEndpoint = targetEndpoint.replace(/^https?:\/\//, '').split('/')[0];
  const dbConnected = systemStatus?.database?.connected;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-[#070c1a]/85 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Left Branding */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActivePage('landing')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 p-[1.5px] shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all">
              <div className="w-full h-full bg-[#070c1a] rounded-[10px] flex items-center justify-center">
                <Activity className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-100 via-cyan-200 to-blue-400 bg-clip-text text-transparent">
                  NetPulse
                </span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-semibold">
                  v2.4 Pro
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                Predictive Cloud Latency Intelligence
              </p>
            </div>
          </button>
        </div>

        {/* Center Indicators */}
        <div className="hidden lg:flex items-center gap-5">
          {/* Target Endpoint Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span className="text-slate-400">Target:</span>
            <span className="font-mono text-cyan-300 font-medium truncate max-w-[150px]">
              {displayEndpoint}
            </span>
          </div>

          {/* Live Latency Pulse Ticker */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isMonitoring ? 'bg-emerald-400 opacity-75' : 'bg-slate-400 opacity-40'}`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${isMonitoring ? 'bg-emerald-500' : 'bg-slate-500'}`}></span>
            </span>
            <span className="text-slate-400">Current RTT:</span>
            <span className="font-mono font-bold text-slate-100">
              {currentLat} <span className="text-[10px] text-slate-400 font-normal">ms</span>
            </span>
          </div>

          {/* Database Mode Pill */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
            <Database className={`w-3.5 h-3.5 ${dbConnected ? 'text-emerald-400' : 'text-blue-400'}`} />
            <span className="font-mono">{dbConnected ? 'MongoDB Live' : 'Local JSON DB'}</span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          {/* Monitoring Toggle */}
          {isMonitoring ? (
            <button
              onClick={() => stopMonitoring()}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium hover:bg-rose-500/25 transition-all shadow-sm"
              title="Stop live monitoring"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Stop Probe</span>
            </button>
          ) : (
            <button
              onClick={() => startMonitoring()}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:bg-emerald-500/25 transition-all shadow-sm shadow-emerald-500/10"
              title="Start live monitoring"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Start Probe</span>
            </button>
          )}

          {/* Manual Refresh Button */}
          <button
            onClick={handleRefresh}
            className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-all"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          {/* Notifications Bell */}
          <button
            onClick={() => setActivePage('alerts')}
            className="relative p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-all"
            title="Alerts and Warnings"
          >
            <Bell className="w-4 h-4" />
            {unreadAlertCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm shadow-rose-500/50">
                {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
              </span>
            )}
          </button>

          {/* Quick Page Jump Button if on Landing */}
          {activePage === 'landing' && (
            <button
              onClick={() => setActivePage('dashboard')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-semibold hover:from-cyan-400 hover:to-blue-500 shadow-md shadow-cyan-500/20 transition-all"
            >
              Open Console
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

