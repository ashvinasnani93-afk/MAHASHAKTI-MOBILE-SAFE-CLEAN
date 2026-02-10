// ==========================================
// PERFORMANCE MEASUREMENT UTILITY
// Tracks component render counts and timing
// PRODUCTION: Logging disabled
// ==========================================

import { useEffect, useRef } from 'react';

// Production flag - disable verbose logging
const IS_PRODUCTION = true;

interface RenderMetrics {
  count: number;
  lastRenderTime: number;
  averageRenderTime: number;
}

const renderCounts = new Map<string, RenderMetrics>();

/**
 * Hook to measure component render performance
 * @param componentName - Name of component to track
 * @param logInterval - How often to log (default every 10 renders)
 */
export function useRenderCounter(componentName: string, logInterval = 10) {
  const renderCount = useRef(0);
  const lastRenderTime = useRef(Date.now());
  const renderTimes = useRef<number[]>([]);

  useEffect(() => {
    const now = Date.now();
    const timeSinceLastRender = now - lastRenderTime.current;
    renderCount.current += 1;
    renderTimes.current.push(timeSinceLastRender);

    if (!IS_PRODUCTION && renderCount.current % logInterval === 0) {
      const avgTime = renderTimes.current.reduce((a, b) => a + b, 0) / renderTimes.current.length;
      
      console.log(`[RENDER METRICS] ${componentName}:`, {
        renderCount: renderCount.current,
        avgTimeBetweenRenders: avgTime.toFixed(2) + 'ms',
        lastRenderGap: timeSinceLastRender + 'ms'
      });
      
      // Update global metrics
      renderCounts.set(componentName, {
        count: renderCount.current,
        lastRenderTime: now,
        averageRenderTime: avgTime
      });
      
      // Reset render times array to prevent memory growth
      renderTimes.current = [];
    }

    lastRenderTime.current = now;
  });

  return renderCount.current;
}

/**
 * Get all render metrics
 */
export function getRenderMetrics() {
  return Array.from(renderCounts.entries()).map(([component, metrics]) => ({
    component,
    ...metrics
  }));
}

/**
 * Log memory usage (if available)
 */
export function logMemoryUsage(label: string) {
  if (!IS_PRODUCTION && (performance as any).memory) {
    const memory = (performance as any).memory;
    console.log(`[MEMORY] ${label}:`, {
      usedJSHeapSize: (memory.usedJSHeapSize / 1048576).toFixed(2) + ' MB',
      totalJSHeapSize: (memory.totalJSHeapSize / 1048576).toFixed(2) + ' MB',
      jsHeapSizeLimit: (memory.jsHeapSizeLimit / 1048576).toFixed(2) + ' MB'
    });
  }
}

/**
 * Track interval cleanup
 */
const activeIntervals = new Set<ReturnType<typeof setInterval>>();

export function trackInterval(interval: ReturnType<typeof setInterval>, label: string): ReturnType<typeof setInterval> {
  activeIntervals.add(interval);
  if (!IS_PRODUCTION) {
    console.log(`[INTERVAL] Created: ${label}, Total active: ${activeIntervals.size}`);
  }
  return interval;
}

export function clearTrackedInterval(interval: ReturnType<typeof setInterval>, label: string) {
  clearInterval(interval);
  activeIntervals.delete(interval);
  if (!IS_PRODUCTION) {
    console.log(`[INTERVAL] Cleared: ${label}, Remaining active: ${activeIntervals.size}`);
  }
}

export function getActiveIntervals() {
  return activeIntervals.size;
}
