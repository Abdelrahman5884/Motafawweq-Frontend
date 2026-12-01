/**
 * Vercel Edge Proxy for /api/v1/media/* requests.
 * Injects `ngrok-skip-browser-warning: true` so browser <audio>, <video>, and <img>
 * requests never get intercepted by ngrok's ERR_NGROK_6024 HTML warning page.
 * Preserves Range requests (206 Partial Content), redirects (302), and 4xx/5xx JSON errors.
 */
export const config = {
  runtime: 'edge',
};

const UPSTREAM_ORIGIN =
  process.env.VITE_BACKEND_ORIGIN ||
  'https://toothlike-intermetatarsal-avah.ngrok-free.dev';

export default async function handler(req) {
  const incomingUrl = new URL(req.url);
  const rawPath = incomingUrl.searchParams.get('path') || '';

  // Forward all query params EXCEPT our internal rewrite `path` param
  const upstreamParams = new URLSearchParams(incomingUrl.searchParams);
  upstreamParams.delete('path');

  const qs = upstreamParams.toString();
  const cleanPath = rawPath.replace(/^\/+/, '');
  const upstreamUrl = `${UPSTREAM_ORIGIN.replace(/\/+$/, '')}/api/v1/media/${cleanPath}${qs ? `?${qs}` : ''}`;

  const headers = new Headers();
  headers.set('ngrok-skip-browser-warning', 'true');
  headers.set('Accept', req.headers.get('accept') || '*/*');

  for (const h of ['range', 'if-range', 'if-none-match', 'if-modified-since', 'authorization']) {
    const val = req.headers.get(h);
    if (val) headers.set(h, val);
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
      redirect: 'follow',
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
    ]) {
      const val = upstreamRes.headers.get(h);
      if (val) outHeaders.set(h, val);
    }

    // Safety guard: never leak an ngrok HTML interstitial as 200 OK
    const ct = (upstreamRes.headers.get('content-type') || '').toLowerCase();
    if (upstreamRes.status === 200 && ct.includes('text/html')) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Upstream media server returned an unexpected HTML response.',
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
