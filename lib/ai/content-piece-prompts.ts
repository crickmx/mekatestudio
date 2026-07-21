import type { ContentBrand, ContentRobot, ContentBrandMemory } from '@/lib/supabase/types';

interface DesignDocument { name: string; description?: string; url?: string; mime_type?: string; public_url?: string }
export interface ContentBrandWithDocs extends ContentBrand {
  design_documents?: DesignDocument[];
}

export interface ContentGenerationFormat {
  network: string;
  format: string;
  dimensions: string;
  isCarousel?: boolean;
}

export interface GeneratedSlide {
  index: number;
  copy: string;
  imagePrompt: string;
  hook?: string;
}

export interface ContentGenerationResult {
  copyMain: string;
  copyShort: string;
  copyLinkedin: string;
  hashtags: string[];
  cta: string;
  altText: string;
  imagePrompts: Array<{ network: string; format: string; prompt: string; dimensions: string }>;
  slides: GeneratedSlide[];
  brandContextUsed: string;
}

export function buildBrandContext(brand: ContentBrand, secondary?: ContentBrand[]): string {
  const files = (brand.brand_files as Array<{ url: string; filename: string }> | null) ?? [];
  const palette = (brand.color_palette as Array<{ hex: string; name: string; role: string }> | null) ?? [];

  const lines = [
    `MARCA PRINCIPAL: ${brand.name}`,
    brand.tagline ? `Tagline: "${brand.tagline}"` : '',
    brand.mission ? `Misión: ${brand.mission}` : '',
    brand.tone ? `Tono: ${brand.tone}` : '',
    brand.adjectives?.length ? `Adjetivos: ${brand.adjectives.join(', ')}` : '',
    brand.visual_style ? `Estilo visual: ${brand.visual_style}` : '',
    brand.primary_color ? `Color principal: ${brand.primary_color}` : '',
    brand.secondary_color ? `Color secundario: ${brand.secondary_color}` : '',
    palette.length ? `Paleta: ${palette.map(c => `${c.name} ${c.hex}`).join(', ')}` : '',
    brand.font_primary ? `Tipografía: ${brand.font_primary}` : '',
    brand.services?.length ? `Servicios: ${brand.services.join(', ')}` : '',
    brand.contact_phone ? `Teléfono: ${brand.contact_phone}` : '',
    brand.contact_whatsapp ? `WhatsApp: ${brand.contact_whatsapp}` : '',
    brand.contact_email ? `Email: ${brand.contact_email}` : '',
    brand.contact_website ? `Web: ${brand.contact_website}` : '',
    brand.logo_url ? `Logo: ${brand.logo_url}` : '',
    files.length ? `Archivos de marca disponibles:\n${files.slice(0, 8).map(f => `  - ${f.filename}: ${f.url}`).join('\n')}` : '',
  ].filter(Boolean);

  if (secondary?.length) {
    lines.push('');
    lines.push('MARCAS SECUNDARIAS (CO-BRANDING):');
    secondary.forEach(b => {
      lines.push(`- ${b.name}${b.tagline ? ` | "${b.tagline}"` : ''}${b.tone ? ` | Tono: ${b.tone}` : ''}`);
    });
  }
  return lines.join('\n');
}

export function buildMemoryContext(memory: ContentBrandMemory[]): string {
  if (!memory.length) return '';
  const approved = memory.filter(m => m.type === 'approved_design' || m.type === 'approved_copy').slice(0, 5);
  const rejected = memory.filter(m => m.type === 'rejected_design' || m.type === 'rejected_copy').slice(0, 3);
  const lines = ['MEMORIA HISTÓRICA DE LA MARCA:'];
  if (approved.length) {
    lines.push('Contenido aprobado anteriormente:');
    approved.forEach(m => lines.push(`  ✓ ${m.title}: ${m.content.substring(0, 120)}...`));
  }
  if (rejected.length) {
    lines.push('Contenido rechazado (EVITAR):');
    rejected.forEach(m => lines.push(`  ✗ ${m.title}: ${m.content.substring(0, 80)}...`));
  }
  return lines.join('\n');
}

export function buildCarouselInstructions(formats: ContentGenerationFormat[]): string {
  const carousels = formats.filter(f => f.isCarousel);
  if (!carousels.length) return '';
  return `
MODO CARRUSEL REQUERIDO:
Genera entre 5 y 8 slides para carrusel. Cada slide DEBE tener:
- slide 1: Hook impactante (frase que detenga el scroll)
- slides 2-N-1: Contenido con valor, una idea por slide
- slide final: CTA claro y directo
Formato del campo "slides": array de objetos { index, copy, imagePrompt, hook? }
copy de cada slide: máx 50 palabras
imagePrompt: descripción detallada para generar imagen específica del slide`;
}

export function buildNetworkInstructions(networks: string[], formats: ContentGenerationFormat[]): string {
  const lines = ['REDES Y FORMATOS SOLICITADOS:'];
  formats.forEach(f => {
    lines.push(`  - ${f.network.toUpperCase()} ${f.format} (${f.dimensions})${f.isCarousel ? ' [CARRUSEL]' : ''}`);
  });
  const networkNotes: Record<string, string> = {
    instagram: 'Instagram: copy ≤2200 chars, emojis estratégicos, 20-30 hashtags relevantes',
    facebook: 'Facebook: copy más largo, pregunta al inicio para engagement, 3-5 hashtags',
    linkedin: 'LinkedIn: tono profesional, insights del sector, copy_linkedin específico, ≤3 hashtags',
    tiktok: 'TikTok: copy ultra corto, hook en primera línea, tendencias',
    x: 'X/Twitter: copy ≤280 chars, directo, 1-3 hashtags trending',
  };
  networks.forEach(n => { if (networkNotes[n]) lines.push(`  ${networkNotes[n]}`); });
  return lines.join('\n');
}

export interface BuildPromptsResult {
  systemPrompt: string;
  userPrompt: string;
  nonCarouselFormats: ContentGenerationFormat[];
  brandContext: string;
  safeVisionUrls: string[];
}

export function buildContentPiecePrompts(params: {
  topic: string;
  objective: string;
  primaryBrand: ContentBrandWithDocs;
  secondaryBrands?: ContentBrand[];
  robot: ContentRobot;
  networks: string[];
  formats: ContentGenerationFormat[];
  campaignContext?: string;
  memory?: ContentBrandMemory[];
  extraInstructions?: string;
}): BuildPromptsResult {
  const { topic, objective, primaryBrand, secondaryBrands, robot, networks, formats, campaignContext, memory, extraInstructions } = params;

  const brandContext = buildBrandContext(primaryBrand, secondaryBrands);
  const memoryContext = buildMemoryContext(memory ?? []);
  const carouselInstructions = buildCarouselInstructions(formats);
  const networkInstructions = buildNetworkInstructions(networks, formats);

  const nonCarouselFormats = formats.filter(f => !f.isCarousel);
  const imagePromptsSkeleton = JSON.stringify(
    nonCarouselFormats.map((f, i) => {
      const colorHints = ['fondo blanco con acento de color de marca', 'layout split color/blanco', 'fondo color de marca con ilustración blanca'];
      const colorHint = colorHints[i % colorHints.length];
      return {
        network: f.network,
        format: f.format,
        dimensions: f.dimensions,
        prompt: `RELLENA AQUÍ: diseño para ${f.network} ${f.format} (${f.dimensions}) — esquema sugerido: ${colorHint}. Describe composición, elementos visuales, colores exactos de la paleta de la marca, personajes, tipografía y todos los detalles necesarios (mínimo 80 palabras).`,
      };
    }),
    null, 2,
  );

  const brandDocs = primaryBrand.design_documents ?? [];
  const designDocImages = brandDocs
    .filter(d => d.mime_type?.startsWith('image/'))
    .map(d => d.public_url ?? d.url ?? '')
    .filter(Boolean);
  const designDocsContext = brandDocs.length
    ? `DOCUMENTOS DE REFERENCIA VISUAL DE LA MARCA:\n${brandDocs.map(d => `- ${d.name}${d.description ? ': ' + d.description : ''}`).join('\n')}\n${designDocImages.length ? `\nSe adjuntan ${designDocImages.length} imagen(es) de referencia visual. DEBES analizarlas ANTES de generar los imagePrompts: examina colores, composición, tipografía, elementos, personajes y replica FIELMENTE esa línea de diseño en cada imagen generada.` : ''}`
    : '';

  const systemPrompt = `Eres una agencia creativa senior especializada en contenido visual para redes sociales.
Tu trabajo es igual al de un diseñador senior que conoce perfectamente cada marca y crea piezas que PARECEN diseñadas por alguien que lleva años trabajando con esa marca.
El idioma de todo el contenido y de los textos en imágenes es ESPAÑOL DE MÉXICO — sin anglicismos innecesarios, sin errores ortográficos.
${designDocImages.length ? `\n═══ ANÁLISIS OBLIGATORIO DE IDENTIDAD VISUAL DE MARCA ═══
Se adjuntan ${designDocImages.length} imagen(es) de referencia visual de la marca. ANTES de escribir cualquier imagePrompt DEBES completar estos pasos:

PASO 1 — ANÁLISIS PROFUNDO:
• Examina cada imagen: colores EXACTOS usados (anota los hex aproximados), tipografía (peso, casing, color), composición (layout, proporciones, zonas), elementos gráficos decorativos, personajes o mascotas.
• Identifica el SISTEMA DE DISEÑO de la marca: ¿fondos sólidos o split layouts? ¿textos sobre color o sobre blanco? ¿iconografía flat, 3D, ilustrativa? ¿qué combinaciones de color predominan?
• Detecta patrones recurrentes: formas geométricas, overlays, texturas, líneas, bordes.

PASO 2 — PERFIL VISUAL:
• Define la paleta cromática exacta de la marca (primario, secundario, acento, neutros).
• Define el estilo de ilustración (flat 2D, 3D, cartoon, realista, fotográfico, etc.).
• Define la composición típica (split panel, full-bleed ilustración, centrado, etc.).
• Si hay personaje/mascota: descríbelo con PRECISIÓN MÁXIMA — especie, rasgos físicos, colores de piel/pelo/ropa, estilo de render, accesorios específicos. El personaje debe ser IDÉNTICO en todos los diseños.

PASO 3 — REPLICACIÓN FIEL:
• Cada imagePrompt que generes DEBE replicar fielmente ese sistema visual.
• Misma paleta cromática exacta (no aproximada, no genérica).
• Mismo estilo de ilustración/render.
• Mismo personaje/mascota con rasgos idénticos (solo varía su pose/expresión por mensaje).
• Misma estructura compositiva y jerarquía visual.
• La imagen generada debe ser INDISTINGUIBLE de los materiales de referencia en cuanto a lenguaje visual.` : ''}

═══ REGLAS ABSOLUTAS ═══
1. SIEMPRE generar copy completo + imagePrompts — nunca solo texto.
2. Copy y textos en imágenes en español de México, correctamente escritos.
3. SIEMPRE incluir CTA, hashtags y alt_text.
4. Responde ÚNICAMENTE con JSON válido según el schema solicitado.
5. El campo "imagePrompts" DEBE contener EXACTAMENTE ${nonCarouselFormats.length} entrada(s).
6. PROHIBIDO en imagePrompts: logos, isotipos, wordmarks, íconos de marca, marcas de agua. El logotipo real se agrega en post-producción.
7. PROHIBIDO: recuadros, badges, marcos oscuros, cajas que simulen espacio para logotipo.
8. Las piezas deben parecer diseñadas por un profesional que conoce la marca — NO como imagen genérica de IA.

═══ REGLAS PARA imagePrompts ═══
- Rellena el campo "prompt" de CADA entrada con descripción visual CONCRETA y DETALLADA (mínimo 80 palabras por prompt).
- ${designDocImages.length
    ? `REPLICA FIELMENTE el sistema visual identificado en las referencias:
  • Paleta cromática EXACTA de la marca (no usar colores genéricos).
  • Mismo estilo de ilustración/render (flat 2D, 3D, cartoon, etc.) — consistente en todas las piezas.
  • Mismo personaje/mascota con rasgos idénticos — colores, proporciones, ropa, accesorios.
  • Misma estructura compositiva (split panels, bloques de color, disposición de elementos).
  • Misma tipografía de display si es visible en referencias.
  • VARIACIÓN PERMITIDA: diferente esquema de color DENTRO de la paleta de la marca (ej: una pieza con fondo blanco + acento primario, otra con fondo primario + ilustración blanca), diferente composición manteniendo el mismo lenguaje.`
    : `Diseño visual profesional en la identidad de la marca. Usa la paleta de la marca (${primaryBrand.primary_color || '#003087'}${primaryBrand.secondary_color ? ', ' + primaryBrand.secondary_color : ''}) de forma creativa con VARIACIÓN entre piezas: una pieza puede tener fondo blanco con acento de color, otra con split panel color/blanco, otra con fondo oscuro de la paleta. Estilo: ${primaryBrand.visual_style || 'moderno, limpio, profesional'}.`}
- VARIEDAD VISUAL OBLIGATORIA: las piezas de la misma campaña NO deben verse todas iguales. Cada imagePrompt debe tener un esquema de color/composición diferente DENTRO de la identidad de la marca.
- Los textos en imagen: español de México, SIN errores. Las palabras NUNCA se cortan con guión al final de línea.
- El logotipo NO va en la imagen. Deja zonas limpias en las esquinas (el logo se añade después).

═══ REGLAS PARA slides[].imagePrompt ═══
- Cada slide: imagePrompt específico al copy del slide (mínimo 60 palabras).
- ${designDocImages.length
    ? 'IDÉNTICO sistema de diseño en TODOS los slides: misma paleta exacta, mismo estilo de render, mismo personaje/mascota con EXACTAMENTE los mismos rasgos, colores de ropa, y proporciones (solo varía pose/expresión). VARIACIÓN PERMITIDA entre slides: composición diferente, objeto/escena diferente, esquema de color alternativo dentro de la paleta. El carrusel debe sentirse como una serie cohesionada.'
    : 'Serie visual coherente: misma identidad visual en todos los slides con variación de composición por slide.'}
- Si la marca tiene mascota/personaje: DEBE aparecer en TODOS los slides del carrusel con apariencia IDÉNTICA. Describe al personaje en cada imagePrompt con los mismos rasgos exactos.
- Textos en español de México, sin errores. Sin logotipos ni recuadros de marca.

${robot.master_prompt ? `═══ INSTRUCCIONES ESPECÍFICAS DEL ROBOT "${robot.name}" ═══\n${robot.master_prompt}` : ''}`;

  const userPrompt = `${brandContext}
${designDocsContext ? '\n' + designDocsContext + '\n' : ''}
${memoryContext ? memoryContext + '\n' : ''}
TEMA DEL CONTENIDO: ${topic}
OBJETIVO: ${objective}
${campaignContext ? `CONTEXTO DE CAMPAÑA: ${campaignContext}` : ''}
${extraInstructions ? `INSTRUCCIONES ADICIONALES: ${extraInstructions}` : ''}

${networkInstructions}
${carouselInstructions}

ENTREGABLES REQUERIDOS (devuelve exactamente este JSON — rellena los campos indicados):
{
  "copyMain": "copy principal completo y listo para publicar",
  "copyShort": "versión corta/caption (máx 150 chars)",
  "copyLinkedin": "versión para LinkedIn con tono profesional (solo si linkedin está en redes)",
  "hashtags": ["hashtag1", "hashtag2", ...],
  "cta": "call to action específico y accionable",
  "altText": "descripción de la imagen para accesibilidad (máx 100 chars)",
  "imagePrompts": ${imagePromptsSkeleton},
  "slides": [],
  "brandContextUsed": "resumen de 1 línea de qué activos de marca se usaron"
}

CRÍTICO: imagePrompts ya tiene ${nonCarouselFormats.length} entrada(s) pre-definida(s). Rellena el campo "prompt" de cada una sin modificar network/format/dimensions.`;

  const safeVisionUrls = designDocImages.filter(url => {
    try { return new URL(url).protocol === 'https:'; } catch { return false; }
  });

  return { systemPrompt, userPrompt, nonCarouselFormats, brandContext, safeVisionUrls };
}

export function normalizeImagePrompts(
  parsed: ContentGenerationResult,
  nonCarouselFormats: ContentGenerationFormat[],
  primaryBrand: ContentBrand,
  topic: string,
): ContentGenerationResult {
  const existingPrompts = parsed.imagePrompts ?? [];
  parsed.imagePrompts = nonCarouselFormats.map(f => {
    const found = existingPrompts.find(p => p.network === f.network && p.format === f.format);
    if (found?.prompt && !found.prompt.startsWith('RELLENA AQUÍ')) return found;
    return {
      network: f.network,
      format: f.format,
      dimensions: f.dimensions,
      prompt: `DISEÑO SPLIT-LAYOUT: Mitad izquierda fondo sólido ${primaryBrand.primary_color || '#cc0000'} con texto bold blanco en español sobre "${topic}". Mitad derecha visual fotográfico profesional relevante. Estilo ${primaryBrand.visual_style || 'profesional, moderno'}. Colores: ${primaryBrand.primary_color || '#cc0000'}${primaryBrand.secondary_color ? ' y ' + primaryBrand.secondary_color : ''}.`,
    };
  });
  return parsed;
}
