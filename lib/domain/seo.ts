import type { Metadata } from 'next';
import type { Site, Page } from '@/lib/supabase/types';
import { pageCanonicalUrl, siteBaseUrl, sitemapUrl } from './urls';

/**
 * Build a complete Next.js Metadata object for a public site page.
 * Includes full Open Graph, Twitter Cards, GEO meta tags, and robots directives.
 */
export function buildPageMetadata(
  site: Site,
  page: Page | null | undefined,
  primaryDomain?: string | null
): Metadata {
  const siteName = site.name;
  const pageTitle = page?.meta_title || page?.title || siteName;
  const fullTitle = page && page.slug !== 'home'
    ? `${pageTitle} | ${siteName}`
    : pageTitle;

  const description = page?.meta_description || (page as Page & { ai_summary?: string })?.ai_summary || site.description || '';
  const canonical = page
    ? pageCanonicalUrl(site, page, primaryDomain)
    : siteBaseUrl(site, primaryDomain);

  const ogTitle = page?.og_title || pageTitle;
  const ogDescription = page?.og_description || description;
  const ogImage = page?.og_image_url || '';

  const indexable = site.status === 'published' && page?.status === 'published';

  // GEO/Semantic meta
  const semanticKeywords = (page as Page & { semantic_keywords?: string[] })?.semantic_keywords ?? [];
  const contentTopics = (page as Page & { content_topics?: string[] })?.content_topics ?? [];
  const topicalEntities = (page as Page & { topical_entities?: string[] })?.topical_entities ?? [];
  const aiSummary = (page as Page & { ai_summary?: string })?.ai_summary ?? '';
  const aiContext = (page as Page & { ai_context?: string })?.ai_context ?? '';

  const keywords = Array.from(new Set([...semanticKeywords, ...contentTopics])).join(', ');

  const other: Record<string, string> = {
    'sitemap': sitemapUrl(site, primaryDomain),
  };

  if (keywords) other['keywords'] = keywords;
  if (topicalEntities.length) other['article:tag'] = topicalEntities.join(', ');
  if (aiSummary) other['description:ai'] = aiSummary;
  if (aiContext) other['ai:context'] = aiContext;
  if (page?.updated_at) other['article:modified_time'] = page.updated_at;
  if (page?.created_at) other['article:published_time'] = page.created_at;
  other['language'] = 'es-MX';

  return {
    title: fullTitle,
    description: description || undefined,
    keywords: keywords || undefined,
    authors: [{ name: siteName }],
    alternates: {
      canonical,
      languages: { 'es-MX': canonical },
    },
    openGraph: {
      type: 'website',
      siteName,
      title: ogTitle,
      description: ogDescription || undefined,
      url: canonical,
      locale: 'es_MX',
      images: ogImage ? [{ url: ogImage, alt: ogTitle, width: 1200, height: 630 }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription || undefined,
      images: ogImage ? [ogImage] : undefined,
    },
    robots: indexable
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        }
      : { index: false, follow: false },
    other,
  };
}

/** Build minimal metadata for a site-not-found / page-not-found state. */
export function buildNotFoundMetadata(): Metadata {
  return {
    title: 'Not Found',
    robots: { index: false, follow: false },
  };
}
