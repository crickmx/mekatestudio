import dns from 'node:dns/promises';

// File extensions that should be blocked
const BLOCKED_EXTENSIONS = ['.pdf', '.zip', '.exe', '.dmg', '.tar', '.gz', '.rar'];

// Blocked hostname patterns (exact matches and prefixes for private/local addresses)
const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '::ffff:127.0.0.1',
]);

/**
 * Returns true if the given hostname/IP is a private or local address that
 * should be blocked to prevent SSRF attacks.
 */
export function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().trim();

  // Exact matches for well-known local/private hosts
  if (BLOCKED_HOSTNAMES.has(h)) return true;

  // IPv6 loopback variants
  if (h === '::1' || h === '[::1]') return true;

  // Strip IPv6 brackets if present
  const bare = h.replace(/^\[|\]$/g, '');

  // Parse as IPv4
  const ipv4Parts = bare.split('.');
  if (ipv4Parts.length === 4) {
    const [a, b, c] = ipv4Parts.map(Number);

    // 127.x.x.x — loopback
    if (a === 127) return true;

    // 0.x.x.x
    if (a === 0) return true;

    // 10.x.x.x — Class A private
    if (a === 10) return true;

    // 172.16.x.x – 172.31.x.x — Class B private
    if (a === 172 && b >= 16 && b <= 31) return true;

    // 192.168.x.x — Class C private
    if (a === 192 && b === 168) return true;

    // 169.254.x.x — link-local / AWS metadata
    if (a === 169 && b === 254) return true;

    // 100.64.x.x – 100.127.x.x — Carrier-grade NAT (RFC 6598)
    if (a === 100 && b >= 64 && b <= 127) return true;

    // 192.0.2.x, 198.51.100.x, 203.0.113.x — documentation ranges (RFC 5737)
    if (a === 192 && b === 0 && c === 2) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;

    // 240.x.x.x – 255.x.x.x — reserved
    if (a >= 240) return true;

    return false;
  }

  // IPv6 private / link-local ranges
  if (bare.startsWith('::ffff:')) {
    // IPv4-mapped IPv6 — check the embedded IPv4 part
    const embedded = bare.slice(7);
    return isPrivateHost(embedded);
  }

  // fc00::/7 — Unique local addresses
  if (/^f[cd]/i.test(bare)) return true;

  // fe80::/10 — Link-local
  if (/^fe[89ab]/i.test(bare)) return true;

  return false;
}

/**
 * Validates and normalizes a URL string.
 * - Adds https:// if no protocol present
 * - Removes trailing slash
 * - Rejects non-http(s) schemes
 * - Rejects private/local hosts
 * - Rejects blocked file extensions
 * Returns the normalized URL string, or throws an Error with a descriptive message.
 */
export function validateAndNormalizeUrl(raw: string): string {
  let input = raw.trim();

  if (!input) {
    throw new Error('URL must not be empty.');
  }

  // Add https:// if no protocol is present
  if (!/^https?:\/\//i.test(input)) {
    input = `https://${input}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new Error(`Invalid URL: "${raw}"`);
  }

  // Only http and https are allowed
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Unsupported protocol "${parsed.protocol}". Only http and https are allowed.`
    );
  }

  // Block private / local hosts
  if (isPrivateHost(parsed.hostname)) {
    throw new Error(
      `Access to private or local host "${parsed.hostname}" is not allowed.`
    );
  }

  // Block dangerous file extensions
  const pathname = parsed.pathname.toLowerCase();
  for (const ext of BLOCKED_EXTENSIONS) {
    if (pathname.endsWith(ext)) {
      throw new Error(
        `Fetching files with extension "${ext}" is not allowed.`
      );
    }
  }

  // Remove trailing slash from pathname (but preserve root "/")
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
    parsed.pathname = parsed.pathname.replace(/\/+$/, '');
  }

  return parsed.toString();
}

/**
 * Performs a full safety check on a URL including async DNS resolution to
 * verify the resolved IP is not a private address.
 * Returns true if the URL is safe to fetch.
 */
export async function isSafeUrl(url: string): Promise<boolean> {
  let normalized: string;
  try {
    normalized = validateAndNormalizeUrl(url);
  } catch {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return false;
  }

  // Perform DNS resolution to guard against DNS rebinding / SSRF via hostname
  try {
    const addresses = await dns.lookup(parsed.hostname, { all: true });
    for (const { address } of addresses) {
      if (isPrivateHost(address)) {
        return false;
      }
    }
  } catch {
    // DNS resolution failed — treat as unsafe
    return false;
  }

  return true;
}
