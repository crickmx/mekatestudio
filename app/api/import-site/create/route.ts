import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { segmentPageIntoVisualBlocks } from '@/lib/import/segment-page-into-visual-blocks';
import type { ExtractedPage } from '@/lib/import/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface CreateImportPayload {
  siteName: string;
  siteSlug: string;
  primaryColor: string;
  secondaryColor: string;
  selectedPages: Array<{
    url: string;
    title: string;
    slug: string;
    extractedPage: ExtractedPage;
  }>;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&#\d+;/g, ' ')
    .replace(/&[a-zA-Z]+;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanTitle(raw: string): string {
  const decoded = decodeEntities(raw);
  return decoded.replace(/\s*[-|–—]\s*[^-|–—]{2,50}$/, '').trim() || decoded;
}

function toSlug(str: string) {
  return decodeEntities(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();
}

/** Convert URL path to a short, clean page slug */
function urlPathToSlug(url: string): string {
  try {
    const parts = new URL(url).pathname
      .split('/')
      .map(p => p.trim())
      .filter(p => p.length > 0 && p !== 'index' && !/\.(html|htm|php|asp)$/i.test(p));
    if (parts.length === 0) return 'inicio';
    return toSlug(parts[parts.length - 1]) || 'inicio';
  } catch {
    return 'pagina';
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: CreateImportPayload = await req.json();
    const { siteName, siteSlug, primaryColor, secondaryColor, selectedPages } = body;

    if (!siteName || !selectedPages?.length) {
      return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
    }
    // Clean the site slug — strip HTML entities and normalize
    const cleanedSiteSlug = siteSlug ? toSlug(siteSlug) : toSlug(siteName);

    const authHeader = req.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '').trim();
    if (!token) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: siteData, error: siteError } = await (supabase as any)
      .from('sites')
      .insert({
        user_id: user.id,
        name: decodeEntities(siteName),
        slug: cleanedSiteSlug,
        description: (selectedPages[0]?.extractedPage?.metaDescription ?? '').slice(0, 300),
        primary_color: primaryColor || '#2563eb',
        secondary_color: secondaryColor || '#64748b',
        status: 'published',
      })
      .select()
      .single();

    if (siteError) {
      return NextResponse.json({
        error: siteError.message.includes('unique')
          ? 'Este slug ya está en uso, elige otro'
          : siteError.message,
      }, { status: 400 });
    }

    for (let i = 0; i < selectedPages.length; i++) {
      const pg = selectedPages[i];
      const { blocks: visualBlocks } = segmentPageIntoVisualBlocks(pg.extractedPage.rawHtml, pg.url);
      const blocks = visualBlocks.map(vb => ({ type: vb.type, data: vb.data }));

      // Generate basic SEO from extracted data
      const rawMetaTitle = pg.extractedPage.ogTitle || pg.extractedPage.title || pg.title;
      const metaTitle = cleanTitle(rawMetaTitle).slice(0, 120);
      const metaDesc = (pg.extractedPage.metaDescription || pg.extractedPage.ogDescription || pg.extractedPage.paragraphs[0] || '').slice(0, 320);
      const rawKeywords = [
        decodeEntities(pg.extractedPage.h1),
        ...pg.extractedPage.headings.filter(h => h.level === 2).map(h => decodeEntities(h.text)),
      ].filter(Boolean).slice(0, 6);
      const keywords = rawKeywords.filter((v, idx, arr) => v && arr.indexOf(v) === idx);

      // Determine clean slug: prefer provided slug, fall back to URL path
      const cleanSlug = toSlug(pg.slug) || urlPathToSlug(pg.url) || `pagina-${i + 1}`;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: pageError } = await (supabase as any).from('pages').insert({
        site_id: siteData.id,
        title: decodeEntities(pg.title) || `Página ${i + 1}`,
        slug: cleanSlug,
        blocks: blocks,
        meta_title: metaTitle,
        meta_description: metaDesc,
        og_title: cleanTitle(pg.extractedPage.ogTitle || metaTitle),
        og_description: (pg.extractedPage.ogDescription || metaDesc).slice(0, 200),
        og_image_url: pg.extractedPage.ogImage || '',
        canonical_url: pg.extractedPage.canonical || pg.url,
        semantic_keywords: keywords,
        topical_entities: [],
        ai_summary: metaDesc.slice(0, 200),
        content_topics: [],
        sort_order: i + 1,
        status: 'published',
      });

      if (pageError) {
        // Don't abort the whole import for a page error, just log
        console.error('[import-site/create] page error:', pageError.message);
      }
    }

    return NextResponse.json({ siteId: siteData.id });
  } catch (e) {
    console.error('[import-site/create]', e);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
