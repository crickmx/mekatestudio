import { NextRequest, NextResponse } from 'next/server';
import { validateAndNormalizeUrl } from '@/lib/import/security';
import { fetchHtml } from '@/lib/import/fetch-html';
import { extractPage } from '@/lib/import/extract-page';
import { extractInternalLinks } from '@/lib/import/extract-links';
import { extractStylesheetUrls } from '@/lib/import/segment-page-into-visual-blocks';
import type { ImportAnalysisResult } from '@/lib/import/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_CSS_FETCH_BYTES = 150_000;
const MAX_STYLESHEETS = 8;
const CSS_FETCH_TIMEOUT = 8_000;

/**
 * Fetch external stylesheets and inline them into the HTML as <style> tags.
 * This makes each page's HTML self-contained so the visual segmenter can
 * extract CSS rules without relying on cross-origin stylesheet loading in iframes.
 */
async function inlineExternalCss(html: string, pageUrl: string): Promise<string> {
  const stylesheetUrls = extractStylesheetUrls(html, pageUrl).slice(0, MAX_STYLESHEETS);
  if (stylesheetUrls.length === 0) return html;

  const fetched: string[] = [];

  await Promise.allSettled(
    stylesheetUrls.map(async (url) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), CSS_FETCH_TIMEOUT);
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'AI-Website-OS-Importer/1.0' },
        });
        clearTimeout(timer);
        if (!res.ok) return;
        const ct = res.headers.get('content-type') ?? '';
        if (!ct.includes('css') && !ct.includes('text')) return;
        let css = await res.text();
        // Cap size
        if (css.length > MAX_CSS_FETCH_BYTES) css = css.slice(0, MAX_CSS_FETCH_BYTES);
        // Fix relative URLs in the CSS (background-image, fonts, etc.)
        css = css.replace(/url\(['"]?([^'")\s]+)['"]?\)/g, (match, urlVal) => {
          if (urlVal.startsWith('data:') || urlVal.startsWith('http') || urlVal.startsWith('//')) return match;
          try {
            const abs = new URL(urlVal, url).toString();
            return `url('${abs}')`;
          } catch {
            return match;
          }
        });
        fetched.push(css);
      } catch {
        // Skip failed stylesheets silently
      }
    })
  );

  if (fetched.length === 0) return html;

  // Cap total inlined CSS to keep rawHtml size manageable for DB storage
  const MAX_TOTAL_CSS = 400_000;
  let combinedCss = fetched.join('\n\n');
  if (combinedCss.length > MAX_TOTAL_CSS) combinedCss = combinedCss.slice(0, MAX_TOTAL_CSS);

  // Remove original <link rel="stylesheet"> tags to avoid duplicate loading
  const withoutLinks = html.replace(/<link[^>]+rel\s*=\s*(?:"stylesheet"|'stylesheet')[^>]*>/gi, '');

  // Insert inlined styles right before </head> (or at start of <body> as fallback)
  const inlinedBlock = `<style data-inlined="1">\n${combinedCss}\n</style>`;
  if (withoutLinks.includes('</head>')) {
    return withoutLinks.replace('</head>', `${inlinedBlock}\n</head>`);
  }
  if (withoutLinks.includes('<body')) {
    return withoutLinks.replace(/<body[^>]*>/, (m) => `${m}\n${inlinedBlock}`);
  }
  return inlinedBlock + withoutLinks;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, maxPages = 5, includeInternalPages = false } = body as {
      url: string;
      maxPages: 1 | 5 | 10 | 25;
      includeInternalPages: boolean;
    };

    if (!url) {
      return NextResponse.json({ error: 'URL requerida' }, { status: 400 });
    }

    let normalizedUrl: string;
    try {
      normalizedUrl = validateAndNormalizeUrl(url);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }

    const warnings: string[] = [];

    // Fetch root page HTML
    let rootHtml: string;
    try {
      rootHtml = await fetchHtml(normalizedUrl);
    } catch (e) {
      return NextResponse.json({ error: `No se pudo acceder al sitio: ${(e as Error).message}` }, { status: 400 });
    }

    // Inline external CSS so visual blocks are self-contained
    let rootHtmlWithCss: string;
    try {
      rootHtmlWithCss = await inlineExternalCss(rootHtml, normalizedUrl);
    } catch {
      rootHtmlWithCss = rootHtml;
    }

    const rootPage = extractPage(normalizedUrl, rootHtmlWithCss);

    const internalPages = [];

    if (includeInternalPages && maxPages > 1) {
      const links = extractInternalLinks(rootHtml, normalizedUrl, maxPages - 1);

      for (const link of links) {
        if (internalPages.length >= maxPages - 1) break;
        try {
          const html = await fetchHtml(link, 8000);
          let htmlWithCss: string;
          try {
            htmlWithCss = await inlineExternalCss(html, link);
          } catch {
            htmlWithCss = html;
          }
          const page = extractPage(link, htmlWithCss);
          internalPages.push(page);
        } catch {
          warnings.push(`No se pudo importar: ${link}`);
        }
      }
    }

    // Collect all assets
    const allImages = [
      ...rootPage.images,
      ...internalPages.flatMap(p => p.images),
    ];
    const seen = new Set<string>();
    const detectedAssets = allImages.filter(img => {
      if (seen.has(img.url)) return false;
      seen.add(img.url);
      return true;
    });

    const result: ImportAnalysisResult = {
      rootUrl: normalizedUrl,
      rootPage,
      internalPages,
      detectedAssets,
      warnings,
    };

    return NextResponse.json(result);
  } catch (e) {
    console.error('[import-site/analyze]', e);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
