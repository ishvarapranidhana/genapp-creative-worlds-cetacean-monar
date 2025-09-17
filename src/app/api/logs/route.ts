
import { NextResponse } from 'next/server';
import { getLogs } from '@/lib/server-logger';

export const dynamic = 'force-dynamic'; // Ensures the route is not cached

export async function GET() {
  try {
    const logs = await getLogs();
    return NextResponse.json(logs);
  } catch (error: any) {
    console.error('Error fetching logs:', error);
    return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
  }
}
