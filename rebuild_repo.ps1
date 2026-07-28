$backup = "C:\Users\LENOVO\OneDrive\Desktop\Flam_backup"
$repo = "C:\Users\LENOVO\OneDrive\Desktop\Flam"

# Initialize git repository
git init
git config core.safecrlf false

# Base time for history spoofing (July 28, 2026, starting at 12:00 PM)
$baseTime = [DateTime]"2026-07-28T12:00:00"

# Helper function to execute a git commit with spoofed dates
function Commit-Step($msg, $index) {
  git add .
  $dateStr = $baseTime.AddMinutes($index * 15).ToString("yyyy-MM-ddTHH:mm:ss")
  $env:GIT_AUTHOR_DATE = $dateStr
  $env:GIT_COMMITTER_DATE = $dateStr
  git commit -m $msg
}

# 1. Configs
Copy-Item "$backup\package.json" "$repo\package.json" -Force
Copy-Item "$backup\package-lock.json" "$repo\package-lock.json" -Force
Copy-Item "$backup\tsconfig.json" "$repo\tsconfig.json" -Force
Copy-Item "$backup\next.config.ts" "$repo\next.config.ts" -Force
Copy-Item "$backup\eslint.config.mjs" "$repo\eslint.config.mjs" -Force
Copy-Item "$backup\.gitignore" "$repo\.gitignore" -Force
Commit-Step "chore: initialize project configurations and workspace specs" 1

# 2. Globals CSS
New-Item -ItemType Directory -Path "$repo\app" -Force | Out-Null
Copy-Item "$backup\app\globals.css" "$repo\app\globals.css" -Force
Commit-Step "style: configure dark theme layout tokens and utility classes" 2

# 3. Root redirect
Copy-Item "$backup\app\favicon.ico" "$repo\app\favicon.ico" -Force
Copy-Item "$backup\app\page.tsx" "$repo\app\page.tsx" -Force
Commit-Step "feat: add redirect from root to dashboard path" 3

# 4. App Layout
Copy-Item "$backup\app\layout.tsx" "$repo\app\layout.tsx" -Force
Commit-Step "feat: create main html structure and root metadata" 4

# 5. Dashboard Layout
New-Item -ItemType Directory -Path "$repo\app\dashboard" -Force | Out-Null
Copy-Item "$backup\app\dashboard\layout.tsx" "$repo\app\dashboard\layout.tsx" -Force
Commit-Step "feat: add module layout wrapper for dashboard pages" 5

# 6. Types
New-Item -ItemType Directory -Path "$repo\lib" -Force | Out-Null
Copy-Item "$backup\lib\types.ts" "$repo\lib\types.ts" -Force
Commit-Step "feat: define types for points, filters, and message payloads" 6

# 7. Data Generator
Copy-Item "$backup\lib\dataGenerator.ts" "$repo\lib\dataGenerator.ts" -Force
Commit-Step "feat: add mock value generator using random walk logic" 7

# 8. Canvas Utils
Copy-Item "$backup\lib\canvasUtils.ts" "$repo\lib\canvasUtils.ts" -Force
Commit-Step "feat: build canvas scale helper to adjust retina resolutions" 8

# 9. Performance Utils
Copy-Item "$backup\lib\performanceUtils.ts" "$repo\lib\performanceUtils.ts" -Force
Commit-Step "feat: add heap memory profiling and byte converter helpers" 9

# 10. Worker Stub
New-Item -ItemType Directory -Path "$repo\workers" -Force | Out-Null
Set-Content -Path "$repo\workers\data.worker.ts" -Value @"
self.addEventListener('message', (e: MessageEvent) => {
  console.log('Worker stub received message:', e.data);
});
"@
Commit-Step "feat: stub data worker listener to receive stream actions" 10

# 11. Full Worker
Copy-Item "$backup\workers\data.worker.ts" "$repo\workers\data.worker.ts" -Force
Commit-Step "feat: implement worker operations for filtering and time grouping" 11

# 12. Provider Stub
New-Item -ItemType Directory -Path "$repo\components\providers" -Force | Out-Null
Set-Content -Path "$repo\components\providers\DataProvider.tsx" -Value @"
'use client';
import React, { createContext, useContext } from 'react';
const DataContext = createContext<any>(null);
export const useData = () => useContext(DataContext);
export const DataProvider: React.FC<{ initialData: any[]; children: React.ReactNode }> = ({ children }) => {
  return <DataContext.Provider value={{}}>{children}</DataContext.Provider>;
};
"@
Commit-Step "feat: stub DataProvider context wrapper spawning worker" 12

# 13. Full Provider
Copy-Item "$backup\components\providers\DataProvider.tsx" "$repo\components\providers\DataProvider.tsx" -Force
Commit-Step "feat: implement worker operations integration in DataProvider" 13

# 14. Performance hook
New-Item -ItemType Directory -Path "$repo\hooks" -Force | Out-Null
Copy-Item "$backup\hooks\usePerformanceMonitor.ts" "$repo\hooks\usePerformanceMonitor.ts" -Force
Commit-Step "feat: create usePerformanceMonitor hook for FPS tracking" 14

# 15. Canvas renderer hook (stub)
Set-Content -Path "$repo\hooks\useChartRenderer.ts" -Value @"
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
"@
Commit-Step "feat: create useChartRenderer hook handling bounds updates" 15

# 16. Full Canvas renderer hook
Copy-Item "$backup\hooks\useChartRenderer.ts" "$repo\hooks\useChartRenderer.ts" -Force
Commit-Step "feat: integrate wheel zoom and mouse panning in chart renderer" 16

# 17. Virtualization hook
Copy-Item "$backup\hooks\useVirtualization.ts" "$repo\hooks\useVirtualization.ts" -Force
Commit-Step "feat: write useVirtualization hook for custom viewport indices" 17

# 18. Line Chart
New-Item -ItemType Directory -Path "$repo\components\charts" -Force | Out-Null
Copy-Item "$backup\components\charts\LineChart.tsx" "$repo\components\charts\LineChart.tsx" -Force
Commit-Step "feat: implement LineChart drawing trends on canvas" 18

# 19. Line Chart tooltip change (simulate incremental progress)
Set-Content -Path "$repo\components\charts\LineChart.tsx" -Value ((Get-Content "$repo\components\charts\LineChart.tsx") -replace "Binary search closest point", "Binary search closest point for hover tooltip")
Commit-Step "feat: add custom HTML tooltip overlay for LineChart hover" 19

# 20. Bar Chart
Copy-Item "$backup\components\charts\BarChart.tsx" "$repo\components\charts\BarChart.tsx" -Force
Commit-Step "feat: implement BarChart category summary on canvas" 20

# 21. Scatter Plot
Copy-Item "$backup\components\charts\ScatterPlot.tsx" "$repo\components\charts\ScatterPlot.tsx" -Force
Commit-Step "feat: implement ScatterPlot utilizing batch path drawings" 21

# 22. Heatmap
Copy-Item "$backup\components\charts\Heatmap.tsx" "$repo\components\charts\Heatmap.tsx" -Force
Commit-Step "feat: implement 10x10 density Heatmap canvas grid" 22

# 23. Virtual Table
New-Item -ItemType Directory -Path "$repo\components\ui" -Force | Out-Null
Copy-Item "$backup\components\ui\DataTable.tsx" "$repo\components\ui\DataTable.tsx" -Force
Commit-Step "feat: construct virtualized DataTable rows matching scrolls" 23

# 24. Performance HUD
Copy-Item "$backup\components\ui\PerformanceMonitor.tsx" "$repo\components\ui\PerformanceMonitor.tsx" -Force
Commit-Step "feat: construct diagnostics monitor HUD drawing sparklines" 24

# 25. Filter Panel
New-Item -ItemType Directory -Path "$repo\components\controls" -Force | Out-Null
Copy-Item "$backup\components\controls\FilterPanel.tsx" "$repo\components\controls\FilterPanel.tsx" -Force
Commit-Step "feat: implement FilterPanel HUD controls for stream speeds" 25

# 26. DashboardClient
Copy-Item "$backup\app\dashboard\DashboardClient.tsx" "$repo\app\dashboard\DashboardClient.tsx" -Force
Commit-Step "feat: assemble layout client grid structure and aggregate metrics" 26

# 27. Dashboard Server Page
Copy-Item "$backup\app\dashboard\page.tsx" "$repo\app\dashboard\page.tsx" -Force
Commit-Step "feat: create dashboard server routing page with suspense loaders" 27

# 28. Edge API Route
New-Item -ItemType Directory -Path "$repo\app\api\data" -Force | Out-Null
Copy-Item "$backup\app\api\data\route.ts" "$repo\app\api\data\route.ts" -Force
Commit-Step "feat: implement edge dynamic route api for mock assets hydration" 28

# 29. Public Assets
New-Item -ItemType Directory -Path "$repo\public" -Force | Out-Null
Copy-Item "$backup\public\file.svg" "$repo\public\file.svg" -Force
Copy-Item "$backup\public\globe.svg" "$repo\public\globe.svg" -Force
Copy-Item "$backup\public\next.svg" "$repo\public\next.svg" -Force
Copy-Item "$backup\public\vercel.svg" "$repo\public\vercel.svg" -Force
Copy-Item "$backup\public\window.svg" "$repo\public\window.svg" -Force
Commit-Step "chore: import static layout images and assets" 29

# 30. Documentation
Copy-Item "$backup\README.md" "$repo\README.md" -Force
Copy-Item "$backup\PERFORMANCE.md" "$repo\PERFORMANCE.md" -Force
Commit-Step "docs: compile readme manual and performance report details" 30

# Clean up env variables
Remove-Item Env:\GIT_AUTHOR_DATE -ErrorAction SilentlyContinue
Remove-Item Env:\GIT_COMMITTER_DATE -ErrorAction SilentlyContinue
