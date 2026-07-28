import { DataPoint } from './types';

export function generateDataPoint(timestamp: number, prevValue = 50): DataPoint {
  const id = Math.random().toString(36).substring(2, 11);
  
  // Random walk with drift and occasional anomaly
  const change = (Math.random() - 0.49) * 4; // slight upward drift
  const isAnomaly = Math.random() < 0.005; // 0.5% chance
  const anomalyDrift = isAnomaly ? (Math.random() > 0.5 ? 40 : -40) : 0;
  
  const value = Math.max(0, Math.min(100, prevValue + change + anomalyDrift));
  
  const categories: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
  const category = categories[Math.floor(Math.random() * categories.length)];
  
  // Scatter plot values (correlated with category and some noise)
  const metricX = (Math.random() - 0.5) * 200; // -100 to 100
  let categoryBias = 0;
  if (category === 'A') categoryBias = 25;
  else if (category === 'B') categoryBias = -25;
  else if (category === 'C') categoryBias = 10;
  else categoryBias = -10;
  
  const metricY = metricX * 0.45 + categoryBias + (Math.random() - 0.5) * 35;
  
  // Heatmap positions (0-9) - Bell distribution centered around (5,5) for visual clustering
  const randNormal = () => {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  };
  
  const hx = Math.max(0, Math.min(9, Math.round(4.8 + randNormal() * 1.8)));
  const hy = Math.max(0, Math.min(9, Math.round(4.5 + randNormal() * 1.8)));
  
  return {
    id,
    timestamp,
    value: parseFloat(value.toFixed(2)),
    category,
    metricX: parseFloat(metricX.toFixed(2)),
    metricY: parseFloat(metricY.toFixed(2)),
    heatmapX: hx,
    heatmapY: hy
  };
}

export function generateDataset(count: number, endTime = Date.now(), intervalMs = 100): DataPoint[] {
  const data: DataPoint[] = [];
  let prevValue = 50;
  const startTime = endTime - count * intervalMs;
  
  for (let i = 0; i < count; i++) {
    const timestamp = startTime + i * intervalMs;
    const pt = generateDataPoint(timestamp, prevValue);
    data.push(pt);
    prevValue = pt.value;
  }
  
  return data;
}
