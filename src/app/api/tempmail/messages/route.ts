import { NextResponse } from 'next/server';
import { getMessages } from '@/lib/tempmail';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const login = searchParams.get('login');
    const domain = searchParams.get('domain');

    if (!login || !domain) {
      return NextResponse.json(
        { success: false, error: 'Login and domain are required' },
        { status: 400 }
      );
    }

    try {
      const data = await getMessages(login, domain);
      return NextResponse.json({
        success: true,
        messages: data,
        count: Array.isArray(data) ? data.length : 0
      });
    } catch (upErr) {
      console.error('tempmail messages upstream error:', upErr);
      // Fallback: upstream unavailable -> return empty list
      return NextResponse.json(
        { success: true, messages: [], count: 0, message: 'Upstream unavailable, returning empty messages' },
        { status: 200 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { success: false, error: `Failed to retrieve messages: ${message}` },
      { status: 500 }
    );
  }
}