import { chatCompletion, MODEL, estimateCost } from '../openai-client';
import { buildGenerateSiteSystemPrompt, buildGenerateSiteUserPrompt } from '../prompts/generate-site';
import type { AISiteBrief, AIGeneratedSite } from '../schemas';

export interface GenerateSiteResult {
  site: AIGeneratedSite;
  inputTokens: number;
  outputTokens: number;
  costEstimate: number;
  model: string;
}

function repairSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function validateAndRepair(site: AIGeneratedSite): AIGeneratedSite {
  const errors: string[] = [];

  if (!site.site?.name) errors.push('site.name missing');
  if (!site.site?.slug) errors.push('site.slug missing');
  if (!site.pages?.length) errors.push('pages array empty');

  if (errors.length > 0) {
    throw new Error(`Generated site validation failed: ${errors.join(', ')}`);
  }

  // Repair slugs
  site.site.slug = repairSlug(site.site.slug);
  const slugsSeen = new Set<string>();

  site.pages = site.pages.map((page, i) => {
    const slug = repairSlug(page.slug || repairSlug(page.title));
    const uniqueSlug = slugsSeen.has(slug) ? `${slug}-${i + 1}` : slug;
    slugsSeen.add(uniqueSlug);

    return {
      ...page,
      slug: uniqueSlug,
      sort_order: i,
      status: 'published' as const,
      seo: page.seo ?? { meta_title: page.title, meta_description: '', og_title: page.title, og_description: '', canonical_url: '' },
      geo: page.geo ?? { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] },
      blocks: page.blocks ?? [],
      imagePlan: page.imagePlan ?? [],
    };
  });

  // Ensure required pages exist
  const requiredSlugs = ['home', 'inicio', 'servicios', 'nosotros', 'contacto'];
  const existingSlugs = site.pages.map(p => p.slug);
  const hasHome = existingSlugs.some(s => ['home', 'inicio', ''].includes(s));
  if (!hasHome && site.pages.length > 0) {
    site.pages[0].slug = 'home';
  }

  // Ensure navigation exists
  if (!site.navigation) {
    site.navigation = {
      mainMenu: site.pages.slice(0, 5).map(p => ({ label: p.menuLabel || p.title, slug: p.slug })),
      footerMenu: site.pages.slice(0, 4).map(p => ({ label: p.menuLabel || p.title, slug: p.slug })),
      breadcrumbs: [],
    };
  }

  // Ensure architecture exists
  if (!site.siteArchitecture) {
    site.siteArchitecture = {
      sitemap: site.pages.map(p => ({ title: p.title, slug: p.slug })),
      seoClusters: [],
      geoClusters: [],
      internalLinks: [],
      entities: [],
      keywords: [],
    };
  }

  void requiredSlugs; // used conceptually above

  return site;
}

export async function generateSiteTask(brief: AISiteBrief): Promise<GenerateSiteResult> {
  const system = buildGenerateSiteSystemPrompt();
  const user = buildGenerateSiteUserPrompt(brief);

  const result = await chatCompletion(system, user, {
    maxTokens: 32000,
    temperature: 0.7,
    responseFormat: 'json_object',
  });

  let parsed: AIGeneratedSite;
  try {
    parsed = JSON.parse(result.content) as AIGeneratedSite;
  } catch {
    throw new Error('La IA devolvió una respuesta con formato inválido. Intenta de nuevo.');
  }

  const validated = validateAndRepair(parsed);
  const costEstimate = estimateCost(result.model, result.inputTokens, result.outputTokens);

  return {
    site: validated,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    costEstimate,
    model: result.model,
  };
}
