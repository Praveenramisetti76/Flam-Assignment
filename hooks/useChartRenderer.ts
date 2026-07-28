import { useEffect, useRef, useState } from 'react';
import { setupCanvas, CanvasDimen } from '../lib/canvasUtils';
export function useChartRenderer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dimensions, setDimensions] = useState<CanvasDimen | null>(null);
  const zoomRef = useRef(1);
  const panRef = useRef(0);
  const onRedrawRef = useRef<(() => void) | null>(null);
  return { canvasRef, dimensions, zoomRef, panRef, onRedrawRef, resetZoom: () => {} };
}
