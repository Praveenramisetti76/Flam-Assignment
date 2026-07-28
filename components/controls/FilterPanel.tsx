'use client';

import React from 'react';
import { useData } from '../providers/DataProvider';
import { AggregationMode } from '../../lib/types';
import { CHART_THEME } from '../../lib/canvasUtils';

export const FilterPanel: React.FC = () => {
  const {
    filters,
    aggregation,
    maxBufferSize,
    streamSpeed,
    pointsPerTick,
    isStreaming,
    isStressTesting,
    updateFilters,
    updateAggregation,
    updateMaxBufferSize,
    updateStreamSpeed,
    updatePointsPerTick,
    toggleStreaming,
    toggleStressTest,
    clearAllData
  } = useData();

  // Toggle categories checkboxes
  const handleCategoryChange = (cat: 'A' | 'B' | 'C' | 'D') => {
    updateFilters({
      categories: {
        ...filters.categories,
        [cat]: !filters.categories[cat]
      }
    });
  };

  const handleMinValChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    updateFilters({ valueMin: Math.min(val, filters.valueMax) });
  };

  const handleMaxValChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    updateFilters({ valueMax: Math.max(val, filters.valueMin) });
  };

  // Pre-configured time-range filter
  const handleTimeRangeChange = (rangeType: 'all' | '1m' | '5m' | '15m') => {
    if (rangeType === 'all') {
      updateFilters({ timeRange: null });
      return;
    }

    let diffMs = 60 * 1000;
    if (rangeType === '5m') diffMs = 5 * 60 * 1000;
    else if (rangeType === '15m') diffMs = 15 * 60 * 1000;

    const now = Date.now();
    updateFilters({ timeRange: [now - diffMs, now] });
  };

  return (
    <div className="filter-panel">
      {/* Simulation Controls Group */}
      <div className="filter-section">
        <h4>Stream Control</h4>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <button
            className={`btn ${isStreaming ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={toggleStreaming}
          >
            {isStreaming ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="4" y="4" width="4" height="16" />
                  <rect x="16" y="4" width="4" height="16" />
                </svg>
                Pause
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5,3 19,12 5,21" />
                </svg>
                Resume
              </span>
            )}
          </button>
          
          <button className="btn btn-secondary" onClick={clearAllData}>
            Reset Buffer
          </button>
        </div>

        <div className="control-slider">
          <label>Update Speed: {streamSpeed}ms</label>
          <input
            type="range"
            min="20"
            max="1000"
            step="10"
            value={streamSpeed}
            onChange={(e) => updateStreamSpeed(parseInt(e.target.value))}
            disabled={isStressTesting}
          />
        </div>

        <div className="control-slider">
          <label>Points/Interval: {pointsPerTick}</label>
          <input
            type="range"
            min="10"
            max="500"
            step="10"
            value={pointsPerTick}
            onChange={(e) => updatePointsPerTick(parseInt(e.target.value))}
            disabled={isStressTesting}
          />
        </div>

        <button
          className={`btn ${isStressTesting ? 'btn-danger' : 'btn-accent'}`}
          style={{ width: '100%', marginTop: '6px' }}
          onClick={toggleStressTest}
        >
          {isStressTesting ? 'Stop Stress Test' : 'Run 100k Stress Test'}
        </button>
      </div>

      {/* Categories Filtering Group */}
      <div className="filter-section">
        <h4>Category Filters</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          {(['A', 'B', 'C', 'D'] as const).map((cat) => {
            const catColor = CHART_THEME.colors[cat];
            return (
              <label key={cat} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.categories[cat]}
                  onChange={() => handleCategoryChange(cat)}
                />
                <span
                  className="cat-dot"
                  style={{
                    backgroundColor: catColor,
                    boxShadow: `0 0 6px ${catColor}`,
                  }}
                />
                <span>Category {cat}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Value Bounds Group */}
      <div className="filter-section">
        <h4>Value Bounds</h4>
        <div className="control-slider" style={{ marginTop: '10px' }}>
          <label>Min Boundary: {filters.valueMin.toFixed(0)}</label>
          <input
            type="range"
            min="0"
            max="100"
            value={filters.valueMin}
            onChange={handleMinValChange}
          />
        </div>
        <div className="control-slider">
          <label>Max Boundary: {filters.valueMax.toFixed(0)}</label>
          <input
            type="range"
            min="0"
            max="100"
            value={filters.valueMax}
            onChange={handleMaxValChange}
          />
        </div>
      </div>

      {/* Data Aggregation Group */}
      <div className="filter-section">
        <h4>Aggregation Period</h4>
        <div className="btn-group" style={{ marginTop: '10px' }}>
          {([
            { id: 'raw', name: 'Raw' },
            { id: '1m', name: '1 Min' },
            { id: '5m', name: '5 Min' },
            { id: '1h', name: '1 Hour' },
          ] as { id: AggregationMode; name: string }[]).map((mode) => (
            <button
              key={mode.id}
              className={`btn btn-toggle ${aggregation === mode.id ? 'active' : ''}`}
              onClick={() => updateAggregation(mode.id)}
            >
              {mode.name}
            </button>
          ))}
        </div>
      </div>

      {/* Historical Range Group */}
      <div className="filter-section" style={{ borderRight: 'none' }}>
        <h4>Timeline Span</h4>
        <div className="btn-group" style={{ marginTop: '10px' }}>
          <button
            className={`btn btn-toggle ${!filters.timeRange ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('all')}
          >
            All time
          </button>
          <button
            className={`btn btn-toggle ${filters.timeRange && (filters.timeRange[1] - filters.timeRange[0] <= 60000) ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('1m')}
          >
            1 Min
          </button>
          <button
            className={`btn btn-toggle ${filters.timeRange && (filters.timeRange[1] - filters.timeRange[0] > 60000 && filters.timeRange[1] - filters.timeRange[0] <= 300000) ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('5m')}
          >
            5 Min
          </button>
          <button
            className={`btn btn-toggle ${filters.timeRange && (filters.timeRange[1] - filters.timeRange[0] > 300000) ? 'active' : ''}`}
            onClick={() => handleTimeRangeChange('15m')}
          >
            15 Min
          </button>
        </div>
      </div>
    </div>
  );
};
