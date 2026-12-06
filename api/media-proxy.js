/**
 * Vercel Edge Proxy for /api/v1/media/* requests.
 * Enforces strict path-prefix containment, disables credentialed redirect following,
 * blocks active HTML/SVG/XHTML MIME types, and preserves backend CSP/framing isolation.
 */
export const config = {
  runtime: 'edge',
};

const UPSTREAM_ORIGIN = (
  process.env.VITE_BACKEND_ORIGIN ||
  'https://toothlike-intermetatarsal-avah.ngrok-free.dev'
).replace(/\/+$/, '');
const SAFE_MEDIA_PATH_RE = /^[A-Za-z0-9/_-]+$/;
const BLOCKED_ACTIVE_MIMES = ['text/html', 'application/xhtml+xml', 'image/svg+xml', 'text/xml', 'application/xml'];

export default async function handler(req) {
  if (!UPSTREAM_ORIGIN) {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Media proxy upstream origin is not configured.',
      }),
      {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      }
    );
  }

  let expectedOrigin;
  try {
    expectedOrigin = new URL(UPSTREAM_ORIGIN).origin;
  } catch {
    return new Response(
      JSON.stringify({ success: false, message: 'Invalid media proxy upstream configuration.' }),
      { status: 500, headers: { 'content-type': 'application/json; charset=utf-8' } }
    );
  }

  const incomingUrl = new URL(req.url);
  const rawPath = incomingUrl.searchParams.get('path') || '';
  const cleanPath = rawPath.replace(/^\/+/, '');

  // SECURITY: Strictly reject dot-segments, query/fragment injection, backslashes, or non-allowlisted chars
  if (
    !cleanPath ||
    cleanPath.includes('..') ||
    cleanPath.includes('\\') ||
    !SAFE_MEDIA_PATH_RE.test(cleanPath)
  ) {
    return new Response(
      JSON.stringify({ success: false, message: 'Invalid media path.' }),
      { status: 400, headers: { 'content-type': 'application/json; charset=utf-8' } }
    );
  }

  // Forward all query params EXCEPT our internal rewrite `path` param
  const upstreamParams = new URLSearchParams(incomingUrl.searchParams);
  upstreamParams.delete('path');
  const qs = upstreamParams.toString();

  const upstreamUrlObj = new URL(`/api/v1/media/${cleanPath}${qs ? `?${qs}` : ''}`, expectedOrigin);
  if (upstreamUrlObj.origin !== expectedOrigin || !upstreamUrlObj.pathname.startsWith('/api/v1/media/')) {
    return new Response(
      JSON.stringify({ success: false, message: 'Invalid media path.' }),
      { status: 400, headers: { 'content-type': 'application/json; charset=utf-8' } }
    );
  }

  const headers = new Headers();
  headers.set('Accept', req.headers.get('accept') || '*/*');
  headers.set('ngrok-skip-browser-warning', 'true');

  for (const h of ['range', 'if-range', 'if-none-match', 'if-modified-since', 'authorization']) {
    const val = req.headers.get(h);
    if (val) headers.set(h, val);
  }

  try {
    // SECURITY: Never follow upstream redirects server-side with caller Authorization headers
    const upstreamRes = await fetch(upstreamUrlObj.toString(), {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
      redirect: 'manual',
    });

    const outHeaders = new Headers();
    for (const h of [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'content-disposition',
      'cache-control',
      'etag',
      'last-modified',
      'x-content-type-options',
      'content-security-policy',
      'x-frame-options',
      'referrer-policy',
      'location',
    ]) {
      const val = upstreamRes.headers.get(h);
      if (val) outHeaders.set(h, val);
    }

    // Always enforce nosniff and sandbox CSP on proxied media responses
    outHeaders.set('x-content-type-options', 'nosniff');
    if (!outHeaders.has('content-security-policy')) {
      outHeaders.set('content-security-policy', "default-src 'none'; sandbox");
    }

    // Safety guard: never serve active HTML/SVG/XHTML documents same-origin on any 2xx response
    const ct = (upstreamRes.headers.get('content-type') || '').toLowerCase();
    if (upstreamRes.status >= 200 && upstreamRes.status < 300 && BLOCKED_ACTIVE_MIMES.some((m) => ct.includes(m))) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Upstream media server returned a blocked active content type.',
        }),
        {
          status: 502,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        }
      );
    }

    return new Response(req.method === 'HEAD' ? null : upstreamRes.body, {
      status: upstreamRes.status,
      headers: outHeaders,
    });
  } catch {
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Media server is temporarily unreachable.',
      }),
      {
        status: 502,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      }
    );
  }
}
