import type { AIPageBrief } from '../schemas';

export function buildGeneratePageSystemPrompt(): string {
  return `Eres el motor de generación de páginas web de AI Website OS.
Generas páginas individuales en JSON estructurado con bloques editables.
REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido. Sin texto adicional.`;
}

export function buildGeneratePageUserPrompt(brief: AIPageBrief): string {
  const brand = brief.siteContext.brandAssets;
  const brandSection = brand ? `
IDENTIDAD DE MARCA:
${brand.tagline ? `- Tagline: "${brand.tagline}"` : ''}
${brand.mission ? `- Misión: ${brand.mission}` : ''}
${brand.adjectives?.length ? `- Adjetivos: ${brand.adjectives.join(', ')}` : ''}
${brand.visualStyle ? `- Estilo visual: ${brand.visualStyle}` : ''}
${brand.fontPrimary ? `- Tipografía: ${brand.fontPrimary}` : ''}
${brand.colorPalette?.length ? `- Paleta: ${brand.colorPalette.map(c => `${c.name} ${c.hex}`).join(', ')}` : ''}
${brand.brandFiles?.length ? `- Archivos de marca:\n${brand.brandFiles.map(f => `  • ${f.filename}: ${f.url}`).join('\n')}` : ''}` : '';

  return `Genera una página web completa para el siguiente sitio:

SITIO: ${brief.siteContext.name}
DESCRIPCIÓN DEL SITIO: ${brief.siteContext.description}
INDUSTRIA: ${brief.siteContext.industry}
COLOR PRINCIPAL: ${brief.siteContext.primaryColor}
TONO: ${brief.siteContext.tone}
${brandSection}

PETICIÓN DE LA PÁGINA:
${brief.pagePrompt}

${brief.pageType ? `TIPO DE PÁGINA: ${brief.pageType}` : ''}

Genera mínimo 3 bloques variados y relevantes.
Para imageUrl usa imágenes de marca si están disponibles arriba, si no usa URLs de Pexels relevantes a la industria.

Devuelve este JSON exacto:
{
  "title": "string",
  "slug": "slug-url-friendly",
  "menuLabel": "string",
  "pageType": "string",
  "blocks": [{ "type": "string", "data": {} }],
  "seo": {
    "meta_title": "string",
    "meta_description": "string",
    "og_title": "string",
    "og_description": "string",
    "canonical_url": ""
  },
  "geo": {
    "semantic_keywords": [],
    "topical_entities": [],
    "ai_summary": "string",
    "ai_context": "string",
    "content_topics": []
  },
  "imagePlan": [
    { "blockType": "string", "purpose": "string", "prompt": "string", "style": "fotorealista profesional", "placement": "string" }
  ]
}`;
}
