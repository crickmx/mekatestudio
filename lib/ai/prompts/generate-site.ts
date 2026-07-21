import type { AISiteBrief } from '../schemas';

export function buildGenerateSiteSystemPrompt(): string {
  return `Eres el motor de generación de sitios web de AI Website OS.
Generas propuestas completas de sitios web en JSON estructurado.
REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido. Sin texto adicional, sin markdown, sin explicaciones.`;
}

export function buildGenerateSiteUserPrompt(brief: AISiteBrief): string {
  const brand = brief.brandAssets;
  const brandSection = brand ? `
IDENTIDAD DE MARCA:
${brand.logoUrl ? `- Logo URL: ${brand.logoUrl}` : ''}
${brand.logoDarkUrl ? `- Logo oscuro: ${brand.logoDarkUrl}` : ''}
${brand.tagline ? `- Tagline: "${brand.tagline}"` : ''}
${brand.mission ? `- Misión/Propuesta de valor: ${brand.mission}` : ''}
${brand.adjectives?.length ? `- Adjetivos de marca: ${brand.adjectives.join(', ')}` : ''}
${brand.visualStyle ? `- Estilo visual: ${brand.visualStyle}` : ''}
${brand.fontPrimary ? `- Tipografía principal: ${brand.fontPrimary}` : ''}
${brand.fontSecondary ? `- Tipografía secundaria: ${brand.fontSecondary}` : ''}
${brand.colorPalette?.length ? `- Paleta de colores: ${brand.colorPalette.map(c => `${c.name} ${c.hex} (${c.role})`).join(', ')}` : ''}
${brand.brandFiles?.length ? `- Archivos de marca (usa estos como imageUrl en bloques, la IA debe inferir su propósito por nombre de archivo):\n${brand.brandFiles.map(f => `  • ${f.filename} (${f.mimeType}): ${f.url}`).join('\n')}` : ''}
INSTRUCCIÓN: Utiliza los colores de la paleta de marca, el logo y el estilo visual definidos arriba. Para archivos de tipo imagen, úsalos directamente como imageUrl en los bloques image_text. El primer archivo que parezca un logo úsalo como logo del sitio.` : '';

  return `Genera un sitio web completo basado en este brief:

PROMPT DEL USUARIO:
${brief.prompt}

${brief.businessName ? `NOMBRE DEL NEGOCIO: ${brief.businessName}` : ''}
${brief.industry ? `INDUSTRIA: ${brief.industry}` : ''}
${brief.targetAudience ? `PÚBLICO OBJETIVO: ${brief.targetAudience}` : ''}
${brief.services?.length ? `SERVICIOS: ${brief.services.join(', ')}` : ''}
${brief.location ? `UBICACIÓN: ${brief.location}` : ''}
${brief.tone ? `TONO: ${brief.tone}` : ''}
${brief.goal ? `OBJETIVO: ${brief.goal}` : ''}
${brief.visualStyle ? `ESTILO VISUAL: ${brief.visualStyle}` : ''}
${brief.imageStyle ? `ESTILO DE IMÁGENES: ${brief.imageStyle}` : ''}
${brandSection}

INSTRUCCIONES:
1. Genera mínimo 5 páginas: home, servicios, nosotros, contacto + al menos 1 adicional relevante al negocio.
2. Cada página debe tener mínimo 3 bloques variados y relevantes.
3. Usa bloques reales con contenido específico al negocio — no genérico.
4. Para imageUrl en bloques image_text, usa imágenes de marca si están disponibles arriba, si no usa URLs de Pexels relevantes.
5. ${brand?.colorPalette?.length ? 'Usa los colores de la paleta de marca definida arriba en vez de generar nuevos.' : 'Genera colores coherentes con la industria y tono solicitado (en formato hex #RRGGBB).'}
6. El sitemap debe reflejar la jerarquía real del sitio.
7. Genera navigation completa con mainMenu y footerMenu.
8. Para bloques hero, usa align: "center" para landing pages y "left" para páginas internas.

SCHEMA DE RESPUESTA REQUERIDO (devuelve exactamente este formato JSON):
{
  "site": {
    "name": "string",
    "slug": "slug-url-friendly",
    "description": "string (150-200 chars)",
    "industry": "string",
    "targetAudience": "string",
    "tone": "string",
    "primaryColor": "#RRGGBB",
    "secondaryColor": "#RRGGBB",
    "accentColor": "#RRGGBB"
  },
  "navigation": {
    "mainMenu": [{ "label": "string", "slug": "string", "children": [] }],
    "footerMenu": [{ "label": "string", "slug": "string" }],
    "breadcrumbs": [{ "label": "string", "slug": "string" }]
  },
  "siteArchitecture": {
    "sitemap": [{ "title": "string", "slug": "string", "children": [] }],
    "seoClusters": [{ "topic": "string", "pages": [], "keywords": [] }],
    "geoClusters": [{ "topic": "string", "entities": [], "summary": "string" }],
    "internalLinks": [{ "from": "string", "to": "string", "anchorText": "string" }],
    "entities": ["string"],
    "keywords": ["string"]
  },
  "pages": [
    {
      "title": "string",
      "slug": "string",
      "parentSlug": null,
      "menuLabel": "string",
      "pageType": "home|services|about|contact|landing|blog|faq|team|portfolio|pricing",
      "status": "published",
      "blocks": [
        {
          "type": "hero",
          "data": {
            "eyebrow": "string",
            "title": "string",
            "subtitle": "string",
            "primaryButtonText": "string",
            "primaryButtonUrl": "/contacto",
            "align": "center"
          }
        }
      ],
      "seo": {
        "meta_title": "string (max 60 chars)",
        "meta_description": "string (max 160 chars)",
        "og_title": "string",
        "og_description": "string",
        "canonical_url": ""
      },
      "geo": {
        "semantic_keywords": ["string"],
        "topical_entities": ["string"],
        "ai_summary": "string (max 300 chars)",
        "ai_context": "string",
        "content_topics": ["string"]
      },
      "imagePlan": [
        {
          "blockType": "hero",
          "purpose": "hero_image",
          "prompt": "Descripción detallada para generar la imagen",
          "style": "${brief.imageStyle ?? 'fotorealista profesional'}",
          "placement": "backgroundImage"
        }
      ],
      "sort_order": 0
    }
  ]
}`;
}
