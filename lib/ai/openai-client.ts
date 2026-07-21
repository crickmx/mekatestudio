import OpenAI from 'openai';
import sharp from 'sharp';

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured. Set it in your environment variables.');
    }
    _client = new OpenAI({ apiKey, timeout: 90_000 });
  }
  return _client;
}

export const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4.1';
export const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL ?? 'dall-e-3';

export interface ChatOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  responseFormat?: 'json_object' | 'text';
  /** Image URLs (https) to include as vision context in the user message */
  visionImageUrls?: string[];
}

export interface ChatResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  options: ChatOptions = {},
): Promise<ChatResult> {
  const client = getClient();
  const model = options.model ?? MODEL;

  // Build user message — inject reference images as vision inputs when provided
  type UserContent = string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string; detail: 'low' } }>;
  let userContent: UserContent = userPrompt;
  if (options.visionImageUrls?.length) {
    userContent = [
      { type: 'text', text: userPrompt },
      ...options.visionImageUrls.slice(0, 4).map(url => ({
        type: 'image_url' as const,
        image_url: { url, detail: 'low' as const },
      })),
    ];
  }

  const response = await client.chat.completions.create({
    model,
    max_tokens: options.maxTokens ?? 8000,
    temperature: options.temperature ?? 0.7,
    response_format: options.responseFormat === 'json_object'
      ? { type: 'json_object' }
      : { type: 'text' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent as never },
    ],
  });

  const content = response.choices[0]?.message?.content ?? '';
  return {
    content,
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
    model,
  };
}

export interface ImageGenOptions {
  size?: '1024x1024' | '1536x1024' | '1024x1536';
  quality?: 'low' | 'medium' | 'high';
}

export interface ImageGenResult {
  url: string;
  revisedPrompt?: string;
}

export async function generateImage(
  prompt: string,
  options: ImageGenOptions = {},
): Promise<ImageGenResult> {
  const client = getClient();
  const model = IMAGE_MODEL;

  const size = options.size ?? '1024x1024';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const params: Record<string, unknown> = {
    model,
    prompt,
    n: 1,
    size,
    quality: options.quality ?? 'medium',
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (client.images.generate as any)(params);

  const image = response.data?.[0];
  if (!image) throw new Error('No image returned from OpenAI');

  const imageData = image as { url?: string; b64_json?: string; revised_prompt?: string };
  const url = imageData.url
    ?? (imageData.b64_json ? `data:image/png;base64,${imageData.b64_json}` : null);
  if (!url) throw new Error('No image URL returned from OpenAI');

  return {
    url,
    revisedPrompt: imageData.revised_prompt,
  };
}

/**
 * Generates an image using OpenAI's Responses API, which supports passing
 * reference images as genuine visual context (not in-painting).
 * This is the only OpenAI endpoint where the model can actually SEE the
 * reference images and replicate a brand mascot/style faithfully.
 *
 * @param prompt  Describes what to generate
 * @param referenceBuffers  Raw image bytes from brand design documents (up to 4)
 */
export async function generateImageWithReferences(
  prompt: string,
  referenceBuffers: Buffer[],
  options: ImageGenOptions = {},
): Promise<ImageGenResult> {
  const client = getClient();

  // Build multi-modal content: text prompt + reference images as base64
  const imageContent = referenceBuffers.slice(0, 4).map(buf => ({
    type: 'input_image' as const,
    image_url: `data:image/png;base64,${buf.toString('base64')}`,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await Promise.race([
    (client as any).responses.create({
      model: 'gpt-4o',
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_text', text: prompt },
            ...imageContent,
          ],
        },
      ],
      tools: [
        {
          type: 'image_generation',
          quality: 'medium',
          size: options.size ?? '1024x1024',
        },
      ],
    }),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Image generation with references timed out')), 55_000)),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const imageItem = (response as any).output?.find(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (item: any) => item.type === 'image_generation_call',
  );

  if (!imageItem?.result) {
    throw new Error('Responses API returned no image');
  }

  return {
    url: `data:image/png;base64,${imageItem.result}`,
  };
}

async function toBuffer(src: string): Promise<Buffer> {
  if (src.startsWith('data:')) {
    const b64 = src.split(',')[1];
    if (!b64) throw new Error('Invalid base64 data URI');
    return Buffer.from(b64, 'base64');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(src, { signal: controller.signal });
    if (!res.ok) throw new Error(`Failed to fetch image: ${res.status} ${src.substring(0, 80)}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Returns the best available logo URL without network requests.
 * Prefers icon variant (most compact for corner placement), falls back to full logo.
 */
export function selectBestLogoUrl(
  logoIconUrl: string | null | undefined,
  logoUrl: string | null | undefined,
  logoDarkUrl: string | null | undefined,
): string | null {
  const candidates = [logoDarkUrl, logoIconUrl, logoUrl].filter(Boolean) as string[];
  return candidates.find(url => url.startsWith('http') || url.startsWith('data:')) ?? null;
}

/**
 * Composites a logo onto the bottom-right corner of a base image using sharp.
 * The logo is resized to ~18% of the base image width, preserving aspect ratio.
 * A subtle drop-shadow is used instead of a solid pill box so the logo feels
 * naturally integrated into the design rather than pasted on top.
 * Returns base64 data URI.
 */
export async function compositeLogoOntoImage(
  baseImageData: string,
  logoUrl: string,
  _size: '1024x1024' | '1536x1024' | '1024x1536',
): Promise<string> {
  const baseBuffer = await toBuffer(baseImageData);
  const logoBuffer = await toBuffer(logoUrl);

  const baseMeta = await sharp(baseBuffer).metadata();
  const baseW = baseMeta.width ?? 1024;
  const baseH = baseMeta.height ?? 1024;

  const logoTargetW = Math.max(100, Math.round(baseW * 0.17));
  const margin = Math.round(baseW * 0.035);

  // Resize logo, convert to PNG preserving transparency
  const logoResized = await sharp(logoBuffer)
    .resize(logoTargetW, undefined, { fit: 'inside', withoutEnlargement: false })
    .png()
    .toBuffer();

  const logoMeta = await sharp(logoResized).metadata();
  const logoW = logoMeta.width ?? logoTargetW;
  const logoH = logoMeta.height ?? logoTargetW;

  // Subtle dark glow/shadow: slightly larger blurred overlay beneath the logo
  // Only add a minimal semi-transparent background when needed for contrast
  const shadowPad = Math.round(logoW * 0.08);
  const shadowW = logoW + shadowPad * 2;
  const shadowH = logoH + shadowPad * 2;
  const shadowR = Math.round(shadowH * 0.18);

  const shadow = Buffer.from(
    `<svg width="${shadowW}" height="${shadowH}">
      <rect rx="${shadowR}" ry="${shadowR}" width="${shadowW}" height="${shadowH}" fill="rgba(0,0,0,0.30)"/>
    </svg>`,
  );

  const shadowLeft = baseW - shadowW - margin;
  const shadowTop = baseH - shadowH - margin;
  const logoLeft = shadowLeft + shadowPad;
  const logoTop = shadowTop + shadowPad;

  const result = await sharp(baseBuffer)
    .composite([
      { input: shadow, left: shadowLeft, top: shadowTop, blend: 'over' },
      { input: logoResized, left: logoLeft, top: logoTop, blend: 'over' },
    ])
    .png()
    .toBuffer();

  return `data:image/png;base64,${result.toString('base64')}`;
}

export function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  const pricing: Record<string, { input: number; output: number }> = {
    'gpt-4.1': { input: 0.000002, output: 0.000008 },
    'gpt-4o': { input: 0.000005, output: 0.000015 },
    'gpt-4o-mini': { input: 0.00000015, output: 0.0000006 },
    'gpt-4-turbo': { input: 0.00001, output: 0.00003 },
    'gpt-3.5-turbo': { input: 0.0000005, output: 0.0000015 },
  };
  const rates = pricing[model] ?? pricing['gpt-4.1'];
  return inputTokens * rates.input + outputTokens * rates.output;
}
