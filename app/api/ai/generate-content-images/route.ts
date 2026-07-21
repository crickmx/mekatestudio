import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import sharp from 'sharp';
import { generateImageWithReferences } from '@/lib/ai/openai-client';
import { buildBrandVisualProfile, type BrandVisualProfile } from '@/lib/ai/brand-visual-profile';
import {
  analyzeBrandVisualDNA,
  generateCampaignVisualSystem,
  type BrandVisualDNA,
  type SlideVisualSpec,
  type CampaignVisualSystem,
} from '@/lib/ai/brand-dna';
import { createClient } from '@supabase/supabase-js';
import type { ContentBrand, ContentBrandMemory } from '@/lib/supabase/types';
import { loadBrandAssets } from '@/lib/composition/asset-service';
import { planLayout, buildBackgroundPrompt } from '@/lib/composition/ai-layout-planner';
import { compose } from '@/lib/composition/engine';
import type { BrandAssetLibrary, BrandAsset } from '@/lib/composition/types';

const IMAGE_MODEL = (process.env.OPENAI_IMAGE_MODEL ?? 'gpt-image-1') as string;

function getDalleClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY no configurada');
  return new OpenAI({ apiKey, timeout: 55_000 });
}

export const maxDuration = 300;

export interface ContentImageRequest {
  formats: Array<{ network: string; format: string; dimensions: string; isCarousel?: boolean }>;
  imagePrompts: Array<{ network: string; format: string; prompt: string; dimensions: string }>;
  slides?: Array<{ index: number; copy: string; imagePrompt: string; hook?: string }>;
  primaryBrand: ContentBrand;
  contentId?: string;
  userId: string;
}

export interface GeneratedContentAsset {
  network: string;
  format: string;
  dimensions: string;
  fileUrl: string;
  storagePath: string;
  isCarousel: boolean;
  slideIndex?: number;
  slideCopy?: string;
  status: 'ready' | 'error';
  error?: string;
  promptUsed?: string;
  logoUrl?: string;
  logoVariants?: { dark?: string; color?: string; icon?: string };
  primaryColor?: string;
  logoEmbeddedByAI?: boolean;
}

function getOpenAISize(dimensions: string): '1024x1024' | '1536x1024' | '1024x1536' {
  const [w, h] = dimensions.split('x').map(Number);
  if (!w || !h) return '1024x1024';
  const ratio = w / h;
  if (ratio > 1.1) return '1536x1024';
  if (ratio < 0.9) return '1024x1536';
  return '1024x1024';
}

function buildEnrichedPrompt(
  basePrompt: string,
  brand: ContentBrand,
  network: string,
  format: string,
  dimensions: string,
  designDocStyleHint: string,
  brandProfile: BrandVisualProfile,
  slideContext?: { index: number; copy: string; totalSlides: number },
  carouselBrief?: string,
  slideSpec?: SlideVisualSpec | null,
  dna?: BrandVisualDNA | null,
  campaignSystem?: CampaignVisualSystem | null,
): string {
  const [w, h] = dimensions.split('x').map(Number);
  const ratio = w && h ? w / h : 1;
  const orientation = ratio > 1.1 ? 'landscape' : ratio < 0.9 ? 'portrait' : 'square';

  // ── Design directive: campaign system spec > static color rotation ───────────
  let designDirective: string;
  if (slideSpec) {
    const mascotInSlide = dna?.brandMascot && dna.brandMascot !== 'none'
      ? `\nMASTCOT REQUIRED: The brand mascot MUST be the main illustrated character in this slide. Description: ${dna.brandMascot.substring(0, 200)}`
      : '';
    designDirective = [
      `=== SLIDE DESIGN SPECIFICATION (follow exactly) ===`,
      `Dominant color: ${slideSpec.dominantColor}`,
      `Secondary color: ${slideSpec.secondaryColor}`,
      `Layout: ${slideSpec.layout}`,
      `Illustration subject: ${slideSpec.illustrationFocus}`,
      `Text placement: ${slideSpec.textPlacement}`,
      `Background: ${slideSpec.backgroundTreatment}`,
      `Visual mood: ${slideSpec.mood}`,
      mascotInSlide,
    ].filter(Boolean).join('\n');
  } else {
    const variantIndex = slideContext ? slideContext.index % brandProfile.colorVariations.length : 0;
    designDirective = `=== COLOR SCHEME AND LAYOUT ===\n${brandProfile.colorVariations[variantIndex]}`;
  }

  // ── Style reference: DNA (vision-analyzed) > text description ────────────────
  let styleDirective: string;
  if (dna) {
    const mascotBlock = dna.brandMascot && dna.brandMascot !== 'none'
      ? `\n=== BRAND MASCOT (reproduce EXACTLY — no changes allowed) ===\n${dna.brandMascot}\nThe mascot above must appear IDENTICAL to the reference images. Do not change ANY detail — not the colors, not the clothing, not the proportions, not the art style.`
      : '';
    styleDirective = [
      `=== BRAND VISUAL DNA (extracted from actual brand assets — follow exactly) ===`,
      `Illustration style: ${dna.illustrationStyle}`,
      mascotBlock,
      `Color application (use FULL color range from examples, not just named palette): ${dna.colorUsage}`,
      `Composition patterns: ${dna.compositionPatterns.slice(0, 3).join(' | ')}`,
      `Recurring graphic elements: ${dna.recurringElements.slice(0, 5).join(', ')}`,
      `Typography: ${dna.typographyStyle}`,
      `Background structure: ${dna.backgroundStyle}`,
      dna.overallAesthetic ? `Aesthetic: ${dna.overallAesthetic}` : '',
    ].filter(Boolean).join('\n');
  } else if (designDocStyleHint) {
    styleDirective = `Brand style reference: ${designDocStyleHint.substring(0, 200)}. Reproduce the illustration style, characters, and graphic elements IDENTICALLY to the references — same art style, character design, proportions, and full color range. Use all colors from examples, not just the named palette.`;
  } else {
    styleDirective = `Visual style: ${brand.visual_style || 'modern flat 2D illustration, clean iconography, bold sans-serif typography'}.`;
  }

  // ── Campaign consistency ──────────────────────────────────────────────────────
  const mascotEnforcement = dna?.brandMascot && dna.brandMascot !== 'none'
    ? `\nMANDATORY MASCOT IN THIS SLIDE: ${dna.brandMascot}\nThe mascot above MUST appear in this image with ZERO changes to its appearance. Only vary the pose/action.`
    : '';
  const campaignNote = campaignSystem && slideContext
    ? [
        `=== CAMPAIGN VISUAL SYSTEM ===`,
        `Campaign aesthetic: ${campaignSystem.campaignAesthetic}`,
        `Elements present in every slide: ${campaignSystem.consistentElements.join(', ')}`,
        `This is slide ${slideContext.index + 1} of ${slideContext.totalSlides} — same illustration style and brand elements throughout.`,
        mascotEnforcement,
      ].filter(Boolean).join('\n')
    : carouselBrief
    ? `Carousel: ${carouselBrief.substring(0, 200)}. Slide ${(slideContext?.index ?? 0) + 1} of ${slideContext?.totalSlides ?? 1}.${mascotEnforcement}`
    : mascotEnforcement;

  const slideNote = slideContext
    ? `Slide text to display: "${slideContext.copy}".`
    : '';

  const parts = [
    `DESIGN BRIEF: ${basePrompt}`,
    `Platform: ${network} ${format}, ${orientation} format, ${dimensions}px. Brand: ${brand.name}.`,
    brandProfile.profileBlock,
    designDirective,
    styleDirective,
    campaignNote,
    slideNote,
    [
      `CRITICAL RULES:`,
      `- Content fills the ENTIRE image — use ALL available space for the design`,
      `- ABSOLUTE PROHIBITION: NEVER draw any logo, logotype, wordmark, brand name text, isotipo, or brand symbol ANYWHERE in the image. This includes text that spells the brand name "${brand.name}" — do NOT write it. Even if reference images show a logo, DO NOT reproduce it. The real logo is added separately in post-production.`,
      `- All in-image text MUST be in correct Mexican Spanish with proper spelling, accents (a, e, i, o, u), and grammar. Double-check every word — NO misspellings, NO fake accents, NO hyphenated words at line breaks. If unsure of spelling, use simpler phrasing.`,
      `- No watermarks, no decorative brand borders`,
      `- BRAND CHARACTER/MASCOT FIDELITY: If reference images show a brand character or mascot, reproduce it as a PIXEL-PERFECT COPY — identical species, identical body proportions, identical clothing (same colors, same style), identical facial features, identical line weight and art technique. The character must look like it was cut from the reference image. NEVER redesign, restyle, or reinterpret it in any way.`,
      `- FULL COLOR RANGE: Use all colors visible in the brand's reference examples — not only the named palette colors. If references show greens, grays, or other supplementary colors, use them freely as the brand does.`,
    ].join('\n'),
  ].filter(Boolean).join('\n\n');

  return parts.length > 5000 ? parts.substring(0, 5000) : parts;
}

// Analyze a region's average brightness and variance (busyness)
async function analyzeRegion(
  imageBuffer: Buffer,
  left: number,
  top: number,
  width: number,
  height: number,
): Promise<{ brightness: number; variance: number }> {
  const region = await sharp(imageBuffer)
    .extract({ left, top, width, height })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = region;
  const pixelCount = info.width * info.height;
  if (pixelCount === 0) return { brightness: 0.5, variance: 0 };

  let sum = 0;
  const values: number[] = [];
  for (let i = 0; i < data.length; i += info.channels) {
    const lum = (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722) / 255;
    sum += lum;
    values.push(lum);
  }
  const brightness = sum / pixelCount;
  let varianceSum = 0;
  for (const v of values) varianceSum += (v - brightness) ** 2;
  const variance = varianceSum / pixelCount;

  return { brightness, variance };
}

// Place logo in the optimal position on the image — no band, no pill
async function compositeLogoOnImage(
  imageBuffer: Buffer,
  logoVariantLight: Buffer,
  logoVariantDark: Buffer | null,
): Promise<Buffer> {
  const imgMeta = await sharp(imageBuffer).metadata();
  const canvasW = imgMeta.width ?? 1080;
  const canvasH = imgMeta.height ?? 1080;

  // Logo size: 28% of shortest side width — large enough to be clearly visible
  const shortSide = Math.min(canvasW, canvasH);
  const maxLogoW = Math.round(shortSide * 0.28);
  const maxLogoH = Math.round(shortSide * 0.18);

  // Candidate positions: 4 corners + bottom-center
  const margin = Math.round(shortSide * 0.05);
  const candidates = [
    { name: 'bottom-right', x: canvasW - maxLogoW - margin, y: canvasH - maxLogoH - margin },
    { name: 'bottom-left', x: margin, y: canvasH - maxLogoH - margin },
    { name: 'top-left', x: margin, y: margin },
    { name: 'top-right', x: canvasW - maxLogoW - margin, y: margin },
    { name: 'bottom-center', x: Math.round((canvasW - maxLogoW) / 2), y: canvasH - maxLogoH - margin },
  ];

  // Find the calmest (lowest variance) region and its brightness
  let bestCandidate = candidates[0];
  let bestScore = -Infinity;
  let bestBrightness = 0.5;

  for (const c of candidates) {
    const regionX = Math.max(0, Math.min(c.x, canvasW - maxLogoW));
    const regionY = Math.max(0, Math.min(c.y, canvasH - maxLogoH));
    const regionW = Math.min(maxLogoW, canvasW - regionX);
    const regionH = Math.min(maxLogoH, canvasH - regionY);

    if (regionW < 10 || regionH < 10) continue;

    const { brightness, variance } = await analyzeRegion(imageBuffer, regionX, regionY, regionW, regionH);
    // Prefer calm regions (low variance) — contrast handled by logo variant choice
    const calmScore = 1 - Math.min(variance * 10, 1);
    // Slight preference for bottom positions (natural logo placement)
    const positionBonus = c.name.startsWith('bottom') ? 0.1 : 0;
    const score = calmScore + positionBonus;

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = c;
      bestBrightness = brightness;
    }
  }

  // Choose logo variant based on actual background brightness at chosen position
  // Dark background → use light logo; Light background → use dark logo
  const chosenLogo = bestBrightness < 0.45
    ? logoVariantLight
    : (logoVariantDark ?? logoVariantLight);

  const logoResized = await sharp(chosenLogo)
    .resize({ width: maxLogoW, height: maxLogoH, fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();

  const logoMeta = await sharp(logoResized).metadata();
  const logoW = logoMeta.width ?? maxLogoW;
  const logoH = logoMeta.height ?? Math.round(maxLogoW * 0.4);

  // Recalculate position with actual logo size
  let finalX = bestCandidate.x;
  let finalY = bestCandidate.y;
  if (bestCandidate.name.includes('right')) finalX = canvasW - logoW - margin;
  if (bestCandidate.name === 'bottom-center') finalX = Math.round((canvasW - logoW) / 2);
  if (bestCandidate.name.includes('bottom')) finalY = canvasH - logoH - margin;

  finalX = Math.max(margin, Math.min(finalX, canvasW - logoW - margin));
  finalY = Math.max(margin, Math.min(finalY, canvasH - logoH - margin));

  return sharp(imageBuffer)
    .composite([{ input: logoResized, left: finalX, top: finalY, blend: 'over' }])
    .png()
    .toBuffer();
}

async function imageUrlToBuffer(url: string): Promise<Buffer> {
  if (url.startsWith('data:')) {
    const base64 = url.split(',')[1];
    if (!base64) throw new Error('Invalid base64');
    return Buffer.from(base64, 'base64');
  }
  const resp = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!resp.ok) throw new Error(`Failed to fetch image: ${resp.status}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function uploadBufferToStorage(buffer: Buffer, storagePath: string): Promise<string> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) throw new Error('Storage not configured');

  const client = createClient(supabaseUrl, serviceKey);
  const { error } = await client.storage
    .from('content-assets')
    .upload(storagePath, buffer, { contentType: 'image/png', upsert: true });
  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data } = client.storage.from('content-assets').getPublicUrl(storagePath);
  return data.publicUrl;
}

async function saveAsset(params: {
  contentId: string | undefined;
  userId: string;
  platform: string;
  format: string;
  dimensions: string;
  fileUrl: string;
  storagePath: string;
  imagePrompt: string;
  isCarousel: boolean;
  slideIndex?: number;
  status: string;
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return;

  const client = createClient(supabaseUrl, serviceKey);
  await client.from('content_assets').insert({
    content_id: params.contentId ?? null,
    user_id: params.userId,
    platform: params.platform,
    format: params.format,
    dimensions: params.dimensions,
    file_url: params.fileUrl,
    storage_path: params.storagePath,
    prompt_used: params.imagePrompt,
    image_prompt: params.imagePrompt,
    is_carousel: params.isCarousel,
    status: params.status,
  });
}

async function loadBrandData(brandId: string): Promise<{ hints: string; memory: ContentBrandMemory[]; cachedDna: BrandVisualDNA | null }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return { hints: '', memory: [], cachedDna: null };
  try {
    const client = createClient(supabaseUrl, serviceKey);
    const result = await Promise.race([
      (async () => {
        const [{ data: memory }, { data: docs }] = await Promise.all([
          client.from('content_brand_memory').select('id, brand_id, user_id, type, title, content, metadata, created_at')
            .eq('brand_id', brandId)
            .in('type', ['approved_design', 'rejected_design', 'approved_copy', 'rejected_copy', 'visual_dna'])
            .order('created_at', { ascending: false })
            .limit(12),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (client as any).from('brand_design_documents').select('name, description, public_url, mime_type')
            .eq('brand_id', brandId).order('created_at', { ascending: false }).limit(6),
        ]);
        const hints: string[] = [];
        const typedMemory: ContentBrandMemory[] = (memory ?? []) as ContentBrandMemory[];
        const approved = typedMemory.filter(m => m.type === 'approved_design');
        if (approved.length) hints.push(approved.map(m => m.content.substring(0, 150)).join('; '));
        if (docs?.length) {
          const docDescs = docs.map((d: { name: string; description: string; mime_type: string }) =>
            `${d.name}${d.description ? ': ' + d.description : ''} (${d.mime_type?.startsWith('image/') ? 'imagen' : 'documento'})`
          ).join('; ');
          hints.push(`Reference documents: ${docDescs}`);
        }
        // Extract cached DNA if present
        const dnaEntry = typedMemory.find(m => m.type === 'visual_dna');
        let cachedDna: BrandVisualDNA | null = null;
        if (dnaEntry?.content) {
          try { cachedDna = JSON.parse(dnaEntry.content) as BrandVisualDNA; } catch { /* ignore */ }
        }
        return { hints: hints.join(' | '), memory: typedMemory, cachedDna };
      })(),
      new Promise<{ hints: string; memory: ContentBrandMemory[]; cachedDna: BrandVisualDNA | null }>((resolve) =>
        setTimeout(() => resolve({ hints: '', memory: [], cachedDna: null }), 3000)
      ),
    ]);
    return result;
  } catch {
    return { hints: '', memory: [], cachedDna: null };
  }
}

async function saveDnaToMemory(brandId: string, userId: string, dna: BrandVisualDNA): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return;
  try {
    const client = createClient(supabaseUrl, serviceKey);
    await client.from('content_brand_memory').insert({
      brand_id: brandId,
      user_id: userId,
      type: 'visual_dna',
      title: 'Brand Visual DNA',
      content: JSON.stringify(dna),
      metadata: { analyzed_at: new Date().toISOString() },
    });
  } catch { /* non-critical */ }
}

async function generateRaw(
  prompt: string,
  size: '1024x1024' | '1536x1024' | '1024x1536',
): Promise<string> {
  const client = getDalleClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: Record<string, unknown> = { model: IMAGE_MODEL, prompt, n: 1, size, quality: 'medium' };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (client.images.generate as any)(params);
  const image = response.data?.[0] as { url?: string; b64_json?: string } | undefined;
  const url = image?.url ?? (image?.b64_json ? `data:image/png;base64,${image.b64_json}` : null);
  if (!url) throw new Error(`No image URL returned from ${IMAGE_MODEL}`);
  return url;
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OPENAI_API_KEY no configurada.' }, { status: 500 });
    }

    const body = await req.json() as ContentImageRequest;

    if (!body.userId) {
      return NextResponse.json({ error: 'userId requerido.' }, { status: 400 });
    }
    if (!body.formats?.length || !body.imagePrompts?.length) {
      return NextResponse.json({ error: 'formats e imagePrompts requeridos.' }, { status: 400 });
    }

    const { hints: approvedStyleHints, memory: brandMemory, cachedDna } = await loadBrandData(body.primaryBrand.id);
    const hasStorage = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

    type BrandDoc = { description?: string; name?: string; mime_type?: string; public_url?: string };
    const brandDocs = (body.primaryBrand as ContentBrand & { design_documents?: BrandDoc[] }).design_documents ?? [];

    const brandProfile = buildBrandVisualProfile(body.primaryBrand, brandDocs, brandMemory);

    // Reference images for vision-capable generation
    // Prioritize content examples (social posts, designs) over logos — logos don't show the character/style
    const allImageDocs = brandDocs.filter(d => d.mime_type?.startsWith('image/') && d.public_url);
    const isLogoDoc = (d: BrandDoc) => {
      const n = (d.name ?? '').toLowerCase();
      return n.includes('logo') || n.includes('isotipo') || n.includes('wordmark') || n.includes('marca_');
    };
    const contentExamples = allImageDocs.filter(d => !isLogoDoc(d));
    const logoExamples = allImageDocs.filter(d => isLogoDoc(d));
    // Send content examples first (max 4 total) — these show the character and design language
    const designDocImageUrls = [
      ...contentExamples.map(d => d.public_url!),
      ...logoExamples.map(d => d.public_url!),
    ].filter(Boolean).slice(0, 4);

    const designDocStyleHint = [
      ...brandDocs.filter(d => d.description || d.name).slice(0, 3).map(d => d.description ?? d.name ?? ''),
      approvedStyleHints,
    ].filter(Boolean).join('; ');

    // ── Phase 1: Brand Visual DNA ─────────────────────────────────────────────
    // Use cached DNA if available; otherwise analyze brand images with GPT-4o vision
    // Wrapped in tight timeout — must not block image generation if slow
    // Invalidate cache if it's missing the brandMascot field (schema updated)
    let brandDna: BrandVisualDNA | null = cachedDna?.brandMascot ? cachedDna : null;
    if (!brandDna && designDocImageUrls.length > 0) {
      try {
        const dnaResult = await Promise.race([
          (async () => {
            const imageBuffers = (await Promise.all(
              designDocImageUrls.map(async (url) => {
                try {
                  const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
                  return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
                } catch { return null; }
              }),
            )).filter((b): b is Buffer => b !== null);
            return imageBuffers.length > 0
              ? analyzeBrandVisualDNA(body.primaryBrand.name, imageBuffers)
              : null;
          })(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 12000)),
        ]);
        brandDna = dnaResult;
        if (brandDna) {
          saveDnaToMemory(body.primaryBrand.id, body.userId, brandDna).catch(() => {});
        }
      } catch {
        brandDna = null;
      }
    }

    // ── Phase 2: Campaign Visual System ──────────────────────────────────────
    // For carousels: design the full visual system upfront so all slides are coherent
    // Also wrapped in tight timeout
    const slides = body.slides ?? [];
    let campaignSystem: CampaignVisualSystem | null = null;

    if (slides.length > 1 && brandDna) {
      try {
        const paletteData = (body.primaryBrand.color_palette as Array<{ hex: string; name: string; role: string }> | null) ?? [];
        const palette = paletteData.length
          ? paletteData.map(c => ({ hex: c.hex, name: c.name }))
          : [
              { hex: body.primaryBrand.primary_color || '#003087', name: 'principal' },
              ...(body.primaryBrand.secondary_color ? [{ hex: body.primaryBrand.secondary_color, name: 'secundario' }] : []),
              ...(body.primaryBrand.accent_color ? [{ hex: body.primaryBrand.accent_color, name: 'acento' }] : []),
            ];

        campaignSystem = await Promise.race([
          generateCampaignVisualSystem(
            body.primaryBrand.name,
            palette,
            brandDna,
            slides.map(s => ({ index: s.index, copy: s.copy })),
          ),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 10000)),
        ]);
      } catch {
        campaignSystem = null;
      }
    }

    // Legacy carousel brief (fallback when no campaign system)
    let carouselBrief = '';
    if (slides.length > 1 && !campaignSystem) {
      const slideTexts = slides.map((s, i) => `Slide ${i + 1}: "${s.copy}"`).join(', ');
      carouselBrief = `${body.primaryBrand.name} carousel. Slides: ${slideTexts}. Visual system: consistent illustration style, brand color palette with varied backgrounds per slide.`;
    }

    // ── Phase 3: Brand Asset Library (composition-based pipeline) ────────────
    let brandAssets: BrandAssetLibrary | null = null;
    try {
      brandAssets = await Promise.race([
        loadBrandAssets(body.primaryBrand.id),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
      ]);
      if (brandAssets && brandAssets.assets.length === 0) brandAssets = null;
    } catch {
      brandAssets = null;
    }

    // Auto-classify design documents into asset library if not done yet
    if (!brandAssets && designDocImageUrls.length > 0 && hasStorage) {
      try {
        const { classifyAsset, registerAsset } = await import('@/lib/composition/asset-service');
        const classifyResults = await Promise.race([
          Promise.all(
            designDocImageUrls.slice(0, 4).map(async (url) => {
              try {
                const classification = await classifyAsset(url, body.primaryBrand.name);
                let widthPx: number | undefined;
                let heightPx: number | undefined;
                let hasTransparency = true;
                try {
                  const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
                  if (r.ok) {
                    const buf = Buffer.from(await r.arrayBuffer());
                    const meta = await sharp(buf).metadata();
                    widthPx = meta.width;
                    heightPx = meta.height;
                    hasTransparency = meta.hasAlpha ?? true;
                  }
                } catch { /* optional */ }
                return registerAsset({
                  brandId: body.primaryBrand.id,
                  userId: body.userId,
                  assetType: classification.type,
                  name: classification.name,
                  description: classification.description,
                  storagePath: `brand-assets/${body.primaryBrand.id}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.png`,
                  publicUrl: url,
                  widthPx,
                  heightPx,
                  hasTransparency,
                  isPrimary: true,
                  suggestedPositions: classification.type === 'mascot' ? ['center', 'bottom-center'] : ['center'],
                });
              } catch { return null; }
            }),
          ),
          new Promise<null[]>((resolve) => setTimeout(() => resolve([]), 20_000)),
        ]);

        if (classifyResults.some(r => r !== null)) {
          brandAssets = await loadBrandAssets(body.primaryBrand.id);
          if (brandAssets.assets.length === 0) brandAssets = null;
        }
      } catch {
        // Non-blocking: if classification fails, proceed with fallback pipeline
      }
    }

    // Resolve logos — fetch both light (for dark bands) and dark (for light bands) variants
    const lightLogoUrl = (body.primaryBrand.logo_dark_url || body.primaryBrand.logo_icon_url || body.primaryBrand.logo_url) ?? undefined;
    const darkLogoUrl = (body.primaryBrand.logo_url || body.primaryBrand.logo_icon_url || body.primaryBrand.logo_dark_url) ?? undefined;

    // Pre-fetch logo buffers — both variants when available
    let logoLightBuffer: Buffer | null = null;
    let logoDarkBuffer: Buffer | null = null;

    const logoFetchPromises: Promise<void>[] = [];
    if (lightLogoUrl) {
      logoFetchPromises.push(
        imageUrlToBuffer(lightLogoUrl).then(b => { logoLightBuffer = b; }).catch(() => {}),
      );
    }
    if (darkLogoUrl && darkLogoUrl !== lightLogoUrl) {
      logoFetchPromises.push(
        imageUrlToBuffer(darkLogoUrl).then(b => { logoDarkBuffer = b; }).catch(() => {}),
      );
    }
    await Promise.all(logoFetchPromises);
    // Fallback: if only one variant loaded, use it for both
    if (!logoLightBuffer && logoDarkBuffer) logoLightBuffer = logoDarkBuffer;
    if (!logoDarkBuffer && logoLightBuffer) logoDarkBuffer = logoLightBuffer;

    type ImageTask = {
      prompt: string;
      network: string;
      format: string;
      dimensions: string;
      isCarousel: boolean;
      slideIndex?: number;
      slideCopy?: string;
    };

    const tasks: ImageTask[] = [];

    for (const ip of body.imagePrompts) {
      const fmt = body.formats.find(f => f.network === ip.network && f.format === ip.format);
      tasks.push({
        prompt: ip.prompt,
        network: ip.network,
        format: ip.format,
        dimensions: ip.dimensions,
        isCarousel: fmt?.isCarousel ?? false,
      });
    }

    const carouselFormat = body.formats.find(f => f.isCarousel);
    if (carouselFormat && slides.length > 0) {
      for (const slide of slides) {
        if (!slide.imagePrompt) continue;
        tasks.push({
          prompt: slide.imagePrompt,
          network: carouselFormat.network,
          format: carouselFormat.format,
          dimensions: carouselFormat.dimensions,
          isCarousel: true,
          slideIndex: slide.index,
          slideCopy: slide.copy,
        });
      }
    }

    const results: GeneratedContentAsset[] = [];

    const runTask = async (task: ImageTask) => {
      // Get campaign visual spec for this slide (if campaign system was generated)
      const slideSpec = campaignSystem && task.slideIndex !== undefined
        ? (campaignSystem.slides.find(s => s.slideIndex === task.slideIndex) ?? campaignSystem.slides[task.slideIndex % campaignSystem.slides.length] ?? null)
        : null;

      const enrichedPrompt = buildEnrichedPrompt(
        task.prompt,
        body.primaryBrand,
        task.network,
        task.format,
        task.dimensions,
        designDocStyleHint,
        brandProfile,
        task.slideIndex !== undefined
          ? { index: task.slideIndex, copy: task.slideCopy ?? '', totalSlides: slides.length }
          : undefined,
        carouselBrief || undefined,
        slideSpec,
        brandDna,
        campaignSystem,
      );
      const size = getOpenAISize(task.dimensions);
      const suffix = task.slideIndex !== undefined ? `-slide${task.slideIndex}` : '';
      const storagePath = `${body.userId}/${Date.now()}-${task.network}-${task.format}${suffix}.png`;

      try {
        // ── COMPOSITION PIPELINE: Use real brand assets when available ──────────
        let finalBuffer: Buffer | null = null;
        let usedComposition = false;

        if (brandAssets && brandAssets.mascots.length > 0) {
          try {
            const [w, h] = task.dimensions.split('x').map(Number);
            const brandColors = [
              body.primaryBrand.primary_color,
              body.primaryBrand.secondary_color,
              body.primaryBrand.accent_color,
            ].filter(Boolean) as string[];

            // 1. AI plans layout (where to place assets)
            const layout = await planLayout(
              body.primaryBrand.name,
              brandAssets,
              {
                width: w,
                height: h,
                contentBrief: task.prompt,
                slideText: task.slideCopy,
                mood: slideSpec?.mood,
                brandColors,
                platform: task.network,
                format: task.format,
              },
            );

            // 2. Generate ONLY the background (no characters, no logos)
            const bgPrompt = buildBackgroundPrompt(layout, brandColors, slideSpec?.mood);
            const bgImageUrl = await generateRaw(bgPrompt, size);

            // 3. Composite real assets on background
            const assetMap = new Map<string, BrandAsset>(
              brandAssets.assets.map(a => [a.id, a]),
            );
            const compositionResult = await compose(layout, assetMap, bgImageUrl);

            // 4. Add logo on top
            const compBuffer = Buffer.from(compositionResult.imageDataUri.split(',')[1], 'base64');
            if (logoLightBuffer) {
              try {
                finalBuffer = await compositeLogoOnImage(compBuffer, logoLightBuffer, logoDarkBuffer);
              } catch {
                finalBuffer = compBuffer;
              }
            } else {
              finalBuffer = compBuffer;
            }
            usedComposition = true;
          } catch (err) {
            console.error('[composition] Failed, falling back to AI generation:', err);
            finalBuffer = null;
            usedComposition = false;
          }
        }

        // ── FALLBACK: Legacy AI image generation ────────────────────────────────
        if (!finalBuffer) {
        // 1. Generate base image (without logo)
        let rawImageUrl: string;
        let usedReferences = false;
        if (designDocImageUrls.length > 0) {
          const refBuffers = (await Promise.all(
            designDocImageUrls.map(async (url) => {
              try {
                const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
                if (!r.ok) return null;
                return Buffer.from(await r.arrayBuffer());
              } catch { return null; }
            }),
          )).filter((b): b is Buffer => b !== null);

          if (refBuffers.length > 0) {
            try {
              // Build a COMPACT prompt for reference mode.
              // The reference images already show style/colors/character visually.
              // Text should be SHORT and CHARACTER-FIRST to avoid diluting the instruction.
              const mascotDesc = brandDna?.brandMascot && brandDna.brandMascot !== 'none'
                ? brandDna.brandMascot.substring(0, 300)
                : '';
              const slideText = task.slideCopy || task.prompt;
              const slideInfo = task.slideIndex !== undefined
                ? `Slide ${(task.slideIndex ?? 0) + 1} of a carousel. Text: "${slideText}".`
                : `Content: ${slideText}`;
              const colorHint = slideSpec
                ? `Colors: ${slideSpec.dominantColor} dominant, ${slideSpec.secondaryColor} accent.`
                : '';

              const compactPrompt = [
                `LOOK AT THE REFERENCE IMAGES. Your output must match them EXACTLY in style.`,
                ``,
                mascotDesc
                  ? `#1 PRIORITY — BRAND MASCOT (copy IDENTICALLY from references):\n${mascotDesc}\nThe mascot MUST appear in this image looking EXACTLY like in the references. Same body color, same clothes, same proportions, same face. ONLY change the pose to fit the content.`
                  : `Copy the illustration style, characters, and visual elements from the references EXACTLY.`,
                ``,
                `WHAT TO CREATE: ${slideInfo}`,
                colorHint,
                `Platform: ${task.network} ${task.format}, ${task.dimensions}px.`,
                ``,
                `RULES:`,
                `- NO logos, NO brand name text ("${body.primaryBrand.name}"), NO wordmarks anywhere.`,
                `- Text in image: correct Mexican Spanish, no misspellings.`,
                `- Fill the entire canvas.`,
                `- Use same illustration style as references (same line weight, same rendering technique, same flat/vector style).`,
              ].join('\n');

              const result = await generateImageWithReferences(compactPrompt, refBuffers, { size, quality: 'medium' });
              rawImageUrl = result.url;
              usedReferences = true;
            } catch {
              rawImageUrl = await generateRaw(enrichedPrompt, size);
            }
          } else {
            rawImageUrl = await generateRaw(enrichedPrompt, size);
          }
        } else {
          rawImageUrl = await generateRaw(enrichedPrompt, size);
        }

        // 2. Server-side logo compositing — skip when references were used
        const rawBuffer = await imageUrlToBuffer(rawImageUrl);

        if (logoLightBuffer && !usedReferences) {
          try {
            finalBuffer = await compositeLogoOnImage(rawBuffer, logoLightBuffer, logoDarkBuffer);
          } catch {
            try {
              const meta = await sharp(rawBuffer).metadata();
              const canvasW = meta.width ?? 1080;
              const canvasH = meta.height ?? 1080;
              const shortSide = Math.min(canvasW, canvasH);
              const logoW = Math.max(150, Math.round(shortSide * 0.28));
              const logoResized = await sharp(logoLightBuffer).resize({ width: logoW, withoutEnlargement: false }).png().toBuffer();
              const lMeta = await sharp(logoResized).metadata();
              const logoH = lMeta.height ?? Math.round(logoW * 0.4);
              const margin = Math.round(shortSide * 0.05);
              finalBuffer = await sharp(rawBuffer)
                .composite([{ input: logoResized, left: canvasW - logoW - margin, top: canvasH - logoH - margin, blend: 'over' }])
                .png().toBuffer();
            } catch {
              finalBuffer = rawBuffer;
            }
          }
        } else {
          finalBuffer = rawBuffer;
        }
        } // end if (!finalBuffer) — legacy path

        // 3. Convert final buffer to data URI for immediate display
        const finalDataUrl = `data:image/png;base64,${finalBuffer!.toString('base64')}`;

        // 4. Upload finished image to storage
        let fileUrl = finalDataUrl;
        let finalStoragePath = '';

        if (hasStorage) {
          uploadBufferToStorage(finalBuffer!, storagePath)
            .then((publicUrl) => {
              finalStoragePath = storagePath;
              fileUrl = publicUrl;
              saveAsset({
                contentId: body.contentId,
                userId: body.userId,
                platform: task.network,
                format: task.format,
                dimensions: task.dimensions,
                fileUrl: publicUrl,
                storagePath,
                imagePrompt: enrichedPrompt,
                isCarousel: task.isCarousel,
                slideIndex: task.slideIndex,
                status: 'ready',
              }).catch(() => {/* ignore */});
            })
            .catch(() => {/* ignore upload failures */});
        }

        results.push({
          network: task.network,
          format: task.format,
          dimensions: task.dimensions,
          fileUrl,
          storagePath: finalStoragePath,
          isCarousel: task.isCarousel,
          slideIndex: task.slideIndex,
          slideCopy: task.slideCopy,
          status: 'ready',
          promptUsed: enrichedPrompt,
          logoEmbeddedByAI: true, // Logo already composited server-side — skip client canvas
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error generating image';
        results.push({
          network: task.network,
          format: task.format,
          dimensions: task.dimensions,
          fileUrl: '',
          storagePath: '',
          isCarousel: task.isCarousel,
          slideIndex: task.slideIndex,
          slideCopy: task.slideCopy,
          status: 'error',
          error: message,
        });
      }
    };

    const CONCURRENCY = 3;
    for (let i = 0; i < tasks.length; i += CONCURRENCY) {
      await Promise.all(tasks.slice(i, i + CONCURRENCY).map(runTask));
    }

    return NextResponse.json({ assets: results, modelUsed: IMAGE_MODEL });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al generar imágenes.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
