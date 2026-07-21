import type { ExtractedPage, ExtractedImage } from './types';

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

/**
 * Strips all HTML tags from a string and decodes common HTML entities.
 */
export function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // Decode numeric entities (e.g. &#8226; → •) then strip any remaining non-ASCII control chars
    .replace(/&#(\d+);/g, (_, code) => {
      const n = parseInt(code, 10);
      // Drop bullet points and other decorative symbols; keep printable Latin chars
      if (n === 8226 || n === 8203 || n === 8204 || n === 8205) return ' ';
      if (n < 32 || (n > 126 && n < 160)) return ' ';
      try { return String.fromCharCode(n); } catch { return ' '; }
    })
    .replace(/&[a-zA-Z]+;/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Converts a URL path to a slug.
 * e.g. "/about/our-team/" -> "about-our-team"
 */
export function urlToSlug(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.pathname
      .replace(/^\/|\/$/g, '') // strip leading/trailing slashes
      .replace(/\//g, '-')     // replace inner slashes with hyphens
      .toLowerCase()
      || 'home';
  } catch {
    return url
      .replace(/^\/|\/$/g, '')
      .replace(/\//g, '-')
      .toLowerCase()
      || 'home';
  }
}

/**
 * Resolves a potentially relative URL against a base URL.
 * Returns the original string if resolution fails.
 */
function resolveUrl(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

// ---------------------------------------------------------------------------
// Attribute extraction helpers
// ---------------------------------------------------------------------------

/**
 * Extracts the value of an attribute from an HTML tag string.
 * Handles both single- and double-quoted values.
 */
function extractAttr(tag: string, attr: string): string {
  // Match attr="value" or attr='value'
  const re = new RegExp(`${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tag.match(re);
  if (m) return (m[1] ?? m[2] ?? '').trim();
  return '';
}

// ---------------------------------------------------------------------------
// Meta / head extraction
// ---------------------------------------------------------------------------

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]) : '';
}

function extractMetaContent(html: string, name: string): string {
  // name="..." content="..."  (order of attrs may vary)
  const re = new RegExp(
    `<meta[^>]+(?:name|property)\\s*=\\s*(?:"${name}"|'${name}')[^>]+content\\s*=\\s*(?:"([^"]*)"|'([^']*)')|<meta[^>]+content\\s*=\\s*(?:"([^"]*)"|'([^']*)')\\s*(?:name|property)\\s*=\\s*(?:"${name}"|'${name}')`,
    'i'
  );
  const m = html.match(re);
  if (m) return (m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').trim();
  return '';
}

function extractCanonical(html: string): string {
  const m = html.match(/<link[^>]+rel\s*=\s*(?:"canonical"|'canonical')[^>]*>/i);
  if (!m) return '';
  return extractAttr(m[0], 'href');
}

// ---------------------------------------------------------------------------
// Heading extraction
// ---------------------------------------------------------------------------

function extractHeadings(
  html: string
): { level: 1 | 2 | 3; text: string }[] {
  const results: { level: 1 | 2 | 3; text: string }[] = [];
  const re = /<h([123])[^>]*>([\s\S]*?)<\/h[123]>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const level = parseInt(m[1], 10) as 1 | 2 | 3;
    const text = stripTags(m[2]).replace(/\s+/g, ' ').trim();
    if (text) results.push({ level, text });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Paragraph extraction
// ---------------------------------------------------------------------------

function extractParagraphs(html: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  const re = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const text = stripTags(m[1]).replace(/\s+/g, ' ').trim();
    if (text.length > 40 && !seen.has(text)) {
      seen.add(text);
      results.push(text);
      if (results.length >= 10) break;
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Image extraction
// ---------------------------------------------------------------------------

function extractImages(html: string, baseUrl: string): ExtractedImage[] {
  const results: ExtractedImage[] = [];
  const re = /<img([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const tag = m[1];
    const src =
      extractAttr(tag, 'src') ||
      extractAttr(tag, 'data-src') ||
      extractAttr(tag, 'data-lazy-src');
    if (!src) continue;

    const absoluteSrc = resolveUrl(src, baseUrl);
    // Skip data URIs and non-image-like URLs
    if (absoluteSrc.startsWith('data:')) continue;

    const alt = extractAttr(tag, 'alt');

    const widthStr = extractAttr(tag, 'width');
    const heightStr = extractAttr(tag, 'height');
    const width = widthStr ? parseInt(widthStr, 10) || undefined : undefined;
    const height = heightStr ? parseInt(heightStr, 10) || undefined : undefined;

    results.push({ url: absoluteSrc, alt, width, height });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Internal link extraction (basic — full extraction is in extract-links.ts)
// ---------------------------------------------------------------------------

function extractLinks(html: string, baseUrl: string): string[] {
  const base = (() => {
    try { return new URL(baseUrl); } catch { return null; }
  })();
  if (!base) return [];

  const seen = new Set<string>();
  const results: string[] = [];
  const re = /<a[^>]+href\s*=\s*(?:"([^"]*)"|'([^']*)')[\s\S]*?>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const href = (m[1] ?? m[2] ?? '').trim();
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.hostname === base.hostname && !seen.has(resolved.href)) {
        seen.add(resolved.href);
        results.push(resolved.href);
      }
    } catch {
      // skip malformed hrefs
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Extracts structured page data from raw HTML using regex-based parsing.
 * Does not depend on any DOM library.
 */
export function extractPage(url: string, html: string): ExtractedPage {
  const headings = extractHeadings(html);
  const h1Entry = headings.find((h) => h.level === 1);

  return {
    url,
    slug: urlToSlug(url),
    title: extractTitle(html),
    metaDescription: extractMetaContent(html, 'description'),
    ogTitle: extractMetaContent(html, 'og:title'),
    ogDescription: extractMetaContent(html, 'og:description'),
    ogImage: extractMetaContent(html, 'og:image'),
    canonical: extractCanonical(html),
    h1: h1Entry?.text ?? '',
    headings,
    paragraphs: extractParagraphs(html),
    images: extractImages(html, url),
    links: extractLinks(html, url),
    rawHtml: html,
  };
}
