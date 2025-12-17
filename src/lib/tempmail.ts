// Lightweight wrapper for 1secmail with host fallback, timeout, and headers
export type MessageSummary = {
  id: number;
  from: string;
  subject: string;
  date: string;
};

const HOSTS = [
  'https://www.1secmail.com/api/v1/',
  'https://api.1secmail.com/v1/'
];

const DEFAULT_HEADERS = {
  'User-Agent': 'tempmail-api/1.0',
  Accept: 'application/json'
};

function buildUrl(base: string, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return `${base}?${qs}`;
}

async function fetchWithTimeout(input: string, init: RequestInit = {}, timeout = 7000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(input, { ...init, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

async function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

async function tryHosts(params: Record<string, string>) {
  const maxRetriesPerHost = 2;
  let lastError: unknown = null;

  for (const base of HOSTS) {
    const url = buildUrl(base, params);
    for (let attempt = 0; attempt <= maxRetriesPerHost; attempt++) {
      try {
        const res = await fetchWithTimeout(url, { headers: DEFAULT_HEADERS }, 7000 + attempt * 3000);
        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`Upstream ${base} responded ${res.status}${body ? `: ${body}` : ''}`);
        }
        return res.json();
      } catch (err) {
        lastError = err;
        const backoff = 200 * Math.pow(2, attempt);
        await delay(backoff);
        // try again on same host up to maxRetriesPerHost
      }
    }
    // after retries, try next host
  }
  throw lastError ?? new Error('No upstream hosts available');
}

export async function genRandomMailbox(): Promise<string> {
  const data = await tryHosts({ action: 'genRandomMailbox', count: '1' });
  const email = Array.isArray(data) ? data[0] : data?.[0];
  if (!email) throw new Error('No mailbox returned from upstream');
  return email;
}

// Simple in-memory cache for message lists to reduce upstream calls (short TTL)
const messagesCache = new Map<string, { expiresAt: number; data: Array<MessageSummary> }>();

export async function getMessages(login: string, domain: string): Promise<Array<MessageSummary>> {
  const key = `${login}@${domain}`;
  const now = Date.now();
  const cached = messagesCache.get(key);
  if (cached && cached.expiresAt > now) return cached.data;

  const data = await tryHosts({ action: 'getMessages', login, domain });
  const list = Array.isArray(data) ? data : [];
  // cache for 30 seconds
  messagesCache.set(key, { data: list, expiresAt: now + 30_000 });
  return list;
}

export async function readMessage(login: string, domain: string, id: string | number): Promise<any> {
  const data = await tryHosts({ action: 'readMessage', login, domain, id: String(id) });
  return data;
}

export { HOSTS as AVAILABLE_HOSTS };

// If STRICT_UPSTREAM is set, callers should treat upstream failures as errors
export const STRICT_UPSTREAM = (typeof process !== 'undefined' && process.env?.STRICT_UPSTREAM === '1') || false;
