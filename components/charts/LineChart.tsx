'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useData } from '../providers/DataProvider';
import { useChartRenderer } from '../../hooks/useChartRenderer';
import { CHART_THEME } from '../../lib/canvasUtils';

export const LineChart: React.FC = () => {
  const { chartStore, aggregation } = useData();
  const { canvasRef, dimensions, zoomRef, panRef, resetZoom, onRedrawRef } = useChartRenderer();
  const [isZoomed, setIsZoomed] = useState(false);
  
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const dataRef = useRef<any[]>([]);

  // Redraw loop
  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = dataRef.current;
    const { width, height } = dimensions;

    // Clear previous drawing
    ctx.clearRect(0, 0, width, height);

    // Padding configuration
    const padding = { top: 20, right: 20, bottom: 35, left: 45 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    if (plotWidth <= 0 || plotHeight <= 0) return;

    // 1. Draw grid background & labels
    ctx.strokeStyle = CHART_THEME.gridColor;
    ctx.lineWidth = 1;
    ctx.fillStyle = CHART_THEME.textColor;
    ctx.font = '10px Outfit, Inter, sans-serif';
    
    // Draw Y grid lines and labels (0 to 100)
    const yTicks = 5;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i++) {
      const val = (i / yTicks) * 100;
      const y = padding.top + plotHeight - (i / yTicks) * plotHeight;
      
      // Grid line
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      // Label
      ctx.fillText(val.toFixed(0), padding.left - 8, y);
    }

    if (data.length === 0) {
      // Draw Empty State Text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = CHART_THEME.textColor;
      ctx.font = '13px Outfit, Inter, sans-serif';
      ctx.fillText('No data available', width / 2, height / 2);
      return;
    }

    // Determine X range (Time range)
    const minTime = data[0].timestamp;
    const maxTime = data[data.length - 1].timestamp;
    const timeSpan = maxTime - minTime || 1;

    // Apply Zoom & Pan mathematical transformations
    const zoom = zoomRef.current;
    const pan = panRef.current;

    // Check zoom state for React overlay
    if (zoom > 1 || pan !== 0) {
      if (!isZoomed) setIsZoomed(true);
    } else {
      if (isZoomed) setIsZoomed(false);
    }

    const zoomedSpan = timeSpan / zoom;
    const timeShift = pan * (timeSpan / plotWidth);
    const currentMinTime = minTime - timeShift;
    const currentMaxTime = currentMinTime + zoomedSpan;

    // Mapping functions
    const mapX = (ts: number) => {
      return padding.left + ((ts - currentMinTime) / (currentMaxTime - currentMinTime)) * plotWidth;
    };

    const mapY = (val: number) => {
      return padding.top + plotHeight - (val / 100) * plotHeight;
    };

    // Draw X grid lines and labels
    const xTicks = 5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xTicks; i++) {
      const ts = currentMinTime + (i / xTicks) * (currentMaxTime - currentMinTime);
      const x = mapX(ts);

      if (x >= padding.left && x <= width - padding.right) {
        // Grid line
        ctx.beginPath();
        ctx.moveTo(x, padding.top);
        ctx.lineTo(x, height - padding.bottom);
        ctx.stroke();

        // Label (formatted time)
        const date = new Date(ts);
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        ctx.fillText(timeStr, x, height - padding.bottom + 8);
      }
    }

    // Clip rendering path to plotting boundaries (prevents lines drawing outside chart)
    ctx.save();
    ctx.beginPath();
    ctx.rect(padding.left, padding.top, plotWidth, plotHeight);
    ctx.clip();

    // 2. Draw historical value path
    ctx.beginPath();
    let first = true;
    for (let i = 0; i < data.length; i++) {
      const pt = data[i];
      const x = mapX(pt.timestamp);
      const y = mapY(pt.value);

      if (first) {
        ctx.moveTo(x, y);
        first = false;
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.strokeStyle = CHART_THEME.colors.A;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 3. Draw gradient area fill underneath the curve
    if (data.length > 0) {
      ctx.lineTo(mapX(data[data.length - 1].timestamp), mapY(0));
      ctx.lineTo(mapX(data[0].timestamp), mapY(0));
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
      gradient.addColorStop(0, CHART_THEME.chartGlow);
      gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    ctx.restore();

    // 4. Draw axis frame lines
    ctx.strokeStyle = CHART_THEME.axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding.left, height - padding.bottom);
    ctx.lineTo(width - padding.right, height - padding.bottom);
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.stroke();
  };

  // Register draw listener to hook
  onRedrawRef.current = draw;

  // Listen to incoming worker payload ticks
  useEffect(() => {
    return chartStore.subscribe((payload) => {
      dataRef.current = payload.lineChartData;
      draw();
    });
  }, [chartStore, dimensions]);

  // Handle hovering coordinates mapping
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const tooltip = tooltipRef.current;
    const data = dataRef.current;
    if (!canvas || !tooltip || data.length === 0 || !dimensions) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const padding = { top: 20, right: 20, bottom: 35, left: 45 };
    const plotWidth = dimensions.width - padding.left - padding.right;

    // Check if within graph plot borders
    if (mouseX < padding.left || mouseX > dimensions.width - padding.right) {
      tooltip.style.display = 'none';
      return;
    }

    // Determine current timeline window
    const minTime = data[0].timestamp;
    const maxTime = data[data.length - 1].timestamp;
    const timeSpan = maxTime - minTime || 1;

    const zoom = zoomRef.current;
    const pan = panRef.current;

    const zoomedSpan = timeSpan / zoom;
    const timeShift = pan * (timeSpan / plotWidth);
    const currentMinTime = minTime - timeShift;
    const currentMaxTime = currentMinTime + zoomedSpan;

    // Convert mouse X back to timestamp
    const hoverTime = currentMinTime + ((mouseX - padding.left) / plotWidth) * (currentMaxTime - currentMinTime);

    // Binary search closest point for hover tooltip
    let low = 0;
    let high = data.length - 1;
    let closestIndex = 0;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (Math.abs(data[mid].timestamp - hoverTime) < Math.abs(data[closestIndex].timestamp - hoverTime)) {
        closestIndex = mid;
      }
      if (data[mid].timestamp < hoverTime) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    const closestPoint = data[closestIndex];

    // Compute coordinate mapping
    const ptX = padding.left + ((closestPoint.timestamp - currentMinTime) / (currentMaxTime - currentMinTime)) * plotWidth;
    const ptY = padding.top + (dimensions.height - padding.top - padding.bottom) - (closestPoint.value / 100) * (dimensions.height - padding.top - padding.bottom);

    // Place HTML Tooltip at location
    tooltip.style.display = 'block';
    tooltip.style.left = `${ptX + rect.left}px`;
    tooltip.style.top = `${ptY + rect.top - 55}px`;

    const date = new Date(closestPoint.timestamp);
    const timeStr = date.toLocaleTimeString([], { hour12: false });
    
    tooltip.innerHTML = `
      <div style="font-size: 10px; color: rgba(255,255,255,0.4); font-family: Outfit, sans-serif;">${timeStr}</div>
      <div style="font-size: 13px; font-weight: bold; color: ${CHART_THEME.colors.A}; font-family: Outfit, sans-serif;">${closestPoint.value.toFixed(2)}</div>
    `;
  };

  const handleMouseLeave = () => {
    if (tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
  };

  return (
    <div className="chart-card" style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
      <div className="chart-header">
        <div>
          <h3>Value History</h3>
          <p className="chart-subtitle">Real-time time series ({aggregation} view)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {isZoomed && (
            <button className="btn-small btn-secondary" onClick={resetZoom}>
              Reset Zoom
            </button>
          )}
          <span className="badge" style={{ backgroundColor: 'rgba(99, 102, 241, 0.1)', color: CHART_THEME.colors.A }}>
            Scroll to zoom • Drag to pan
          </span>
        </div>
      </div>
      
      <div className="chart-canvas-container" style={{ position: 'relative', height: '240px', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: '100%', cursor: 'crosshair', display: 'block' }}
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
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            transition: 'opacity 0.1s ease-out'
          }}
        />
      </div>
    </div>
  );
};
