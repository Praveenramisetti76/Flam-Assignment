'use client';

import React, { useEffect, useRef } from 'react';
import { useData } from '../providers/DataProvider';
import { useChartRenderer } from '../../hooks/useChartRenderer';
import { CHART_THEME } from '../../lib/canvasUtils';

export const ScatterPlot: React.FC = () => {
  const { chartStore } = useData();
  const { canvasRef, dimensions, onRedrawRef } = useChartRenderer();
  
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const dataRef = useRef<any[]>([]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = dataRef.current;
    const { width, height } = dimensions;

    // Clear context
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 25, right: 20, bottom: 35, left: 45 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    if (plotWidth <= 0 || plotHeight <= 0) return;

    // Draw grid lines
    ctx.strokeStyle = CHART_THEME.gridColor;
    ctx.lineWidth = 1;
    ctx.fillStyle = CHART_THEME.textColor;
    ctx.font = '10px Outfit, Inter, sans-serif';
    
    // Draw Y grid ticks (-100 to 100)
    const yTicks = 4;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i++) {
      const val = -100 + (i / yTicks) * 200;
      const y = padding.top + plotHeight - (i / yTicks) * plotHeight;
      
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      ctx.fillText(val.toFixed(0), padding.left - 8, y);
    }

    // Draw X grid ticks (-100 to 100)
    const xTicks = 4;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xTicks; i++) {
      const val = -100 + (i / xTicks) * 200;
      const x = padding.left + (i / xTicks) * plotWidth;
      
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, height - padding.bottom);
      ctx.stroke();

      ctx.fillText(val.toFixed(0), x, height - padding.bottom + 8);
    }

    // Draw central axis cross (X=0, Y=0) in the middle
    ctx.strokeStyle = CHART_THEME.axisColor;
    ctx.lineWidth = 1.5;
    
    const centerY = padding.top + plotHeight / 2;
    const centerX = padding.left + plotWidth / 2;
    
    ctx.beginPath();
    // X central line
    ctx.moveTo(padding.left, centerY);
    ctx.lineTo(width - padding.right, centerY);
    // Y central line
    ctx.moveTo(centerX, padding.top);
    ctx.lineTo(centerX, height - padding.bottom);
    ctx.stroke();

    if (data.length === 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = CHART_THEME.textColor;
      ctx.fillText('No data available', width / 2, height / 2);
      return;
    }

    // Coordinate mapping functions
    const mapX = (val: number) => {
      // Input: -100 to 100
      const pct = (val + 100) / 200;
      return padding.left + pct * plotWidth;
    };

    const mapY = (val: number) => {
      // Input: -100 to 100
      const pct = (val + 100) / 200;
      return padding.top + plotHeight - pct * plotHeight;
    };

    // Clip rendering path to plotting boundaries
    ctx.save();
    ctx.beginPath();
    ctx.rect(padding.left, padding.top, plotWidth, plotHeight);
    ctx.clip();

    // Group and draw dots in batches by category color to avoid path binding performance lags
    const categories: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    categories.forEach(cat => {
      ctx.fillStyle = CHART_THEME.colors[cat];
      ctx.beginPath();
      
      const catPoints = data.filter(item => item.category === cat);
      for (let i = 0; i < catPoints.length; i++) {
        const pt = catPoints[i];
        const x = mapX(pt.metricX);
        const y = mapY(pt.metricY);
        
        ctx.moveTo(x + 2.5, y);
        ctx.arc(x, y, 2.5, 0, 2 * Math.PI);
      }
      ctx.fill();
    });

    ctx.restore();

    // Outer bounding axis lines
    ctx.strokeStyle = CHART_THEME.axisColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(padding.left, padding.top, plotWidth, plotHeight);
  };

  onRedrawRef.current = draw;

  useEffect(() => {
    return chartStore.subscribe((payload) => {
      dataRef.current = payload.scatterPlotData;
      draw();
    });
  }, [chartStore, dimensions]);

  // Find and show details of the closest hovered scatter dot
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const tooltip = tooltipRef.current;
    const data = dataRef.current;
    if (!canvas || !tooltip || data.length === 0 || !dimensions) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const padding = { top: 25, right: 20, bottom: 35, left: 45 };
    const plotWidth = dimensions.width - padding.left - padding.right;
    const plotHeight = dimensions.height - padding.top - padding.bottom;

    if (mouseX < padding.left || mouseX > dimensions.width - padding.right || mouseY < padding.top || mouseY > dimensions.height - padding.bottom) {
      tooltip.style.display = 'none';
      return;
    }

    const mapX = (val: number) => {
      const pct = (val + 100) / 200;
      return padding.left + pct * plotWidth;
    };

    const mapY = (val: number) => {
      const pct = (val + 100) / 200;
      return padding.top + plotHeight - pct * plotHeight;
    };

    // Find the point in data that has the shortest Euclidean distance to the mouse
    let closestIndex = -1;
    let minDistanceSq = 200; // max threshold radius squared (approx 14 pixels distance)

    for (let i = 0; i < data.length; i++) {
      const pt = data[i];
      const px = mapX(pt.metricX);
      const py = mapY(pt.metricY);
      
      const dx = mouseX - px;
      const dy = mouseY - py;
      const distSq = dx * dx + dy * dy;

      if (distSq < minDistanceSq) {
        minDistanceSq = distSq;
        closestIndex = i;
      }
    }

    if (closestIndex === -1) {
      tooltip.style.display = 'none';
      return;
    }

    const closestPoint = data[closestIndex];
    const ptX = mapX(closestPoint.metricX);
    const ptY = mapY(closestPoint.metricY);

    tooltip.style.display = 'block';
    tooltip.style.left = `${ptX + rect.left}px`;
    tooltip.style.top = `${ptY + rect.top - 65}px`;

    const cat = closestPoint.category as 'A' | 'B' | 'C' | 'D';

    tooltip.innerHTML = `
      <div style="font-size: 10px; color: rgba(255,255,255,0.4); font-family: Outfit, sans-serif;">Point Details</div>
      <div style="font-size: 11px; color: ${CHART_THEME.colors[cat]}; font-weight: bold; font-family: Outfit, sans-serif;">Category: ${cat}</div>
      <div style="font-size: 11px; color: rgba(255,255,255,0.85); font-family: Outfit, sans-serif;">X: ${closestPoint.metricX.toFixed(1)} | Y: ${closestPoint.metricY.toFixed(1)}</div>
    `;
  };

  const handleMouseLeave = () => {
    if (tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
  };

  return (
    <div className="chart-card" style={{ position: 'relative', flex: '1 1 280px' }}>
      <div className="chart-header">
        <div>
          <h3>Value Correlation</h3>
          <p className="chart-subtitle">Scatter distribution of metrics X vs Y</p>
        </div>
      </div>
      
      <div className="chart-canvas-container" style={{ position: 'relative', height: '240px', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', cursor: 'pointer', display: 'block' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
        
        {/* Tooltip Overlay */}
        <div
          ref={tooltipRef}
          className="chart-tooltip"
          style={{
            position: 'fixed',
            transform: 'translateX(-50%)',
            pointerEvents: 'none',
            display: 'none',
            zIndex: 100,
            padding: '6px 10px',
            backgroundColor: CHART_THEME.tooltipBg,
            border: `1px solid ${CHART_THEME.tooltipBorder}`,
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        />
      </div>
    </div>
  );
};
