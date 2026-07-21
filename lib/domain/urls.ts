import type { Site, Page } from '@/lib/supabase/types';
import { normalizeDomain } from './utils';

const platformBase = (): string =>
  (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

/**
 * Returns the public base URL for a site.
 * Priority: primaryDomain override → custom_domain → platform /site/[slug]
 */
export function siteBaseUrl(
  site: Pick<Site, 'slug' | 'custom_domain'>,
  primaryDomain?: string | null
): string {
  const domain = primaryDomain ?? site.custom_domain;
  if (domain) {
    return `https://${normalizeDomain(domain)}`;
  }
  return `${platformBase()}/site/${site.slug}`;
}

/**
 * Returns the canonical URL for a specific page.
 * Respects the page's manual canonical_url override.
 */
export function pageCanonicalUrl(
  site: Pick<Site, 'slug' | 'custom_domain'>,
  page: Pick<Page, 'slug' | 'canonical_url'>,
  primaryDomain?: string | null
): string {
  if (page.canonical_url) return page.canonical_url;
  const base = siteBaseUrl(site, primaryDomain);
  return page.slug === 'home' ? base : `${base}/${page.slug}`;
}

/**
 * Returns the href for a page link inside the site's navigation.
 */
export function pageNavHref(
  site: Pick<Site, 'slug' | 'custom_domain'>,
  page: Pick<Page, 'slug'>,
  onCustomDomain = false
): string {
  if (onCustomDomain) {
    return page.slug === 'home' ? '/' : `/${page.slug}`;
  }
  return page.slug === 'home'
    ? `/site/${site.slug}`
    : `/site/${site.slug}/${page.slug}`;
}

export function sitemapUrl(
  site: Pick<Site, 'slug' | 'custom_domain'>,
  primaryDomain?: string | null
): string {
  const domain = primaryDomain ?? site.custom_domain;
  if (domain) {
    return `https://${normalizeDomain(domain)}/sitemap.xml`;
  }
  return `${platformBase()}/site/${site.slug}/sitemap.xml`;
}

export function robotsUrl(
  site: Pick<Site, 'slug' | 'custom_domain'>,
  primaryDomain?: string | null
): string {
  const domain = primaryDomain ?? site.custom_domain;
  if (domain) {
    return `https://${normalizeDomain(domain)}/robots.txt`;
  }
  return `${platformBase()}/site/${site.slug}/robots.txt`;
}
