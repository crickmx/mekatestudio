'use client';

import type { Block } from '@/lib/blocks/types';
import type {
  SiteBrief,
  GeneratedSite,
  GeneratedPage,
  SiteGenerationProvider,
} from './types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/**
 * Creates a short, URL-friendly slug (max ~30 chars) from a page title.
 * Strips common filler words and uses only the first 3-4 meaningful words.
 */
const SLUG_STOP_WORDS = new Set([
  'de', 'del', 'la', 'las', 'el', 'los', 'un', 'una', 'y', 'e', 'o', 'u',
  'en', 'al', 'por', 'con', 'sin', 'para', 'a', 'que', 'su', 'sus',
  'nuestro', 'nuestros', 'nuestra', 'nuestras',
]);

function toShortSlug(title: string): string {
  const base = toSlug(title);
  // If already short enough, use as-is
  if (base.length <= 30) return base;

  // Take meaningful words, skip stop words, max 3 content words
  const words = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 1 && !SLUG_STOP_WORDS.has(w));

  return words.slice(0, 3).join('-') || base.slice(0, 30);
}

/** Pick a Pexels image URL based on industry keywords */
function getIndustryImage(industry: string): string {
  const lower = industry.toLowerCase();
  if (/legal|abogad|derech|notari|jur[íi]d/.test(lower))
    return 'https://images.pexels.com/photos/5668473/pexels-photo-5668473.jpeg?auto=compress&cs=tinysrgb&w=800';
  if (/m[eé]dic|salud|cl[íi]nica|hospital|dental|odonto|farmac|fisio/.test(lower))
    return 'https://images.pexels.com/photos/4386466/pexels-photo-4386466.jpeg?auto=compress&cs=tinysrgb&w=800';
  if (/restaur|comida|aliment|gastro|café|cafe|cocina|bares/.test(lower))
    return 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800';
  if (/tecnolog|software|digital|web|app|sistema|inform[aá]tic|desarrollo/.test(lower))
    return 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800';
  if (/seguro|finanza|financ|contab|fiscal|banca|invers/.test(lower))
    return 'https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg?auto=compress&cs=tinysrgb&w=800';
  return 'https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg?auto=compress&cs=tinysrgb&w=800';
}

/** Pick an icon emoji for a service/feature based on keywords */
function pickIcon(text: string): string {
  const t = text.toLowerCase();
  if (/legal|asesor[íi]a|abogad|contrato|demanda/.test(t)) return '⚖️';
  if (/contab|fiscal|impuest|declar/.test(t)) return '📊';
  if (/consul|asesor/.test(t)) return '💼';
  if (/m[eé]dic|salud|cl[íi]nic|diagn/.test(t)) return '🏥';
  if (/dental|odonto/.test(t)) return '🦷';
  if (/nutrici|dieta|nutri/.test(t)) return '🥗';
  if (/diseño|design|brand|logo|identidad/.test(t)) return '🎨';
  if (/web|p[aá]gina|sitio|desarrollo/.test(t)) return '💻';
  if (/app|aplicaci[oó]n|m[oó]vil/.test(t)) return '📱';
  if (/marketing|publicidad|redes|social/.test(t)) return '📣';
  if (/seguro|p[oó]liza/.test(t)) return '🛡️';
  if (/financ|invers|cr[eé]dito/.test(t)) return '💰';
  if (/transporte|log[íi]stica|env[íi]o/.test(t)) return '🚚';
  if (/comida|aliment|cocina|catering/.test(t)) return '🍽️';
  if (/limpieza|mantenimiento/.test(t)) return '🧹';
  if (/seguridad|vigilancia|monitoreo/.test(t)) return '🔒';
  if (/educaci[oó]n|formaci[oó]n|capacitaci[oó]n|curso/.test(t)) return '🎓';
  if (/fotograf[íi]a|video|audiovisual/.test(t)) return '📸';
  if (/arquitectura|construcci[oó]n|obra|inmueble/.test(t)) return '🏗️';
  if (/reclutamiento|recursos humanos|rrhh/.test(t)) return '👥';
  if (/envio|paquete|entrega/.test(t)) return '📦';
  if (/soporte|ayuda|asistencia/.test(t)) return '🛎️';
  if (/estrategia|plan|gesti[oó]n/.test(t)) return '🗂️';
  if (/ecommerce|tienda|venta/.test(t)) return '🛒';
  if (/agend|cita|reserva/.test(t)) return '📅';
  return '✅';
}

// ---------------------------------------------------------------------------
// Tone helpers
// ---------------------------------------------------------------------------

type Tone = SiteBrief['tone'];
type Goal = SiteBrief['goal'];

function toneAdverb(tone: Tone): string {
  const map: Record<Tone, string> = {
    profesional: 'de manera profesional y confiable',
    cercano: 'de forma cercana y personalizada',
    premium: 'con exclusividad y excelencia',
    moderno: 'con tecnología de vanguardia',
    corporativo: 'con rigor corporativo y resultados comprobados',
  };
  return map[tone];
}

function toneAdjective(tone: Tone): string {
  const map: Record<Tone, string> = {
    profesional: 'profesional',
    cercano: 'cercano y humano',
    premium: 'premium y exclusivo',
    moderno: 'moderno e innovador',
    corporativo: 'corporativo y sólido',
  };
  return map[tone];
}

function goalCTA(goal: Goal): { primary: string; url: string } {
  const map: Record<Goal, { primary: string; url: string }> = {
    generar_prospectos: { primary: 'Solicitar información', url: '/contacto' },
    mostrar_servicios: { primary: 'Ver nuestros servicios', url: '/servicios' },
    posicionamiento_seo: { primary: 'Conoce más', url: '/nosotros' },
    vender_productos: { primary: 'Ver productos', url: '/productos' },
    agendar_citas: { primary: 'Agendar cita', url: '/agenda' },
  };
  return map[goal];
}

function goalTagline(goal: Goal): string {
  const map: Record<Goal, string> = {
    generar_prospectos: 'Asesoría personalizada para hacer crecer tu negocio',
    mostrar_servicios: 'Soluciones especializadas para cada necesidad',
    posicionamiento_seo: 'Referentes en la industria, comprometidos con tu éxito',
    vender_productos: 'Los mejores productos para profesionales exigentes',
    agendar_citas: 'Atención personalizada a tu alcance',
  };
  return map[goal];
}

// ---------------------------------------------------------------------------
// FAQ generation
// ---------------------------------------------------------------------------

function generateFAQItems(brief: SiteBrief): { question: string; answer: string }[] {
  const { businessName, industry, services, location, goal, tone, targetAudience } = brief;
  const cta = goalCTA(goal);
  const service1 = services[0] ?? 'nuestros servicios';
  const service2 = services[1] ?? services[0] ?? 'los servicios';

  const items: { question: string; answer: string }[] = [
    {
      question: `¿Qué servicios ofrece ${businessName}?`,
      answer: `En ${businessName} ofrecemos ${services.join(', ')}. Cada servicio está diseñado para atender las necesidades de ${targetAudience} ${toneAdverb(tone)}.`,
    },
    {
      question: `¿Dónde se encuentra ubicado ${businessName}?`,
      answer: `Estamos ubicados en ${location}. Puedes contactarnos por teléfono, WhatsApp o correo electrónico para obtener más información o agendar una consulta.`,
    },
    {
      question: `¿Cómo puedo contratar ${service1}?`,
      answer: `Contratar ${service1} es muy sencillo. Solo necesitas ponerte en contacto con nosotros a través de nuestro formulario, por teléfono o WhatsApp. Un especialista te guiará en cada paso del proceso.`,
    },
    {
      question: `¿Cuánto tiempo toma ver resultados con ${service2}?`,
      answer: `El tiempo varía según el proyecto y tus necesidades específicas. En la mayoría de los casos, nuestros clientes comienzan a notar resultados significativos en las primeras semanas. Durante la consulta inicial evaluamos tu situación y te damos un estimado personalizado.`,
    },
    {
      question: `¿${businessName} trabaja con empresas o también con personas físicas?`,
      answer: `Trabajamos tanto con empresas como con personas físicas. Nuestros servicios están pensados para ${targetAudience}, y adaptamos cada solución a las necesidades particulares de cada cliente.`,
    },
    {
      question: `¿Cuál es la experiencia de ${businessName} en el sector ${industry}?`,
      answer: `${businessName} cuenta con amplia experiencia en el sector ${industry}. Nuestro equipo está conformado por especialistas comprometidos con la calidad y la satisfacción del cliente, ofreciendo soluciones ${toneAdjective(tone)}s a lo largo de toda nuestra trayectoria.`,
    },
    {
      question: `¿Tienen algún tipo de garantía en sus servicios?`,
      answer: `Sí. En ${businessName} estamos comprometidos con la calidad de cada proyecto. Si en algún momento no quedas satisfecho con los resultados, trabajaremos contigo para encontrar la mejor solución hasta cumplir con tus expectativas.`,
    },
    {
      question: `¿Cómo puedo contactarlos para más información?`,
      answer: `Puedes contactarnos a través de nuestro formulario de contacto en ${cta.url}, por teléfono, WhatsApp o correo electrónico. Estaremos encantados de resolver todas tus dudas y orientarte hacia el servicio que mejor se adapte a tus necesidades.`,
    },
  ];

  return items.slice(0, 7);
}

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------

function generateTestimonials(brief: SiteBrief): { quote: string; author: string; role?: string }[] {
  const { industry, services, targetAudience, tone } = brief;
  const service1 = services[0] ?? 'el servicio';
  const service2 = services[1] ?? services[0] ?? 'los servicios';

  return [
    {
      quote: `Gracias a ${service1}, pude resolver un problema que llevaba mucho tiempo postergando. El trato fue ${toneAdjective(tone)} y los resultados superaron mis expectativas. Totalmente recomendado.`,
      author: 'María González',
      role: targetAudience.split(' ')[0] ?? 'Cliente satisfecha',
    },
    {
      quote: `Contraté ${service2} y fue la mejor decisión para mi empresa. El equipo es muy competente, siempre disponible y con un enfoque ${toneAdjective(tone)}. Los resultados hablan por sí solos.`,
      author: 'Carlos Hernández',
      role: `Empresario, sector ${industry}`,
    },
    {
      quote: `Llevo más de un año trabajando con ellos y no podría estar más satisfecho. Profesionalismo, puntualidad y resultados reales. Sin duda el mejor equipo en ${industry} que he encontrado.`,
      author: 'Ana Martínez',
      role: 'Emprendedora',
    },
  ].slice(0, 2);
}

// ---------------------------------------------------------------------------
// Service icons
// ---------------------------------------------------------------------------

const SERVICE_VERBS = [
  'Estrategia y ejecución de',
  'Soluciones integrales de',
  'Asesoría especializada en',
  'Gestión completa de',
  'Consultoría avanzada en',
  'Implementación experta de',
];

function buildServiceItems(services: string[]): { icon: string; title: string; description: string }[] {
  return services.map((svc, i) => ({
    icon: pickIcon(svc),
    title: svc,
    description: `${SERVICE_VERBS[i % SERVICE_VERBS.length]} ${svc.toLowerCase()} con metodología probada, resultados medibles y atención personalizada en cada etapa del proyecto.`,
  }));
}

// ---------------------------------------------------------------------------
// Values / differentiators
// ---------------------------------------------------------------------------

function buildValues(brief: SiteBrief): { icon: string; title: string; description: string }[] {
  const { tone, industry } = brief;
  const base = [
    {
      icon: '🏆',
      title: 'Experiencia comprobada',
      description: `Años de trayectoria en el sector ${industry} nos respaldan. Conocemos a fondo las necesidades del mercado y ofrecemos soluciones que realmente funcionan.`,
    },
    {
      icon: '🤝',
      title: 'Compromiso con el cliente',
      description: `Tu satisfacción es nuestra prioridad. Acompañamos cada proyecto de inicio a fin, garantizando comunicación clara y resultados ${toneAdjective(tone)}s.`,
    },
    {
      icon: '🔍',
      title: 'Enfoque personalizado',
      description: `Cada cliente es único. Analizamos tu situación particular y diseñamos soluciones a medida que se adaptan a tus objetivos y presupuesto.`,
    },
    {
      icon: '📈',
      title: 'Resultados medibles',
      description: `No prometemos, demostramos. Establecemos métricas claras desde el inicio para que puedas ver el avance y el impacto real de nuestro trabajo.`,
    },
  ];
  return base;
}

// ---------------------------------------------------------------------------
// Color palette by industry
// ---------------------------------------------------------------------------

/** Returns { primary, secondary } hex colors appropriate for the industry/tone. */
export function generateIndustryColors(
  industry: string,
  tone: Tone,
): { primary: string; secondary: string } {
  const lower = industry.toLowerCase();

  // Industry-specific palettes
  if (/legal|abogad|jur[íi]d|notari/.test(lower)) return { primary: '#1a2940', secondary: '#c9a84c' };
  if (/m[eé]dic|salud|cl[íi]nica|hospital|dental/.test(lower)) return { primary: '#0e6e7e', secondary: '#34b8c7' };
  if (/restaur|gastr|comida|café/.test(lower)) return { primary: '#5c2e0e', secondary: '#e07b39' };
  if (/tecnolog|software|digital|saas/.test(lower)) return { primary: '#0f2044', secondary: '#2563eb' };
  if (/seguro|finanz|banca|invers/.test(lower)) return { primary: '#0d3349', secondary: '#1b7fc4' };
  if (/inmobili|bienes ra[íi]ces|construcci/.test(lower)) return { primary: '#1c2b1a', secondary: '#6aaa58' };
  if (/educaci[oó]n|academia|formaci/.test(lower)) return { primary: '#2d1b69', secondary: '#7c3aed' };
  if (/moda|belleza|lujo|spa/.test(lower)) return { primary: '#2c1c1c', secondary: '#c9805a' };
  if (/marketing|publicidad|agencia creativa|branding/.test(lower)) return { primary: '#0f172a', secondary: '#e11d48' };
  if (/arquitectura|diseño/.test(lower)) return { primary: '#1a1a2e', secondary: '#b5834a' };
  if (/transporte|log[íi]stica/.test(lower)) return { primary: '#0f2b4a', secondary: '#f59e0b' };

  // Tone-based fallback
  const toneMap: Record<Tone, { primary: string; secondary: string }> = {
    premium: { primary: '#1a1a2e', secondary: '#b59a6a' },
    moderno: { primary: '#0f172a', secondary: '#0ea5e9' },
    corporativo: { primary: '#1e293b', secondary: '#334155' },
    cercano: { primary: '#1b4332', secondary: '#40916c' },
    profesional: { primary: '#1e3a5f', secondary: '#2d7dd2' },
  };
  return toneMap[tone];
}

// ---------------------------------------------------------------------------
// SEO generation
// ---------------------------------------------------------------------------

/** Truncates a string to maxLen chars, cutting at the last space before the limit. */
function truncateMeta(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const cut = text.lastIndexOf(' ', maxLen - 1);
  return cut > 0 ? text.slice(0, cut) + '…' : text.slice(0, maxLen - 1) + '…';
}

function generateSEO(
  pageName: string,
  brief: SiteBrief,
): {
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
  content_topics: string[];
} {
  const { businessName, industry, location, services, targetAudience } = brief;
  const service1 = services[0] ?? industry;
  const service2 = services[1] ?? services[0] ?? industry;
  const serviceList = services.slice(0, 3).join(', ');

  const metaTitles: Record<string, string> = {
    inicio: `${businessName} | ${industry} en ${location}`,
    servicios: `Servicios de ${industry} en ${location} | ${businessName}`,
    nosotros: `Quiénes somos | ${businessName} — ${industry} en ${location}`,
    faq: `Preguntas frecuentes sobre ${service1} | ${businessName}`,
    contacto: `Contacto | ${businessName} — ${industry} en ${location}`,
    productos: `Productos de ${industry} | ${businessName} en ${location}`,
    agenda: `Agendar cita | ${businessName} — ${industry} en ${location}`,
    equipo: `Nuestro equipo | ${businessName} — ${industry} en ${location}`,
    portafolio: `Portafolio de proyectos | ${businessName}`,
    'casos-de-exito': `Casos de éxito | ${businessName} — ${industry}`,
    blog: `Blog de ${industry} | ${businessName}`,
  };

  // Descriptions focused on value, not repeating businessName at start every time
  const metaDescs: Record<string, string> = {
    inicio: truncateMeta(`${service1} y ${service2} en ${location} para ${targetAudience}. Soluciones ${toneAdjective(brief.tone)}s con resultados medibles. Conoce ${businessName}.`, 160),
    servicios: truncateMeta(`${serviceList} en ${location}. Servicios ${toneAdjective(brief.tone)}s de ${industry} para ${targetAudience}. Consulta sin costo disponible.`, 160),
    nosotros: truncateMeta(`Conoce el equipo de ${businessName}: empresa de ${industry} en ${location} con compromiso genuino hacia ${targetAudience}.`, 160),
    faq: truncateMeta(`Respuestas sobre ${service1}, ${service2} y más servicios de ${industry} en ${location}. Todo lo que necesitas saber antes de contratar.`, 160),
    contacto: truncateMeta(`Escríbenos, llámanos o visítanos en ${location}. Especialistas en ${industry} listos para atender a ${targetAudience}.`, 160),
    productos: truncateMeta(`Catálogo de ${industry} en ${location}: ${serviceList}. Calidad garantizada para ${targetAudience}.`, 160),
    agenda: truncateMeta(`Reserva tu cita de ${service1} en ${location}. Atención ${toneAdjective(brief.tone)} para ${targetAudience}. Confirmación en menos de 24 h.`, 160),
    equipo: truncateMeta(`Conoce a los especialistas de ${businessName}: equipo de ${industry} en ${location} con experiencia comprobada.`, 160),
    portafolio: truncateMeta(`Proyectos de ${industry} realizados por ${businessName} en ${location}. Resultados reales para ${targetAudience}.`, 160),
    'casos-de-exito': truncateMeta(`Casos de éxito de ${businessName}: cómo hemos ayudado a ${targetAudience} con ${service1} en ${location}.`, 160),
    blog: truncateMeta(`Artículos sobre ${industry}, ${service1} y tendencias del sector. Contenido de valor de ${businessName} para ${targetAudience}.`, 160),
  };

  const slug = toSlug(pageName);
  const meta_title = metaTitles[slug] ?? `${pageName} | ${businessName}`;
  const rawDesc = metaDescs[slug] ?? truncateMeta(`${service1} en ${location} para ${targetAudience}. ${businessName}: soluciones ${toneAdjective(brief.tone)}s de ${industry}.`, 160);
  const meta_description = rawDesc;

  const semantic_keywords = [
    `${service1} en ${location}`,
    `${industry} ${location}`,
    `${businessName}`,
    `${service2} ${location}`,
    `mejores ${industry} en ${location}`,
    `${targetAudience} ${industry}`,
    `${service1} ${toneAdjective(brief.tone)}`,
    `contratar ${service1}`,
  ].slice(0, 8);

  const topical_entities = [
    businessName,
    industry,
    location,
    services[0] ?? industry,
    targetAudience,
  ].slice(0, 5);

  const ai_summary = truncateMeta(`${businessName} es una empresa de ${industry} en ${location} especializada en ${serviceList} para ${targetAudience}.`, 200);

  const content_topics = [
    `Servicios de ${industry}`,
    `${industry} en ${location}`,
    `Soluciones para ${targetAudience}`,
    service1,
    'Atención personalizada',
  ];

  return {
    meta_title,
    meta_description,
    og_title: meta_title,
    og_description: meta_description,
    semantic_keywords,
    topical_entities,
    ai_summary,
    content_topics,
  };
}

// ---------------------------------------------------------------------------
// Page builders
// ---------------------------------------------------------------------------

function buildHomePage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, description, services, location, tone, goal, targetAudience } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('inicio', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: `${industry} en ${location}`,
        title: goalTagline(goal),
        subtitle: description || `Soluciones ${toneAdjective(tone)}s de ${industry} para ${targetAudience} en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Quiénes somos',
        secondaryButtonUrl: '/nosotros',
        align: 'center',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Lo que hacemos',
        title: `Servicios de ${industry} para ${targetAudience}`,
        subtitle: `Soluciones ${toneAdjective(tone)}s adaptadas a tus objetivos, con resultados medibles desde el primer proyecto.`,
        columns: services.length <= 2 ? 2 : services.length === 3 ? 3 : 4,
        items: buildServiceItems(services),
        background: 'gray',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `${industry} en ${location}`,
        eyebrow: '¿Por qué elegirnos?',
        title: `Compromiso, experiencia y resultados reales`,
        body: `Combinamos experiencia en ${industry} con un enfoque ${toneAdjective(tone)} centrado en ${targetAudience}. Cada proyecto recibe atención personalizada, comunicación transparente y seguimiento continuo para garantizar que alcances tus objetivos en ${location} y más allá.`,
        buttonText: 'Conocer nuestra historia',
        buttonUrl: '/nosotros',
        imagePosition: 'right',
      },
    },
    {
      type: 'testimonials',
      data: {
        eyebrow: 'Clientes satisfechos',
        title: 'Lo que dicen quienes trabajan con nosotros',
        items: generateTestimonials(brief),
        background: 'white',
      },
    },
    {
      type: 'cta',
      data: {
        title: '¿Listo para dar el siguiente paso?',
        subtitle: `Cuéntanos tu proyecto y te mostraremos cómo podemos ayudarte ${toneAdverb(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver todos los servicios',
        secondaryButtonUrl: '/servicios',
        background: 'brand',
      },
    },
  ];

  return {
    title: 'Inicio',
    slug: 'inicio',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildServiciosPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, services, location, tone, goal, targetAudience, description } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('servicios', brief);

  const serviceCards = services.map((svc) => ({
    icon: pickIcon(svc),
    title: svc,
    description: `${svc} diseñado para ${targetAudience} con metodología probada, equipo especializado y enfoque ${toneAdjective(tone)} orientado a resultados medibles.`,
  }));

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Nuestros servicios',
        title: `Soluciones de ${industry} para ${targetAudience}`,
        subtitle: `En ${businessName} ofrecemos ${services.length > 1 ? services.slice(0, 2).join(' y ') : services[0]} en ${location}. Conoce cada uno de nuestros servicios ${toneAdjective(tone)}s.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        align: 'center',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Catálogo completo',
        title: `Servicios especializados para ${targetAudience}`,
        subtitle: `Cada servicio está diseñado ${toneAdverb(tone)} para satisfacer tus necesidades específicas con resultados comprobados.`,
        columns: services.length <= 2 ? 2 : services.length === 3 ? 3 : 4,
        items: serviceCards,
        background: 'white',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `Calidad en ${industry} - ${businessName}`,
        eyebrow: 'Nuestra metodología',
        title: `Cómo trabajamos en ${businessName}`,
        body: `${description} Nuestro proceso de trabajo garantiza transparencia, comunicación constante y resultados medibles. Desde el primer contacto hasta la entrega final, acompañamos a cada cliente ${toneAdverb(tone)}, asegurándonos de superar sus expectativas en cada proyecto.`,
        buttonText: cta.primary,
        buttonUrl: cta.url,
        imagePosition: 'left',
      },
    },
    {
      type: 'cta',
      data: {
        title: `Comienza hoy con ${businessName}`,
        subtitle: `Nuestros especialistas en ${industry} están listos para atenderte en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Contáctanos',
        secondaryButtonUrl: '/contacto',
        background: 'dark',
      },
    },
  ];

  return {
    title: 'Servicios',
    slug: 'servicios',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildNosotrosPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, description, targetAudience, location, tone, goal } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('nosotros', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Quiénes somos',
        title: `${businessName}: ${toneAdjective(tone).charAt(0).toUpperCase() + toneAdjective(tone).slice(1)} y comprometido`,
        subtitle: `Somos una empresa de ${industry} en ${location} dedicada a ${targetAudience}. Conoce nuestra historia, valores y lo que nos hace diferentes.`,
        primaryButtonText: 'Nuestros servicios',
        primaryButtonUrl: '/servicios',
        secondaryButtonText: cta.primary,
        secondaryButtonUrl: cta.url,
        align: 'left',
      },
    },
    {
      type: 'text_section',
      data: {
        eyebrow: 'Nuestra historia',
        title: `La historia detrás de ${businessName}`,
        body: `${businessName} nació con una misión clara: ofrecer soluciones de ${industry} ${toneAdverb(tone)} para ${targetAudience} en ${location} y más allá.\n\n${description}\n\nDesde nuestros inicios, hemos mantenido un firme compromiso con la calidad, la transparencia y la innovación. Cada proyecto que emprendemos refleja nuestra pasión por lo que hacemos y nuestro deseo genuino de hacer una diferencia en la vida de nuestros clientes.\n\nNuestro equipo está conformado por profesionales altamente calificados en ${industry}, comprometidos con la formación continua y la adopción de las mejores prácticas del sector. Trabajamos con integridad, responsabilidad y un enfoque centrado en los resultados que nuestros clientes necesitan.`,
        align: 'left',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `Equipo ${businessName} - ${industry}`,
        eyebrow: 'Nuestro equipo',
        title: `Profesionales dedicados a ${targetAudience}`,
        body: `En ${businessName} contamos con un equipo multidisciplinario con profunda experiencia en ${industry}. Cada integrante aporta conocimiento especializado y un compromiso genuino con la satisfacción del cliente. Nos mantenemos actualizados con las últimas tendencias y regulaciones del sector para ofrecerte siempre la mejor asesoría disponible en ${location}.`,
        buttonText: cta.primary,
        buttonUrl: cta.url,
        imagePosition: 'right',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Nuestros pilares',
        title: `Los valores que guían a ${businessName}`,
        subtitle: 'Estos principios nos definen y nos distinguen en el sector.',
        columns: 4,
        items: buildValues(brief),
        background: 'gray',
      },
    },
    {
      type: 'cta',
      data: {
        title: `Trabaja con ${businessName}`,
        subtitle: `Únete a los clientes que ya confían en nosotros para sus necesidades de ${industry}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Conocer servicios',
        secondaryButtonUrl: '/servicios',
        background: 'brand',
      },
    },
  ];

  return {
    title: 'Nosotros',
    slug: 'nosotros',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildFAQPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, location, tone, goal } = brief;
  const cta = goalCTA(goal);
  const seo = generateSEO('faq', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Dudas frecuentes',
        title: 'Preguntas frecuentes sobre nuestros servicios',
        subtitle: `Resolvemos las dudas más comunes sobre ${businessName} y nuestros servicios de ${industry} en ${location}. Si tienes alguna pregunta adicional, no dudes en contactarnos.`,
        primaryButtonText: 'Contáctanos',
        primaryButtonUrl: '/contacto',
        align: 'center',
      },
    },
    {
      type: 'faq',
      data: {
        eyebrow: 'FAQ',
        title: `Todo lo que necesitas saber sobre ${businessName}`,
        items: generateFAQItems(brief),
      },
    },
    {
      type: 'cta',
      data: {
        title: '¿No encontraste lo que buscabas?',
        subtitle: `Escríbenos directamente y con gusto resolveremos tu duda ${toneAdverb(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Escribirnos',
        secondaryButtonUrl: '/contacto',
        background: 'light',
      },
    },
  ];

  return {
    title: 'Preguntas Frecuentes',
    slug: 'faq',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildContactoPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, location, phone, email, whatsapp, tone, goal, targetAudience } = brief;
  const seo = generateSEO('contacto', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Ponte en contacto',
        title: `Contáctanos — estamos listos para ayudarte`,
        subtitle: `En ${businessName} atendemos a ${targetAudience} ${toneAdverb(tone)}. Completa el formulario o comunícate directamente con nuestro equipo en ${location}.`,
        align: 'center',
      },
    },
    {
      type: 'contact_form',
      data: {
        title: `Envíanos un mensaje`,
        subtitle: `Nuestro equipo de ${industry} en ${location} te responderá a la brevedad posible.`,
        fields: [
          { name: 'name', label: 'Nombre completo', type: 'text', placeholder: 'Tu nombre completo', required: true },
          { name: 'email', label: 'Correo electrónico', type: 'email', placeholder: 'tu@correo.com', required: true },
          { name: 'phone', label: 'Teléfono', type: 'tel', placeholder: '+52 000 000 0000', required: false },
          { name: 'message', label: 'Mensaje', type: 'textarea', placeholder: `¿En qué podemos ayudarte? Cuéntanos sobre tu necesidad de ${industry}.`, required: true },
        ],
        submitLabel: 'Enviar mensaje',
        showContactInfo: true,
        email,
        phone,
        whatsapp,
      },
    },
    {
      type: 'text_section',
      data: {
        eyebrow: 'Información de contacto',
        title: `Visítanos o escríbenos directamente`,
        body: `**Ubicación:** ${location}\n\n**Teléfono:** ${phone}\n\n**WhatsApp:** ${whatsapp}\n\n**Correo electrónico:** ${email}\n\nNuestro equipo está disponible para atender tus consultas de lunes a viernes en horario de oficina. También puedes escribirnos por WhatsApp para una respuesta más rápida. En ${businessName} nos comprometemos a responder cada mensaje ${toneAdverb(tone)}.`,
        align: 'left',
      },
    },
  ];

  return {
    title: 'Contacto',
    slug: 'contacto',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildProductosPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, services, location, tone, goal, targetAudience } = brief;
  const cta = goalCTA(goal);
  const seo = generateSEO('productos', brief);

  const productItems = services.map((svc) => ({
    icon: pickIcon(svc),
    title: svc,
    description: `${svc}: solución ${toneAdjective(tone)} diseñada para ${targetAudience}. Calidad garantizada con soporte de ${businessName} en ${location}.`,
  }));

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Catálogo',
        title: `Productos de ${industry} para ${targetAudience}`,
        subtitle: `Explora el catálogo completo de ${businessName} y encuentra la solución que mejor se adapta a tus necesidades en ${location}.`,
        primaryButtonText: 'Ver catálogo',
        primaryButtonUrl: '#catalogo',
        secondaryButtonText: 'Contactar',
        secondaryButtonUrl: '/contacto',
        align: 'center',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Catálogo de productos',
        title: `Lo mejor de ${industry} en un solo lugar`,
        subtitle: `Todos nuestros productos están respaldados por la experiencia y compromiso de ${businessName}.`,
        columns: services.length <= 2 ? 2 : services.length === 3 ? 3 : 4,
        items: productItems,
        background: 'white',
      },
    },
    {
      type: 'cta',
      data: {
        title: `¿Te interesa alguno de nuestros productos?`,
        subtitle: `Contáctanos para recibir más información, precios y disponibilidad en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Escribirnos',
        secondaryButtonUrl: '/contacto',
        background: 'brand',
      },
    },
  ];

  return {
    title: 'Productos',
    slug: 'productos',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildAgendaPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, services, location, phone, email, whatsapp, tone, targetAudience } = brief;
  const seo = generateSEO('agenda', brief);

  const serviceOptions = services.map((s) => s);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Reserva tu espacio',
        title: `Agenda tu cita con ${businessName}`,
        subtitle: `Selecciona el servicio que necesitas y elige el horario que mejor te convenga. Nuestro equipo de ${industry} en ${location} estará listo para atenderte ${toneAdverb(tone)}.`,
        primaryButtonText: 'Reservar ahora',
        primaryButtonUrl: '#agenda-form',
        align: 'center',
      },
    },
    {
      type: 'text_section',
      data: {
        eyebrow: 'Cómo funciona',
        title: `Agendar con ${businessName} es muy sencillo`,
        body: `**1. Elige tu servicio.** Selecciona de nuestra lista el servicio que necesitas: ${services.join(', ')}.\n\n**2. Completa el formulario.** Ingresa tus datos de contacto y selecciona el servicio de tu interés. Si tienes una preferencia de fecha u hora, inclúyela en el campo de mensaje.\n\n**3. Confirmación.** Uno de nuestros especialistas te contactará en un lapso de 24 horas para confirmar tu cita y coordinar los detalles finales.\n\n**4. Tu cita.** Llega con tranquilidad sabiendo que cuentas con atención ${toneAdjective(tone)} de parte de ${businessName}.\n\nPara citas de urgencia o consultas inmediatas, también puedes contactarnos directamente por teléfono o WhatsApp.`,
        align: 'left',
      },
    },
    {
      type: 'contact_form',
      data: {
        title: 'Solicita tu cita',
        subtitle: `Completa el formulario y te contactaremos a la brevedad para confirmar tu cita de ${industry}.`,
        fields: [
          { name: 'name', label: 'Nombre completo', type: 'text', placeholder: 'Tu nombre completo', required: true },
          { name: 'email', label: 'Correo electrónico', type: 'email', placeholder: 'tu@correo.com', required: true },
          { name: 'phone', label: 'Teléfono / WhatsApp', type: 'tel', placeholder: '+52 000 000 0000', required: true },
          {
            name: 'service',
            label: 'Servicio de interés',
            type: 'select',
            options: serviceOptions,
            required: true,
          },
          { name: 'message', label: 'Notas adicionales', type: 'textarea', placeholder: 'Preferencia de fecha, hora o cualquier información relevante para tu cita.', required: false },
        ],
        submitLabel: 'Solicitar cita',
        showContactInfo: true,
        email,
        phone,
        whatsapp,
      },
    },
    {
      type: 'cta',
      data: {
        title: `¿Prefieres contactarnos directamente?`,
        subtitle: `Llámanos o escríbenos por WhatsApp y agendamos tu cita de inmediato.`,
        primaryButtonText: `Llamar ahora`,
        primaryButtonUrl: `tel:${phone.replace(/\s/g, '')}`,
        secondaryButtonText: 'WhatsApp',
        secondaryButtonUrl: `https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`,
        background: 'dark',
      },
    },
  ];

  return {
    title: 'Agenda tu Cita',
    slug: 'agenda',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildEquipoPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, targetAudience, location, tone, goal, services } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('equipo', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Nuestro equipo',
        title: `Especialistas comprometidos con tu éxito`,
        subtitle: `Conoce a los profesionales de ${industry} que trabajan cada día para entregar resultados ${toneAdjective(tone)}s a ${targetAudience} en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Nuestros servicios',
        secondaryButtonUrl: '/servicios',
        align: 'center',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `Equipo de ${industry} en ${location}`,
        eyebrow: 'Quiénes somos',
        title: `Un equipo apasionado por ${industry}`,
        body: `Nuestro equipo está formado por especialistas con amplia trayectoria en ${industry} y un compromiso genuino con la satisfacción de ${targetAudience}. Cada integrante aporta perspectiva única, rigor técnico y creatividad para diseñar soluciones que realmente funcionan.\n\nNos mantenemos en constante formación para incorporar las mejores prácticas del sector y ofrecer siempre servicios de primer nivel en ${location}.`,
        buttonText: 'Contáctanos',
        buttonUrl: '/contacto',
        imagePosition: 'right',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Nuestras fortalezas',
        title: `Lo que nos define como equipo`,
        subtitle: 'Valores y capacidades que llevamos a cada proyecto.',
        columns: 4,
        items: buildValues(brief),
        background: 'gray',
      },
    },
    {
      type: 'cta',
      data: {
        title: '¿Quieres conocernos mejor?',
        subtitle: `Escríbenos y con gusto te presentamos a los especialistas que trabajarán en tu proyecto.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        background: 'brand',
      },
    },
  ];

  return {
    title: 'Nuestro Equipo',
    slug: 'equipo',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildPortafolioPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, targetAudience, location, tone, goal, services } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('portafolio', brief);

  const projectItems = services.slice(0, 6).map((svc, i) => ({
    icon: pickIcon(svc),
    title: `Proyecto: ${svc}`,
    description: `Implementamos una estrategia de ${svc.toLowerCase()} para ${targetAudience}, logrando mejoras significativas en métricas clave y superando los objetivos del cliente.`,
  }));

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Proyectos realizados',
        title: `Portafolio de trabajo en ${industry}`,
        subtitle: `Proyectos reales con resultados comprobados para ${targetAudience} en ${location}. Cada caso refleja nuestro compromiso con la excelencia ${toneAdjective(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Contactar',
        secondaryButtonUrl: '/contacto',
        align: 'center',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Casos seleccionados',
        title: `Proyectos destacados de ${industry}`,
        subtitle: 'Una muestra de los proyectos en los que hemos generado valor real para nuestros clientes.',
        columns: 3,
        items: projectItems,
        background: 'white',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `Portafolio de ${industry}`,
        eyebrow: 'Nuestra metodología',
        title: `De la idea a los resultados`,
        body: `Cada proyecto del portafolio refleja un proceso estructurado: análisis, estrategia, ejecución y medición. Trabajamos con ${targetAudience} para entender sus objetivos únicos y diseñar soluciones de ${industry} a la medida de sus necesidades en ${location}.`,
        buttonText: 'Hablemos de tu proyecto',
        buttonUrl: '/contacto',
        imagePosition: 'left',
      },
    },
    {
      type: 'cta',
      data: {
        title: '¿Tu proyecto podría ser el próximo caso de éxito?',
        subtitle: `Cuéntanos tu desafío y diseñaremos juntos la solución ${toneAdjective(tone)} perfecta.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        background: 'dark',
      },
    },
  ];

  return {
    title: 'Portafolio',
    slug: 'portafolio',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

function buildCasosDeExitoPage(brief: SiteBrief, sortOrder: number): GeneratedPage {
  const { businessName, industry, targetAudience, location, tone, goal, services } = brief;
  const cta = goalCTA(goal);
  const industryImage = getIndustryImage(industry);
  const seo = generateSEO('casos-de-exito', brief);

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: 'Resultados comprobados',
        title: `Casos de éxito en ${industry}`,
        subtitle: `Historias reales de ${targetAudience} que transformaron sus resultados con nuestras soluciones de ${industry} en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver servicios',
        secondaryButtonUrl: '/servicios',
        align: 'center',
      },
    },
    {
      type: 'testimonials',
      data: {
        eyebrow: 'Lo que dicen nuestros clientes',
        title: `Resultados que hablan por sí solos`,
        items: [
          ...generateTestimonials(brief),
          {
            quote: `La experiencia superó todas nuestras expectativas. El equipo entendió perfectamente nuestras necesidades y entregó resultados concretos en tiempo récord.`,
            author: 'Roberto Sánchez',
            role: `Director, empresa de ${industry}`,
          },
        ],
        background: 'gray',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `Casos de éxito en ${industry}`,
        eyebrow: 'Impacto medible',
        title: `Más allá de las promesas: resultados reales`,
        body: `Cada caso de éxito representa horas de trabajo estratégico, ejecución precisa y seguimiento continuo. Nuestros clientes de ${industry} en ${location} han visto mejoras concretas en sus indicadores clave gracias a soluciones personalizadas para ${targetAudience}.\n\nNo solo entregamos proyectos: construimos relaciones a largo plazo basadas en la confianza y los resultados ${toneAdjective(tone)}s que generamos juntos.`,
        buttonText: '¿Quieres ser el próximo caso de éxito?',
        buttonUrl: '/contacto',
        imagePosition: 'right',
      },
    },
    {
      type: 'cta',
      data: {
        title: 'Construye tu propio caso de éxito',
        subtitle: `Contáctanos hoy y descubre cómo podemos transformar tus resultados de ${industry} ${toneAdverb(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver portafolio',
        secondaryButtonUrl: '/portafolio',
        background: 'brand',
      },
    },
  ];

  return {
    title: 'Casos de Éxito',
    slug: 'casos-de-exito',
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

// ---------------------------------------------------------------------------
// Service landing page builder
// ---------------------------------------------------------------------------

function buildServiceLandingPage(
  serviceName: string,
  brief: SiteBrief,
  sortOrder: number,
): GeneratedPage {
  const { businessName, industry, targetAudience, location, tone, goal } = brief;
  const cta = goalCTA(goal);
  const slug = toSlug(serviceName);
  const industryImage = getIndustryImage(industry + ' ' + serviceName);
  const icon = pickIcon(serviceName);

  const seo = {
    meta_title: `${serviceName} | ${businessName}`,
    meta_description: `Descubre cómo ${businessName} puede ayudarte con ${serviceName.toLowerCase()} en ${location}. Soluciones ${toneAdjective(tone)}s para ${targetAudience}.`,
    og_title: `${serviceName} | ${businessName}`,
    og_description: `${businessName} ofrece ${serviceName.toLowerCase()} ${toneAdverb(tone)} para ${targetAudience} en ${location}.`,
    semantic_keywords: [
      `${serviceName.toLowerCase()} ${location}`,
      `${serviceName.toLowerCase()} ${toneAdjective(tone)}`,
      `${businessName} ${serviceName.toLowerCase()}`,
      `agencia ${serviceName.toLowerCase()}`,
      `servicio ${serviceName.toLowerCase()}`,
    ],
    topical_entities: [businessName, serviceName, industry, location, targetAudience],
    ai_summary: `Página dedicada al servicio de ${serviceName} ofrecido por ${businessName} en ${location}.`,
    content_topics: [serviceName, industry, `Agencia de ${serviceName}`, `${serviceName} para empresas`, location],
  };

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: industry,
        title: `${serviceName} ${toneAdjective(tone).charAt(0).toUpperCase() + toneAdjective(tone).slice(1)} para ${targetAudience}`,
        subtitle: `En ${businessName} ofrecemos ${serviceName.toLowerCase()} ${toneAdverb(tone)}, con resultados medibles y estrategias adaptadas a las necesidades de cada cliente en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver todos los servicios',
        secondaryButtonUrl: '/servicios',
        align: 'center',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `${serviceName} - ${businessName}`,
        eyebrow: `¿Qué es ${serviceName}?`,
        title: `${icon} ${serviceName}: la solución que tu negocio necesita`,
        body: `${serviceName} es una de las áreas clave en las que ${businessName} se especializa. Nuestro equipo de expertos diseña estrategias personalizadas para ${targetAudience} que buscan resultados reales ${toneAdverb(tone)}.\n\nContamos con metodologías probadas, herramientas de vanguardia y un enfoque orientado a la medición continua para maximizar el impacto de cada proyecto de ${serviceName.toLowerCase()}.`,
        buttonText: cta.primary,
        buttonUrl: cta.url,
        imagePosition: 'right',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Lo que incluye',
        title: `¿Qué obtienes con nuestro servicio de ${serviceName}?`,
        subtitle: `Cada proyecto de ${serviceName.toLowerCase()} está diseñado para generar valor real y resultados medibles.`,
        columns: 3,
        items: [
          {
            icon: '🎯',
            title: 'Estrategia personalizada',
            description: `Analizamos tu negocio y diseñamos una estrategia de ${serviceName.toLowerCase()} adaptada a tus objetivos específicos y presupuesto.`,
          },
          {
            icon: '📊',
            title: 'Métricas y reportes',
            description: `Seguimiento constante de los indicadores clave para que siempre sepas el impacto real de tu inversión en ${serviceName.toLowerCase()}.`,
          },
          {
            icon: '🚀',
            title: 'Implementación ágil',
            description: `Ejecutamos con rapidez y eficiencia, minimizando tiempos de espera y maximizando el retorno de cada acción.`,
          },
          {
            icon: '🤝',
            title: 'Soporte continuo',
            description: `Un equipo dedicado siempre disponible para responder tus preguntas, ajustar la estrategia y acompañarte en cada etapa.`,
          },
          {
            icon: '💡',
            title: 'Innovación constante',
            description: `Nos mantenemos actualizados con las últimas tendencias de ${serviceName.toLowerCase()} para que tu negocio siempre esté un paso adelante.`,
          },
          {
            icon: '✅',
            title: 'Resultados garantizados',
            description: `Nos comprometemos con los resultados. Si no alcanzamos los objetivos acordados, rediseñamos la estrategia sin costo adicional.`,
          },
        ],
        background: 'gray',
      },
    },
    {
      type: 'testimonials',
      data: {
        eyebrow: 'Casos reales',
        title: `Lo que dicen nuestros clientes sobre nuestro ${serviceName}`,
        items: [
          {
            quote: `Gracias al servicio de ${serviceName.toLowerCase()} de ${businessName}, logramos resultados que nunca habíamos alcanzado. El equipo es altamente profesional y siempre disponible.`,
            author: 'Cliente satisfecho',
            role: targetAudience.split(' ')[0] ?? 'Emprendedor',
          },
          {
            quote: `${businessName} transformó nuestra estrategia de ${serviceName.toLowerCase()}. En poco tiempo vimos un impacto real en nuestros indicadores. Totalmente recomendado.`,
            author: 'Director de Marketing',
            role: industry,
          },
        ],
        background: 'white',
      },
    },
    {
      type: 'cta',
      data: {
        title: `¿Listo para potenciar tu ${serviceName}?`,
        subtitle: `Contáctanos hoy y recibe una consulta sin costo sobre cómo ${businessName} puede ayudarte ${toneAdverb(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver más servicios',
        secondaryButtonUrl: '/servicios',
        background: 'brand',
      },
    },
  ];

  return {
    title: serviceName,
    slug,
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

// ---------------------------------------------------------------------------
// Generic named page builder (for pages like "Blog", "Casos de Éxito", etc.)
// ---------------------------------------------------------------------------

function buildGenericPage(
  pageName: string,
  brief: SiteBrief,
  sortOrder: number,
  slugOverride?: string,
): GeneratedPage {
  const { businessName, industry, targetAudience, location, tone, goal, services } = brief;
  const cta = goalCTA(goal);
  const slug = slugOverride ?? toSlug(pageName);
  const industryImage = getIndustryImage(industry);

  const seo = {
    meta_title: `${pageName} | ${businessName}`,
    meta_description: `${pageName} de ${businessName}. ${industry} ${toneAdjective(tone)} en ${location} para ${targetAudience}.`,
    og_title: `${pageName} | ${businessName}`,
    og_description: `${pageName} de ${businessName} — ${industry} en ${location}.`,
    semantic_keywords: [`${pageName.toLowerCase()} ${location}`, `${businessName}`, `${industry}`, `${pageName.toLowerCase()} ${toneAdjective(tone)}`],
    topical_entities: [businessName, pageName, industry, location],
    ai_summary: `Sección de ${pageName} de ${businessName}.`,
    content_topics: [pageName, industry, businessName],
  };

  const blocks: Block[] = [
    {
      type: 'hero',
      data: {
        eyebrow: industry,
        title: `${pageName} — ${businessName}`,
        subtitle: `Descubre ${pageName.toLowerCase()} de ${businessName}: soluciones ${toneAdjective(tone)}s para ${targetAudience} en ${location}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        secondaryButtonText: 'Ver servicios',
        secondaryButtonUrl: '/servicios',
        align: 'center',
      },
    },
    {
      type: 'image_text',
      data: {
        imageUrl: industryImage,
        imageAlt: `${pageName} - ${businessName}`,
        eyebrow: pageName,
        title: `Nuestro enfoque en ${pageName}`,
        body: `En ${businessName} abordamos ${pageName.toLowerCase()} con un enfoque ${toneAdjective(tone)}, centrado en las necesidades reales de ${targetAudience}. Combinamos experiencia, metodología y creatividad para ofrecer resultados que superan expectativas en ${location} y más allá.\n\nCada proyecto de ${pageName.toLowerCase()} es único, por eso diseñamos soluciones a medida que se adaptan perfectamente a los objetivos de cada cliente.`,
        buttonText: cta.primary,
        buttonUrl: cta.url,
        imagePosition: 'left',
      },
    },
    {
      type: 'feature_grid',
      data: {
        eyebrow: 'Lo que ofrecemos',
        title: `${pageName} con resultados reales`,
        subtitle: `Cada proyecto incluye estrategia, ejecución y seguimiento continuo para garantizar el máximo impacto.`,
        columns: 3,
        items: services.slice(0, 6).map(svc => ({
          icon: pickIcon(svc),
          title: svc,
          description: `${svc} integrado en nuestra propuesta de ${pageName.toLowerCase()} para potenciar los resultados de tu negocio.`,
        })),
        background: 'gray',
      },
    },
    {
      type: 'cta',
      data: {
        title: `¿Te interesa saber más sobre ${pageName}?`,
        subtitle: `Contáctanos y descubre cómo ${businessName} puede ayudarte ${toneAdverb(tone)}.`,
        primaryButtonText: cta.primary,
        primaryButtonUrl: cta.url,
        background: 'brand',
      },
    },
  ];

  return {
    title: pageName,
    slug,
    blocks,
    ...seo,
    sort_order: sortOrder,
    status: 'published',
  };
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

// Page names that map to existing dedicated builders
const DEDICATED_PAGE_BUILDERS: Record<string, (brief: SiteBrief, order: number) => GeneratedPage> = {
  inicio: buildHomePage,
  home: buildHomePage,
  servicios: buildServiciosPage,
  nosotros: buildNosotrosPage,
  faq: buildFAQPage,
  'preguntas frecuentes': buildFAQPage,
  contacto: buildContactoPage,
  productos: buildProductosPage,
  agenda: buildAgendaPage,
  equipo: buildEquipoPage,
  'nuestro equipo': buildEquipoPage,
  portafolio: buildPortafolioPage,
  portfolio: buildPortafolioPage,
  'casos de éxito': buildCasosDeExitoPage,
  'casos de exito': buildCasosDeExitoPage,
  'casos-de-exito': buildCasosDeExitoPage,
};

export function generateSiteFromBrief(
  brief: SiteBrief,
  requestedPages?: string[],
): GeneratedSite {
  const { businessName, industry, description, goal, services, tone } = brief;

  // Use industry-appropriate palette when user leaves colors at defaults
  const DEFAULT_COLORS = ['#0f172a', '#64748b', '#000000', '#ffffff', '#333333', '#2563eb'];
  const isDefaultColor = (c: string) => !c || DEFAULT_COLORS.includes(c.toLowerCase());
  const inferredColors = generateIndustryColors(industry, tone ?? 'profesional');
  const primaryColor = isDefaultColor(brief.primaryColor) ? inferredColors.primary : brief.primaryColor;
  const secondaryColor = isDefaultColor(brief.secondaryColor) ? inferredColors.secondary : brief.secondaryColor;

  const pages: GeneratedPage[] = [];
  let order = 0;
  const addedSlugs = new Set<string>();

  const addPage = (page: GeneratedPage) => {
    if (!addedSlugs.has(page.slug)) {
      addedSlugs.add(page.slug);
      pages.push(page);
    }
  };

  if (requestedPages && requestedPages.length > 0) {
    // Build pages in the requested order
    for (const pageName of requestedPages) {
      const key = pageName.toLowerCase().trim();
      // Use short slugs for custom/long page titles to keep URLs clean
      const slug = toShortSlug(pageName);

      if (addedSlugs.has(slug)) continue;

      const dedicatedBuilder = DEDICATED_PAGE_BUILDERS[key];
      if (dedicatedBuilder) {
        addPage(dedicatedBuilder(brief, order++));
        continue;
      }

      // Check if it matches a service
      const fullSlug = toSlug(pageName);
      const matchedService = services.find(
        svc => toSlug(svc) === fullSlug || svc.toLowerCase() === key,
      );
      if (matchedService) {
        addPage(buildServiceLandingPage(matchedService, brief, order++));
        continue;
      }

      // Generic named page — use short slug for clean URLs
      addPage(buildGenericPage(pageName, brief, order++, slug));
    }
  } else {
    // Default pages
    addPage(buildHomePage(brief, order++));
    addPage(buildServiciosPage(brief, order++));

    if (goal === 'vender_productos') addPage(buildProductosPage(brief, order++));
    if (goal === 'agendar_citas') addPage(buildAgendaPage(brief, order++));

    addPage(buildNosotrosPage(brief, order++));
    addPage(buildFAQPage(brief, order++));
    addPage(buildContactoPage(brief, order++));
  }

  // Guarantee home page exists
  if (!addedSlugs.has('inicio') && !addedSlugs.has('home')) {
    pages.unshift(buildHomePage(brief, -1));
    pages.forEach((p, i) => { p.sort_order = i; });
  }

  const suggestedNav = pages.map((p) => p.slug);

  return {
    name: businessName,
    slug: toSlug(businessName),
    description,
    primary_color: primaryColor,
    secondary_color: secondaryColor,
    pages,
    suggestedNav,
  };
}

// ---------------------------------------------------------------------------
// Class-based provider
// ---------------------------------------------------------------------------

export class LocalRuleBasedGenerationProvider implements SiteGenerationProvider {
  async generateSite(brief: SiteBrief): Promise<GeneratedSite> {
    return generateSiteFromBrief(brief);
  }
}
