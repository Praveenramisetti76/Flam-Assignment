export interface CanvasDimen {
  width: number;
  height: number;
  dpiWidth: number;
  dpiHeight: number;
  ratio: number;
}

export function setupCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; dimen: CanvasDimen } | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  
  // Set drawing buffer size matching DPI
  const width = rect.width || canvas.width || 300;
  const height = rect.height || canvas.height || 150;
  
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  
  // Keep CSS layout size constant
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  
  // Scale context to draw at correct resolution
  ctx.scale(ratio, ratio);
  
  return {
    ctx,
    dimen: {
      width,
      height,
      dpiWidth: width * ratio,
      dpiHeight: height * ratio,
      ratio
    }
  };
}

export function clearCanvas(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
}

export const CHART_THEME = {
  gridColor: 'rgba(255, 255, 255, 0.05)',
  axisColor: 'rgba(255, 255, 255, 0.2)',
  textColor: 'rgba(255, 255, 255, 0.6)',
  tooltipBg: 'rgba(15, 23, 42, 0.95)',
  tooltipBorder: 'rgba(99, 102, 241, 0.5)',
  colors: {
    A: '#6366f1', // Indigo
    B: '#10b981', // Emerald
    C: '#f59e0b', // Amber
    D: '#ec4899', // Pink
  },
  chartGlow: 'rgba(99, 102, 241, 0.15)',
};
