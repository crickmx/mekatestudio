import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import {
  applyChangesToPage,
  generateNewPage,
  type SiteContext,
  type SitePageContext,
  type SiteChangePlan,
} from '@/lib/ai/tasks/generate-site-changes';
import { normalizeBlocks } from '@/lib/blocks/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = any;

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const supabase: DB = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: `Bearer ${token}` } } },
    );

    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { siteId, plan, prompt } = await req.json() as {
      siteId: string;
      plan: SiteChangePlan;
      prompt: string;
    };

    if (!siteId || !prompt) {
      return NextResponse.json({ error: 'siteId y prompt son requeridos' }, { status: 400 });
    }

    // Fetch site
    const { data: site } = await supabase
      .from('sites').select('*').eq('id', siteId).eq('user_id', user.id).maybeSingle();
    if (!site) return NextResponse.json({ error: 'Sitio no encontrado' }, { status: 404 });

    // Fetch all pages
    const { data: rawPages } = await supabase
      .from('pages').select('*').eq('site_id', siteId).order('sort_order');

    const pages: SitePageContext[] = (rawPages ?? []).map((p: DB) => ({
      id: p.id as string,
      title: p.title as string,
      slug: p.slug as string,
      blocks: normalizeBlocks(p.blocks),
      meta_title: (p.meta_title ?? '') as string,
      meta_description: (p.meta_description ?? '') as string,
      semantic_keywords: (p.semantic_keywords ?? []) as string[],
    }));

    // Save snapshot BEFORE any changes
    await supabase.from('site_versions').insert({
      site_id: siteId,
      user_id: user.id,
      label: `Antes de: ${prompt.slice(0, 100)}`,
      pages_snapshot: rawPages ?? [],
      site_snapshot: site,
    });

    const context: SiteContext = {
      site: {
        id: site.id, name: site.name, description: site.description,
        primary_color: site.primary_color, secondary_color: site.secondary_color, slug: site.slug,
      },
      pages,
    };

    // ── Apply site-level color/name changes if in plan ────────────────────────
    if (plan?.siteUpdates && Object.keys(plan.siteUpdates).length > 0) {
      await supabase.from('sites')
        .update({ ...plan.siteUpdates, updated_at: new Date().toISOString() })
        .eq('id', siteId);
    }

    // ── Delete pages if requested ─────────────────────────────────────────────
    if (plan?.pagesToDelete?.length) {
      for (const slug of plan.pagesToDelete) {
        const page = pages.find(p => p.slug === slug || p.title === slug);
        if (page) {
          await supabase.from('pages').delete().eq('id', page.id);
        }
      }
    }

    // ── Create new pages if requested ─────────────────────────────────────────
    if (plan?.pagesToCreate?.length) {
      for (const newPageSpec of plan.pagesToCreate) {
        let newPageData = newPageSpec;
        if (!newPageSpec.blocks?.length) {
          newPageData = await generateNewPage(context, newPageSpec.title);
        }
        await supabase.from('pages').insert({
          site_id: siteId,
          title: newPageData.title,
          slug: newPageData.slug,
          blocks: newPageData.blocks,
          meta_title: newPageData.meta_title,
          meta_description: newPageData.meta_description,
          status: 'published',
          sort_order: pages.length + 1,
        });
      }
    }

    // ── Apply content changes to each page via AI ─────────────────────────────
    // Determine which pages need updating
    const affectedPageTitles = new Set(
      plan?.changes?.flatMap(c => c.affectedPages ?? []).map(t => t.toLowerCase()) ?? []
    );
    const shouldUpdateAll = affectedPageTitles.size === 0;

    const pagesToUpdate = pages.filter(p => {
      if (shouldUpdateAll) return true;
      return affectedPageTitles.has(p.title.toLowerCase()) ||
             affectedPageTitles.has(p.slug.toLowerCase());
    });

    let pagesUpdated = 0;
    for (const page of pagesToUpdate) {
      try {
        const result = await applyChangesToPage(page, context, prompt);
        const { error } = await supabase.from('pages').update({
          blocks: result.blocks,
          meta_title: result.meta_title,
          meta_description: result.meta_description,
          semantic_keywords: result.semantic_keywords,
          updated_at: new Date().toISOString(),
        }).eq('id', page.id);

        if (error) {
          console.error(`Error updating page ${page.id}:`, error.message);
        } else {
          pagesUpdated++;
        }
      } catch (pageErr) {
        console.error(`AI failed for page ${page.title}:`, pageErr);
      }
    }

    return NextResponse.json({ success: true, pagesUpdated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
