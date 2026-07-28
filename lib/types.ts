export interface DataPoint {
  id: string;
  timestamp: number;
  value: number;
  category: 'A' | 'B' | 'C' | 'D';
  metricX: number;
  metricY: number;
  heatmapX: number; // grid column (0-9)
  heatmapY: number; // grid row (0-9)
}

export type AggregationMode = 'raw' | '1m' | '5m' | '1h';

export interface FilterConfig {
  categories: {
    A: boolean;
    B: boolean;
    C: boolean;
    D: boolean;
  };
  valueMin: number;
  valueMax: number;
  timeRange: [number, number] | null;
}

export interface DashboardStats {
  count: number;
  min: number;
  max: number;
  avg: number;
  sum: number;
}

export interface PerformanceMetrics {
  fps: number;
  memoryUsed: number;
  memoryLimit: number;
  totalPoints: number;
  renderedPoints: number;
  updateLatency: number;
  renderLatency: number;
  throughput: number;
}

// Web Worker Communication Types
export type WorkerRequest =
  | { type: 'INIT_DATA'; payload: { initialData: DataPoint[] } }
  | { type: 'ADD_DATA'; payload: { points: DataPoint[] } }
  | { type: 'UPDATE_FILTERS'; payload: { filters: FilterConfig; aggregation: AggregationMode } }
  | { type: 'GET_TABLE_SLICE'; payload: { start: number; end: number; reqId: string } }
  | { type: 'SET_MAX_BUFFER'; payload: { size: number } }
  | { type: 'CLEAR_DATA' };

export type WorkerResponse =
  | {
      type: 'TICK';
      payload: {
        stats: Record<string, DashboardStats>;
        lineChartData: { timestamp: number; value: number }[];
        barChartData: { category: string; value: number; count: number }[];
        scatterPlotData: { metricX: number; metricY: number; category: string }[];
        heatmapData: number[][]; // 10x10 matrix of counts or sums
        filteredCount: number;
        totalCount: number;
        processingTime: number;
      };
    }
  | {
      type: 'TABLE_SLICE';
      payload: {
        reqId: string;
        slice: DataPoint[];
        totalFiltered: number;
      };
    };
