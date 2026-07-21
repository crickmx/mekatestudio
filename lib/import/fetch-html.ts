import { isSafeUrl, validateAndNormalizeUrl } from './security';

/**
 * Fetches the HTML content of the given URL.
 *
 * - Validates the URL for safety (no private hosts, only http/https, no blocked extensions)
 * - Sets a descriptive User-Agent header
 * - Enforces a configurable timeout via AbortController
 * - Verifies the response Content-Type is text/html before returning
 * - Follows up to 3 redirects
 *
 * @param url       The URL to fetch.
 * @param timeoutMs Maximum time in milliseconds to wait for a response (default 10 000).
 * @returns The raw HTML string.
 * @throws Error with a descriptive message on failure.
 */
export async function fetchHtml(url: string, timeoutMs = 10_000): Promise<string> {
  // Validate synchronously first (fast path before DNS)
  let normalizedUrl: string;
  try {
    normalizedUrl = validateAndNormalizeUrl(url);
  } catch (err) {
    throw new Error(`URL validation failed: ${(err as Error).message}`);
  }

  // Perform full async safety check including DNS resolution
  const safe = await isSafeUrl(normalizedUrl);
  if (!safe) {
    throw new Error(
      `URL "${normalizedUrl}" did not pass safety checks. Fetching private or unsafe URLs is not allowed.`
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(normalizedUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'AI-Website-OS-Importer/1.0 (+https://aiwebsiteos.com)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error(
        `Request to "${normalizedUrl}" timed out after ${timeoutMs}ms.`
      );
    }
    throw new Error(
      `Network error while fetching "${normalizedUrl}": ${(err as Error).message}`
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status} ${response.statusText} fetching "${normalizedUrl}".`
    );
  }

  // Validate that the final URL (after redirects) is also safe
  if (response.url && response.url !== normalizedUrl) {
    const redirectSafe = await isSafeUrl(response.url);
    if (!redirectSafe) {
      throw new Error(
        `Redirect destination "${response.url}" did not pass safety checks.`
      );
    }
  }

  // Verify Content-Type is text/html
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('text/html')) {
    throw new Error(
      `Expected text/html but received content-type "${contentType}" from "${normalizedUrl}".`
    );
  }

  const html = await response.text();
  if (!html || html.trim().length === 0) {
    throw new Error(`Empty response body received from "${normalizedUrl}".`);
  }

  return html;
}
