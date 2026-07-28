'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useData } from '../providers/DataProvider';
import { usePerformanceMonitor } from '../../hooks/usePerformanceMonitor';
import { formatBytes } from '../../lib/performanceUtils';

export const PerformanceMonitor: React.FC = () => {
  const { totalCount, filteredCount, updateLatency, throughput, isStressTesting } = useData();
  const { fps, memory } = usePerformanceMonitor();
  
  const sparklineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // History arrays for sparkline rendering
  const fpsHistory = useRef<number[]>(Array(80).fill(60));
  const memHistory = useRef<number[]>(Array(80).fill(0));

  // Redraw the Performance HUD Sparkline
  useEffect(() => {
    // Append newest details
    fpsHistory.current.push(fps);
    fpsHistory.current.shift();

    memHistory.current.push(memory.used);
    memHistory.current.shift();

    const canvas = sparklineCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = window.devicePixelRatio || 1;
    const width = 140;
    const height = 40;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(ratio, ratio);

    ctx.clearRect(0, 0, width, height);

    // Draw grid background
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // 1. Draw FPS Sparkline (Green/Amber line)
    ctx.beginPath();
    const len = fpsHistory.current.length;
    for (let i = 0; i < len; i++) {
      const val = fpsHistory.current[i];
      const x = (i / (len - 1)) * width;
      // map 0-60 fps to height (inverted)
      const y = height - (val / 60) * (height - 6) - 3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    
    // Choose color based on FPS
    let fpsColor = '#10b981'; // Emerald
    if (fps < 45) fpsColor = '#f59e0b'; // Amber
    if (fps < 30) fpsColor = '#ef4444'; // Red
    
    ctx.strokeStyle = fpsColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Add glowing bottom fill
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = `${fpsColor}12`;
    ctx.fill();

  }, [fps, memory.used]);

  return (
    <div className="perf-hud">
      {/* FPS Gauge */}
      <div className="hud-metric">
        <span className="hud-label">Rendering Frame Rate</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
          <span
            className="hud-value"
            style={{
              color: fps >= 55 ? '#10b981' : fps >= 40 ? '#f59e0b' : '#ef4444',
              textShadow: `0 0 10px ${fps >= 55 ? '#10b98133' : '#f59e0b33'}`,
            }}
          >
            {fps} <span className="hud-unit">FPS</span>
          </span>
        </div>
        <div className="hud-bar-container">
          <div
            className="hud-bar-fill"
            style={{
              width: `${(fps / 60) * 100}%`,
              backgroundColor: fps >= 55 ? '#10b981' : fps >= 40 ? '#f59e0b' : '#ef4444',
            }}
          />
        </div>
      </div>

      {/* Memory Utilization */}
      <div className="hud-metric">
        <span className="hud-label">JS Heap Allocated</span>
        <span className="hud-value" style={{ color: '#06b6d4', textShadow: '0 0 10px #06b6d433' }}>
          {memory.used > 0 ? `${memory.used} MB` : 'N/A'}
        </span>
        <span className="hud-meta">Limit: {memory.limit > 0 ? `${memory.limit} MB` : 'N/A'}</span>
      </div>

      {/* Sparkline Visualizer */}
      <div className="hud-metric" style={{ flex: '0 0 auto', justifyContent: 'center' }}>
        <span className="hud-label">Performance Trend</span>
        <canvas ref={sparklineCanvasRef} style={{ marginTop: '4px', borderRadius: '4px', backgroundColor: 'rgba(0,0,0,0.1)' }} />
      </div>

      {/* Buffer Metrics */}
      <div className="hud-metric">
        <span className="hud-label">Memory Buffer Rows</span>
        <span className="hud-value" style={{ color: '#a855f7', textShadow: '0 0 10px #a855f733' }}>
          {totalCount.toLocaleString()}
        </span>
        <span className="hud-meta">Filtered: {filteredCount.toLocaleString()}</span>
      </div>

      {/* Throughput */}
      <div className="hud-metric">
        <span className="hud-label">Worker Latency</span>
        <span className="hud-value" style={{ color: '#f59e0b', textShadow: '0 0 10px #f59e0b33' }}>
          {updateLatency} <span className="hud-unit">ms</span>
        </span>
        <span className="hud-meta">Throughput: {throughput.toLocaleString()}/sec</span>
      </div>

      {/* Stress Indicator */}
      <div className="hud-metric" style={{ borderRight: 'none' }}>
        <span className="hud-label">Dashboard State</span>
        <span className="hud-value" style={{ color: isStressTesting ? '#ec4899' : '#10b981' }}>
          {isStressTesting ? 'STRESS MODE' : 'STABLE'}
        </span>
        <span className="hud-meta">{isStressTesting ? '100k pts @ 50ms' : '10k pts @ 100ms'}</span>
      </div>
    </div>
  );
};
