import ky from "ky";
import { Agent, interceptors, request } from "undici";

const redirectingAgent = new Agent().compose(interceptors.redirect({ maxRedirections: 5 }));

/**
 * node's built-in fetch always sends `sec-fetch-mode: cors`, and wayback answers requests
 * using it with a 429. undici's `request()` sends only the headers we set, so we diy
 */
async function fetchWithoutBrowserHeaders(input: Request): Promise<Response> {
  const response = await request(input.url, {
    headers: Object.fromEntries(input.headers),
    signal: input.signal,
    dispatcher: redirectingAgent,
  });
  const headers = new Headers();
  for (const [name, value] of Object.entries(response.headers)) {
    for (const item of [value ?? []].flat()) {
      headers.append(name, item);
    }
  }
  return new Response(await response.body.arrayBuffer(), { status: response.statusCode, headers });
}

export const http = ky.create({
  fetch: fetchWithoutBrowserHeaders,
  headers: { "user-agent": "Mozilla/5.0 (compatible; bamfwtf/0.1)" },
  timeout: 30_000,
  retry: {
    limit: 4,
    delay: (attempt) => 2 ** (attempt - 1) * 5_000,
    backoffLimit: 60_000,
    maxRetryAfter: 300_000,
    retryOnTimeout: true,
    jitter: true,
  },
});
