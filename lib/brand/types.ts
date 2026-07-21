export interface BrandColor {
  hex: string;
  name: string;
  role: 'primary' | 'secondary' | 'accent' | 'neutral' | 'background' | 'text' | 'other';
}

// Stored in the brand_files DB table — represents an uploaded file
export interface BrandFile {
  id: string;
  site_id: string;
  user_id: string;
  filename: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

// Kept for backward compat in brand_assets JSONB (AI context references)
export interface BrandImage {
  url: string;
  label: string;
  // type removed — AI infers from filename/context
}

export interface BrandVoice {
  tone: string;
  adjectives: string[];
  tagline: string;
  mission: string;
}

export interface BrandAssets {
  logo_url: string;
  logo_dark_url: string;
  logo_icon_url: string;
  font_primary: string;
  font_secondary: string;
  color_palette: BrandColor[];
  brand_images: BrandImage[];
  brand_voice: BrandVoice;
  visual_style: string;
}

export const defaultBrandAssets = (): BrandAssets => ({
  logo_url: '',
  logo_dark_url: '',
  logo_icon_url: '',
  font_primary: '',
  font_secondary: '',
  color_palette: [],
  brand_images: [],
  brand_voice: { tone: '', adjectives: [], tagline: '', mission: '' },
  visual_style: '',
});
