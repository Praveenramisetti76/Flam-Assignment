'use client';

import React from 'react';
import { useData } from '../../components/providers/DataProvider';
import { PerformanceMonitor } from '../../components/ui/PerformanceMonitor';
import { FilterPanel } from '../../components/controls/FilterPanel';
import { LineChart } from '../../components/charts/LineChart';
import { BarChart } from '../../components/charts/BarChart';
import { ScatterPlot } from '../../components/charts/ScatterPlot';
import { Heatmap } from '../../components/charts/Heatmap';
import { DataTable } from '../../components/ui/DataTable';
import { CHART_THEME } from '../../lib/canvasUtils';

export default function DashboardClient() {
  const { stats } = useData();

  return (
    <div className="dashboard-container">
      {/* Title Header */}
      <header className="dashboard-header">
        <div className="dashboard-title">
          <h1>Real-Time Performance Dashboard</h1>
          <p>Rendering 10,000+ data points smoothly at 60fps utilizing Canvas 2D and Web Workers.</p>
        </div>
      </header>

      {/* Real-time Diagnostics Performance HUD */}
      <PerformanceMonitor />

      {/* Control Configuration Panel */}
      <FilterPanel />

      {/* High-frequency Charts Layout Grid (Row 1) */}
      <div className="visualizations-grid">
        <LineChart />
        <BarChart />
      </div>

      {/* Secondary Charts Layout Grid (Row 2) */}
      <div className="secondary-grid">
        <ScatterPlot />
        <Heatmap />
      </div>

      {/* Bottom Virtual Logs and Stats Grid (Row 3) */}
      <div className="bottom-grid">
        <DataTable />
        
        {/* Category Stats Overview HUD Card */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3>Aggregate Summary</h3>
              <p className="chart-subtitle">Statistical calculations by category</p>
            </div>
          </div>
          
          <div className="summary-stats-grid">
            {(['A', 'B', 'C', 'D'] as const).map((cat) => {
              const catStats = stats[cat] || { count: 0, min: 0, max: 0, avg: 0 };
              const catColor = CHART_THEME.colors[cat];

              return (
                <div key={cat} className="stat-box" style={{ borderLeft: `3px solid ${catColor}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="stat-box-label" style={{ color: catColor, fontWeight: 'bold' }}>
                      Category {cat}
                    </span>
                    <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)', fontSize: '9px' }}>
                      {catStats.count.toLocaleString()} pts
                    </span>
                  </div>
                  <div className="stat-box-value" style={{ margin: '6px 0 2px' }}>
                    {catStats.avg.toFixed(1)}
                  </div>
                  <div className="stat-box-meta">
                    Min: {catStats.min} | Max: {catStats.max}
                  </div>
                </div>
              );
            })}

            {/* Total Aggregate Box */}
            <div className="stat-box" style={{ gridColumn: 'span 2', borderLeft: '3px solid #f8fafc', background: 'rgba(255,255,255,0.02)' }}>
              <div className="stat-box-label" style={{ color: 'rgba(255,255,255,0.7)' }}>Overall Dataset Mean</div>
              <div className="stat-box-value" style={{ fontSize: '22px' }}>
                {stats.all?.avg.toFixed(2) || '0.00'}
              </div>
              <div className="stat-box-meta" style={{ color: 'var(--text-muted)' }}>
                Range Bounds: {stats.all?.min || '0'} to {stats.all?.max || '0'} | Total: {stats.all?.count.toLocaleString() || '0'} samples
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
