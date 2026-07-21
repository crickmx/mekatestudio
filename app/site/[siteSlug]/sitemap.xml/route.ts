import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { Site, Page } from '@/lib/supabase/types';
import { siteBaseUrl } from '@/lib/domain/urls';

export async function GET(
  _request: Request,
  { params }: { params: { siteSlug: string } }
) {
  const supabase = createClient();
  const sb = supabase as unknown as { from: (t: string) => unknown };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: siteRaw } = await (sb.from('sites') as any)
    .select('*')
    .eq('slug', params.siteSlug)
    .eq('status', 'published')
    .maybeSingle();

  if (!siteRaw) {
    return new NextResponse('Not found', { status: 404 });
  }

  const site = siteRaw as Site;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: pagesRaw } = await (sb.from('pages') as any)
    .select('slug, updated_at, status, sort_order')
    .eq('site_id', site.id)
    .eq('status', 'published')
    .order('sort_order', { ascending: true });

  const pages = (pagesRaw ?? []) as Pick<Page, 'slug' | 'updated_at' | 'status' | 'sort_order'>[];
  const base = siteBaseUrl(site);
  const now = new Date().toISOString();

  const priorityMap: Record<string, string> = {
    home: '1.0',
    servicios: '0.9',
    services: '0.9',
    contacto: '0.85',
    contact: '0.85',
    nosotros: '0.8',
    about: '0.8',
    faq: '0.75',
    preguntas: '0.75',
  };

  const changefreqMap: Record<string, string> = {
    home: 'weekly',
    contacto: 'monthly',
    contact: 'monthly',
  };

  const urls = pages.map(page => {
    const loc = page.slug === 'home' ? base : `${base}/${page.slug}`;
    const priority = priorityMap[page.slug] ?? '0.7';
    const changefreq = changefreqMap[page.slug] ?? 'weekly';
    const lastmod = page.updated_at ? new Date(page.updated_at).toISOString() : now;

    return `
  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
