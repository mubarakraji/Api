import { NextResponse } from 'next/server';
import { AVAILABLE_HOSTS } from '@/lib/tempmail';

const DEFAULT_HEADERS = {
  'User-Agent': 'tempmail-api/1.0',
  Accept: 'application/json'
};

async function probe(url: string, timeout = 5000) {
  const start = Date.now();
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS, signal: controller.signal });
    clearTimeout(id);
    const duration = Date.now() - start;
    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      duration,
    };
    
  } catch (err: unknown) {
    clearTimeout(id);
    const duration = Date.now() - start;
    return { ok: false, error: err instanceof Error ? err.message : String(err), duration };
  }
}

export async function GET() {
  const results: Array<any> = [];
  let anyOk = false;

  for (const host of AVAILABLE_HOSTS) {
    const url = `${host}?action=genRandomMailbox&count=1`;
    const r = await probe(url, 7000);
    results.push({ host, url, ...r });
    if (r.ok) anyOk = true;
  }

  return NextResponse.json({
    success: true,
    upstreamReachable: anyOk,
    hosts: results,
    timestamp: Date.now()
  });
}
