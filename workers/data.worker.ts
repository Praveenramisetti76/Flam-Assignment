import { DataPoint, FilterConfig, AggregationMode, WorkerRequest, WorkerResponse, DashboardStats } from '../lib/types';

// State variables in the worker context
let rawData: DataPoint[] = [];
let filteredData: DataPoint[] = [];
let maxBufferSize = 10000;

let currentFilters: FilterConfig = {
  categories: { A: true, B: true, C: true, D: true },
  valueMin: 0,
  valueMax: 100,
  timeRange: null,
};

let currentAggregation: AggregationMode = 'raw';

// Downsample line chart points using min-max buckets to preserve trend and spikes
function downsampleMinMax(data: { timestamp: number; value: number }[], targetPoints = 1200): { timestamp: number; value: number }[] {
  const size = data.length;
  if (size <= targetPoints) return data;
  
  const downsampled: { timestamp: number; value: number }[] = [];
  const bucketSize = size / targetPoints;
  
  for (let i = 0; i < targetPoints; i++) {
    const start = Math.floor(i * bucketSize);
    const end = Math.min(size, Math.floor((i + 1) * bucketSize));
    
    if (start >= end) continue;
    
    let minIdx = start;
    let maxIdx = start;
    let minValue = data[start].value;
    let maxValue = data[start].value;
    
    for (let j = start + 1; j < end; j++) {
      const val = data[j].value;
      if (val < minValue) {
        minValue = val;
        minIdx = j;
      }
      if (val > maxValue) {
        maxValue = val;
        maxIdx = j;
      }
    }
    
    if (minIdx < maxIdx) {
      downsampled.push(data[minIdx]);
      downsampled.push(data[maxIdx]);
    } else if (minIdx > maxIdx) {
      downsampled.push(data[maxIdx]);
      downsampled.push(data[minIdx]);
    } else {
      downsampled.push(data[minIdx]);
    }
  }
  
  return downsampled;
}

// Time aggregation logic
function aggregateData(data: DataPoint[], mode: AggregationMode): { timestamp: number; value: number }[] {
  if (mode === 'raw' || data.length === 0) {
    return data.map(d => ({ timestamp: d.timestamp, value: d.value }));
  }
  
  let bucketMs = 1000;
  if (mode === '1m') bucketMs = 60 * 1000;
  else if (mode === '5m') bucketMs = 5 * 60 * 1000;
  else if (mode === '1h') bucketMs = 60 * 60 * 1000;
  
  const buckets: Map<number, { sum: number; count: number }> = new Map();
  
  for (let i = 0; i < data.length; i++) {
    const pt = data[i];
    const roundedTime = Math.floor(pt.timestamp / bucketMs) * bucketMs;
    const bucket = buckets.get(roundedTime);
    if (bucket) {
      bucket.sum += pt.value;
      bucket.count += 1;
    } else {
      buckets.set(roundedTime, { sum: pt.value, count: 1 });
    }
  }
  
  const aggregated: { timestamp: number; value: number }[] = [];
  buckets.forEach((val, key) => {
    aggregated.push({
      timestamp: key,
      value: parseFloat((val.sum / val.count).toFixed(2))
    });
  });
  
  return aggregated.sort((a, b) => a.timestamp - b.timestamp);
}

// Re-apply filters and compute statistics
function applyFiltersAndProcess() {
  const startTime = performance.now();
  
  // 1. Filter raw data
  filteredData = rawData.filter(pt => {
    // Category check
    if (!currentFilters.categories[pt.category]) return false;
    
    // Value range check
    if (pt.value < currentFilters.valueMin || pt.value > currentFilters.valueMax) return false;
    
    // Time range check
    if (currentFilters.timeRange) {
      const [start, end] = currentFilters.timeRange;
      if (pt.timestamp < start || pt.timestamp > end) return false;
    }
    
    return true;
  });
  
  // 2. Compute aggregate statistics overall and per category
  const stats: Record<string, DashboardStats> = {
    all: { count: 0, min: Infinity, max: -Infinity, avg: 0, sum: 0 }
  };
  
  const categories: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  categories.forEach(cat => {
    stats[cat] = { count: 0, min: Infinity, max: -Infinity, avg: 0, sum: 0 };
  });
  
  // Populate basic stats in a single linear pass
  for (let i = 0; i < filteredData.length; i++) {
    const pt = filteredData[i];
    const val = pt.value;
    const cat = pt.category;
    
    // Overall stats
    stats.all.count++;
    stats.all.sum += val;
    if (val < stats.all.min) stats.all.min = val;
    if (val > stats.all.max) stats.all.max = val;
    
    // Category stats
    stats[cat].count++;
    stats[cat].sum += val;
    if (val < stats[cat].min) stats[cat].min = val;
    if (val > stats[cat].max) stats[cat].max = val;
  }
  
  // Format averages and handle empty checks
  const allKeys = ['all', ...categories];
  allKeys.forEach(key => {
    const s = stats[key];
    if (s.count === 0) {
      s.min = 0;
      s.max = 0;
      s.avg = 0;
    } else {
      s.avg = parseFloat((s.sum / s.count).toFixed(2));
      s.min = parseFloat(s.min.toFixed(2));
      s.max = parseFloat(s.max.toFixed(2));
      s.sum = parseFloat(s.sum.toFixed(2));
    }
  });
  
  // 3. Prepare Line Chart (downsample aggregate)
  const aggregatedLinePoints = aggregateData(filteredData, currentAggregation);
  const lineChartData = downsampleMinMax(aggregatedLinePoints, 1200);
  
  // 4. Prepare Bar Chart (Category ratios)
  const barChartData = categories.map(cat => ({
    category: cat,
    value: stats[cat].avg,
    count: stats[cat].count
  }));
  
  // 5. Prepare Scatter Plot Data (Limit size to prevent payload lag)
  const scatterPlotLimit = 5000;
  const scatterPlotData = filteredData
    .slice(-scatterPlotLimit)
    .map(pt => ({
      metricX: pt.metricX,
      metricY: pt.metricY,
      category: pt.category
    }));
    
  // 6. Prepare Heatmap Data (10x10 density matrix)
  const heatmapData = Array(10).fill(null).map(() => Array(10).fill(0));
  for (let i = 0; i < filteredData.length; i++) {
    const pt = filteredData[i];
    heatmapData[pt.heatmapY][pt.heatmapX]++;
  }
  
  const endTime = performance.now();
  const processingTime = endTime - startTime;
  
  // Send state update back to client
  const msg: WorkerResponse = {
    type: 'TICK',
    payload: {
      stats,
      lineChartData,
      barChartData,
      scatterPlotData,
      heatmapData,
      filteredCount: filteredData.length,
      totalCount: rawData.length,
      processingTime
    }
  };
  
  self.postMessage(msg);
}

// Listen to main-thread requests
self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  
  switch (req.type) {
    case 'INIT_DATA': {
      rawData = [...req.payload.initialData];
      if (rawData.length > maxBufferSize) {
        rawData = rawData.slice(-maxBufferSize);
      }
      applyFiltersAndProcess();
      break;
    }
    
    case 'ADD_DATA': {
      const incoming = req.payload.points;
      rawData.push(...incoming);
      
      if (rawData.length > maxBufferSize) {
        rawData = rawData.slice(-maxBufferSize);
      }
      applyFiltersAndProcess();
      break;
    }
    
    case 'UPDATE_FILTERS': {
      currentFilters = req.payload.filters;
      currentAggregation = req.payload.aggregation;
      applyFiltersAndProcess();
      break;
    }
    
    case 'GET_TABLE_SLICE': {
      const { start, end, reqId } = req.payload;
      // Slice from the pre-filtered dataset
      const slice = filteredData.slice(start, end);
      
      self.postMessage({
        type: 'TABLE_SLICE',
        payload: {
          reqId,
          slice,
          totalFiltered: filteredData.length
        }
      });
      break;
    }
    
    case 'SET_MAX_BUFFER': {
      maxBufferSize = req.payload.size;
      if (rawData.length > maxBufferSize) {
        rawData = rawData.slice(-maxBufferSize);
        applyFiltersAndProcess();
      }
      break;
    }
    
    case 'CLEAR_DATA': {
      rawData = [];
      filteredData = [];
      applyFiltersAndProcess();
      break;
    }
    
    default:
      break;
  }
});
