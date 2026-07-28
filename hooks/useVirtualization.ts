import { useState, useEffect, useRef, UIEvent, useCallback } from 'react';

interface UseVirtualizationProps {
  itemCount: number;
  rowHeight: number;
  initialContainerHeight: number;
  buffer?: number;
}

export function useVirtualization({
  itemCount,
  rowHeight,
  initialContainerHeight,
  buffer = 5,
}: UseVirtualizationProps) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(initialContainerHeight);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Monitor scroll event to adjust index offset
  const handleScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = itemCount * rowHeight;

  // Compute boundaries for active rows in viewport
  const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - buffer);
  const endIndex = Math.min(
    itemCount - 1,
    Math.ceil((scrollTop + containerHeight) / rowHeight) + buffer
  );

  const offsetY = startIndex * rowHeight;

  // Dynamically observe component height changes for responsiveness
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setContainerHeight(el.clientHeight || initialContainerHeight);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height || initialContainerHeight);
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, [initialContainerHeight]);

  return {
    startIndex,
    endIndex,
    totalHeight,
    offsetY,
    handleScroll,
    containerRef,
    containerHeight,
  };
}
