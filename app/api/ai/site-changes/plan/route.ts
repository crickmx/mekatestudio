import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { generateSiteChangePlan } from '@/lib/ai/tasks/generate-site-changes';
import { normalizeBlocks } from '@/lib/blocks/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type DB = any;

export const maxDuration = 25;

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

    const { siteId, prompt } = await req.json();
    if (!siteId || !prompt?.trim()) {
      return NextResponse.json({ error: 'siteId y prompt son requeridos' }, { status: 400 });
    }

    const { data: site } = await supabase
      .from('sites').select('*').eq('id', siteId).eq('user_id', user.id).maybeSingle();

    if (!site) return NextResponse.json({ error: 'Sitio no encontrado' }, { status: 404 });

    const { data: pages } = await supabase
      .from('pages')
      .select('id, title, slug, blocks, meta_title, meta_description, semantic_keywords')
      .eq('site_id', siteId)
      .order('sort_order');

    const normalizedPages = (pages ?? []).map((p: DB) => ({
      id: p.id as string,
      title: p.title as string,
      slug: p.slug as string,
      blocks: normalizeBlocks(p.blocks),
      meta_title: (p.meta_title ?? '') as string,
      meta_description: (p.meta_description ?? '') as string,
      semantic_keywords: (p.semantic_keywords ?? []) as string[],
    }));

    const context = {
      site: {
        id: site.id, name: site.name, description: site.description,
        primary_color: site.primary_color, secondary_color: site.secondary_color, slug: site.slug,
      },
      pages: normalizedPages,
    };

    const plan = await generateSiteChangePlan(context, prompt.trim());

    return NextResponse.json({ plan });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
