import sharp from 'sharp';
import type { CompositionLayout, CompositionLayer, TextLayer, BrandAsset, CompositionResult } from './types';

async function fetchBuffer(url: string): Promise<Buffer> {
  if (url.startsWith('data:')) {
    const b64 = url.split(',')[1];
    if (!b64) throw new Error('Invalid data URI');
    return Buffer.from(b64, 'base64');
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16) || 255,
    g: parseInt(h.substring(2, 4), 16) || 255,
    b: parseInt(h.substring(4, 6), 16) || 255,
  };
}

function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const charsPerLine = Math.floor(maxWidth / (fontSize * 0.55));
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length > charsPerLine && current) {
      lines.push(current.trim());
      current = word;
    } else {
      current = current ? current + ' ' + word : word;
    }
  }
  if (current) lines.push(current.trim());
  return lines;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildTextSvg(layer: TextLayer, canvasWidth: number, canvasHeight: number): string {
  const lines = wrapText(layer.text, layer.width, layer.fontSize);
  const lineH = layer.fontSize * layer.lineHeight;
  const textAnchor = layer.align === 'center' ? 'middle' : layer.align === 'right' ? 'end' : 'start';
  const baseX = layer.align === 'center'
    ? layer.x + layer.width / 2
    : layer.align === 'right'
    ? layer.x + layer.width
    : layer.x;

  let tspans = '';
  for (let i = 0; i < lines.length; i++) {
    const y = layer.y + layer.fontSize + i * lineH;
    tspans += `<tspan x="${baseX}" y="${y}">${escapeXml(lines[i])}</tspan>`;
  }

  const stroke = layer.strokeColor && layer.strokeWidth
    ? `stroke="${layer.strokeColor}" stroke-width="${layer.strokeWidth}" paint-order="stroke fill"`
    : '';

  return `<svg width="${canvasWidth}" height="${canvasHeight}" xmlns="http://www.w3.org/2000/svg">
    <text
      font-family="${escapeXml(String(layer.fontFamily))}, Arial, sans-serif"
      font-size="${layer.fontSize}"
      font-weight="${layer.fontWeight}"
      fill="${layer.color}"
      text-anchor="${textAnchor}"
      ${stroke}
    >${tspans}</text>
  </svg>`;
}

export async function compose(
  layout: CompositionLayout,
  assetMap: Map<string, BrandAsset>,
  backgroundImageUrl?: string,
): Promise<CompositionResult> {
  const start = Date.now();
  const { canvasWidth, canvasHeight } = layout;

  // 1. Create base canvas
  let baseBuffer: Buffer;
  if (backgroundImageUrl) {
    const bgBuf = await fetchBuffer(backgroundImageUrl);
    baseBuffer = await sharp(bgBuf)
      .resize(canvasWidth, canvasHeight, { fit: 'cover', position: 'center' })
      .png()
      .toBuffer();
  } else {
    const bg = layout.backgroundColor ? hexToRgb(layout.backgroundColor) : { r: 255, g: 255, b: 255 };
    baseBuffer = await sharp({
      create: { width: canvasWidth, height: canvasHeight, channels: 4, background: { ...bg, alpha: 255 } },
    }).png().toBuffer();
  }

  // 2. Composite asset layers (sorted by zIndex)
  const sortedLayers = [...layout.assetLayers].sort((a, b) => a.zIndex - b.zIndex);
  const compositeOps: sharp.OverlayOptions[] = [];
  const usedAssets: string[] = [];

  for (const layer of sortedLayers) {
    const asset = assetMap.get(layer.assetId);
    if (!asset) continue;

    try {
      let assetBuf = await fetchBuffer(asset.public_url);

      // Scale to target dimensions
      const meta = await sharp(assetBuf).metadata();
      const srcW = meta.width ?? layer.width;
      const srcH = meta.height ?? layer.height;
      const aspect = srcW / srcH;

      let targetW = layer.width;
      let targetH = layer.height;
      if (targetW / targetH > aspect) {
        targetW = Math.round(targetH * aspect);
      } else {
        targetH = Math.round(targetW / aspect);
      }

      assetBuf = await sharp(assetBuf)
        .resize(targetW, targetH, { fit: 'inside' })
        .png()
        .toBuffer();

      // Flip if requested
      if (layer.flipH) {
        assetBuf = await sharp(assetBuf).flop().toBuffer();
      }

      // Rotation
      if (layer.rotation) {
        assetBuf = await sharp(assetBuf)
          .rotate(layer.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .toBuffer();
      }

      compositeOps.push({
        input: assetBuf,
        left: Math.max(0, Math.round(layer.x)),
        top: Math.max(0, Math.round(layer.y)),
        blend: 'over',
      });

      usedAssets.push(layer.assetId);
    } catch (err) {
      console.error(`[compose] Failed to load asset ${layer.assetId}:`, err);
    }
  }

  // 3. Composite text layers
  const sortedText = [...(layout.textLayers ?? [])].sort((a, b) => a.zIndex - b.zIndex);
  for (const textLayer of sortedText) {
    try {
      const svg = buildTextSvg(textLayer, canvasWidth, canvasHeight);
      const textBuf = await sharp(Buffer.from(svg)).png().toBuffer();
      compositeOps.push({ input: textBuf, left: 0, top: 0, blend: 'over' });
    } catch (err) {
      console.error(`[compose] Failed to render text:`, err);
    }
  }

  // 4. Apply all composites
  const finalBuffer = await sharp(baseBuffer)
    .composite(compositeOps)
    .png()
    .toBuffer();

  return {
    imageDataUri: `data:image/png;base64,${finalBuffer.toString('base64')}`,
    layout,
    backgroundImageUrl: backgroundImageUrl ?? '',
    generationDurationMs: Date.now() - start,
    assetsUsed: usedAssets,
  };
}
