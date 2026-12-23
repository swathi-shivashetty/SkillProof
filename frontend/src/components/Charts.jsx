import React from 'react';

const PALETTE = ['#4f46e5', '#06b6d4', '#8b5cf6', '#2563eb', '#10b981', '#f59e0b', '#ec4899'];

export function SkillDistributionChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-400">
        Add skills to visualize your category distribution.
      </div>
    );
  }
  const total = data.reduce((acc, d) => acc + Number(d.count || 0), 0) || 1;
  const max = Math.max(...data.map((d) => Number(d.count || 0)), 1);

  return (
    <div className="space-y-3">
      {data.map((item, idx) => {
        const count = Number(item.count || 0);
        const pct = Math.round((count / total) * 100);
        const widthPct = Math.round((count / max) * 100);
        const color = PALETTE[idx % PALETTE.length];
        return (
          <div key={item.category}>
            <div className="mb-1 flex items-center justify-between text-xs font-medium">
              <span className="truncate text-slate-700 dark:text-slate-300">{item.category}</span>
              <span className="ml-2 shrink-0 text-slate-500 dark:text-slate-400">
                {count} ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${widthPct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AssessmentPerformanceChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-400">
        Complete coding assessments to view score trends.
      </div>
    );
  }

  return (
    <div className="flex h-48 items-end justify-between gap-3 pt-4">
      {data.map((item, i) => {
        const score = Math.max(4, Number(item.score || 0));
        return (
          <div key={i} className="group flex flex-1 flex-col items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {item.score}%
            </span>
            <div className="relative flex h-32 w-full max-w-[44px] items-end rounded-t-xl bg-slate-100 p-1 dark:bg-slate-800">
              <div
                className="w-full rounded-lg bg-gradient-to-t from-indigo-600 to-cyan-500 transition-all duration-500"
                style={{ height: `${score}%` }}
                title={`${item.label} (${item.language}): ${item.score}%`}
              />
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-slate-500 dark:text-slate-400" title={item.label}>
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function MonthlyProgressChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-slate-400">
        Monthly activity data will appear as you build your portfolio.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Number(d.activities || 0)), 4);
  const w = 360;
  const h = 140;
  const padX = 24;
  const padY = 18;
  const stepX = data.length > 1 ? (w - padX * 2) / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = h - padY - ((Number(d.activities || 0) / maxVal) * (h - padY * 2));
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${h - padY} L ${points[0].x} ${h - padY} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h + 24}`} className="w-full h-48 overflow-visible">
        <defs>
          <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#progressGrad)" />
        <path d={linePath} fill="none" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-bold">
              {p.activities}
            </text>
            <text x={p.x} y={h + 12} textAnchor="middle" className="fill-slate-400 text-[11px] font-medium">
              {p.month}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
