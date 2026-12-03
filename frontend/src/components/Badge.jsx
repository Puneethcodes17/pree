import React from 'react';

export default function Badge({ children, variant = 'info', size = 'md', className = '' }) {
  const styles = {
    optimal: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    healthy: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    degraded: 'bg-amber-500/15 text-amber-300 border-amber-500/30',

    critical: 'bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse',
    high: 'bg-rose-500/15 text-rose-400 border-rose-500/30',

    info: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    neutral: 'bg-slate-700/30 text-slate-400 border-slate-700/50'
  };

  const sizes = {
    sm: 'text-[10px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5'
  };

  const normalizedVariant = (variant || 'info').toLowerCase();
  const selectedStyle = styles[normalizedVariant] || styles.info;
  const selectedSize = sizes[size] || sizes.md;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border tracking-wide uppercase font-mono ${selectedStyle} ${selectedSize} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
      {children}
    </span>
  );
}

