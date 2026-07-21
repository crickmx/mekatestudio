import type { AISeoGeoRequest } from '../schemas';

export function buildSeoGeoSystemPrompt(): string {
  return `Eres el especialista SEO y GEO de AI Website OS.
Generas metadatos SEO optimizados y señales GEO para aparecer en buscadores tradicionales y en respuestas de ChatGPT, Gemini, Perplexity y Google AI Overviews.
REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido.`;
}

export function buildSeoGeoUserPrompt(req: AISeoGeoRequest): string {
  return `Genera SEO y GEO completos para esta página:

SITIO: ${req.siteContext.name}
DESCRIPCIÓN: ${req.siteContext.description}
INDUSTRIA: ${req.siteContext.industry}
${req.siteContext.location ? `UBICACIÓN: ${req.siteContext.location}` : ''}

TÍTULO DE LA PÁGINA: ${req.pageTitle}
CONTENIDO RESUMIDO: ${req.pageContent.substring(0, 1000)}

Devuelve exactamente este JSON:
{
  "seo": {
    "meta_title": "string (max 60 chars, incluye keyword principal + nombre del sitio)",
    "meta_description": "string (max 160 chars, incluye keyword + llamada a la acción)",
    "og_title": "string (atractivo para redes sociales)",
    "og_description": "string (genera curiosidad al compartir)",
    "canonical_url": ""
  },
  "geo": {
    "semantic_keywords": ["5-10 keywords semánticas relacionadas"],
    "topical_entities": ["5-8 entidades, marcas, conceptos clave"],
    "ai_summary": "Resumen claro de qué trata esta página (max 300 chars, responde WHO/WHAT/WHY)",
    "ai_context": "Contexto adicional para IA: a quién va dirigido, qué problema resuelve",
    "content_topics": ["3-6 temas principales que cubre esta página"],
    "answer_snippets": ["2-3 respuestas directas a preguntas frecuentes sobre este tema"],
    "faq_suggestions": [
      { "question": "Pregunta específica que los usuarios hacen a Google/AI", "answer": "Respuesta directa y útil" }
    ],
    "llm_friendly_summary": "Resumen en formato que los LLMs pueden citar directamente: ${req.siteContext.name} es... que ofrece... especialmente para... ubicado en..."
  }
}`;
}
