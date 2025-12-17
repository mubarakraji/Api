import { NextResponse } from 'next/server';
import { readMessage } from '@/lib/tempmail';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const login = searchParams.get('login');
    const domain = searchParams.get('domain');
    const id = searchParams.get('id');

    if (!login || !domain || !id) {
      return NextResponse.json(
        { success: false, error: 'Login, domain, and message ID are required' },
        { status: 400 }
      );
    }

    try {
      const data = await readMessage(login, domain, id);
      return NextResponse.json({ success: true, message: data });
    } catch (upErr) {
      console.error('tempmail readMessage upstream error:', upErr);
      return NextResponse.json(
        { success: false, error: 'Upstream unavailable or message not found' },
        { status: 502 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { success: false, error: `Failed to read message: ${message}` },
      { status: 500 }
    );
  }
}