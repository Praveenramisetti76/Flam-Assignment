'use client';

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { DataPoint, FilterConfig, AggregationMode, DashboardStats, WorkerResponse, WorkerRequest } from '../../lib/types';
import { generateDataset, generateDataPoint } from '../../lib/dataGenerator';

// Pub-Sub Event Store for high-frequency chart redrawing
class ChartDataStore {
  private listeners = new Set<(data: any) => void>();
  private latestData: any = null;

  subscribe(listener: (data: any) => void) {
    this.listeners.add(listener);
    if (this.latestData) {
      listener(this.latestData);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(data: any) {
    this.latestData = data;
    this.listeners.forEach(listener => listener(data));
  }

  getLatest() {
    return this.latestData;
  }
}

interface DataContextType {
  // Config state
  filters: FilterConfig;
  aggregation: AggregationMode;
  maxBufferSize: number;
  streamSpeed: number;
  pointsPerTick: number;
  isStreaming: boolean;
  isStressTesting: boolean;
  
  // UI metrics (throttled)
  stats: Record<string, DashboardStats>;
  totalCount: number;
  filteredCount: number;
  updateLatency: number;
  throughput: number;
  
  // Chart store (Pub-Sub)
  chartStore: ChartDataStore;

  // Actions
  updateFilters: (filters: Partial<FilterConfig>) => void;
  updateAggregation: (mode: AggregationMode) => void;
  updateMaxBufferSize: (size: number) => void;
  updateStreamSpeed: (speed: number) => void;
  updatePointsPerTick: (points: number) => void;
  toggleStreaming: () => void;
  toggleStressTest: () => void;
  clearAllData: () => void;
  
  // Table Data Retrieval RPC
  getTableSlice: (start: number, end: number, callback: (slice: DataPoint[], total: number) => void) => void;
}

const DataContext = createContext<DataContextType | null>(null);

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
};

export const DataProvider: React.FC<{
  initialData: DataPoint[];
  children: React.ReactNode;
}> = ({ initialData, children }) => {
  const workerRef = useRef<Worker | null>(null);
  const chartStoreRef = useRef(new ChartDataStore());
  
  // Data streaming configurations
  const [filters, setFilters] = useState<FilterConfig>({
    categories: { A: true, B: true, C: true, D: true },
    valueMin: 0,
    valueMax: 100,
    timeRange: null,
  });
  const [aggregation, setAggregation] = useState<AggregationMode>('raw');
  const [maxBufferSize, setMaxBufferSize] = useState<number>(10000);
  const [streamSpeed, setStreamSpeed] = useState<number>(100); // ms
  const [pointsPerTick, setPointsPerTick] = useState<number>(100); // new points generated every tick
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [isStressTesting, setIsStressTesting] = useState<boolean>(false);

  // Throttled stats for UI
  const [stats, setStats] = useState<Record<string, DashboardStats>>({});
  const [totalCount, setTotalCount] = useState<number>(initialData.length);
  const [filteredCount, setFilteredCount] = useState<number>(initialData.length);
  const [updateLatency, setUpdateLatency] = useState<number>(0);
  const [throughput, setThroughput] = useState<number>(0);

  // Mutable values for calculations
  const totalPointsRef = useRef<number>(initialData.length);
  const throughputCountRef = useRef<number>(0);
  const prevValueRef = useRef<number>(initialData[initialData.length - 1]?.value || 50);
  const lastTimestampRef = useRef<number>(initialData[initialData.length - 1]?.timestamp || Date.now());

  // Pending RPC slice requests
  const pendingRequests = useRef<Map<string, (slice: DataPoint[], total: number) => void>>(new Map());
  // Track slice listeners so we can force table refresh when new data arrives
  const tableRefreshCallbackRef = useRef<(() => void) | null>(null);

  // Spawns Web Worker and configures message listeners
  useEffect(() => {
    // Client-side only
    const worker = new Worker(new URL('../../workers/data.worker.ts', import.meta.url), {
      type: 'module',
    });
    
    workerRef.current = worker;

    // Send initial dataset to hydrate
    worker.postMessage({
      type: 'INIT_DATA',
      payload: { initialData }
    });

    // Set initial buffer limit
    worker.postMessage({
      type: 'SET_MAX_BUFFER',
      payload: { size: maxBufferSize }
    });

    let lastStateUpdate = 0;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const res = event.data;
      
      if (res.type === 'TICK') {
        const { stats: wStats, lineChartData, barChartData, scatterPlotData, heatmapData, filteredCount: wFilteredCount, totalCount: wTotalCount, processingTime } = res.payload;
        
        totalPointsRef.current = wTotalCount;
        
        // 1. Emit chart data immediately to high-frequency subscribers
        chartStoreRef.current.emit({
          lineChartData,
          barChartData,
          scatterPlotData,
          heatmapData
        });
        
        // 2. Refresh active table slice if table layout needs updating
        if (tableRefreshCallbackRef.current) {
          tableRefreshCallbackRef.current();
        }

        // 3. Throttle React state changes for dashboard text stats (every 500ms) to preserve FPS
        const now = performance.now();
        if (now - lastStateUpdate > 500) {
          setStats(wStats);
          setTotalCount(wTotalCount);
          setFilteredCount(wFilteredCount);
          setUpdateLatency(parseFloat(processingTime.toFixed(1)));
          lastStateUpdate = now;
        }
      } else if (res.type === 'TABLE_SLICE') {
        const { reqId, slice, totalFiltered } = res.payload;
        const cb = pendingRequests.current.get(reqId);
        if (cb) {
          cb(slice, totalFiltered);
          pendingRequests.current.delete(reqId);
        }
      }
    };

    return () => {
      worker.terminate();
    };
  }, [initialData]);

  // Synchronize filter state changes with the worker
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'UPDATE_FILTERS',
        payload: { filters, aggregation }
      });
    }
  }, [filters, aggregation]);

  // Synchronize buffer size shifts
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'SET_MAX_BUFFER',
        payload: { size: maxBufferSize }
      });
    }
  }, [maxBufferSize]);

  // Track throughput (points per second)
  useEffect(() => {
    const interval = setInterval(() => {
      setThroughput(throughputCountRef.current);
      throughputCountRef.current = 0;
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Stream data generator loop
  useEffect(() => {
    if (!isStreaming || !workerRef.current) return;

    const interval = setInterval(() => {
      const points: DataPoint[] = [];
      const now = Date.now();
      const count = pointsPerTick;
      
      const lastTs = lastTimestampRef.current;
      const step = (now - lastTs) / count;
      let prevVal = prevValueRef.current;
      
      for (let i = 0; i < count; i++) {
        const ts = lastTs + (i + 1) * step;
        const pt = generateDataPoint(ts, prevVal);
        points.push(pt);
        prevVal = pt.value;
      }
      
      lastTimestampRef.current = now;
      prevValueRef.current = prevVal;
      throughputCountRef.current += count;

      if (workerRef.current) {
        workerRef.current.postMessage({
          type: 'ADD_DATA',
          payload: { points }
        });
      }
    }, streamSpeed);

    return () => clearInterval(interval);
  }, [isStreaming, streamSpeed, pointsPerTick]);

  // Trigger state modifier callbacks
  const updateFilters = useCallback((updates: Partial<FilterConfig>) => {
    setFilters(prev => ({ ...prev, ...updates }));
  }, []);

  const updateAggregation = useCallback((mode: AggregationMode) => {
    setAggregation(mode);
  }, []);

  const updateMaxBufferSize = useCallback((size: number) => {
    setMaxBufferSize(size);
  }, []);

  const updateStreamSpeed = useCallback((speed: number) => {
    setStreamSpeed(speed);
  }, []);

  const updatePointsPerTick = useCallback((points: number) => {
    setPointsPerTick(points);
  }, []);

  const toggleStreaming = useCallback(() => {
    setIsStreaming(prev => !prev);
  }, []);

  const toggleStressTest = useCallback(() => {
    setIsStressTesting(prev => {
      const nextStress = !prev;
      if (nextStress) {
        // High load: 100k data buffer, 500 points/tick, 50ms interval
        setMaxBufferSize(100000);
        setPointsPerTick(500);
        setStreamSpeed(50);
      } else {
        // Normal load: 10k data buffer, 100 points/tick, 100ms interval
        setMaxBufferSize(10000);
        setPointsPerTick(100);
        setStreamSpeed(100);
      }
      return nextStress;
    });
  }, []);

  const clearAllData = useCallback(() => {
    if (workerRef.current) {
      prevValueRef.current = 50;
      lastTimestampRef.current = Date.now();
      workerRef.current.postMessage({ type: 'CLEAR_DATA' });
    }
  }, []);

  // RPC slice request implementation
  const getTableSlice = useCallback((start: number, end: number, callback: (slice: DataPoint[], total: number) => void) => {
    if (!workerRef.current) {
      callback([], 0);
      return;
    }
    const reqId = Math.random().toString(36).substring(2, 9);
    pendingRequests.current.set(reqId, callback);
    
    // Store reference so we can redraw tables during streaming
    tableRefreshCallbackRef.current = () => {
      // Re-trigger slice requests on stream ticks
      if (workerRef.current) {
        workerRef.current.postMessage({
          type: 'GET_TABLE_SLICE',
          payload: { start, end, reqId }
        });
      }
    };
    
    workerRef.current.postMessage({
      type: 'GET_TABLE_SLICE',
      payload: { start, end, reqId }
    });
  }, []);

  return (
    <DataContext.Provider
      value={{
        filters,
        aggregation,
        maxBufferSize,
        streamSpeed,
        pointsPerTick,
        isStreaming,
        isStressTesting,
        stats,
        totalCount,
        filteredCount,
        updateLatency,
        throughput,
        chartStore: chartStoreRef.current,
        updateFilters,
        updateAggregation,
        updateMaxBufferSize,
        updateStreamSpeed,
        updatePointsPerTick,
        toggleStreaming,
        toggleStressTest,
        clearAllData,
        getTableSlice,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};
