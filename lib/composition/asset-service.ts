import { createClient } from '@supabase/supabase-js';
import type { BrandAsset, AssetType, BrandAssetLibrary } from './types';

export async function loadBrandAssets(brandId: string): Promise<BrandAssetLibrary> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(url, key);

  const { data, error } = await supabase
    .from('brand_asset_library')
    .select('*')
    .eq('brand_id', brandId)
    .eq('is_active', true)
    .order('layer_priority', { ascending: false });

  if (error) throw new Error(`Failed to load assets: ${error.message}`);

  const assets = (data ?? []) as BrandAsset[];

  return {
    assets,
    mascots: assets.filter(a => a.asset_type === 'mascot' || a.asset_type === 'character_pose'),
    logos: assets.filter(a => a.asset_type === 'logo'),
    icons: assets.filter(a => a.asset_type === 'icon'),
    illustrations: assets.filter(a => a.asset_type === 'illustration'),
    patterns: assets.filter(a => a.asset_type === 'pattern' || a.asset_type === 'texture'),
    decorations: assets.filter(a => a.asset_type === 'decoration' || a.asset_type === 'graphic_element' || a.asset_type === 'sticker'),
  };
}

export async function classifyAsset(
  imageUrl: string,
  brandName: string,
): Promise<{ type: AssetType; name: string; description: string }> {
  const OpenAI = (await import('openai')).default;
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY!, timeout: 15_000 });

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 300,
    response_format: { type: 'json_object' },
    messages: [{
      role: 'user',
      content: [
        {
          type: 'text',
          text: `Classify this brand asset for "${brandName}". Return JSON: { "type": "mascot|logo|icon|illustration|pattern|background|character_pose|graphic_element|shape|badge|frame|overlay|texture|sticker|cta|decoration|photograph", "name": "short descriptive name in Spanish", "description": "1-2 sentence description of what this asset depicts, its colors, style" }`,
        },
        { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } },
      ],
    }],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('No classification returned');
  return JSON.parse(content);
}

export async function registerAsset(params: {
  brandId: string;
  userId: string;
  assetType: AssetType;
  name: string;
  description?: string;
  storagePath: string;
  publicUrl: string;
  widthPx?: number;
  heightPx?: number;
  hasTransparency?: boolean;
  isPrimary?: boolean;
  suggestedPositions?: string[];
  tags?: string[];
}): Promise<BrandAsset> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(url, key);

  const { data, error } = await supabase
    .from('brand_asset_library')
    .insert({
      brand_id: params.brandId,
      user_id: params.userId,
      asset_type: params.assetType,
      name: params.name,
      description: params.description ?? null,
      storage_path: params.storagePath,
      public_url: params.publicUrl,
      width_px: params.widthPx ?? null,
      height_px: params.heightPx ?? null,
      has_transparency: params.hasTransparency ?? true,
      is_primary: params.isPrimary ?? false,
      suggested_positions: params.suggestedPositions ?? ['center'],
      tags: params.tags ?? [],
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to register asset: ${error.message}`);
  return data as BrandAsset;
}
