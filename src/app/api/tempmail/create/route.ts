import { NextResponse } from 'next/server';
import { genRandomMailbox } from '@/lib/tempmail';

export async function GET() {
  try {
    const email = await genRandomMailbox();
    const [login, domain] = (email || '').split('@');

    return NextResponse.json({
      success: true,
      email,
      login,
      domain,
      message: 'Temporary email created successfully'
    });
  } catch (err: unknown) {
    console.error('tempmail create upstream error:', err);

    // Fallback local generation when upstream is unavailable
    const randomLocal = Math.random().toString(36).substring(2, 10);
    const fallbackEmail = `${randomLocal}@1secmail.com`;
    const [login, domain] = fallbackEmail.split('@');

    return NextResponse.json(
      {
        success: true,
        email: fallbackEmail,
        login,
        domain,
        message: 'Temporary email generated locally (upstream unavailable)'
      },
      { status: 200 }
    );
  }
}