import OpenAI from 'openai';
import type { BrandAssetLibrary, CompositionLayout, AssetType } from './types';

interface LayoutBriefing {
  width: number;
  height: number;
  contentBrief: string;
  slideText?: string;
  mood?: string;
  brandColors?: string[];
  platform?: string;
  format?: string;
}

export async function planLayout(
  brandName: string,
  assets: BrandAssetLibrary,
  briefing: LayoutBriefing,
): Promise<CompositionLayout> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

  const client = new OpenAI({ apiKey, timeout: 20_000 });

  const catalog = assets.assets
    .filter(a => a.is_active)
    .map(a => ({
      id: a.id,
      type: a.asset_type,
      name: a.name,
      desc: a.description || '',
      size: a.width_px && a.height_px ? `${a.width_px}x${a.height_px}` : 'auto',
      primary: a.is_primary,
    }));

  const hasMascot = assets.mascots.length > 0;
  const primaryMascot = assets.mascots.find(m => m.is_primary) ?? assets.mascots[0];

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.7,
    max_tokens: 1500,
    response_format: { type: 'json_object' },
    messages: [{
      role: 'user',
      content: `You are a professional graphic designer creating a composition layout for ${brandName}.

Canvas: ${briefing.width}x${briefing.height}px (${briefing.platform ?? 'social'} ${briefing.format ?? 'post'})

AVAILABLE ASSETS (use exact "id" values):
${JSON.stringify(catalog, null, 1)}

CONTENT: ${briefing.contentBrief}
${briefing.slideText ? `TEXT ON IMAGE: "${briefing.slideText}"` : ''}
${briefing.mood ? `MOOD: ${briefing.mood}` : ''}
${briefing.brandColors?.length ? `BRAND COLORS: ${briefing.brandColors.join(', ')}` : ''}

RULES:
1. ONLY use asset IDs from the catalog above. Do NOT invent IDs.
2. x/y are pixels from top-left corner. Keep assets fully visible within canvas.
${hasMascot ? `3. The MASCOT (id: "${primaryMascot?.id}") MUST appear prominently. Place it at 40-70% of canvas width, as the visual focal point.` : '3. Use available assets to create a compelling composition.'}
4. Logo: if available, small in corner (max 15% canvas width). zIndex 50.
5. Text: bold, readable. Place where it won't overlap the mascot's face. Use brand colors.
6. Mascot zIndex: 30-40. Text zIndex: 50-60.
7. Background: describe a simple abstract/gradient/pattern background for AI to generate (NO characters, NO logos, NO text in background).

Return JSON:
{
  "canvasWidth": ${briefing.width},
  "canvasHeight": ${briefing.height},
  "backgroundColor": "#hex",
  "backgroundPrompt": "Simple background description for AI to generate (abstract only, no characters or logos)",
  "assetLayers": [
    { "assetId": "exact-id", "assetType": "type", "x": 0, "y": 0, "width": 300, "height": 400, "zIndex": 30 }
  ],
  "textLayers": [
    { "text": "Headline", "x": 50, "y": 50, "width": 600, "height": 150, "fontSize": 64, "fontFamily": "Arial", "color": "#003087", "align": "left", "lineHeight": 1.2, "fontWeight": "bold", "zIndex": 55 }
  ]
}`,
    }],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('No layout from AI');

  const layout = JSON.parse(content) as CompositionLayout;

  // Validate asset IDs exist
  const validIds = new Set(catalog.map(a => a.id));
  layout.assetLayers = layout.assetLayers.filter(l => validIds.has(l.assetId));

  if (!layout.canvasWidth) layout.canvasWidth = briefing.width;
  if (!layout.canvasHeight) layout.canvasHeight = briefing.height;

  return layout;
}

export function buildBackgroundPrompt(
  layout: CompositionLayout,
  brandColors: string[],
  mood?: string,
): string {
  const base = layout.backgroundPrompt || 'Abstract gradient background';
  const colors = brandColors.length
    ? `Use these exact colors: ${brandColors.join(', ')}.`
    : '';
  return `${base}. ${colors} ${mood ? `Mood: ${mood}.` : ''} IMPORTANT: Do NOT include any characters, mascots, people, logos, or text in this image. Only abstract/decorative elements. Fill the entire canvas.`.trim();
}
