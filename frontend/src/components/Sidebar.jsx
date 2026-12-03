import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Home,
  LayoutDashboard,
  Radio,
  BrainCircuit,
  LineChart,
  Server,
  AlertTriangle,
  Settings,
  Database,
  Cpu,
  Layers,
  ChevronRight
} from 'lucide-react';

export default function Sidebar() {
  const { activePage, setActivePage, unreadAlertCount, systemStatus } = useApp();

  const navItems = [
    { id: 'landing', label: 'Overview', icon: Home, desc: 'Intro & Architecture' },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, desc: 'Live Telemetry & KPIs' },
    { id: 'live', label: 'Live Monitoring', icon: Radio, desc: 'Active HTTP Probing' },
    { id: 'prediction', label: 'Prediction Analysis', icon: BrainCircuit, desc: 'ML Latency Forecast', badge: 'AI' },
    { id: 'analytics', label: 'Performance Analytics', icon: LineChart, desc: 'Historical Trends & Jitter' },
    { id: 'servers', label: 'Cloud Servers', icon: Server, desc: 'Multi-Cloud Regions' },
    { id: 'alerts', label: 'Alerts & Incidents', icon: AlertTriangle, desc: 'Warnings & Triggers', count: unreadAlertCount },
    { id: 'settings', label: 'Settings', icon: Settings, desc: 'Thresholds & Config' },
  ];

  const isModelTrained = systemStatus?.machine_learning?.model_trained;
  const isDbConnected = systemStatus?.database?.connected;

  return (
    <aside className="w-64 border-r border-slate-800/80 bg-[#070c1a]/95 flex flex-col justify-between shrink-0 h-[calc(100vh-4rem)] sticky top-16 z-30 select-none">
      {/* Top Nav Items */}
      <div className="p-3.5 space-y-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-500 font-semibold">
          Console Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-transparent text-cyan-300 border-l-2 border-cyan-400 font-semibold shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <div className="text-left truncate">
                  <div className="truncate">{item.label}</div>
                  <div className="text-[10px] text-slate-500 truncate group-hover:text-slate-400">
                    {item.desc}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.badge && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    {item.badge}
                  </span>
                )}
                {item.count > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold">
                    {item.count}
                  </span>
                )}
                <ChevronRight
                  className={`w-3.5 h-3.5 text-slate-600 group-hover:text-cyan-400 transition-colors ${
                    isActive ? 'text-cyan-400 opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Infrastructure Status Card */}
      <div className="p-3.5 border-t border-slate-800/80 bg-slate-950/40 space-y-2.5">
        {/* ML Status Card */}
        <div className="p-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-purple-400" />
            <div>
              <div className="font-semibold text-slate-200 text-[11px]">Random Forest ML</div>
              <div className="text-[10px] text-slate-500">120 Estimator Regressor</div>
            </div>
          </div>
          <span
            className={`w-2 h-2 rounded-full ${
              isModelTrained ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-amber-400'
            }`}
            title={isModelTrained ? 'Model trained & operational' : 'Model not trained'}
          />
        </div>

        {/* Database Status Card */}
        <div className="p-2.5 rounded-xl border border-slate-800/80 bg-slate-900/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <div>
              <div className="font-semibold text-slate-200 text-[11px]">Database Engine</div>
              <div className="text-[10px] text-slate-500">
                {isDbConnected ? 'MongoDB Cluster' : 'Local JSON Store'}
              </div>
            </div>
          </div>
          <span
            className={`w-2 h-2 rounded-full ${
              isDbConnected ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-blue-400 shadow-[0_0_8px_#38bdf8]'
            }`}
            title={isDbConnected ? 'MongoDB Connected' : 'High Performance Local Fallback Database Active'}
          />
        </div>
      </div>
    </aside>
  );
}

