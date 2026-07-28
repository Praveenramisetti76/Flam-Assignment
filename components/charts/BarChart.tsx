'use client';

import React, { useEffect, useRef } from 'react';
import { useData } from '../providers/DataProvider';
import { useChartRenderer } from '../../hooks/useChartRenderer';
import { CHART_THEME } from '../../lib/canvasUtils';

export const BarChart: React.FC = () => {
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

    const padding = { top: 25, right: 15, bottom: 35, left: 45 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    if (plotWidth <= 0 || plotHeight <= 0) return;

    // Draw Y-axis grid and labels
    ctx.strokeStyle = CHART_THEME.gridColor;
    ctx.lineWidth = 1;
    ctx.fillStyle = CHART_THEME.textColor;
    ctx.font = '10px Outfit, Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const val = (i / yTicks) * 100;
      const y = padding.top + plotHeight - (i / yTicks) * plotHeight;
      
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      ctx.fillText(val.toFixed(0), padding.left - 8, y);
    }

    if (data.length === 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = CHART_THEME.textColor;
      ctx.fillText('No data available', width / 2, height / 2);
      return;
    }

    // Determine bar layout dimensions
    const categoryCount = data.length;
    const barSpacing = plotWidth / categoryCount;
    const barWidth = barSpacing * 0.55; // width of a bar (with margin)

    // Draw bars
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      const cat = item.category as 'A' | 'B' | 'C' | 'D';
      const color = CHART_THEME.colors[cat] || CHART_THEME.colors.A;

      const barHeight = (item.value / 100) * plotHeight;
      const x = padding.left + i * barSpacing + (barSpacing - barWidth) / 2;
      const y = padding.top + plotHeight - barHeight;

      // Draw rounded/flat bar
      ctx.fillStyle = color;
      
      // Draw a subtle vertical gradient inside the bar
      const grad = ctx.createLinearGradient(x, y, x, y + barHeight);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
      ctx.fillStyle = grad;
      
      // Rounded bar top
      ctx.beginPath();
      const radius = Math.min(6, barHeight);
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0]);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();

      // Draw category label below
      ctx.fillStyle = CHART_THEME.textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = '11px Outfit, Inter, sans-serif';
      ctx.fillText(`Cat ${cat}`, x + barWidth / 2, height - padding.bottom + 8);
    }

    // Draw bounding frame lines
    ctx.strokeStyle = CHART_THEME.axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding.left, height - padding.bottom);
    ctx.lineTo(width - padding.right, height - padding.bottom);
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.stroke();
  };

  onRedrawRef.current = draw;

  useEffect(() => {
    return chartStore.subscribe((payload) => {
      dataRef.current = payload.barChartData;
      draw();
    });
  }, [chartStore, dimensions]);

  // Handle Tooltip Mouse Hovering over Category Bars
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const tooltip = tooltipRef.current;
    const data = dataRef.current;
    if (!canvas || !tooltip || data.length === 0 || !dimensions) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const padding = { top: 25, right: 15, bottom: 35, left: 45 };
    const plotWidth = dimensions.width - padding.left - padding.right;
    const plotHeight = dimensions.height - padding.top - padding.bottom;

    if (mouseX < padding.left || mouseX > dimensions.width - padding.right || mouseY < padding.top || mouseY > dimensions.height - padding.bottom) {
      tooltip.style.display = 'none';
      return;
    }

    const categoryCount = data.length;
    const barSpacing = plotWidth / categoryCount;
    const barWidth = barSpacing * 0.55;

    // Check which category is closest to cursor X
    let hoveredIndex = -1;
    for (let i = 0; i < data.length; i++) {
      const xStart = padding.left + i * barSpacing + (barSpacing - barWidth) / 2;
      const xEnd = xStart + barWidth;
      
      if (mouseX >= xStart && mouseX <= xEnd) {
        hoveredIndex = i;
        break;
      }
    }

    if (hoveredIndex === -1) {
      tooltip.style.display = 'none';
      return;
    }

    const item = data[hoveredIndex];
    const cat = item.category as 'A' | 'B' | 'C' | 'D';
    const barHeight = (item.value / 100) * plotHeight;
    const ptX = padding.left + hoveredIndex * barSpacing + barSpacing / 2;
    const ptY = padding.top + plotHeight - barHeight;

    tooltip.style.display = 'block';
    tooltip.style.left = `${ptX + rect.left}px`;
    tooltip.style.top = `${ptY + rect.top - 65}px`;

    tooltip.innerHTML = `
      <div style="font-size: 10px; color: rgba(255,255,255,0.4); font-family: Outfit, sans-serif;">Category ${cat} Details</div>
      <div style="font-size: 13px; font-weight: bold; color: ${CHART_THEME.colors[cat]}; font-family: Outfit, sans-serif;">Avg Value: ${item.value.toFixed(1)}</div>
      <div style="font-size: 10px; color: rgba(255,255,255,0.6); font-family: Outfit, sans-serif;">Count: ${item.count.toLocaleString()}</div>
    `;
  };

  const handleMouseLeave = () => {
    if (tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
  };

  return (
    <div className="chart-card" style={{ position: 'relative', flex: '1 1 240px' }}>
      <div className="chart-header">
        <div>
          <h3>Category Statistics</h3>
          <p className="chart-subtitle">Category averages & sample volumes</p>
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
