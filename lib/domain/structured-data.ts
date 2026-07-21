import type { Site, Page } from '@/lib/supabase/types';
import type { Block, FAQData, FeatureGridData, HeroData } from '@/lib/blocks/types';
import { normalizeBlocks } from '@/lib/blocks/types';
import { pageCanonicalUrl, siteBaseUrl } from './urls';

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseBlocks(raw: unknown): Block[] {
  if (!raw || !Array.isArray(raw)) return [];
  return normalizeBlocks(raw);
}

function siteLogoUrl(site: Site): string | null {
  return site.logo_url || null;
}

// ── Organization ──────────────────────────────────────────────────────────────

export function generateOrganizationSchema(site: Site) {
  const base = siteBaseUrl(site);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.name,
    description: site.description || undefined,
    url: base,
    logo: siteLogoUrl(site)
      ? { '@type': 'ImageObject', url: siteLogoUrl(site) }
      : undefined,
    sameAs: [],
  };
}

// ── WebSite ───────────────────────────────────────────────────────────────────

export function generateWebSiteSchema(site: Site) {
  const base = siteBaseUrl(site);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    description: site.description || undefined,
    url: base,
    publisher: {
      '@type': 'Organization',
      name: site.name,
      url: base,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${base}/?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

// ── WebPage ───────────────────────────────────────────────────────────────────

export function generateWebPageSchema(site: Site, page: Page) {
  const canonical = pageCanonicalUrl(site, page);
  const base = siteBaseUrl(site);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: page.meta_title || page.title,
    description: page.meta_description || page.ai_summary || undefined,
    isPartOf: { '@type': 'WebSite', url: base, name: site.name },
    about: page.topical_entities?.length
      ? page.topical_entities.map(e => ({ '@type': 'Thing', name: e }))
      : undefined,
    keywords: page.semantic_keywords?.join(', ') || undefined,
    dateModified: page.updated_at,
    datePublished: page.created_at,
    inLanguage: 'es-MX',
    primaryImageOfPage: page.og_image_url
      ? { '@type': 'ImageObject', url: page.og_image_url }
      : undefined,
  };
}

// ── BreadcrumbList ────────────────────────────────────────────────────────────

export function generateBreadcrumbSchema(site: Site, page: Page, allPages: Page[]) {
  const base = siteBaseUrl(site);
  const homePage = allPages.find(p => p.slug === 'home');
  const homeUrl = homePage ? pageCanonicalUrl(site, homePage) : base;

  const items = [
    { '@type': 'ListItem', position: 1, name: site.name, item: homeUrl },
  ];

  if (page.slug !== 'home') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: page.title,
      item: pageCanonicalUrl(site, page),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}

// ── FAQPage ───────────────────────────────────────────────────────────────────

export function generateFAQSchema(blocks: Block[]) {
  const faqBlocks = blocks.filter(b => b.type === 'faq');
  if (!faqBlocks.length) return null;

  const allItems = faqBlocks.flatMap(b => (b.data as FAQData).items ?? []);
  if (!allItems.length) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: allItems.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

// ── Service ───────────────────────────────────────────────────────────────────

export function generateServiceSchema(site: Site, page: Page, blocks: Block[]) {
  const base = siteBaseUrl(site);
  const canonical = pageCanonicalUrl(site, page);

  const featureBlocks = blocks.filter(b => b.type === 'feature_grid');
  const heroBlock = blocks.find(b => b.type === 'hero');
  const heroData = heroBlock ? (heroBlock.data as HeroData) : null;

  const services = featureBlocks.flatMap(b =>
    ((b.data as FeatureGridData).items ?? []).map(item => ({
      '@type': 'Service',
      name: item.title,
      description: item.description,
      provider: { '@type': 'Organization', name: site.name, url: base },
    }))
  );

  if (!services.length) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: heroData?.title || page.title,
    description: page.meta_description || heroData?.subtitle || site.description || undefined,
    url: canonical,
    provider: { '@type': 'Organization', name: site.name, url: base },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Servicios',
      itemListElement: services,
    },
  };
}

// ── Master generator ──────────────────────────────────────────────────────────

export interface StructuredDataResult {
  schemas: object[];
}

export function generatePageStructuredData(
  site: Site,
  page: Page,
  allPages: Page[]
): StructuredDataResult {
  const blocks = parseBlocks(page.blocks);
  const schemas: object[] = [];

  // Always include
  schemas.push(generateOrganizationSchema(site));
  schemas.push(generateWebSiteSchema(site));
  schemas.push(generateWebPageSchema(site, page));
  schemas.push(generateBreadcrumbSchema(site, page, allPages));

  // Conditional
  const faqSchema = generateFAQSchema(blocks);
  if (faqSchema) schemas.push(faqSchema);

  const serviceSchema = generateServiceSchema(site, page, blocks);
  if (serviceSchema) schemas.push(serviceSchema);

  return { schemas };
}

// ── Semantic topic extractor (heuristic) ─────────────────────────────────────

export function extractSemanticTopics(page: Page): {
  topics: string[];
  summary: string;
} {
  const blocks = parseBlocks(page.blocks);
  const topics: string[] = [];
  const headings: string[] = [];

  for (const block of blocks) {
    if (block.type === 'hero') {
      const d = block.data as HeroData;
      if (d.title) headings.push(d.title);
      if (d.eyebrow) topics.push(d.eyebrow);
    }
    if (block.type === 'feature_grid') {
      const d = block.data as FeatureGridData;
      if (d.title) headings.push(d.title);
      d.items?.forEach(i => topics.push(i.title));
    }
    if (block.type === 'faq') {
      const d = block.data as FAQData;
      if (d.title) headings.push(d.title);
      d.items?.slice(0, 3).forEach(i => topics.push(i.question.replace(/[?¿]/g, '').trim()));
    }
  }

  // Combine with existing keywords
  const allTopics = Array.from(new Set([
    ...(page.semantic_keywords ?? []),
    ...(page.content_topics ?? []),
    ...topics,
  ])).slice(0, 15);

  const summaryParts = [
    page.meta_description || page.ai_summary || '',
    headings[0] || page.title,
  ].filter(Boolean);

  const summary = summaryParts[0] || page.title;

  return { topics: allTopics, summary };
}

// ── Canonical URL helper ──────────────────────────────────────────────────────

export function generateCanonicalUrl(site: Site, page: Page): string {
  return pageCanonicalUrl(site, page);
}
