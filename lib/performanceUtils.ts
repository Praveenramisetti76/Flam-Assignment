export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getMemoryUsage(): { used: number; limit: number; total: number } {
  if (typeof window !== 'undefined' && (window.performance as any)?.memory) {
    const memory = (window.performance as any).memory;
    return {
      used: memory.usedJSHeapSize,
      limit: memory.jsHeapLimit,
      total: memory.totalJSHeapSize
    };
  }
  return { used: 0, limit: 0, total: 0 };
}
