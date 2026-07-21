import type { ContentBrand, ContentBrandMemory } from '@/lib/supabase/types';

interface DesignDocument {
  name?: string;
  description?: string;
  mime_type?: string;
  public_url?: string;
  url?: string;
}

export interface BrandVisualProfile {
  profileBlock: string;
  colorVariations: string[];
  preferredLogoVariant: 'dark' | 'light' | 'color' | 'icon';
  richProfile: boolean;
}

function hexToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function isLightColor(hex: string): boolean {
  return hexToLuminance(hex) > 0.35;
}

interface PaletteColor {
  hex: string;
  name: string;
  isLight: boolean;
}

function buildFullPalette(brand: ContentBrand): PaletteColor[] {
  const paletteData = (brand.color_palette as Array<{ hex: string; name: string; role: string }> | null) ?? [];
  const seen = new Set<string>();
  const colors: PaletteColor[] = [];

  const add = (hex: string, name: string) => {
    if (!hex) return;
    const key = hex.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    colors.push({ hex, name, isLight: isLightColor(hex) });
  };

  if (paletteData.length) {
    paletteData.forEach(c => add(c.hex, c.name));
  } else {
    if (brand.primary_color) add(brand.primary_color, 'principal');
    if (brand.secondary_color) add(brand.secondary_color, 'secundario');
    if (brand.accent_color) add(brand.accent_color, 'acento');
  }

  // Always ensure at least 2 entries so cycle works
  if (!colors.length) add('#003087', 'principal');
  if (colors.length === 1) add('#ffffff', 'blanco');

  return colors;
}

const LAYOUTS = [
  // 0: Bold split — dark color block + white content zone
  (dominant: PaletteColor, support: PaletteColor) =>
    `LAYOUT: Split vertical (50/50). Left half: solid ${dominant.hex} background with large white illustration. Right half: white #FFFFFF with dark text and sub-copy. Sharp clean dividing line between halves.`,

  // 1: White base with color geometry
  (dominant: PaletteColor) =>
    `LAYOUT: White #FFFFFF base. Large ${dominant.hex} geometric shape (diagonal band, bold rectangle, or shield) covering 35-45% of canvas. Illustration inside the colored shape. Text on white area.`,

  // 2: Bold full bleed — dominant color background
  (dominant: PaletteColor, support: PaletteColor) =>
    `LAYOUT: Full ${dominant.hex} background. Large ${support.isLight ? '#ffffff' : support.hex} illustration (flat 2D, characters, icons) centered or slightly offset. Bold white or light-colored headline. Premium and impactful.`,

  // 3: Diagonal split
  (dominant: PaletteColor) =>
    `LAYOUT: Diagonal split. Upper-left zone: ${dominant.hex}. Lower-right zone: white #FFFFFF. Diagonal line separates the two zones. Illustration in the colored zone. Text in the white zone. Dynamic and geometric.`,

  // 4: Light neutral with color accent
  (_dominant: PaletteColor, _support: PaletteColor, accent: PaletteColor) =>
    `LAYOUT: Very light gray #F2F3F5 or off-white background. Large detailed illustration in brand colors (${accent.hex}). Bold headline in dark color. Airy magazine-editorial style. Minimal.`,

  // 5: Horizontal split (top color / bottom white)
  (dominant: PaletteColor) =>
    `LAYOUT: Horizontal split. Upper 45%: solid ${dominant.hex} with white headline and small icon/symbol. Lower 55%: white #FFFFFF with illustration and body text. Clean professional corporate look.`,

  // 6: Gradient
  (dominant: PaletteColor, support: PaletteColor) => {
    const end = support.isLight ? support.hex : '#ffffff';
    return `LAYOUT: Diagonal or horizontal gradient from ${dominant.hex} to ${end}. Illustration and main content in the denser color zone. Text in the lighter zone. Smooth modern transition.`;
  },

  // 7: Color frame / border
  (dominant: PaletteColor) =>
    `LAYOUT: White #FFFFFF center with thick ${dominant.hex} border/frame (15% of width) on left and bottom sides only (L-shaped). Illustration and text inside the white area. Bold geometric framing.`,
];

function buildColorVariations(brand: ContentBrand): { variations: string[] } {
  const palette = buildFullPalette(brand);
  const primary = palette[0]; // primary is always first
  const secondary = palette.length > 1 ? palette[1] : primary;
  const accent = palette.length > 2 ? palette[2] : secondary;

  const variations: string[] = [];

  // Proportional color distribution: primary dominates 60%, secondary 25%, accent/others 15%
  // For 8 slots: primary=5, secondary=2, accent=1
  const colorAssignment: PaletteColor[] = [
    primary,    // Slot 0
    primary,    // Slot 1
    secondary,  // Slot 2
    primary,    // Slot 3
    accent,     // Slot 4
    primary,    // Slot 5
    secondary,  // Slot 6
    primary,    // Slot 7
  ];

  for (let i = 0; i < 8; i++) {
    const dominant = colorAssignment[i];
    const support = dominant === primary ? secondary : primary;
    const accentColor = dominant === accent ? primary : accent;
    const layoutIdx = i % LAYOUTS.length;

    const layout = LAYOUTS[layoutIdx](dominant, support, accentColor);

    const variation = [
      `DOMINANT COLOR: ${dominant.hex} (${dominant.name}).`,
      layout,
      `Support colors: ${support.hex}, ${accentColor.hex}, white #FFFFFF.`,
    ].join(' ');

    variations.push(variation);
  }

  return { variations };
}

export function buildBrandVisualProfile(
  brand: ContentBrand,
  designDocs: DesignDocument[],
  approvedMemory: ContentBrandMemory[],
): BrandVisualProfile {
  const palette = (brand.color_palette as Array<{ hex: string; name: string; role: string }> | null) ?? [];
  const primary = brand.primary_color || '#003087';
  const secondary = brand.secondary_color || '';
  const accent = brand.accent_color || '';

  // ── Color palette description ──────────────────────────────────────────────
  const colorLines: string[] = [];
  if (palette.length) {
    colorLines.push(`BRAND PALETTE (primary colors for dominant areas):`);
    palette.forEach(c => colorLines.push(`  • ${c.name}: ${c.hex} (${c.role})`));
  } else {
    colorLines.push(`BRAND COLORS: primary ${primary}${secondary ? `, secondary ${secondary}` : ''}${accent ? `, accent ${accent}` : ''}.`);
  }
  colorLines.push(`COLOR USAGE: Primary color (${primary}) dominates most compositions. You may also use complementary colors, neutrals, whites, and additional tones that appear in the brand's reference images. The palette above defines the MAIN colors, but supplementary colors visible in brand examples are also valid.`);

  // ── Typography ─────────────────────────────────────────────────────────────
  const typoLines: string[] = [];
  if (brand.font_primary) typoLines.push(`Primary font: ${brand.font_primary} — use for headlines.`);
  if (brand.font_secondary) typoLines.push(`Secondary font: ${brand.font_secondary} — use for body text.`);
  if (!brand.font_primary) typoLines.push(`Typography: bold geometric sans-serif for headlines, regular sans-serif for body.`);

  // ── Visual style ───────────────────────────────────────────────────────────
  const styleLines: string[] = [];
  styleLines.push(`Visual style: ${brand.visual_style || 'modern corporate, professional'}.`);
  styleLines.push(`Brand tone: ${brand.tone || 'trustworthy, professional'}.`);
  if (brand.adjectives?.length) styleLines.push(`Brand personality: ${brand.adjectives.join(', ')}.`);

  // ── Design documents ───────────────────────────────────────────────────────
  const docLines: string[] = [];
  const imageDocCount = designDocs.filter(d => d.mime_type?.startsWith('image/')).length;
  if (designDocs.length) {
    docLines.push(`VISUAL IDENTITY REFERENCES (${designDocs.length} files${imageDocCount ? `, ${imageDocCount} images` : ''}):`);
    designDocs.slice(0, 5).forEach(d => {
      const detail = d.description ? `${d.name ?? 'Doc'}: ${d.description}` : (d.name ?? 'Reference');
      docLines.push(`  • ${detail}`);
    });
    if (imageDocCount) {
      docLines.push(`From reference images, extract and replicate EXACTLY: illustration style, character design (same proportions/colors/clothing), icon style, line weight, typographic hierarchy, compositional patterns, and full color usage (including secondary/supplementary colors visible in examples).`);
      docLines.push(`CRITICAL: The reference images are the ultimate source of truth for the brand's visual language. Replicate EVERYTHING — style, characters, colors, compositions — exactly as shown.`);
    }
  }

  // ── Brand memory ───────────────────────────────────────────────────────────
  const memoryLines: string[] = [];
  const approvedDesigns = approvedMemory.filter(m => m.type === 'approved_design').slice(0, 4);
  if (approvedDesigns.length) {
    memoryLines.push(`APPROVED VISUAL PATTERNS (replicate these):`);
    approvedDesigns.forEach(m => memoryLines.push(`  ✓ ${m.title}: ${m.content.substring(0, 120)}`));
  }
  const rejectedDesigns = approvedMemory.filter(m => m.type === 'rejected_design').slice(0, 3);
  if (rejectedDesigns.length) {
    memoryLines.push(`REJECTED PATTERNS (never use):`);
    rejectedDesigns.forEach(m => memoryLines.push(`  ✗ ${m.title}: ${m.content.substring(0, 80)}`));
  }

  let preferredLogoVariant: 'dark' | 'light' | 'color' | 'icon' = 'color';
  if (brand.logo_dark_url) preferredLogoVariant = 'dark';
  else if (brand.logo_icon_url) preferredLogoVariant = 'icon';
  else if (brand.logo_url) preferredLogoVariant = 'color';

  const richProfile = !!(designDocs.length || approvedDesigns.length || palette.length);

  const allLines = [
    `=== BRAND VISUAL PROFILE: ${brand.name.toUpperCase()} ===`,
    ...colorLines,
    '',
    ...typoLines,
    '',
    ...styleLines,
    ...(docLines.length ? ['', ...docLines] : []),
    ...(memoryLines.length ? ['', ...memoryLines] : []),
  ].filter(l => l !== undefined);

  const profileBlock = allLines.join('\n');
  const { variations: colorVariations } = buildColorVariations(brand);

  return { profileBlock, colorVariations, preferredLogoVariant, richProfile };
}
