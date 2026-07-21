// Brief submitted by user in the wizard
export interface SiteBrief {
  // Step 1: Business data
  businessName: string;
  industry: string;
  description: string;
  targetAudience: string;
  location: string;
  phone: string;
  whatsapp: string;
  email: string;
  // Step 2: Services & audience
  services: string[]; // at least 1 required
  // Step 3: Style & goal
  tone: 'profesional' | 'cercano' | 'premium' | 'moderno' | 'corporativo';
  goal: 'generar_prospectos' | 'mostrar_servicios' | 'posicionamiento_seo' | 'vender_productos' | 'agendar_citas';
  primaryColor: string;
  secondaryColor: string;
  referenceUrls: string[];
  pageCount: number; // desired number of pages
}

// A single generated page
export interface GeneratedPage {
  title: string;
  slug: string;
  blocks: import('@/lib/blocks/types').Block[];
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
  content_topics: string[];
  sort_order: number;
  status: 'draft' | 'published';
}

// Full generated site
export interface GeneratedSite {
  name: string;
  slug: string;
  description: string;
  primary_color: string;
  secondary_color: string;
  pages: GeneratedPage[];
  suggestedNav: string[]; // page slugs in nav order
}

// Provider interface — swap local for OpenAI/Claude/Gemini later
export interface SiteGenerationProvider {
  generateSite(brief: SiteBrief): Promise<GeneratedSite>;
}
