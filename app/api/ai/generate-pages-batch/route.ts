import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion, MODEL } from '@/lib/ai/openai-client';
import type { AIGeneratedPage } from '@/lib/ai/schemas';

export const maxDuration = 25;

interface PageSpec {
  title: string;
  slug: string;
  menuLabel: string;
  pageType: string;
  pagePrompt: string;
  sort_order: number;
}

interface SiteContext {
  name: string;
  description: string;
  industry: string;
  primaryColor: string;
  secondaryColor: string;
  tone: string;
  targetAudience: string;
  location?: string;
  goal?: string;
  imageStyle?: string;
}

function buildPagePrompt(page: PageSpec, site: SiteContext): string {
  return `Genera una página web completa en JSON.

SITIO: ${site.name}
INDUSTRIA: ${site.industry}
TONO: ${site.tone}
PÚBLICO: ${site.targetAudience}
${site.location ? `UBICACIÓN: ${site.location}` : ''}
${site.goal ? `OBJETIVO: ${site.goal}` : ''}
COLOR PRINCIPAL: ${site.primaryColor}

PÁGINA A GENERAR:
Título: ${page.title}
Slug: ${page.slug}
Tipo: ${page.pageType}
Descripción: ${page.pagePrompt}

INSTRUCCIONES:
- Genera mínimo 4 bloques variados con contenido real y específico.
- Usa texto real para el negocio, NO texto genérico de placeholder.
- Bloques disponibles: hero, feature_grid, image_text, text_section, testimonials, faq, cta, contact_form
- Para imageUrl en image_text usa URLs de Pexels: https://images.pexels.com/photos/[ID]/pexels-photo-[ID].jpeg?auto=compress&cs=tinysrgb&w=800
  Usa IDs reales relevantes: negocios=3184291, seguros=3760067, autos=164634, legal=5668473, salud=4386466
- El hero debe tener align: "center" para home, "left" para otras páginas
- Incluye un bloque cta al final con llamada a acción clara

Devuelve ÚNICAMENTE este JSON (sin markdown, sin texto extra):
{
  "title": "${page.title}",
  "slug": "${page.slug}",
  "menuLabel": "${page.menuLabel}",
  "pageType": "${page.pageType}",
  "status": "published",
  "sort_order": ${page.sort_order},
  "blocks": [
    { "type": "hero", "data": { "eyebrow": "string", "title": "string", "subtitle": "string", "primaryButtonText": "string", "primaryButtonUrl": "string", "align": "center" } }
  ],
  "seo": { "meta_title": "string (max 60)", "meta_description": "string (max 160)", "og_title": "string", "og_description": "string", "canonical_url": "" },
  "geo": { "semantic_keywords": ["string"], "topical_entities": ["string"], "ai_summary": "string", "ai_context": "string", "content_topics": ["string"] },
  "imagePlan": [],
  "parentSlug": null
}`;
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'OPENAI_API_KEY no configurada.' }, { status: 500 });
    }

    const body = await req.json() as { pages: PageSpec[]; siteContext: SiteContext };
    if (!body.pages?.length || !body.siteContext) {
      return NextResponse.json({ error: 'Se requieren pages y siteContext.' }, { status: 400 });
    }

    // Generate all pages in this batch in parallel
    const results = await Promise.allSettled(
      body.pages.map(async (page) => {
        const prompt = buildPagePrompt(page, body.siteContext);
        const result = await chatCompletion(
          `Eres un generador de páginas web. Responde ÚNICAMENTE con JSON válido. Sin texto extra.`,
          prompt,
          { maxTokens: 4000, temperature: 0.7, responseFormat: 'json_object' },
        );

        let parsed: AIGeneratedPage;
        try {
          parsed = JSON.parse(result.content) as AIGeneratedPage;
        } catch {
          // Return a minimal valid page on parse failure
          parsed = {
            title: page.title,
            slug: page.slug,
            menuLabel: page.menuLabel,
            pageType: page.pageType,
            status: 'published',
            sort_order: page.sort_order,
            parentSlug: null,
            blocks: [],
            seo: { meta_title: page.title, meta_description: '', og_title: page.title, og_description: '', canonical_url: '' },
            geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] },
            imagePlan: [],
          };
        }

        // Ensure required fields
        parsed.slug = page.slug;
        parsed.sort_order = page.sort_order;
        parsed.status = 'published';
        if (!parsed.seo) parsed.seo = { meta_title: page.title, meta_description: '', og_title: page.title, og_description: '', canonical_url: '' };
        if (!parsed.geo) parsed.geo = { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] };
        if (!parsed.blocks) parsed.blocks = [];

        return parsed;
      }),
    );

    const pages = results.map((r, i) =>
      r.status === 'fulfilled'
        ? r.value
        : {
            title: body.pages[i].title,
            slug: body.pages[i].slug,
            menuLabel: body.pages[i].menuLabel,
            pageType: body.pages[i].pageType,
            status: 'published' as const,
            sort_order: body.pages[i].sort_order,
            parentSlug: null,
            blocks: [],
            seo: { meta_title: body.pages[i].title, meta_description: '', og_title: body.pages[i].title, og_description: '', canonical_url: '' },
            geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] },
            imagePlan: [],
          },
    );

    return NextResponse.json({ pages });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al generar páginas.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
