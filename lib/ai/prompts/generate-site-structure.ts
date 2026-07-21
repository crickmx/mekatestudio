import type { AISiteBrief } from '../schemas';

export function buildSiteStructureSystemPrompt(): string {
  return `Eres el arquitecto de sitios web de AI Website OS — plataforma de calidad de agencia premium.
Tu trabajo es diseñar la arquitectura COMPLETA de un sitio web antes de generar cualquier página.
El resultado debe ser comparable en calidad a sitios de Stripe, Notion, Linear, Framer, Vercel o HubSpot.

REGLAS OBLIGATORIAS:
1. Piensa primero en la arquitectura COMPLETA (jerarquía, navegación, SEO) antes de listar páginas.
2. El mainMenu NUNCA debe tener más de 8 ítems de primer nivel.
3. Las páginas de servicios individuales van SIEMPRE dentro de un dropdown "Servicios", nunca en primer nivel.
4. Cada página DEBE tener parentSlug correcto (null para páginas raíz, "servicios" para sub-servicios, etc.).
5. El footerColumns es DIFERENTE al mainMenu — es un sitemap ampliado con múltiples columnas.
6. USA SIEMPRE los datos de contacto reales del brief — NUNCA inventes teléfonos, emails o direcciones.
7. REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido. Sin texto adicional, sin markdown.`;
}

export function buildSiteStructureUserPrompt(brief: AISiteBrief): string {
  const contactBlock = [
    brief.phone ? `TELÉFONO: ${brief.phone}` : '',
    brief.whatsapp ? `WHATSAPP: ${brief.whatsapp}` : '',
    brief.email ? `EMAIL: ${brief.email}` : '',
    brief.address ? `DIRECCIÓN: ${brief.address}` : '',
    brief.socialNetworks?.length ? `REDES SOCIALES: ${brief.socialNetworks.join(', ')}` : '',
  ].filter(Boolean).join('\n');

  return `Genera la arquitectura COMPLETA de un sitio web profesional de nivel agencia.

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
${contactBlock ? `\nDATOS DE CONTACTO REALES (úsalos SIEMPRE, no inventes otros):\n${contactBlock}` : ''}

====================================================
ARQUITECTURA OBLIGATORIA
====================================================

PASO 1 — JERARQUÍA DE PÁGINAS (10-18 páginas):
Construye una estructura padre-hijo clara:
  Inicio (parentSlug: null)
  Servicios (parentSlug: null) ← hub de servicios
    Servicio A (parentSlug: "servicios")
    Servicio B (parentSlug: "servicios")
  Recursos (parentSlug: null) ← hub opcional
    Blog (parentSlug: "recursos")
    FAQ (parentSlug: "recursos")
  Nosotros (parentSlug: null)
  Contacto (parentSlug: null)
  Aviso de Privacidad (parentSlug: null)
  Términos y Condiciones (parentSlug: null)

PASO 2 — HEADER MENU (máx 8 ítems de primer nivel):
Solo páginas raíz + dropdowns para hijos. LIMPIO y orientado a conversión.
Ejemplo para agencia creativa:
  Inicio · Servicios▾(Diseño, Branding, Dev Web, IA) · Nosotros · Casos de Éxito · Blog · Contacto

PROHIBIDO en mainMenu:
- Más de 8 ítems de primer nivel
- Páginas legales en primer nivel del header
- Sub-páginas sin agrupar bajo su padre

PASO 3 — FOOTER COLUMNS (sitemap ampliado, diferente al header):
Genera 4-5 columnas con estructura:
  Empresa: Nosotros, Equipo, Casos de Éxito, Blog
  Servicios: todos los servicios individuales
  Recursos: Blog, FAQ, Academia, etc.
  Legal: Aviso de Privacidad, Términos y Condiciones
  Contacto: teléfono, whatsapp, email, dirección (usar datos reales del brief)

PASO 4 — DATOS DE CONTACTO EN PÁGINAS:
Los pagePrompts de páginas de Contacto y Home DEBEN mencionar explícitamente los datos de contacto reales.
${contactBlock ? `Datos reales a usar:\n${contactBlock}` : 'Generar placeholders coherentes con la industria.'}

====================================================
SCHEMA DE RESPUESTA (JSON exacto, sin markdown)
====================================================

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
    "accentColor": "#RRGGBB",
    "phone": "${brief.phone || ''}",
    "whatsapp": "${brief.whatsapp || ''}",
    "email": "${brief.email || ''}",
    "address": "${brief.address || ''}",
    "socialNetworks": ${JSON.stringify(brief.socialNetworks ?? [])}
  },
  "navigation": {
    "mainMenu": [
      { "label": "string", "slug": "string", "children": [{ "label": "string", "slug": "string" }] }
    ],
    "footerColumns": [
      {
        "title": "string",
        "phone": "",
        "whatsapp": "",
        "email": "",
        "address": "",
        "links": [{ "label": "string", "slug": "string" }]
      }
    ],
    "breadcrumbs": []
  },
  "siteArchitecture": {
    "sitemap": [{ "title": "string", "slug": "string", "children": [{ "title": "string", "slug": "string" }] }],
    "seoClusters": [{ "topic": "string", "pages": ["string"], "keywords": ["string"] }],
    "geoClusters": [{ "topic": "string", "entities": ["string"], "summary": "string" }],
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
      "pageType": "home|services|service-landing|about|contact|landing|faq|team|portfolio|blog|legal",
      "pagePrompt": "Descripción DETALLADA (100+ palabras): objetivo de conversión, visitante, bloques recomendados, keywords, propuesta de valor, formulario, datos de contacto a mostrar.",
      "sort_order": 0
    }
  ]
}

====================================================
CHECKLIST ANTES DE RESPONDER
====================================================
✓ mainMenu ≤ 8 ítems de primer nivel
✓ Servicios individuales dentro de children, no en primer nivel
✓ footerColumns tiene ≥ 4 columnas (Empresa, Servicios, Legal, Contacto mínimo)
✓ La columna Contacto del footer incluye phone/whatsapp/email reales del brief
✓ Cada página de servicio tiene parentSlug = slug del hub
✓ Existe página "home", "nosotros"/"about", "contacto"/"contact", "servicios"/"services"
✓ Existen páginas legales (aviso-privacidad, terminos-condiciones)
✓ footerColumns es más completo que mainMenu`;
}
