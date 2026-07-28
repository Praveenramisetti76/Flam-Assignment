import { NextResponse } from 'next/server';
import { generateDataset } from '../../../lib/dataGenerator';

export const runtime = 'edge';

export async function GET() {
  // Pre-generate 10,000 time-series points
  const initialData = generateDataset(10000);
  
  return NextResponse.json(initialData);
}
