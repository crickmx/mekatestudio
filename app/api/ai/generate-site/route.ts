import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { chatCompletion, MODEL, estimateCost } from '@/lib/ai/openai-client';
import { buildSiteStructureSystemPrompt, buildSiteStructureUserPrompt } from '@/lib/ai/prompts/generate-site-structure';
import { logGeneration } from '@/lib/ai/utils/log-generation';
import type { AISiteBrief, AIGeneratedSite } from '@/lib/ai/schemas';

export const maxDuration = 25;

function safeParseJSON(raw: string): unknown {
  // Strip markdown fences if present
  const stripped = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  // Attempt parse; if truncated, try to close open structures
  try {
    return JSON.parse(stripped);
  } catch {
    // Try to salvage truncated JSON by closing unclosed structures
    let attempt = stripped;
    const opens = (attempt.match(/\{/g) ?? []).length - (attempt.match(/\}/g) ?? []).length;
    const opens2 = (attempt.match(/\[/g) ?? []).length - (attempt.match(/\]/g) ?? []).length;
    // Remove trailing comma before adding closers
    attempt = attempt.replace(/,\s*$/, '');
    attempt += ']'.repeat(Math.max(opens2, 0)) + '}'.repeat(Math.max(opens, 0));
    return JSON.parse(attempt);
  }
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

function getSupabaseClient(authToken?: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  if (serviceKey) return createClient(supabaseUrl, serviceKey);
  return createClient(supabaseUrl, anonKey, {
    global: { headers: authToken ? { Authorization: `Bearer ${authToken}` } : {} },
  });
}

// POST: Generate site structure only (fast, < 20s)
export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY no está configurada en el servidor.' },
        { status: 500 },
      );
    }

    const body = await req.json() as { brief: AISiteBrief; userId?: string };
    if (!body.brief?.prompt) {
      return NextResponse.json({ error: 'Se requiere un prompt.' }, { status: 400 });
    }

    const system = buildSiteStructureSystemPrompt();
    const user = buildSiteStructureUserPrompt(body.brief);

    const result = await chatCompletion(system, user, {
      maxTokens: 10000,
      temperature: 0.7,
      responseFormat: 'json_object',
    });

    let parsed: AIGeneratedSite;
    try {
      parsed = safeParseJSON(result.content) as AIGeneratedSite;
    } catch {
      throw new Error('La IA devolvió una respuesta con formato inválido. Intenta de nuevo.');
    }

    // Repair slugs
    if (parsed.site?.slug) parsed.site.slug = repairSlug(parsed.site.slug);
    const slugsSeen = new Set<string>();
    if (Array.isArray(parsed.pages)) {
      parsed.pages = parsed.pages.map((p, i) => {
        const slug = repairSlug(p.slug || repairSlug(p.title));
        const unique = slugsSeen.has(slug) ? `${slug}-${i + 1}` : slug;
        slugsSeen.add(unique);
        return { ...p, slug: unique, sort_order: i, status: 'published' as const, blocks: [], seo: { meta_title: p.title, meta_description: '', og_title: p.title, og_description: '', canonical_url: '' }, geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] }, imagePlan: [] };
      });
      // Ensure home exists
      if (!parsed.pages.some(p => ['home', 'inicio'].includes(p.slug))) {
        parsed.pages[0].slug = 'home';
      }
    }

    const costEstimate = estimateCost(result.model, result.inputTokens, result.outputTokens);
    await logGeneration({
      userId: body.userId,
      taskType: 'generate_site',
      model: result.model,
      promptSummary: body.brief.prompt,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costEstimate,
      status: 'success',
    }).catch(() => {});

    return NextResponse.json({ site: parsed, meta: { model: result.model, costEstimate } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido al generar el sitio.';
    await logGeneration({
      taskType: 'generate_site',
      model: MODEL,
      promptSummary: 'error',
      inputTokens: 0,
      outputTokens: 0,
      costEstimate: 0,
      status: 'error',
      errorMessage: message,
    }).catch(() => {});
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PUT: Save site + pages to DB
export async function PUT(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const authToken = authHeader?.replace('Bearer ', '');

    const body = await req.json() as {
      site: AIGeneratedSite;
      brief: AISiteBrief;
      userId: string;
      imageStyle?: string;
    };

    if (!body.site || !body.userId) {
      return NextResponse.json({ error: 'Se requieren site y userId.' }, { status: 400 });
    }

    const supabase = getSupabaseClient(authToken);
    const { site, brief } = body;

    // Deduplicate slug — append random suffix if already taken
    let finalSlug = site.site.slug;
    const { data: existing } = await supabase
      .from('sites')
      .select('id')
      .eq('slug', finalSlug)
      .maybeSingle();
    if (existing) {
      finalSlug = `${finalSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }

    const { data: siteData, error: siteError } = await supabase
      .from('sites')
      .insert({
        user_id: body.userId,
        name: site.site.name,
        slug: finalSlug,
        description: site.site.description,
        primary_color: site.site.primaryColor,
        secondary_color: site.site.secondaryColor,
        logo_url: brief.brandAssets?.logoUrl ?? '',
        status: 'published',
        generation_prompt: brief.prompt,
        phone: site.site.phone || brief.phone || '',
        whatsapp: site.site.whatsapp || brief.whatsapp || '',
        email: site.site.email || brief.email || '',
        address: site.site.address || brief.address || '',
        social_networks: site.site.socialNetworks ?? [],
        nav_metadata: {
          mainMenu: site.navigation?.mainMenu ?? [],
          footerColumns: site.navigation?.footerColumns ?? [],
        },
        ai_metadata: {
          model: MODEL,
          created_at: new Date().toISOString(),
          prompt_summary: brief.prompt.substring(0, 300),
          image_style: body.imageStyle ?? 'fotorealista-profesional',
          generation_mode: 'openai',
          industry: site.site.industry,
          tone: site.site.tone,
          site_architecture: site.siteArchitecture,
        },
        brand_assets: brief.brandAssets ?? null,
      })
      .select('id')
      .single();

    if (siteError || !siteData) {
      throw new Error(siteError?.message ?? 'No se pudo crear el sitio.');
    }

    const siteId = siteData.id as string;

    const pageInserts = site.pages.map(page => ({
      site_id: siteId,
      title: page.title,
      slug: page.slug,
      parent_slug: page.parentSlug ?? null,
      blocks: page.blocks ?? [],
      status: page.status ?? 'published',
      sort_order: page.sort_order,
      meta_title: page.seo?.meta_title ?? page.title,
      meta_description: page.seo?.meta_description ?? '',
      og_title: page.seo?.og_title ?? page.title,
      og_description: page.seo?.og_description ?? '',
      canonical_url: page.seo?.canonical_url ?? '',
      semantic_keywords: page.geo?.semantic_keywords ?? [],
      topical_entities: page.geo?.topical_entities ?? [],
      ai_summary: page.geo?.ai_summary ?? '',
      ai_context: page.geo?.ai_context ?? '',
      content_topics: page.geo?.content_topics ?? [],
    }));

    const { error: pagesError } = await supabase.from('pages').insert(pageInserts);
    if (pagesError) throw new Error(pagesError.message);

    return NextResponse.json({ siteId });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al crear el sitio.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
