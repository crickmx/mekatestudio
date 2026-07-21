/**
 * Extract and isolate CSS relevant to a specific HTML block.
 *
 * Strategy:
 * 1. Include all CSS from the page (already inlined from external stylesheets)
 * 2. Scope only semantic/class selectors to prevent bleeding into the wrapper page
 * 3. Sanitize: remove dangerous properties, JS, external references
 */

const MAX_CSS_BYTES = 150_000;

const DANGEROUS_CSS_PROPS = new Set([
  'behavior',
  '-moz-binding',
  'expression',
]);

const DANGEROUS_CSS_PATTERNS = [
  /javascript\s*:/gi,
  /expression\s*\(/gi,
  /url\s*\(\s*['"]?\s*javascript/gi,
  /@import/gi,
];

/**
 * Sanitize a CSS value – strip dangerous patterns.
 */
function sanitizeCssValue(value: string): string {
  for (const pattern of DANGEROUS_CSS_PATTERNS) {
    if (pattern.test(value)) return '';
    pattern.lastIndex = 0;
  }
  return value;
}

/**
 * Sanitize a single CSS declaration block (properties only, no selector).
 */
function sanitizeDeclarationBlock(block: string): string {
  const lines = block.split(';');
  return lines
    .map(line => {
      const [prop, ...rest] = line.split(':');
      if (!prop) return '';
      const propName = prop.trim().toLowerCase();
      if (DANGEROUS_CSS_PROPS.has(propName)) return '';
      const value = rest.join(':');
      const safeValue = sanitizeCssValue(value);
      if (!safeValue.trim()) return '';
      return `${propName}: ${safeValue.trim()}`;
    })
    .filter(Boolean)
    .join('; ');
}

/**
 * Extract all class names used in an HTML fragment.
 */
function extractClassNames(html: string): Set<string> {
  const classes = new Set<string>();
  const classRe = /class\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m: RegExpExecArray | null;
  while ((m = classRe.exec(html)) !== null) {
    const val = m[1] ?? m[2] ?? '';
    val.split(/\s+/).forEach(c => c && classes.add(c));
  }
  return classes;
}

/**
 * Extract all id attributes used in an HTML fragment.
 */
function extractIds(html: string): Set<string> {
  const ids = new Set<string>();
  const idRe = /id\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m: RegExpExecArray | null;
  while ((m = idRe.exec(html)) !== null) {
    const val = m[1] ?? m[2] ?? '';
    if (val) ids.add(val);
  }
  return ids;
}

/**
 * Extract <style> blocks from a full HTML page.
 */
function extractStyleBlocks(pageHtml: string): string[] {
  const blocks: string[] = [];
  const re = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pageHtml)) !== null) {
    blocks.push(m[1]);
  }
  return blocks;
}

/**
 * Very simple CSS rule parser — splits a stylesheet into {selector, declarations} pairs.
 * Does not handle @media, @keyframes, etc. beyond basic inclusion.
 */
function parseCssRules(css: string): Array<{ selector: string; declarations: string }> {
  const rules: Array<{ selector: string; declarations: string }> = [];

  // Remove comments
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');

  // Split on '}' to get rule blocks
  const chunks = stripped.split('}');
  for (const chunk of chunks) {
    const braceIdx = chunk.indexOf('{');
    if (braceIdx === -1) continue;
    const selector = chunk.slice(0, braceIdx).trim();
    const declarations = chunk.slice(braceIdx + 1).trim();
    if (selector && declarations) {
      rules.push({ selector, declarations });
    }
  }
  return rules;
}

/**
 * Check if a CSS selector targets any of the given classes or IDs.
 */
function selectorMatchesBlock(
  selector: string,
  classes: Set<string>,
  ids: Set<string>
): boolean {
  // Normalize selector
  const sel = selector.toLowerCase();

  // Match .classname
  for (const cls of Array.from(classes)) {
    if (sel.includes(`.${cls.toLowerCase()}`)) return true;
  }

  // Match #id
  for (const id of Array.from(ids)) {
    if (sel.includes(`#${id.toLowerCase()}`)) return true;
  }

  // Match common semantic elements that are usually structural
  const semanticTags = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'hero'];
  for (const tag of semanticTags) {
    if (sel === tag || sel.startsWith(`${tag} `) || sel.startsWith(`${tag}.`) || sel.startsWith(`${tag}#`)) {
      return true;
    }
  }

  return false;
}

/**
 * Convert inline style attributes to scoped CSS rules.
 */
function extractInlineStyles(html: string, scope: string): string {
  const rules: string[] = [];
  const styleRe = /style\s*=\s*"([^"]*)"/gi;
  let m: RegExpExecArray | null;
  let counter = 0;

  while ((m = styleRe.exec(html)) !== null) {
    const declarations = sanitizeDeclarationBlock(m[1]);
    if (declarations) {
      // We can't easily scope inline styles per-element without a DOM,
      // so we just validate them — they'll remain inline in the HTML
      counter++;
    }
  }

  // Return empty since inline styles stay in the HTML
  void rules;
  void counter;
  return '';
}

/**
 * Sanitize a full CSS string by removing dangerous patterns only.
 * Does not scope selectors — the iframe boundary provides isolation.
 */
function sanitizeFullCss(css: string): string {
  // Remove comments
  let safe = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove dangerous patterns
  for (const pattern of DANGEROUS_CSS_PATTERNS) {
    safe = safe.replace(pattern, '');
    pattern.lastIndex = 0;
  }
  // Remove behavior and -moz-binding declarations
  safe = safe.replace(/\bbehavior\s*:[^;]+;?/gi, '');
  safe = safe.replace(/-moz-binding\s*:[^;]+;?/gi, '');
  return safe;
}

/**
 * Extract color tokens from a CSS block for styleTokens.
 */
export function extractStyleTokens(css: string, html: string): {
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
} {
  const tokens: { backgroundColor?: string; textColor?: string; accentColor?: string } = {};

  // Look for background-color in inline styles or CSS
  const bgMatch = (css + html).match(/background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|[a-z]+)/i);
  if (bgMatch) tokens.backgroundColor = bgMatch[1].trim();

  const colorMatch = (css + html).match(/(?:^|;|\s)color\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|[a-z]+)/i);
  if (colorMatch) tokens.textColor = colorMatch[1].trim();

  // Look for accent in button or link colors
  const accentMatch = (css + html).match(/(?:background|border)(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,8})/gi);
  if (accentMatch && accentMatch.length > 1) {
    const val = accentMatch[1].match(/#[0-9a-fA-F]{3,8}/);
    if (val) tokens.accentColor = val[0];
  }

  return tokens;
}

/**
 * Main export: extract and scope CSS for a given HTML block.
 *
 * Since the full page CSS is already inlined by the analyze route,
 * we include all of it inside the iframe — the iframe boundary provides
 * isolation. We only sanitize dangerous patterns.
 *
 * @param blockHtml  The HTML content of the block
 * @param pageHtml   The full page HTML (to extract <style> tags from)
 * @param blockId    Unique ID used for the wrapper class in the iframe
 * @returns CSS string (unsized limit: all relevant CSS)
 */
export function extractCssForBlock(
  blockHtml: string,
  pageHtml: string,
  blockId: string
): string {
  void blockHtml;

  const styleBlocks = extractStyleBlocks(pageHtml);
  const allCss = styleBlocks.join('\n\n');

  // Sanitize the combined CSS
  const sanitized = sanitizeFullCss(allCss);

  // Enforce size limit
  if (sanitized.length > MAX_CSS_BYTES) {
    return sanitized.slice(0, MAX_CSS_BYTES);
  }

  return sanitized;
}
