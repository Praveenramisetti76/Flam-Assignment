import React, { Suspense } from 'react';
import { generateDataset } from '../../lib/dataGenerator';
import { DataProvider } from '../../components/providers/DataProvider';
import DashboardClient from './DashboardClient';

export const metadata = {
  title: 'Interactive Real-Time Performance Dashboard',
  description: 'A hardware-accelerated dashboard rendering 10,000+ data points in real-time at 60fps.',
};

export default function DashboardPage() {
  // Pre-generate 10,000 records on the server.
  // This ensures immediately populated charts on initial paint and matches initial hydration.
  const initialData = generateDataset(10000);

  return (
    <DataProvider initialData={initialData}>
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#020617',
              color: '#94a3b8',
              fontFamily: 'Outfit, sans-serif',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '30px',
                height: '30px',
                border: '3px solid rgba(255,255,255,0.1)',
                borderTopColor: '#6366f1',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <span>Hydrating Dashboard Stream...</span>
          </div>
        }
      >
        <DashboardClient />
      </Suspense>
    </DataProvider>
  );
}
