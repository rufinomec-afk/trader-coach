import { NextResponse } from 'next/server';
import { getOrdensHoje } from '@/lib/tradovate';

export async function GET() {
  try {
    const ordens = await getOrdensHoje();
    return NextResponse.json({ ordens });
  } catch (err) {
    console.error('Tradovate error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
