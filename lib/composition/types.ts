export type AssetType =
  | 'mascot'
  | 'logo'
  | 'icon'
  | 'illustration'
  | 'pattern'
  | 'background'
  | 'character_pose'
  | 'graphic_element'
  | 'shape'
  | 'badge'
  | 'frame'
  | 'overlay'
  | 'texture'
  | 'sticker'
  | 'cta'
  | 'decoration'
  | 'photograph';

export interface BrandAsset {
  id: string;
  brand_id: string;
  user_id: string;
  asset_type: AssetType;
  name: string;
  description?: string | null;
  storage_path: string;
  public_url: string;
  width_px?: number | null;
  height_px?: number | null;
  has_transparency: boolean;
  safe_margin_px: number;
  suggested_max_width_percent: number;
  suggested_positions: string[];
  layer_priority: number;
  tags: string[];
  is_primary: boolean;
  is_active: boolean;
}

export interface BrandAssetLibrary {
  assets: BrandAsset[];
  mascots: BrandAsset[];
  logos: BrandAsset[];
  icons: BrandAsset[];
  illustrations: BrandAsset[];
  patterns: BrandAsset[];
  decorations: BrandAsset[];
}

export interface CompositionLayer {
  assetId: string;
  assetType: AssetType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  flipH?: boolean;
  zIndex: number;
}

export interface TextLayer {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  strokeColor?: string;
  strokeWidth?: number;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
  fontWeight: string | number;
  zIndex: number;
}

export interface CompositionLayout {
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor?: string;
  backgroundPrompt?: string;
  assetLayers: CompositionLayer[];
  textLayers?: TextLayer[];
}

export interface CompositionResult {
  imageDataUri: string;
  layout: CompositionLayout;
  backgroundImageUrl: string;
  generationDurationMs: number;
  assetsUsed: string[];
}
