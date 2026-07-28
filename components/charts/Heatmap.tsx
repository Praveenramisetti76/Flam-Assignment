'use client';

import React, { useEffect, useRef } from 'react';
import { useData } from '../providers/DataProvider';
import { useChartRenderer } from '../../hooks/useChartRenderer';
import { CHART_THEME } from '../../lib/canvasUtils';

export const Heatmap: React.FC = () => {
  const { chartStore } = useData();
  const { canvasRef, dimensions, onRedrawRef } = useChartRenderer();
  
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const dataRef = useRef<number[][]>([]);

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !dimensions) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grid = dataRef.current;
    const { width, height } = dimensions;

    // Clear context
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 25, right: 20, bottom: 35, left: 45 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    if (plotWidth <= 0 || plotHeight <= 0) return;

    // Draw Y axis labels (Grid Row indices 0 to 9)
    ctx.fillStyle = CHART_THEME.textColor;
    ctx.font = '10px Outfit, Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    
    for (let r = 0; r < 10; r++) {
      const y = padding.top + plotHeight - ((r + 0.5) / 10) * plotHeight;
      ctx.fillText(`Row ${r}`, padding.left - 8, y);
    }

    // Draw X axis labels (Grid Col indices 0 to 9)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let c = 0; c < 10; c++) {
      const x = padding.left + ((c + 0.5) / 10) * plotWidth;
      ctx.fillText(`Col ${c}`, x, height - padding.bottom + 8);
    }

    if (grid.length === 0) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No data available', width / 2, height / 2);
      return;
    }

    // Find the max value in the grid to normalize colors
    let maxVal = 1;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        if (grid[r][c] > maxVal) {
          maxVal = grid[r][c];
        }
      }
    }

    const cellWidth = plotWidth / 10;
    const cellHeight = plotHeight / 10;

    // Draw grid cells
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        const val = grid[r][c];
        const ratio = val / maxVal;
        
        // Skip drawing entirely transparent/empty cells
        if (val === 0) continue;

        const x = padding.left + c * cellWidth;
        // Flip Y index so Row 0 is at the bottom
        const y = padding.top + plotHeight - (r + 1) * cellHeight;

        // Custom gradient color based on density (Purple to Magenta/Yellow)
        // HSL: 260 is Indigo, 330 is Pink/Magenta. We blend from Indigo to Magenta.
        const hue = 260 + ratio * 70; // 260 to 330
        const sat = 80 + ratio * 20; // 80% to 100%
        const light = 45 + ratio * 15; // 45% to 60%
        
        ctx.fillStyle = `hsla(${hue}, ${sat}%, ${light}%, ${0.15 + ratio * 0.85})`;
        ctx.fillRect(x + 0.5, y + 0.5, cellWidth - 1, cellHeight - 1);
        
        // Draw numeric value directly inside cell if width allows and value is substantial
        if (cellWidth > 22 && val > 0 && ratio > 0.1) {
          ctx.fillStyle = ratio > 0.5 ? '#ffffff' : CHART_THEME.textColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '9px monospace';
          ctx.fillText(val.toString(), x + cellWidth / 2, y + cellHeight / 2);
        }
      }
    }

    // Border surrounding the plot
    ctx.strokeStyle = CHART_THEME.axisColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(padding.left, padding.top, plotWidth, plotHeight);
  };

  onRedrawRef.current = draw;

  useEffect(() => {
    return chartStore.subscribe((payload) => {
      dataRef.current = payload.heatmapData;
      draw();
    });
  }, [chartStore, dimensions]);

  // Track cursor and display tooltip overlay for active cells
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const tooltip = tooltipRef.current;
    const grid = dataRef.current;
    if (!canvas || !tooltip || grid.length === 0 || !dimensions) return;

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

    const cellWidth = plotWidth / 10;
    const cellHeight = plotHeight / 10;

    // Calculate grid coordinate indices
    const colIndex = Math.floor((mouseX - padding.left) / cellWidth);
    // Y-axis is inverted
    const rowIndex = Math.floor((padding.top + plotHeight - mouseY) / cellHeight);

    if (rowIndex < 0 || rowIndex >= 10 || colIndex < 0 || colIndex >= 10) {
      tooltip.style.display = 'none';
      return;
    }

    const val = grid[rowIndex][colIndex];

    const ptX = padding.left + colIndex * cellWidth + cellWidth / 2;
    const ptY = padding.top + plotHeight - (rowIndex + 1) * cellHeight + cellHeight / 2;

    tooltip.style.display = 'block';
    tooltip.style.left = `${ptX + rect.left}px`;
    tooltip.style.top = `${ptY + rect.top - 65}px`;

    tooltip.innerHTML = `
      <div style="font-size: 10px; color: rgba(255,255,255,0.4); font-family: Outfit, sans-serif;">Grid Coordinates</div>
      <div style="font-size: 12px; font-weight: bold; color: #ec4899; font-family: Outfit, sans-serif;">[Row ${rowIndex}, Col ${colIndex}]</div>
      <div style="font-size: 11px; color: rgba(255,255,255,0.85); font-family: Outfit, sans-serif;">Density Count: ${val.toLocaleString()}</div>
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
          <h3>Density Heatmap</h3>
          <p className="chart-subtitle">10x10 value cluster distribution grid</p>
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
