'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useData } from '../providers/DataProvider';
import { useVirtualization } from '../../hooks/useVirtualization';
import { DataPoint } from '../../lib/types';
import { CHART_THEME } from '../../lib/canvasUtils';

export const DataTable: React.FC = () => {
  const { getTableSlice, filteredCount } = useData();
  const ROW_HEIGHT = 36;
  const VIEWPORT_HEIGHT = 320;
  
  const [visibleRows, setVisibleRows] = useState<DataPoint[]>([]);
  const lastRequestRange = useRef<{ start: number; end: number }>({ start: -1, end: -1 });

  // virtual scrolling index computations
  const {
    startIndex,
    endIndex,
    totalHeight,
    offsetY,
    handleScroll,
    containerRef,
  } = useVirtualization({
    itemCount: filteredCount,
    rowHeight: ROW_HEIGHT,
    initialContainerHeight: VIEWPORT_HEIGHT,
    buffer: 5,
  });

  // Query slices from worker whenever scroll position shifts or data count updates
  useEffect(() => {
    // Prevent duplicated requests for the identical range
    getTableSlice(startIndex, endIndex, (slice) => {
      setVisibleRows(slice);
    });
    
    lastRequestRange.current = { start: startIndex, end: endIndex };
  }, [startIndex, endIndex, filteredCount, getTableSlice]);

  return (
    <div className="chart-card" style={{ flex: 2, minWidth: '350px', display: 'flex', flexDirection: 'column' }}>
      <div className="chart-header">
        <div>
          <h3>Data Records</h3>
          <p className="chart-subtitle">Virtualized table showing filtered logs ({filteredCount.toLocaleString()} items)</p>
        </div>
      </div>

      {/* Virtual Table Headers */}
      <div className="table-header-row">
        <div style={{ flex: '0 0 70px' }}>Row Index</div>
        <div style={{ flex: '1 1 80px' }}>Record ID</div>
        <div style={{ flex: '2 1 140px' }}>Timestamp</div>
        <div style={{ flex: '1 1 70px', textAlign: 'right' }}>Value</div>
        <div style={{ flex: '1 1 70px', textAlign: 'center' }}>Category</div>
        <div style={{ flex: '1 1 70px', textAlign: 'right' }}>Metric X</div>
        <div style={{ flex: '1 1 70px', textAlign: 'right' }}>Metric Y</div>
      </div>

      {/* Virtual Scroll Container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{
          position: 'relative',
          height: `${VIEWPORT_HEIGHT}px`,
          overflowY: 'auto',
          backgroundColor: 'rgba(0, 0, 0, 0.2)',
          borderRadius: '0 0 8px 8px',
        }}
      >
        {/* Virtual Scroll Height Simulator spacer */}
        <div style={{ height: `${totalHeight}px`, width: '100%', pointerEvents: 'none' }} />

        {/* Absolutely positioned rows */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            transform: `translateY(${offsetY}px)`,
          }}
        >
          {visibleRows.length === 0 ? (
            <div
              style={{
                height: `${VIEWPORT_HEIGHT}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'rgba(255,255,255,0.4)',
                fontSize: '13px',
              }}
            >
              No matching records found
            </div>
          ) : (
            visibleRows.map((row, index) => {
              const rowIndex = startIndex + index;
              const date = new Date(row.timestamp);
              const timeStr = date.toLocaleTimeString([], { hour12: false }) + '.' + String(row.timestamp % 1000).padStart(3, '0');
              const catColor = CHART_THEME.colors[row.category];

              return (
                <div
                  key={row.id}
                  className="table-row"
                  style={{
                    height: `${ROW_HEIGHT}px`,
                    display: 'flex',
                    alignItems: 'center',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                  }}
                >
                  <div style={{ flex: '0 0 70px', color: 'rgba(255,255,255,0.3)', fontSize: '11px', fontFamily: 'monospace' }}>
                    #{rowIndex.toLocaleString()}
                  </div>
                  <div style={{ flex: '1 1 80px', fontFamily: 'monospace', fontSize: '12px' }}>
                    {row.id}
                  </div>
                  <div style={{ flex: '2 1 140px', fontSize: '12px', color: 'rgba(255,255,255,0.7)' }}>
                    {timeStr}
                  </div>
                  <div style={{ flex: '1 1 70px', textAlign: 'right', fontWeight: 600, color: '#e2e8f0', fontSize: '12px' }}>
                    {row.value.toFixed(2)}
                  </div>
                  <div style={{ flex: '1 1 70px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span
                      className="cat-dot"
                      style={{
                        backgroundColor: catColor,
                        boxShadow: `0 0 8px ${catColor}`,
                        marginRight: '6px',
                      }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: catColor }}>{row.category}</span>
                  </div>
                  <div style={{ flex: '1 1 70px', textAlign: 'right', color: 'rgba(255,255,255,0.5)', fontSize: '11px', fontFamily: 'monospace' }}>
                    {row.metricX > 0 ? `+${row.metricX.toFixed(1)}` : row.metricX.toFixed(1)}
                  </div>
                  <div style={{ flex: '1 1 70px', textAlign: 'right', color: 'rgba(255,255,255,0.5)', fontSize: '11px', fontFamily: 'monospace' }}>
                    {row.metricY > 0 ? `+${row.metricY.toFixed(1)}` : row.metricY.toFixed(1)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
