import { useEffect, useRef, useState, useCallback } from 'react';
import { setupCanvas, CanvasDimen } from '../lib/canvasUtils';

export function useChartRenderer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dimensions, setDimensions] = useState<CanvasDimen | null>(null);

  // Zoom and pan tracking in refs to prevent React rendering cycle delays
  const zoomRef = useRef<number>(1);
  const panRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const onRedrawRef = useRef<(() => void) | null>(null);

  const resetZoom = useCallback(() => {
    zoomRef.current = 1;
    panRef.current = 0;
    if (onRedrawRef.current) {
      onRedrawRef.current();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Handle high DPI adjustment and resize events
    const updateDimensions = () => {
      const result = setupCanvas(canvas);
      if (result) {
        setDimensions(result.dimen);
        if (onRedrawRef.current) {
          onRedrawRef.current();
        }
      }
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Zoom/Pan mouse interactions
    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      dragStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      
      // Translate panning by zoom ratio
      panRef.current += dx / zoomRef.current;
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      
      if (onRedrawRef.current) {
        onRedrawRef.current();
      }
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      // Zoom into X-axis based on scroll delta
      e.preventDefault();
      const zoomFactor = 0.08;
      const oldZoom = zoomRef.current;
      
      const multiplier = e.deltaY < 0 ? (1 + zoomFactor) : (1 - zoomFactor);
      const newZoom = Math.max(1, Math.min(80, oldZoom * multiplier));
      
      zoomRef.current = newZoom;

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const width = rect.width;
      
      // Center zoom calculations about the mouse position
      if (newZoom > 1) {
        const mouseRatio = mouseX / width;
        panRef.current -= (width / oldZoom - width / newZoom) * mouseRatio;
      } else {
        panRef.current = 0;
      }

      if (onRedrawRef.current) {
        onRedrawRef.current();
      }
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      resizeObserver.disconnect();
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, []);

  return {
    canvasRef,
    dimensions,
    zoomRef,
    panRef,
    resetZoom,
    onRedrawRef,
  };
}
