// File extensions to skip when collecting internal links
const BLOCKED_LINK_EXTENSIONS = new Set([
  '.pdf', '.zip', '.exe', '.jpg', '.jpeg', '.png', '.gif',
  '.svg', '.css', '.js', '.xml', '.json', '.txt', '.webp',
  '.mp4', '.mp3', '.avi', '.mov', '.wmv', '.flv', '.ico',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
]);

// Path segments that indicate non-content pages we should skip
const BLOCKED_PATH_SEGMENTS = [
  'login', 'logout', 'signin', 'signup', 'register',
  'admin', 'wp-admin', 'dashboard', 'panel',
  'cart', 'checkout', 'basket', 'order',
  'account', 'profile', 'settings',
  'cdn-cgi', 'wp-content', 'wp-includes',
];

/**
 * Extracts deduplicated internal links from raw HTML.
 *
 * @param html      Raw HTML string to parse.
 * @param baseUrl   The URL of the page being parsed (used for relative URL resolution and domain filtering).
 * @param maxLinks  Maximum number of links to return.
 * @returns Array of absolute, deduplicated internal URLs (up to maxLinks).
 */
export function extractInternalLinks(
  html: string,
  baseUrl: string,
  maxLinks: number
): string[] {
  let baseParsed: URL;
  try {
    baseParsed = new URL(baseUrl);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const results: string[] = [];

  // Match all <a href="..."> and <a href='...'>
  const re = /<a[^>]+href\s*=\s*(?:"([^"]*)"|'([^']*)')[\s\S]*?>/gi;
  let m: RegExpExecArray | null;

  while ((m = re.exec(html)) !== null) {
    if (results.length >= maxLinks) break;

    const href = (m[1] ?? m[2] ?? '').trim();

    // Skip empty, anchors, mailto, tel, whatsapp, javascript, etc.
    if (!href) continue;
    if (
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('whatsapp:') ||
      href.startsWith('javascript:') ||
      href.startsWith('data:')
    ) {
      continue;
    }

    // Resolve to absolute URL
    let resolved: URL;
    try {
      resolved = new URL(href, baseUrl);
    } catch {
      continue;
    }

    // Only http(s)
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') continue;

    // Same domain only (allow www. variant)
    const normalizedResolved = resolved.hostname.replace(/^www\./, '');
    const normalizedBase = baseParsed.hostname.replace(/^www\./, '');
    if (normalizedResolved !== normalizedBase) continue;

    // No fragment-only URLs
    if (resolved.pathname === baseParsed.pathname && resolved.hash) continue;

    // Check for blocked file extensions
    const pathname = resolved.pathname.toLowerCase();
    const lastSegment = pathname.split('/').pop() ?? '';
    const dotIndex = lastSegment.lastIndexOf('.');
    if (dotIndex !== -1) {
      const ext = lastSegment.slice(dotIndex);
      if (BLOCKED_LINK_EXTENSIONS.has(ext)) continue;
    }

    // Check for blocked path segments
    const pathSegments = pathname.split('/').map((s) => s.toLowerCase());
    const hasBlockedSegment = pathSegments.some((seg) =>
      BLOCKED_PATH_SEGMENTS.includes(seg)
    );
    if (hasBlockedSegment) continue;

    // Normalize: strip hash and trailing slash (but keep root /)
    resolved.hash = '';
    if (resolved.pathname.length > 1 && resolved.pathname.endsWith('/')) {
      resolved.pathname = resolved.pathname.replace(/\/+$/, '');
    }

    const normalizedHref = resolved.toString();

    // Deduplicate
    if (seen.has(normalizedHref)) continue;
    seen.add(normalizedHref);

    results.push(normalizedHref);
  }

  return results;
}
