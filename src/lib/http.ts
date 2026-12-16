import ky from "ky";
import { Agent, interceptors, request } from "undici";
import { errorMessage } from "./errors.ts";

const redirectingAgent = new Agent().compose(interceptors.redirect({ maxRedirections: 5 }));

/**
 * node's built-in fetch always sends `sec-fetch-mode: cors`, and wayback answers requests
 * using it with a 429. undici's `request()` sends only the headers we set, so we diy
 */
async function fetchWithoutBrowserHeaders(input: Request): Promise<Response> {
  let response;
  try {
    response = await request(input.url, {
      headers: Object.fromEntries(input.headers),
      signal: input.signal,
      dispatcher: redirectingAgent,
    });
  } catch (error) {
    if (input.signal.aborted) {
      throw error;
    }
    // ky only retries network errors shaped like the built-in fetch's, so throw what it would
    throw new TypeError("fetch failed", { cause: error });
  }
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
  hooks: {
    beforeRetry: [
      ({ error, retryCount }) => {
        console.warn(`retry ${retryCount} after: ${errorMessage(error)}`);
      },
    ],
  },
});
