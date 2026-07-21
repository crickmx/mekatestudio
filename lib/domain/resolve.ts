import { createClient } from '@/lib/supabase/server';
import type { Site, Page } from '@/lib/supabase/types';
import { normalizeDomain, stripWww, isPlatformHost } from './utils';

type SiteWithPages = {
  site: Site;
  pages: Page[];
};

export async function resolveSiteBySlug(
  slug: string,
  { publishedOnly = true } = {}
): Promise<SiteWithPages | null> {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query = (sb.from('sites') as any).select('*').eq('slug', slug);
  if (publishedOnly) query = query.eq('status', 'published');
  const { data: siteRaw } = await query.maybeSingle();

  if (!siteRaw) return null;
  const site = siteRaw as Site;

  return { site, pages: await fetchPublishedPages(site.id) };
}

/**
 * Resolve a site by custom domain using the site_domains table.
 * Tries the full host and the www-stripped version.
 */
export async function resolveSiteByDomain(
  host: string
): Promise<SiteWithPages | null> {
  if (isPlatformHost(host)) return null;

  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };
  const normalized = normalizeDomain(host);
  const stripped = stripWww(normalized);
  const withWww = `www.${stripped}`;

  // Look up in site_domains (verified only)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: domainRow } = await (sb.from('site_domains') as any)
    .select('site_id')
    .in('normalized_domain', [normalized, stripped, withWww])
    .eq('status', 'verified')
    .maybeSingle();

  if (!domainRow) {
    // Fallback: check legacy custom_domain field on sites
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: siteRaw } = await (sb.from('sites') as any)
      .select('*')
      .or(`custom_domain.eq.${normalized},custom_domain.eq.${stripped},custom_domain.eq.${withWww}`)
      .eq('status', 'published')
      .maybeSingle();

    if (!siteRaw) return null;
    const site = siteRaw as Site;
    return { site, pages: await fetchPublishedPages(site.id) };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: siteRaw } = await (sb.from('sites') as any)
    .select('*')
    .eq('id', domainRow.site_id)
    .eq('status', 'published')
    .maybeSingle();

  if (!siteRaw) return null;
  const site = siteRaw as Site;
  return { site, pages: await fetchPublishedPages(site.id) };
}

/**
 * Central resolver used in public pages.
 */
export async function resolveSite(
  host: string,
  slug: string,
  { publishedOnly = true } = {}
): Promise<SiteWithPages | null> {
  if (!isPlatformHost(host)) {
    return resolveSiteByDomain(host);
  }
  return resolveSiteBySlug(slug, { publishedOnly });
}

export async function fetchPublishedPages(siteId: string): Promise<Page[]> {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (sb.from('pages') as any)
    .select('*')
    .eq('site_id', siteId)
    .eq('status', 'published')
    .order('sort_order', { ascending: true });

  return (data ?? []) as Page[];
}

export async function fetchAllPages(siteId: string): Promise<Page[]> {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (sb.from('pages') as any)
    .select('*')
    .eq('site_id', siteId)
    .order('sort_order', { ascending: true });

  return (data ?? []) as Page[];
}

/**
 * Get the primary verified domain for a site (for canonical URLs).
 * Returns null if none set.
 */
export async function getPrimaryDomain(siteId: string): Promise<string | null> {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (sb.from('site_domains') as any)
    .select('normalized_domain')
    .eq('site_id', siteId)
    .eq('status', 'verified')
    .eq('is_primary', true)
    .maybeSingle();

  return data?.normalized_domain ?? null;
}
