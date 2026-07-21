import { chatCompletion, MODEL } from '@/lib/ai/openai-client';
import type { Block } from '@/lib/blocks/types';

export interface SitePageContext {
  id: string;
  title: string;
  slug: string;
  blocks: Block[];
  meta_title: string;
  meta_description: string;
  semantic_keywords: string[];
}

export interface SiteContext {
  site: {
    id: string;
    name: string;
    description: string;
    primary_color: string;
    secondary_color: string;
    slug: string;
  };
  pages: SitePageContext[];
}

// ── Change plan (preview only — not used for apply) ───────────────────────────

export type ChangeCategory =
  | 'text'
  | 'forms'
  | 'cta_buttons'
  | 'colors'
  | 'seo'
  | 'pages_structure'
  | 'design'
  | 'tone'
  | 'contact';

export interface ChangeItem {
  category: ChangeCategory;
  description: string;
  affectedPages: string[];
  affectedCount: number;
}

export interface SiteChangePlan {
  summary: string;
  changes: ChangeItem[];
  totalAffectedPages: number;
  totalAffectedElements: number;
  // Pages to create (new)
  pagesToCreate?: Array<{
    title: string;
    slug: string;
    blocks: Block[];
    meta_title: string;
    meta_description: string;
  }>;
  // Page slugs to delete
  pagesToDelete?: string[];
  // Updated site-level fields
  siteUpdates?: {
    primary_color?: string;
    secondary_color?: string;
    name?: string;
    description?: string;
  };
  // Per-page updated blocks and SEO (keyed by page id)
  pageUpdates?: Record<string, {
    blocks?: Block[];
    meta_title?: string;
    meta_description?: string;
    semantic_keywords?: string[];
  }>;
}

// ── System prompt ─────────────────────────────────────────────────────────────

const PLAN_SYSTEM_PROMPT = `Eres un editor masivo de sitios web con IA. Tu tarea es analizar el sitio completo y generar un plan detallado de los cambios requeridos.

IMPORTANTE: Solo genera el PLAN (descripción de cambios), NO apliques los cambios todavía.

Responde SOLO con JSON válido (sin markdown):
{
  "summary": "Resumen breve de lo que se va a hacer",
  "changes": [
    {
      "category": "text|forms|cta_buttons|colors|seo|pages_structure|design|tone|contact",
      "description": "Descripción clara del cambio",
      "affectedPages": ["Inicio", "Servicios"],
      "affectedCount": 5
    }
  ],
  "totalAffectedPages": 3,
  "totalAffectedElements": 12
}

Categorías disponibles:
- text: reemplazos de texto, marca, nombres
- forms: emails destino, webhooks, campos de formularios
- cta_buttons: URLs de botones, textos de CTA, WhatsApp
- colors: colores primarios/secundarios del sitio
- seo: meta titles, descriptions, keywords
- pages_structure: agregar/eliminar páginas
- design: fondos, layouts, estilos visuales
- tone: cambio de tono/voz del contenido
- contact: teléfonos, emails, direcciones, WhatsApp`;

const APPLY_SYSTEM_PROMPT = `Eres un editor masivo de sitios web con IA. Tu tarea es aplicar los cambios solicitados a UNA PÁGINA específica del sitio.

Reglas:
- Devuelve el JSON actualizado de la página completa
- Aplica TODOS los cambios del prompt a esta página
- Mantén la estructura de bloques existente a menos que el cambio requiera agregar/eliminar bloques
- Para cambios de texto: reemplaza TODAS las ocurrencias en títulos, subtítulos, cuerpos, botones, formularios
- Para cambios de color: actualiza styleTokens, backgroundImage hints, etc. dentro de los bloques
- Para agregar secciones: agrega el bloque en la posición apropiada
- Para cambios de formulario: actualiza email, webhook, campos
- Para cambios de tono: reescribe los textos con el nuevo tono

Responde SOLO con este JSON (sin markdown):
{
  "blocks": [ ... array completo de bloques actualizado ... ],
  "meta_title": "...",
  "meta_description": "...",
  "semantic_keywords": ["..."]
}`;

// ── Generate change plan (preview) ────────────────────────────────────────────

export async function generateSiteChangePlan(
  context: SiteContext,
  userPrompt: string,
): Promise<SiteChangePlan> {
  const siteInfo = {
    name: context.site.name,
    description: context.site.description,
    primary_color: context.site.primary_color,
    secondary_color: context.site.secondary_color,
    pages: context.pages.map(p => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      meta_title: p.meta_title,
      meta_description: p.meta_description,
      blockTypes: p.blocks.map(b => b.type),
      blockCount: p.blocks.length,
    })),
  };

  const userMsg = `SITIO:
${JSON.stringify(siteInfo, null, 2)}

INSTRUCCIÓN: "${userPrompt}"

Genera el plan de cambios:`;

  const result = await chatCompletion(PLAN_SYSTEM_PROMPT, userMsg, {
    maxTokens: 2000,
    temperature: 0.2,
    responseFormat: 'json_object',
  });

  return JSON.parse(result.content) as SiteChangePlan;
}

// ── Apply changes to a single page via AI ────────────────────────────────────

export interface PageApplyResult {
  pageId: string;
  blocks: Block[];
  meta_title: string;
  meta_description: string;
  semantic_keywords: string[];
}

export async function applyChangesToPage(
  page: SitePageContext,
  siteContext: SiteContext,
  userPrompt: string,
): Promise<PageApplyResult> {
  const pageData = {
    id: page.id,
    title: page.title,
    slug: page.slug,
    blocks: page.blocks,
    meta_title: page.meta_title,
    meta_description: page.meta_description,
    semantic_keywords: page.semantic_keywords,
  };

  const siteInfo = `Sitio: ${siteContext.site.name}
Color primario: ${siteContext.site.primary_color}
Color secundario: ${siteContext.site.secondary_color}
Total páginas: ${siteContext.pages.length}`;

  const userMsg = `${siteInfo}

PÁGINA A EDITAR:
${JSON.stringify(pageData, null, 2)}

INSTRUCCIÓN DEL USUARIO: "${userPrompt}"

Devuelve la página actualizada con todos los cambios aplicados:`;

  const result = await chatCompletion(APPLY_SYSTEM_PROMPT, userMsg, {
    model: MODEL,
    maxTokens: 8000,
    temperature: 0.2,
    responseFormat: 'json_object',
  });

  const parsed = JSON.parse(result.content) as {
    blocks?: Block[];
    meta_title?: string;
    meta_description?: string;
    semantic_keywords?: string[];
  };

  return {
    pageId: page.id,
    blocks: parsed.blocks ?? page.blocks,
    meta_title: parsed.meta_title ?? page.meta_title,
    meta_description: parsed.meta_description ?? page.meta_description,
    semantic_keywords: parsed.semantic_keywords ?? page.semantic_keywords,
  };
}

// ── Generate new page content ─────────────────────────────────────────────────

const NEW_PAGE_SYSTEM_PROMPT = `Eres un generador de páginas web. Crea el contenido de una nueva página basándote en el contexto del sitio y las instrucciones.

Responde SOLO con JSON (sin markdown):
{
  "title": "...",
  "slug": "url-slug",
  "blocks": [ ... ],
  "meta_title": "...",
  "meta_description": "..."
}

Los bloques deben usar estos tipos: hero, text_section, feature_grid, cta, contact_form, faq, image_text, testimonials`;

export async function generateNewPage(
  siteContext: SiteContext,
  pageDescription: string,
): Promise<{ title: string; slug: string; blocks: Block[]; meta_title: string; meta_description: string }> {
  const userMsg = `Sitio: ${siteContext.site.name}
Descripción del sitio: ${siteContext.site.description}
Páginas existentes: ${siteContext.pages.map(p => p.title).join(', ')}

NUEVA PÁGINA A CREAR: "${pageDescription}"`;

  const result = await chatCompletion(NEW_PAGE_SYSTEM_PROMPT, userMsg, {
    maxTokens: 6000,
    temperature: 0.3,
    responseFormat: 'json_object',
  });

  return JSON.parse(result.content);
}
