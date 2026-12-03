import React from 'react';
import Badge from './Badge';

export default function StatCard({
  title,
  value,
  unit = '',
  icon: Icon,
  trend,
  trendDirection = 'neutral', // 'up' | 'down' | 'neutral'
  status = null,
  subtitle,
  glowColor = 'cyan', // 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose'
  isLive = false
}) {
  const glowBorder = {
    cyan: 'border-cyan-500/20 hover:border-cyan-500/50 hover:shadow-cyan-500/10',
    purple: 'border-purple-500/20 hover:border-purple-500/50 hover:shadow-purple-500/10',
    emerald: 'border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/10',
    amber: 'border-amber-500/20 hover:border-amber-500/50 hover:shadow-amber-500/10',
    rose: 'border-rose-500/20 hover:border-rose-500/50 hover:shadow-rose-500/10',
  }[glowColor] || 'border-cyan-500/20';

  const iconBg = {
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  }[glowColor] || 'bg-cyan-500/10 text-cyan-400';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl glass-panel p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${glowBorder}`}
    >
      {/* Background soft ambient gradient */}
      <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 rounded-full bg-cyan-500/5 blur-2xl pointer-events-none" />

      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-2">
          {title}
          {isLive && (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
          )}
        </span>

        {Icon && (
          <div className={`p-2.5 rounded-xl border ${iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono text-slate-100">
          {value !== undefined && value !== null ? value : '--'}
        </span>
        {unit && <span className="text-sm font-semibold text-slate-400">{unit}</span>}
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800/80">
        {subtitle && <span className="text-xs text-slate-400 truncate">{subtitle}</span>}

        {status && <Badge variant={status} size="sm">{status}</Badge>}

        {trend && (
          <span
            className={`text-xs font-mono font-medium flex items-center gap-1 ${
              trendDirection === 'up'
                ? 'text-rose-400'
                : trendDirection === 'down'
                ? 'text-emerald-400'
                : 'text-slate-400'
            }`}
          >
            {trendDirection === 'up' && '▲'}
            {trendDirection === 'down' && '▼'}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}

