# Real-Time Performance Dashboard

A high-performance real-time analytics dashboard built using **Next.js 15 (App Router)**, **TypeScript**, **HTML5 Canvas**, and **Web Workers**. The application is designed to render and interact with 10,000+ data points smoothly at **60 FPS** without main-thread blocking or UI freezing.

---

## 🚀 Features & Architecture

- **Custom Chart Visualizations**: Built entirely from scratch on HTML5 Canvas (no chart libraries like D3 or Chart.js) for raw performance. Includes:
  - **Time Series Line Chart**: Displays streaming trends with interactive mouse-wheel zoom and drag panning.
  - **Category Statistics Bar Chart**: Compiles average values and volumes across categories.
  - **Value Correlation Scatter Plot**: Shows dot coordinates of multi-variable metrics.
  - **Density Heatmap**: Renders a 10x10 density matrix indicating clusters.
- **Multithreaded Data Engine**: Offloads all CPU-heavy data mutations (random walk generation, filtering, bucket aggregation, downsampling, stats aggregation) to a background **Web Worker**.
- **Direct-Drive Canvas updates**: Bypasses the React Virtual DOM diffing cycle for high-frequency chart drawing. Chart components subscribe directly to the data stream and draw on the canvas context inside optimized `requestAnimationFrame` loops.
- **Virtualized Data Logging Table**: Renders only the active viewport slice of records (approx. 20-30 rows in DOM) using a custom fixed-row virtualization list, enabling fast scrolls on datasets of up to 100,000 items.
- **Real-Time Performance HUD**: An on-screen diagnostics utility measuring frame rates (FPS), JS heap allocation size, worker processing latency, and throughput per second.

---

## 🛠️ Getting Started

### Prerequisites

- Node.js (v18.0.0 or higher recommended)
- npm (v9.0.0 or higher)

### Setup & Installation

1. Clone or download the workspace directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🧪 Performance & Stress Testing

To verify the performance boundaries of the dashboard:

1. **Stable Mode (Default)**: Hydrates with 10,000 initial data points. Receives 100 new data points every 100ms. Renders at a steady **60 FPS**.
2. **Stress Test Mode**: Click the **"Run 100k Stress Test"** button in the control panel.
   - Increases the active buffer memory boundary to **100,000 points**.
   - Elevates stream volume to **500 points every 50ms** (10,000 new points/second).
   - Downsamples and aggregates on the fly using the Web Worker.
   - Observe how the frame rate remains responsive (typically 50-60 FPS on desktop and 30-40 FPS on mobile) while CPU rendering spikes are isolated to the background thread.
3. **Interactive Testing**:
   - Hover over the Line Chart, Scatter Plot, or Heatmap to see tooltips displaying item details. Tooltips adjust dynamically without forcing React component updates.
   - Use the **mouse wheel** on the Line Chart to zoom in/out, and **click and drag** left/right to pan. Zooming and panning execute in real time.
   - Scroll the Data Records table. Notice how scrolling remains lag-free due to list virtualization.

---

## ⚡ Next.js Specific Optimizations Used

1. **Initial SSR Hydration**: Initial 10,000 data points are pre-rendered on the server via Next.js Server Components, rendering the layout shell instantly without waiting for client-side calculations.
2. **Dynamic Route Handler with Edge Runtime**: The initial mock generator API `/api/data` uses the Vercel Edge Runtime to deliver fast responses.
3. **Suspense Boundaries**: The Client Dashboard is wrapped in a React Suspense Boundary, showing a clean hydration spinner while client-side states initialize.
4. **Tailwind-Free Styling**: CSS bundle sizes are kept under **10KB** by writing optimized, clean Vanilla CSS.

---

## 🌐 Browser Compatibility

- **Google Chrome / Microsoft Edge**: Full support (including standard `performance.memory` heap tracking).
- **Mozilla Firefox**: Full support (heap memory stats are simulated using a baseline estimate due to standard browser API restrictions).
- **Safari**: Full support (including iOS Safari mobile layouts).
