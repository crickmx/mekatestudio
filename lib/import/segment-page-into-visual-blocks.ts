/**
 * Segment a fetched HTML page into visual blocks (VisualCloneSectionData).
 *
 * Approach:
 * - Walk the body HTML linearly, finding top-level structural elements in document order
 * - Classify each section by its role (hero, nav, footer, etc.)
 * - Sanitize the HTML (remove scripts, events, fix URLs)
 * - Extract CSS for each block from inlined <style> tags
 * - Wrap each block in an isolated container div with scoped class
 * - Extract editable fields (title, subtitle, buttons, images)
 */

import type { VisualCloneSectionData, VisualCloneAsset, VisualCloneEditableFields, VisualCloneStyleTokens } from '@/lib/blocks/types';
import { extractCssForBlock, extractStyleTokens } from './extract-css-for-block';

function shortId(): string {
  return Math.random().toString(36).slice(2, 10);
}

// ── Types ─────────────────────────────────────────────────────────────────────

export type VisualBlockType =
  | 'header_nav'
  | 'hero'
  | 'text_section'
  | 'image_text'
  | 'feature_grid'
  | 'testimonials'
  | 'faq'
  | 'contact_form'
  | 'footer'
  | 'visual_clone_section';

export interface RawSegment {
  html: string;
  tag: string;
  classAttr: string;
  idAttr: string;
  order: number;
  startIdx: number;
}

export interface VisualBlock {
  type: VisualBlockType;
  data: VisualCloneSectionData;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const MAX_HTML_PER_BLOCK = 40_000;

const NAV_INDICATORS = ['nav', 'navbar', 'navigation', 'header', 'menu', 'topbar', 'top-bar', 'masthead', 'site-header', 'main-header'];
const FOOTER_INDICATORS = ['footer', 'foot', 'bottom', 'copyright', 'site-footer'];
const HERO_INDICATORS = ['hero', 'banner', 'jumbotron', 'splash', 'intro', 'welcome', 'cta-hero', 'top-section', 'main-banner', 'page-hero', 'slider'];
const GRID_INDICATORS = ['feature', 'service', 'card', 'grid', 'benefit', 'offer', 'product', 'solution', 'portfolio', 'work'];
const TESTIMONIAL_INDICATORS = ['testimonial', 'review', 'opinion', 'quote', 'client', 'customer', 'feedback'];
const FAQ_INDICATORS = ['faq', 'frecuente', 'pregunta', 'question', 'accordion', 'help', 'support'];
const CONTACT_INDICATORS = ['contact', 'contacto', 'form', 'formulario', 'touch', 'reach', 'get-in-touch'];
const IMAGE_TEXT_INDICATORS = ['about', 'nosotros', 'who', 'mission', 'vision', 'story', 'team', 'quienes'];

// ── Stylesheet extractor ──────────────────────────────────────────────────────

export function extractStylesheetUrls(pageHtml: string, pageUrl: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();

  const patterns = [
    /<link[^>]+rel\s*=\s*(?:"stylesheet"|'stylesheet')[^>]+href\s*=\s*(?:"([^"]+)"|'([^']+)')/gi,
    /<link[^>]+href\s*=\s*(?:"([^"]+)"|'([^']+)')[^>]+rel\s*=\s*(?:"stylesheet"|'stylesheet')/gi,
  ];

  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(pageHtml)) !== null) {
      const href = m[1] ?? m[2] ?? '';
      if (href && !href.startsWith('data:')) {
        try {
          const abs = new URL(href, pageUrl).toString();
          if (!seen.has(abs)) { seen.add(abs); urls.push(abs); }
        } catch { /* skip */ }
      }
    }
  }
  return urls.slice(0, 20);
}

// ── HTML sanitizer ─────────────────────────────────────────────────────────────

function sanitizeHtml(html: string, baseUrl: string): string {
  let safe = html;

  // Remove dangerous elements
  safe = safe.replace(/<script[\s\S]*?<\/script>/gi, '');
  safe = safe.replace(/<style[\s\S]*?<\/style>/gi, '');
  safe = safe.replace(/\s+on\w+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
  safe = safe.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  safe = safe.replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
  safe = safe.replace(/<(?:object|embed|applet)[\s\S]*?<\/(?:object|embed|applet)>/gi, '');

  // Fix relative URLs
  safe = safe.replace(/(<(?:img|source|video|audio)[^>]+)src\s*=\s*"([^"]+)"/gi, (_m, pre, src) => {
    return `${pre}src="${resolveUrl(src, baseUrl)}"`;
  });
  safe = safe.replace(/(<a[^>]+)href\s*=\s*"([^"]+)"/gi, (_m, pre, href) => {
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return _m;
    return `${pre}href="${resolveUrl(href, baseUrl)}"`;
  });
  safe = safe.replace(/url\(['"]?([^'")\s]+)['"]?\)/g, (_m, urlVal) => {
    if (urlVal.startsWith('data:') || urlVal.startsWith('http') || urlVal.startsWith('//')) return _m;
    return `url('${resolveUrl(urlVal, baseUrl)}')`;
  });
  safe = safe.replace(/srcset\s*=\s*"([^"]+)"/gi, (_m, srcset) => {
    const fixed = srcset.split(',').map((part: string) => {
      const [src, ...rest] = part.trim().split(/\s+/);
      if (!src) return part;
      return [resolveUrl(src, baseUrl), ...rest].join(' ');
    }).join(', ');
    return `srcset="${fixed}"`;
  });
  // Convert data-src to src for lazy-loaded images (do before removing placeholder src)
  safe = safe.replace(/\bdata-src\s*=\s*"([^"]+)"/gi, (_m, src) => `src="${resolveUrl(src, baseUrl)}"`);
  safe = safe.replace(/\bdata-lazy\s*=\s*"([^"]+)"/gi, (_m, src) => `src="${resolveUrl(src, baseUrl)}"`);
  safe = safe.replace(/\bdata-original\s*=\s*"([^"]+)"/gi, (_m, src) => `src="${resolveUrl(src, baseUrl)}"`);

  // Remove base64 placeholder srcs that get left when data-src is converted above
  // Pattern: <img ... src="data:image/..." ... src="real-url" — keep only the real one
  safe = safe.replace(/\s+src\s*=\s*"data:image\/[^"]*"/gi, '');

  // Remove link rel=stylesheet (we inlined them already)
  safe = safe.replace(/<link[^>]+rel\s*=\s*(?:"stylesheet"|'stylesheet')[^>]*>/gi, '');

  if (safe.length > MAX_HTML_PER_BLOCK) {
    safe = safe.slice(0, MAX_HTML_PER_BLOCK);
    const lastClose = safe.lastIndexOf('>');
    if (lastClose > MAX_HTML_PER_BLOCK - 500) safe = safe.slice(0, lastClose + 1);
  }

  return safe;
}

function resolveUrl(url: string, base: string): string {
  try { return new URL(url, base).toString(); } catch { return url; }
}

// ── Linear document-order splitter ────────────────────────────────────────────

/**
 * Walk the body HTML linearly and collect top-level structural elements
 * in their exact document order, without overlaps.
 */
function splitIntoSegments(html: string): RawSegment[] {
  // Extract body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : html;

  const segments: RawSegment[] = [];
  const STRUCTURAL_TAGS = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer'];

  // Build a flat list of all structural tag starts with their positions
  interface TagStart { tag: string; startIdx: number; attrs: string; }
  const tagStarts: TagStart[] = [];

  for (const tag of STRUCTURAL_TAGS) {
    const re = new RegExp(`<${tag}(\\s[^>]*)?>`, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(bodyHtml)) !== null) {
      tagStarts.push({ tag, startIdx: m.index, attrs: m[1] ?? '' });
    }
  }

  // Sort all tag starts by position in document
  tagStarts.sort((a, b) => a.startIdx - b.startIdx);

  // Track which ranges of the document we've already consumed
  let consumed = 0;

  for (const ts of tagStarts) {
    // Skip if this start is inside a range we've already consumed
    if (ts.startIdx < consumed) continue;

    const endIdx = findClosingTag(bodyHtml, ts.tag, ts.startIdx);
    if (endIdx === -1) continue;

    const segHtml = bodyHtml.slice(ts.startIdx, endIdx);
    if (segHtml.length < 50) continue;

    segments.push({
      html: segHtml,
      tag: ts.tag,
      classAttr: extractAttrValue(ts.attrs, 'class'),
      idAttr: extractAttrValue(ts.attrs, 'id'),
      order: segments.length,
      startIdx: ts.startIdx,
    });

    consumed = endIdx;
  }

  // Fallback: if no structural elements found, use significant divs
  if (segments.length === 0) {
    const divSegments = splitByTopLevelDivs(bodyHtml);
    return divSegments;
  }

  // If very few segments, also try to catch large divs not inside structural elements
  if (segments.length <= 2) {
    const divSegments = splitByTopLevelDivs(bodyHtml);
    if (divSegments.length > segments.length) {
      return divSegments;
    }
  }

  return segments;
}

function splitByTopLevelDivs(bodyHtml: string): RawSegment[] {
  const segments: RawSegment[] = [];
  const divRe = /<div(\s[^>]*)?>(?![\s\S]*<div)/gi; // simplified: find divs with content
  const allDivs: Array<{ startIdx: number; attrs: string }> = [];

  const divStartRe = /<div(\s[^>]*)?>/gi;
  let m: RegExpExecArray | null;
  while ((m = divStartRe.exec(bodyHtml)) !== null) {
    allDivs.push({ startIdx: m.index, attrs: m[1] ?? '' });
  }

  let consumed = 0;
  let order = 0;

  for (const div of allDivs) {
    if (div.startIdx < consumed) continue;
    const classAttr = extractAttrValue(div.attrs, 'class');
    const idAttr = extractAttrValue(div.attrs, 'id');

    // Only significant top-level divs
    if (!classAttr && !idAttr) continue;

    const endIdx = findClosingTag(bodyHtml, 'div', div.startIdx);
    if (endIdx === -1) continue;

    const segHtml = bodyHtml.slice(div.startIdx, endIdx);
    if (segHtml.length < 150) continue;
    if (order > 25) break;

    segments.push({
      html: segHtml,
      tag: 'div',
      classAttr,
      idAttr,
      order: order++,
      startIdx: div.startIdx,
    });

    consumed = endIdx;
  }

  // Last resort: whole body as one block
  if (segments.length === 0 && bodyHtml.trim().length > 50) {
    segments.push({
      html: bodyHtml.trim(),
      tag: 'body',
      classAttr: '',
      idAttr: '',
      order: 0,
      startIdx: 0,
    });
  }

  return segments;
}

function findClosingTag(html: string, tag: string, startIdx: number): number {
  const openPattern = `<${tag}[\\s>]`;
  const closePattern = `</${tag}>`;

  let depth = 0;
  let pos = startIdx;
  const limit = 2000;
  let iterations = 0;

  // Process character by character using indexOf for performance
  while (pos < html.length && iterations < limit) {
    iterations++;

    const nextOpenIdx = indexOfPattern(html, openPattern, pos);
    const nextCloseIdx = html.indexOf(closePattern, pos);

    if (nextCloseIdx === -1) return -1;

    if (nextOpenIdx !== -1 && nextOpenIdx < nextCloseIdx) {
      depth++;
      pos = nextOpenIdx + 1;
    } else {
      if (depth === 0) {
        return nextCloseIdx + closePattern.length;
      }
      depth--;
      pos = nextCloseIdx + 1;
    }
  }

  return -1;
}

function indexOfPattern(str: string, pattern: string, fromIdx: number): number {
  // Simple pattern match for "<tag " or "<tag>"
  const tagName = pattern.slice(1, pattern.length - 2); // strip < and [\s>]
  let idx = fromIdx;
  while (idx < str.length) {
    const found = str.indexOf(`<${tagName}`, idx);
    if (found === -1) return -1;
    const nextChar = str[found + tagName.length + 1];
    if (nextChar === ' ' || nextChar === '>' || nextChar === '\n' || nextChar === '\t' || nextChar === '/') {
      return found;
    }
    idx = found + 1;
  }
  return -1;
}

function extractAttrValue(attrs: string, attr: string): string {
  const re = new RegExp(`${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = attrs.match(re);
  return m ? (m[1] ?? m[2] ?? '') : '';
}

// ── Classifier ────────────────────────────────────────────────────────────────

function classifySegment(seg: RawSegment, isFirst: boolean): VisualBlockType {
  const combined = `${seg.tag} ${seg.classAttr} ${seg.idAttr}`.toLowerCase();

  if (seg.tag === 'nav') return 'header_nav';
  if (seg.tag === 'footer') return 'footer';
  if (seg.tag === 'header') {
    const hasNavLinks = /<nav\b/.test(seg.html) || (/<ul\b/.test(seg.html) && /<li\b/.test(seg.html) && /<a\b/.test(seg.html));
    return hasNavLinks ? 'header_nav' : 'hero';
  }

  if (FOOTER_INDICATORS.some(k => combined.includes(k))) return 'footer';
  if (NAV_INDICATORS.some(k => combined.includes(k))) return 'header_nav';
  if (HERO_INDICATORS.some(k => combined.includes(k))) return 'hero';
  if (TESTIMONIAL_INDICATORS.some(k => combined.includes(k))) return 'testimonials';
  if (FAQ_INDICATORS.some(k => combined.includes(k))) return 'faq';
  if (CONTACT_INDICATORS.some(k => combined.includes(k))) {
    if (/<form\b|<input\b/.test(seg.html)) return 'contact_form';
  }
  if (GRID_INDICATORS.some(k => combined.includes(k))) return 'feature_grid';
  if (IMAGE_TEXT_INDICATORS.some(k => combined.includes(k))) return 'image_text';

  // Content heuristics
  if (/<form\b|<input\b|<textarea\b/.test(seg.html)) return 'contact_form';

  const cardCount = (seg.html.match(/<(?:div|article|li)[^>]*class[^>]*(?:card|item|box)[^>]*>/gi) ?? []).length;
  if (cardCount >= 3) return 'feature_grid';

  const questionCount = (seg.html.match(/\?/g) ?? []).length;
  if (questionCount >= 3 && seg.html.includes('<dt') || questionCount >= 4) return 'faq';

  const imgCount = (seg.html.match(/<img\b/gi) ?? []).length;
  const pCount = (seg.html.match(/<p\b/gi) ?? []).length;
  if (imgCount >= 1 && pCount >= 1 && seg.html.length < 5000) return 'image_text';

  if (isFirst) return 'hero';

  return 'visual_clone_section';
}

// ── Editable field extractor ───────────────────────────────────────────────────

function extractEditableFields(html: string, baseUrl: string): VisualCloneEditableFields {
  const fields: VisualCloneEditableFields = {};

  const headingMatch = html.match(/<h([123])[^>]*>([\s\S]*?)<\/h[123]>/i);
  if (headingMatch) fields.title = stripTags(headingMatch[2]).trim();

  const paraRe = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let paraM: RegExpExecArray | null;
  while ((paraM = paraRe.exec(html)) !== null) {
    const text = stripTags(paraM[1]).trim();
    if (text.length > 20) {
      if (!fields.subtitle) fields.subtitle = text;
      else if (!fields.bodyText) { fields.bodyText = text; break; }
    }
  }

  const btnMatch = html.match(/<a[^>]+(?:class|role)[^>]*(?:btn|button|cta)[^>]*href\s*=\s*"([^"]*)"[^>]*>([\s\S]*?)<\/a>/i)
    || html.match(/<a[^>]+href\s*=\s*"([^"]*)"[^>]*class\s*=\s*"[^"]*(?:btn|button|cta)[^"]*"[^>]*>([\s\S]*?)<\/a>/i);

  if (btnMatch) {
    const btnText = stripTags(btnMatch[2] ?? '').trim();
    const btnHref = btnMatch[1] ?? '';
    if (btnText) fields.buttonText = btnText;
    if (btnHref && !btnHref.startsWith('#')) fields.buttonUrl = resolveUrl(btnHref, baseUrl);
  }

  const imgMatch = html.match(/<img[^>]+src\s*=\s*"([^"]+)"(?:[^>]+alt\s*=\s*"([^"]*)")?/i);
  if (imgMatch) {
    fields.imageUrl = resolveUrl(imgMatch[1], baseUrl);
    if (imgMatch[2]) fields.imageAlt = imgMatch[2];
  }

  const bgMatch = html.match(/background(?:-image)?\s*:\s*url\(['"]?([^'")\s]+)['"]?\)/i);
  if (bgMatch) fields.backgroundImage = resolveUrl(bgMatch[1], baseUrl);

  const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  const items: string[] = [];
  let liM: RegExpExecArray | null;
  while ((liM = liRe.exec(html)) !== null) {
    const text = stripTags(liM[1]).trim();
    if (text.length > 2 && text.length < 200) items.push(text);
    if (items.length >= 8) break;
  }
  if (items.length > 0) fields.listItems = items;

  return fields;
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// ── Asset extractor ───────────────────────────────────────────────────────────

function extractAssets(html: string, baseUrl: string): VisualCloneAsset[] {
  const assets: VisualCloneAsset[] = [];
  const seen = new Set<string>();

  const imgRe = /<img[^>]+>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(html)) !== null) {
    const tag = m[0];
    const src = extractAttrVal(tag, 'src') || extractAttrVal(tag, 'data-src');
    if (!src || src.startsWith('data:') || seen.has(src)) continue;
    const abs = resolveUrl(src, baseUrl);
    seen.add(abs);
    assets.push({
      type: src.endsWith('.svg') ? 'svg' : 'image',
      url: abs,
      alt: extractAttrVal(tag, 'alt') || undefined,
    });
    if (assets.length >= 15) break;
  }

  return assets;
}

function extractAttrVal(tag: string, attr: string): string {
  const re = new RegExp(`${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = tag.match(re);
  return m ? (m[1] ?? m[2] ?? '') : '';
}

// ── Layout detector ───────────────────────────────────────────────────────────

function detectLayout(html: string): VisualCloneStyleTokens['layout'] {
  const hasGrid = /display\s*:\s*grid/i.test(html) || /grid-template/i.test(html);
  const hasFlex = /display\s*:\s*flex/i.test(html);
  const colCount = (html.match(/<(?:div|article|li|td)[^>]*class[^>]*(?:col|column|cell|item|card)[^>]*>/gi) ?? []).length;

  if (hasGrid || colCount >= 3) return 'grid';
  if (hasFlex || colCount >= 2) return 'two-column';
  return 'single-column';
}

// ── Label generator ───────────────────────────────────────────────────────────

function labelForType(type: VisualBlockType, order: number): string {
  const map: Record<VisualBlockType, string> = {
    header_nav: 'Navegación',
    hero: 'Hero principal',
    text_section: 'Sección de texto',
    image_text: 'Imagen y texto',
    feature_grid: 'Servicios / Características',
    testimonials: 'Testimonios',
    faq: 'Preguntas frecuentes',
    contact_form: 'Formulario de contacto',
    footer: 'Footer',
    visual_clone_section: `Sección ${order + 1}`,
  };
  return map[type] ?? `Sección ${order + 1}`;
}

// ── Main export ───────────────────────────────────────────────────────────────

export interface SegmentationResult {
  blocks: VisualBlock[];
  hasImportedNav: boolean;
  hasImportedFooter: boolean;
}

export function segmentPageIntoVisualBlocks(
  html: string,
  pageUrl: string
): SegmentationResult {
  const segments = splitIntoSegments(html);
  const blocks: VisualBlock[] = [];
  // Stylesheets are now inlined — no longer needed for iframe loading
  const stylesheets: string[] = [];

  let hasImportedNav = false;
  let hasImportedFooter = false;
  let firstContentBlock = true;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isFirstContent = firstContentBlock && seg.tag !== 'nav' && seg.tag !== 'header';
    const type = classifySegment(seg, isFirstContent);

    if (type === 'header_nav') { hasImportedNav = true; firstContentBlock = false; }
    if (type === 'footer') { hasImportedFooter = true; }
    if (type !== 'header_nav' && type !== 'footer') firstContentBlock = false;

    const blockId = shortId();
    const sanitizedHtml = sanitizeHtml(seg.html, pageUrl);
    // Extract CSS from inlined <style> tags in the full HTML
    const css = extractCssForBlock(sanitizedHtml, html, blockId);
    const styleTokens = extractStyleTokens(css, sanitizedHtml);
    const editableFields = extractEditableFields(sanitizedHtml, pageUrl);
    const assets = extractAssets(sanitizedHtml, pageUrl);
    const layout = detectLayout(sanitizedHtml);

    const data: VisualCloneSectionData = {
      label: labelForType(type, i),
      sourceUrl: pageUrl,
      sourceSelector: seg.tag + (seg.classAttr ? `.${seg.classAttr.split(' ')[0]}` : ''),
      html: sanitizedHtml,
      css,
      blockId,
      editableFields,
      assets,
      styleTokens: { ...styleTokens, layout, spacing: 'medium' },
      hasImportedNav: type === 'header_nav',
      hasImportedFooter: type === 'footer',
      stylesheets,
    };

    blocks.push({ type, data });
  }

  return { blocks, hasImportedNav, hasImportedFooter };
}
