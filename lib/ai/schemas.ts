import type { Block } from '@/lib/blocks/types';

// ── Input types ───────────────────────────────────────────────────────────────

export interface AISiteBrief {
  prompt: string;
  businessName?: string;
  industry?: string;
  targetAudience?: string;
  services?: string[];
  location?: string;
  tone?: string;
  goal?: string;
  visualStyle?: string;
  imageStyle?: string;
  // Contact data — flows into nav, footer, forms, CTAs
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  socialNetworks?: string[];
  // Brand identity — flows into design, copy, color choices
  brandAssets?: {
    logoUrl?: string;
    logoDarkUrl?: string;
    logoIconUrl?: string;
    fontPrimary?: string;
    fontSecondary?: string;
    colorPalette?: Array<{ hex: string; name: string; role: string }>;
    // Files uploaded to Supabase Storage — AI infers purpose from filename
    brandFiles?: Array<{ url: string; filename: string; mimeType: string }>;
    tagline?: string;
    mission?: string;
    adjectives?: string[];
    visualStyle?: string;
  };
}

export interface AIPageBrief {
  siteContext: {
    name: string;
    description: string;
    industry: string;
    primaryColor: string;
    tone: string;
    brandAssets?: {
      logoUrl?: string;
      fontPrimary?: string;
      colorPalette?: Array<{ hex: string; name: string; role: string }>;
      brandFiles?: Array<{ url: string; filename: string; mimeType: string }>;
      tagline?: string;
      mission?: string;
      adjectives?: string[];
      visualStyle?: string;
    };
  };
  pagePrompt: string;
  pageType?: string;
}

export interface AIBlockImproveRequest {
  blockType: string;
  blockData: Record<string, unknown>;
  action: AIImproveAction;
  siteContext?: {
    name: string;
    industry: string;
    tone: string;
    tagline?: string;
    adjectives?: string[];
    visualStyle?: string;
  };
}

export type AIImproveAction =
  | 'improve_copy'
  | 'more_persuasive'
  | 'more_premium'
  | 'shorter'
  | 'clearer'
  | 'optimize_seo'
  | 'optimize_geo'
  | 'generate_variation'
  | 'stronger_cta';

export interface AISeoGeoRequest {
  pageTitle: string;
  pageContent: string;
  siteContext: {
    name: string;
    description: string;
    industry: string;
    location?: string;
  };
}

// ── Output types ──────────────────────────────────────────────────────────────

export interface AIFooterColumn {
  title: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  links: Array<{ label: string; slug: string }>;
}

export interface AIGeneratedNavigation {
  mainMenu: Array<{ label: string; slug: string; children?: Array<{ label: string; slug: string }> }>;
  footerMenu?: Array<{ label: string; slug: string }>;
  footerColumns?: AIFooterColumn[];
  breadcrumbs: Array<{ label: string; slug: string }>;
}

export interface AIGeneratedArchitecture {
  sitemap: Array<{ title: string; slug: string; children?: Array<{ title: string; slug: string }> }>;
  seoClusters: Array<{ topic: string; pages: string[]; keywords: string[] }>;
  geoClusters: Array<{ topic: string; entities: string[]; summary: string }>;
  internalLinks: Array<{ from: string; to: string; anchorText: string }>;
  entities: string[];
  keywords: string[];
}

export interface AIGeneratedPageSeo {
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  canonical_url: string;
}

export interface AIGeneratedPageGeo {
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
  ai_context: string;
  content_topics: string[];
}

export interface AIGeneratedImagePlan {
  blockType: string;
  purpose: string;
  prompt: string;
  style: string;
  placement: string;
}

export interface AIGeneratedPage {
  title: string;
  slug: string;
  parentSlug: string | null;
  menuLabel: string;
  pageType: string;
  status: 'draft' | 'published';
  blocks: Block[];
  seo: AIGeneratedPageSeo;
  geo: AIGeneratedPageGeo;
  imagePlan: AIGeneratedImagePlan[];
  sort_order: number;
}

export interface AIGeneratedSite {
  site: {
    name: string;
    slug: string;
    description: string;
    industry: string;
    targetAudience: string;
    tone: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: string;
    socialNetworks?: string[];
  };
  navigation: AIGeneratedNavigation;
  siteArchitecture: AIGeneratedArchitecture;
  pages: AIGeneratedPage[];
}

export interface AIGeneratedSeo {
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  canonical_url: string;
}

export interface AIGeneratedGeo {
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
  ai_context: string;
  content_topics: string[];
  answer_snippets: string[];
  faq_suggestions: Array<{ question: string; answer: string }>;
  llm_friendly_summary: string;
}

export interface AIGeneratedSeoGeo {
  seo: AIGeneratedSeo;
  geo: AIGeneratedGeo;
}
