/**
 * Parses a long "advanced website prompt" into a structured SiteBrief.
 *
 * Detects prompts that are instructions (not descriptions) and extracts:
 * business name, industry, services, tone, style, audience, pages, SEO, CTAs.
 */

import type { SiteBrief } from './types';

export interface ParsedPrompt extends SiteBrief {
  isAdvancedPrompt: boolean;
  detectedServices: string[];
  requestedPages: string[];
  generatedDescription: string;
  originalPrompt: string;
}

// ── Detection ─────────────────────────────────────────────────────────────────

const INSTRUCTION_PATTERNS = [
  /\bcrea\b/i,
  /\bdesarrolla\b/i,
  /\bnecesito\b/i,
  /\bincluye\b/i,
  /\bdebe incluir\b/i,
  /\btu tarea\b/i,
  /\bactúa como\b/i,
  /\bactua como\b/i,
  /\bgenera\b/i,
  /\bconstruye\b/i,
  /\bdiseña\b/i,
  /\bcréame\b/i,
  /\bcreame\b/i,
  /\bquiero un sitio\b/i,
  /\bquiero una página\b/i,
  /\bquiero una web\b/i,
];

export function isAdvancedPrompt(text: string): boolean {
  if (text.length > 500) return true;
  return INSTRUCTION_PATTERNS.some(re => re.test(text));
}

// ── Text cleanup ──────────────────────────────────────────────────────────────

/** Words that should never be a business name */
const STOP_WORDS = new Set([
  'de', 'del', 'la', 'las', 'el', 'los', 'un', 'una', 'unos', 'unas',
  'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'al', 'por', 'con', 'sin',
  'que', 'quien', 'como', 'cuando', 'donde', 'porque', 'si', 'ya',
  'este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas',
  'ser', 'estar', 'tener', 'hacer', 'ir', 'ver', 'poder', 'querer',
  'sitio', 'web', 'página', 'pagina', 'empresa', 'negocio', 'marca',
  'archivo', 'documento', 'texto', 'contenido', 'información', 'servicio',
  'cliente', 'usuario', 'persona', 'equipo', 'proyecto', 'producto',
]);

function isValidBusinessName(name: string): boolean {
  if (!name || name.length < 2 || name.length > 60) return false;
  const words = name.trim().split(/\s+/);
  // Reject if all words are stop words
  if (words.every(w => STOP_WORDS.has(w.toLowerCase()))) return false;
  // Reject if starts with a stop word followed by nothing meaningful
  if (words.length === 1 && STOP_WORDS.has(words[0].toLowerCase())) return false;
  // Reject common false positives
  if (/^(del|de la|de los|de las)\s/i.test(name)) return false;
  return true;
}

// ── Extraction helpers ────────────────────────────────────────────────────────

function extractBusinessName(text: string): string {
  // Priority 1: explicit name markers with strict patterns
  const strictPatterns: RegExp[] = [
    // "llamada X" or "llamado X" — capture proper noun (starts uppercase, not a stop word)
    /llamad[ao]\s+["']([^"'\n]{2,50})["']/i,
    /llamad[ao]\s+([A-ZÁÉÍÓÚÑÜ][a-zA-ZÁÉÍÓÚÑÜáéíóúñü\s&.]{1,49})(?=[,.\n]|$)/,
    // "se llama X"
    /se llama\s+["']([^"'\n]{2,50})["']/i,
    /se llama\s+([A-ZÁÉÍÓÚÑÜ][a-zA-ZÁÉÍÓÚÑÜáéíóúñü\s&.]{1,49})(?=[,.\n]|$)/,
    // "nombre: X" or "nombre del negocio: X"
    /nombre(?:\s+del\s+(?:negocio|sitio|empresa))?[:\s]+["']?([A-ZÁÉÍÓÚÑÜ][^"'\n,]{1,49})["']?(?=[,.\n]|$)/i,
    // "para [ProperNoun Studio/Agency/etc]" — multi-word with known business suffixes
    /para\s+([A-ZÁÉÍÓÚÑÜ][a-zA-ZÁÉÍÓÚÑÜáéíóúñü]+(?:\s+[A-ZÁÉÍÓÚÑÜ][a-zA-ZÁÉÍÓÚÑÜáéíóúñü]+){0,3})(?=\s*[,.\n]|$)/,
  ];

  for (const re of strictPatterns) {
    const m = text.match(re);
    if (m) {
      const name = m[1].trim().replace(/[.,!?:;]$/, '');
      if (isValidBusinessName(name)) return name;
    }
  }

  // Priority 2: quoted name near key context words
  const quotedNear = text.match(/(?:agencia|empresa|marca|estudio|despacho|consultora|firma)\s+["']([^"']{2,50})["']/i);
  if (quotedNear) {
    const name = quotedNear[1].trim();
    if (isValidBusinessName(name)) return name;
  }

  // Priority 3: "X es una agencia/empresa/estudio de..." — name before "es una"
  const esUnaMatch = text.match(/^([A-ZÁÉÍÓÚÑÜ][a-zA-ZÁÉÍÓÚÑÜáéíóúñü\s&.]{1,49})\s+es\s+(?:una?|el|la)\s+(?:agencia|empresa|estudio|despacho|compañía)/m);
  if (esUnaMatch) {
    const name = esUnaMatch[1].trim();
    if (isValidBusinessName(name)) return name;
  }

  // Priority 4: all-caps or Title Case words on their own line that look like a brand name
  // Skip team-preamble lines and markdown headings
  const cleanedText = stripTeamPreamble(text);
  const titleLines = cleanedText.split('\n')
    .map(l => l.trim())
    .filter(l => l.length >= 2 && l.length <= 50 && !l.startsWith('#') && !l.startsWith('-') && !l.startsWith('*'));
  for (const line of titleLines.slice(0, 8)) {
    // All caps brand (e.g. "CRICK STUDIO") — must be 2+ words or a known brand pattern
    if (/^[A-Z][A-Z\s&.]{2,49}$/.test(line) && line.includes(' ') && !STOP_WORDS.has(line.toLowerCase())) {
      return line.trim();
    }
    // TitleCase multi-word (e.g. "Crick Studio") — must be 2+ words
    if (/^(?:[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+\s+){1,3}[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+$/.test(line)) {
      if (isValidBusinessName(line) && line.split(' ').length >= 2) return line;
    }
  }

  return '';
}

function extractIndustry(text: string): string {
  const lower = text.toLowerCase();

  // Insurance is highly specific — check first before generic transport
  if (/seguro\s+(?:para|de)\s+(?:tractocami[oó]n|cami[oó]n|transporte|flotilla|equipo pesado)/.test(lower)) return 'Seguros de transporte';
  if (/asegurador|seguro\s+(?:de\s+)?(?:vida|auto|casa|negocio|médico)|corredu[rí]a\s+de\s+seguros/.test(lower)) return 'Seguros y finanzas';
  if (/tractocami[oó]n|cami[oó]n\s+de\s+carga|transporte\s+de\s+carga|flotilla/.test(lower)) return 'Logística y transporte';

  // Most specific agency/service types first
  if (/agencia\s+(?:creativa|digital|marketing|publicidad)/.test(lower)) return 'Agencia creativa y tecnológica';
  if (/agencia\s+(?:de\s+)?(?:branding|diseño)/.test(lower)) return 'Agencia de branding y diseño';
  if (/agencia\s+(?:de\s+)?(?:software|desarrollo|tecnolog)/.test(lower)) return 'Agencia de desarrollo de software';
  // Require "salud" to appear as primary topic, not incidentally
  if (/cl[íi]nica\s|dental\s|m[eé]dico\s|sector\s+salud|industria\s+salud|servicios?\s+de\s+salud/.test(lower)) return 'Salud y medicina';
  if (/abogad|legal|jur[íi]dic|despacho/.test(lower)) return 'Servicios legales';
  if (/restaurante|food|comida|gastro/.test(lower)) return 'Gastronomía';
  if (/finanz|contable|contab\b|fiscal/.test(lower)) return 'Finanzas y contabilidad';
  if (/educaci[oó]n|academia|escuela|formaci[oó]n/.test(lower)) return 'Educación y formación';
  if (/inmobiliaria|bienes ra[íi]ces/.test(lower)) return 'Inmobiliaria';
  if (/ecommerce|tienda\b|retail/.test(lower)) return 'Comercio electrónico';
  if (/construcci[oó]n|arquitectura/.test(lower)) return 'Construcción y arquitectura';
  if (/transporte|log[íi]stica/.test(lower)) return 'Logística y transporte';

  // Via service keywords — only if they appear multiple times or prominently
  const marketingCount = (lower.match(/\bmarketing\b/g) ?? []).length;
  if (marketingCount >= 2 || /\bseo\b.*\bsem\b|\bredes sociales\b/.test(lower)) return 'Marketing digital';
  if (/\bbranding\b.*\bidentidad\b|\bidentidad visual\b/.test(lower)) return 'Branding y diseño';
  if (/\bdesarrollo web\b|\bapps?\b.*\bsoftware\b|\bsaas\b/.test(lower)) return 'Desarrollo de software';

  // Single-keyword fallbacks
  if (/\bmarketing\b/.test(lower)) return 'Marketing digital';
  if (/\bbranding\b/.test(lower)) return 'Branding y diseño';
  if (/\bdesarrollo\b/.test(lower)) return 'Desarrollo de software';

  return 'Servicios digitales';
}

/**
 * Strips the "team preamble" section from a prompt (the "Actúa como un equipo conformado por" block),
 * so bullet items from team role descriptions don't get parsed as services or pages.
 */
function stripTeamPreamble(text: string): string {
  // Remove content between "actúa como" and the first "##" heading or a blank line + uppercase word
  const teamStart = text.search(/act[uú]a como\b/i);
  if (teamStart === -1) return text;

  // Find the first section heading after the preamble
  const afterTeam = text.slice(teamStart);
  const nextSection = afterTeam.search(/\n#+\s|\n[A-ZÁÉÍÓÚÑÜ][^\n]{5,}\n[-=]/);
  if (nextSection === -1) return text;

  return text.slice(0, teamStart) + text.slice(teamStart + nextSection);
}

/**
 * Extracts explicitly listed pages from headings like:
 *   ## Página 1\nInicio
 *   ## Página 2\nCoberturas del Seguro
 * Also handles "Página X: Title" inline patterns.
 */
function extractExplicitPages(text: string): string[] {
  const pages: string[] = [];

  // Pattern: ## Página N\n<title line>
  const sectionPattern = /##\s*P[áa]gina\s+\d+\s*\n+([^\n#]{3,100})/gi;
  let m: RegExpExecArray | null;
  while ((m = sectionPattern.exec(text)) !== null) {
    const title = m[1].trim().replace(/^[-*•]\s*/, '').replace(/[.,;]$/, '');
    if (title && title.length > 2) pages.push(title);
  }

  // Pattern: ## Página N: Title  (inline)
  const inlinePattern = /##\s*P[áa]gina\s+\d+\s*:\s*([^\n#]{3,100})/gi;
  while ((m = inlinePattern.exec(text)) !== null) {
    const title = m[1].trim().replace(/[.,;]$/, '');
    if (title && title.length > 2) pages.push(title);
  }

  // Pattern: "Página 1: Title" without heading markers
  const plainPattern = /^P[áa]gina\s+\d+\s*[:\-]\s*([^\n]{3,100})/gim;
  while ((m = plainPattern.exec(text)) !== null) {
    const title = m[1].trim().replace(/[.,;]$/, '');
    if (title && title.length > 2 && !pages.includes(title)) pages.push(title);
  }

  return Array.from(new Set(pages));
}

function extractServices(text: string): string[] {
  // Remove team/role preamble before scanning for services
  const cleanText = stripTeamPreamble(text);

  const services: string[] = [];

  // Only scan sections that look like services/coverages/specialties
  // Look for a "services" or "coverages" section header then extract its bullets
  const serviceSectionPattern = /(?:servicios|coberturas|especialidades|áreas|productos|ofrecemos)[^\n]*\n([\s\S]{0,1000}?)(?:\n#{1,3}\s|\n\n[A-Z]|$)/gi;
  let sectionMatch: RegExpExecArray | null;
  while ((sectionMatch = serviceSectionPattern.exec(cleanText)) !== null) {
    const sectionBody = sectionMatch[1];
    const bulletPattern = /^[\s]*[-•*◦]\s+(.{5,80}?)[\s]*$/gm;
    const numberedPattern = /^[\s]*\d+[.)]\s+(.{5,80}?)[\s]*$/gm;
    for (const re of [bulletPattern, numberedPattern]) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(sectionBody)) !== null) {
        const item = m[1].trim().replace(/[.,;:!?]$/, '');
        if (
          item.length > 3 &&
          item.length < 80 &&
          !item.match(/^(crea|desarrolla|incluye|define|asegura|genera|actúa|investiga|verifica|utiliza|optimiza|agregar|añade)/i) &&
          !item.match(/^(especialista|experto|consultor|diseñador|copywriter)\s/i)
        ) {
          services.push(item);
        }
      }
    }
  }

  // Deduplicate
  const unique = Array.from(new Set(services.map(s => normalizeServiceName(s))));

  // Fallback: comma/semicolon separated lists after "servicios:" or "incluyendo:"
  if (unique.length === 0) {
    const svcsMatch = cleanText.match(/(?:servicios|especialidades|áreas)[:\s]+([^\n.]{10,300})/i)
      ?? cleanText.match(/(?:incluyendo|como|tales como)[:\s]+([^\n.]{10,300})/i);
    if (svcsMatch) {
      svcsMatch[1].split(/[,;]/).forEach(s => {
        const t = s.trim().replace(/^[-•*]\s*/, '').replace(/[.,]$/, '');
        if (t.length > 2 && t.length < 80) unique.push(normalizeServiceName(t));
      });
    }
  }

  return unique.slice(0, 12);
}

function normalizeServiceName(name: string): string {
  return name
    .replace(/^(servicios? de|especialidad en|área de)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTone(text: string): SiteBrief['tone'] {
  const lower = text.toLowerCase();
  if (/premium|luj[ou]|exclusiv|high.?end/.test(lower)) return 'premium';
  if (/moderno|innovad|vanguard|tech|digital/.test(lower)) return 'moderno';
  if (/corporat|formal|serio|empresarial/.test(lower)) return 'corporativo';
  if (/cercano|humano|amigable|accesible|personal/.test(lower)) return 'cercano';
  return 'profesional';
}

function extractGoal(text: string): SiteBrief['goal'] {
  const lower = text.toLowerCase();
  if (/agendar|cita|reserva|booking/.test(lower)) return 'agendar_citas';
  if (/vend|e-?commerce|tienda|compra/.test(lower)) return 'vender_productos';
  // Prospectos/leads check before SEO — many SEO-optimized sites are lead-gen
  if (/prospecto|lead|captur|solicitud(?:es)?\s+de\s+cotizaci[oó]n|convertir\s+visitantes/.test(lower)) return 'generar_prospectos';
  if (/posicion|ranking\s+(?:en\s+)?google|posicionarse\s+(?:en|tanto)/.test(lower)) return 'posicionamiento_seo';
  return 'mostrar_servicios';
}

function extractTargetAudience(text: string): string {
  const patterns = [
    /p[úu]blico objetivo[:\s]+([^\n.]{5,100})/i,
    /dirigido a[:\s]+([^\n.]{5,100})/i,
    /audiencia[:\s]+([^\n.]{5,100})/i,
    /para\s+(empresas[^\n.]{0,80}|personas[^\n.]{0,80}|negocios[^\n.]{0,80}|profesionales[^\n.]{0,80})/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[1].trim().replace(/[.,]$/, '');
  }
  return 'empresas y emprendedores';
}

function extractLocation(text: string): string {
  const m = text.match(/(?:ubicad[ao]s? en|con sede en|ciudad[:\s]|pa[íi]s[:\s])[:\s]*([^\n.,]{3,50})/i)
    || text.match(/\b(M[eé]xico|CDMX|Ciudad de M[eé]xico|Guadalajara|Monterrey|Colombia|Argentina|España|Chile|Per[úu]|Venezuela|Miami|Madrid|Barcelona)\b/i);
  if (m) return m[1].trim();
  return 'México';
}

function extractRequestedPages(text: string, services: string[]): string[] {
  // Step 1: try to extract explicitly listed pages (## Página N sections)
  const explicitPages = extractExplicitPages(text);
  if (explicitPages.length >= 2) {
    // Explicit page list found — trust it completely, just ensure core pages
    if (!explicitPages.some(p => /^inicio$/i.test(p))) explicitPages.unshift('Inicio');
    if (!explicitPages.some(p => /contacto/i.test(p))) explicitPages.push('Contacto');
    return Array.from(new Set(explicitPages));
  }

  // Step 2: No explicit page list — use keyword detection but only on the
  // "page structure" section of the prompt (after stripping team preamble)
  const cleanText = stripTeamPreamble(text);
  const pages: string[] = [];
  const lower = cleanText.toLowerCase();

  // Only match page keywords that appear in section headings or "páginas" context
  // to avoid matching team role keywords like "diseño ux/ui", "seo", "equipo"
  const pageSection = cleanText.match(/(?:p[áa]ginas?|estructura|secciones?|men[uú])[^\n]*\n([\s\S]{0,2000}?)(?:\n#{1,3}\s[A-Z]|\n---|\n===|$)/i);
  const scanText = pageSection ? pageSection[1].toLowerCase() : lower;

  const pageKeywords: [RegExp, string][] = [
    [/\binicio\b|\bhome\b/, 'Inicio'],
    [/\bnosotros\b|\babout\b|\bqui[eé]nes somos\b/, 'Nosotros'],
    [/\bservicios\b/, 'Servicios'],
    [/\bmarketing digital\b/, 'Marketing Digital'],
    [/\bbranding\b/, 'Branding'],
    [/\bdise[ñn]o ux\b|\bux.?ui\b/, 'Diseño UX/UI'],
    [/\bdesarrollo web\b/, 'Desarrollo Web'],
    [/\binteligencia artificial\b|\bia aplicada\b/, 'Inteligencia Artificial'],
    [/\bautomatizaci[oó]n\b/, 'Automatizaciones'],
    [/\baudiovisual\b|\bproducci[oó]n audiovisual\b/, 'Producción Audiovisual'],
    [/\bcasos de [eé]xito\b|\bcase studies\b/, 'Casos de Éxito'],
    [/\bportafolio\b|\bportfolio\b/, 'Portafolio'],
    [/\bblog\b|\binsights\b|\bart[íi]culos\b/, 'Blog'],
    [/\bcontacto\b|\bcontact\b/, 'Contacto'],
    [/\bfaq\b|\bpreguntas frecuentes\b/, 'FAQ'],
    [/\bperformance marketing\b/, 'Performance Marketing'],
    [/\bdesarrollo saas\b|\bsaas\b/, 'Desarrollo SaaS'],
    [/\bdise[ñn]o gr[aá]fico\b/, 'Diseño Gráfico'],
    [/\bpublicidad\b/, 'Publicidad'],
  ];

  for (const [re, label] of pageKeywords) {
    if (re.test(scanText)) pages.push(label);
  }

  // Add service-based pages if services were extracted and not already covered
  for (const svc of services.slice(0, 6)) {
    const svcLower = svc.toLowerCase();
    const alreadyCovered = pages.some(p => p.toLowerCase().includes(svcLower.split(' ')[0]));
    if (!alreadyCovered && svc.length > 3) {
      pages.push(svc);
    }
  }

  // Always ensure core pages
  if (!pages.includes('Inicio')) pages.unshift('Inicio');
  if (!pages.some(p => /nosotros|about/i.test(p))) pages.push('Nosotros');
  if (!pages.some(p => /contacto|contact/i.test(p))) pages.push('Contacto');
  if (!pages.some(p => /faq|preguntas/i.test(p))) pages.push('FAQ');

  return Array.from(new Set(pages));
}

function generateShortDescription(businessName: string, industry: string, services: string[]): string {
  const top3 = services.slice(0, 3).join(', ');
  const article = /^[aeiouáéíóú]/i.test(industry) ? 'una' : 'un';
  if (top3) {
    return `${businessName} es ${article} ${industry.toLowerCase()} especializada en ${top3}.`;
  }
  return `${businessName} es ${article} ${industry.toLowerCase()} dedicada a ofrecer soluciones de alta calidad.`;
}

// ── Derive a fallback business name from the topic when no name found ─────────

function deriveNameFromTopic(text: string, industry: string): string {
  // Look for a prominent heading that describes the site topic (e.g. "# Seguro para Tractocamiones en México")
  const headingMatch = text.match(/^#+\s+([^\n]{5,80})/m);
  if (headingMatch) {
    const heading = headingMatch[1].trim().replace(/[.,;:]$/, '');
    // Only use if it doesn't look like an instruction ("Crea un sitio...")
    if (!heading.match(/^(crea|actúa|genera|diseña|desarrolla|necesito)/i) && heading.length <= 60) {
      return heading;
    }
  }
  return industry || 'Mi Empresa';
}

// ── Main export ───────────────────────────────────────────────────────────────

export function parseAdvancedWebsitePrompt(prompt: string): ParsedPrompt {
  const industry = extractIndustry(prompt);
  const extractedName = extractBusinessName(prompt);
  const businessName = extractedName || deriveNameFromTopic(prompt, industry);
  const services = extractServices(prompt);
  const tone = extractTone(prompt);
  const goal = extractGoal(prompt);
  const targetAudience = extractTargetAudience(prompt);
  const location = extractLocation(prompt);
  const requestedPages = extractRequestedPages(prompt, services);
  const generatedDescription = generateShortDescription(businessName, industry, services);

  return {
    isAdvancedPrompt: true,
    businessName,
    industry,
    description: generatedDescription,
    targetAudience,
    location,
    phone: '',
    whatsapp: '',
    email: '',
    services: services.length > 0 ? services : ['Consultoría', 'Asesoría', 'Servicios digitales'],
    tone,
    goal,
    primaryColor: '#0f172a',
    secondaryColor: '#64748b',
    referenceUrls: [],
    pageCount: requestedPages.length,
    detectedServices: services,
    requestedPages,
    generatedDescription,
    originalPrompt: prompt,
  };
}
