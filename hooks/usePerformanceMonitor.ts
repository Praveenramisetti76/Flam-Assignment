import { useEffect, useRef, useState } from 'react';
import { getMemoryUsage } from '../lib/performanceUtils';

export function usePerformanceMonitor() {
  const [fps, setFps] = useState(60);
  const [memory, setMemory] = useState({ used: 0, limit: 0, total: 0 });
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    let animId: number;

    const tick = () => {
      frameCountRef.current++;
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;

      // Update frame calculations and memory usage every second
      if (elapsed >= 1000) {
        const computedFps = Math.round((frameCountRef.current * 1000) / elapsed);
        setFps(Math.min(60, computedFps));
        frameCountRef.current = 0;
        lastTimeRef.current = now;

        const mem = getMemoryUsage();
        setMemory({
          used: Math.round(mem.used / 1024 / 1024), // Convert to MB
          limit: Math.round(mem.limit / 1024 / 1024),
          total: Math.round(mem.total / 1024 / 1024)
        });
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  return { fps, memory };
}
