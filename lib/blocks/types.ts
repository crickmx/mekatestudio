export type BlockType =
  | 'hero'
  | 'text_section'
  | 'feature_grid'
  | 'cta'
  | 'contact_form'
  | 'faq'
  | 'image_text'
  | 'testimonials'
  | 'visual_clone_section';

// ── Hero ─────────────────────────────────────────────────────────────────────
export interface HeroFormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea';
  placeholder?: string;
  required?: boolean;
}
export interface HeroForm {
  fields: HeroFormField[];
  submitLabel?: string;
}
export interface HeroData {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  bullets?: string[];
  primaryButtonText?: string;
  primaryButtonUrl?: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
  backgroundImage?: string;
  align?: 'left' | 'center';
  heroForm?: HeroForm;
}

// ── Text Section ─────────────────────────────────────────────────────────────
export interface TextSectionData {
  eyebrow?: string;
  title?: string;
  body: string; // supports basic HTML
  align?: 'left' | 'center';
}

// ── Feature Grid ─────────────────────────────────────────────────────────────
export interface FeatureItem {
  icon?: string;
  title: string;
  description: string;
}
export interface FeatureGridData {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  columns?: 2 | 3 | 4;
  items: FeatureItem[];
  background?: 'white' | 'gray';
}

// ── CTA ──────────────────────────────────────────────────────────────────────
export interface CTAData {
  title: string;
  subtitle?: string;
  primaryButtonText: string;
  primaryButtonUrl: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
  background?: 'brand' | 'dark' | 'light';
}

// ── Contact Form ─────────────────────────────────────────────────────────────
export interface ContactFormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
  placeholder?: string;
  options?: string[]; // for select
  required?: boolean;
}
export interface ContactFormData {
  title?: string;
  subtitle?: string;
  fields: ContactFormField[];
  submitLabel?: string;
  successMessage?: string;
  showContactInfo?: boolean;
  email?: string;
  phone?: string;
  hours?: string;
  whatsapp?: string;
}

// ── FAQ ───────────────────────────────────────────────────────────────────────
export interface FAQItem {
  question: string;
  answer: string;
}
export interface FAQData {
  eyebrow?: string;
  title?: string;
  items: FAQItem[];
}

// ── Image + Text ──────────────────────────────────────────────────────────────
export interface ImageTextData {
  imageUrl: string;
  imageAlt?: string;
  eyebrow?: string;
  title: string;
  body: string;
  buttonText?: string;
  buttonUrl?: string;
  imagePosition?: 'left' | 'right';
}

// ── Testimonials ──────────────────────────────────────────────────────────────
export interface TestimonialItem {
  quote: string;
  author: string;
  role?: string;
  avatarUrl?: string;
}
export interface TestimonialsData {
  eyebrow?: string;
  title?: string;
  items: TestimonialItem[];
  background?: 'white' | 'gray';
}

// ── Visual Clone Section ──────────────────────────────────────────────────────
export interface VisualCloneAsset {
  type: 'image' | 'svg';
  url: string;
  alt?: string;
}

export interface VisualCloneEditableFields {
  title?: string;
  subtitle?: string;
  bodyText?: string;
  buttonText?: string;
  buttonUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  backgroundImage?: string;
  listItems?: string[];
  links?: Array<{ text: string; url: string }>;
}

export interface VisualCloneStyleTokens {
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  layout?: 'single-column' | 'two-column' | 'grid' | 'full-width';
  spacing?: 'small' | 'medium' | 'large';
}

export interface VisualCloneSectionData {
  label: string;
  sourceUrl?: string;
  sourceSelector?: string;
  html: string;
  css: string;
  blockId: string;
  editableFields: VisualCloneEditableFields;
  assets: VisualCloneAsset[];
  styleTokens: VisualCloneStyleTokens;
  /** true = page has its own nav, suppress platform header nav */
  hasImportedNav?: boolean;
  /** true = page has its own footer, suppress platform footer */
  hasImportedFooter?: boolean;
  /** Absolute URLs of external stylesheets from the source page */
  stylesheets?: string[];
  /** Estimated rendered height in px — used to set iframe height */
  estimatedHeight?: number;
}

// ── Union ─────────────────────────────────────────────────────────────────────
export type Block =
  | { type: 'hero'; data: HeroData }
  | { type: 'text_section'; data: TextSectionData }
  | { type: 'feature_grid'; data: FeatureGridData }
  | { type: 'cta'; data: CTAData }
  | { type: 'contact_form'; data: ContactFormData }
  | { type: 'faq'; data: FAQData }
  | { type: 'image_text'; data: ImageTextData }
  | { type: 'testimonials'; data: TestimonialsData }
  | { type: 'visual_clone_section'; data: VisualCloneSectionData };

export const BLOCK_TYPE_LABELS: Record<BlockType, string> = {
  hero: 'Hero / Encabezado',
  text_section: 'Sección de texto',
  feature_grid: 'Cuadrícula de características',
  cta: 'Llamada a la acción',
  contact_form: 'Formulario de contacto',
  faq: 'Preguntas frecuentes',
  image_text: 'Imagen + Texto',
  testimonials: 'Testimonios',
  visual_clone_section: 'Sección clonada visualmente',
};

export const BLOCK_DEFAULTS: Record<BlockType, object> = {
  hero: {
    eyebrow: '',
    title: 'Título principal',
    subtitle: 'Subtítulo descriptivo de tu propuesta de valor.',
    primaryButtonText: 'Empezar',
    primaryButtonUrl: '/',
    align: 'center',
  } satisfies HeroData,
  text_section: {
    title: 'Sección de texto',
    body: '<p>Escribe aquí el contenido de esta sección.</p>',
    align: 'left',
  } satisfies TextSectionData,
  feature_grid: {
    title: 'Características',
    columns: 3,
    items: [
      { icon: '⭐', title: 'Característica 1', description: 'Descripción breve.' },
      { icon: '⭐', title: 'Característica 2', description: 'Descripción breve.' },
      { icon: '⭐', title: 'Característica 3', description: 'Descripción breve.' },
    ],
    background: 'white',
  } satisfies FeatureGridData,
  cta: {
    title: '¿Listo para empezar?',
    subtitle: 'Contáctanos hoy mismo.',
    primaryButtonText: 'Comenzar',
    primaryButtonUrl: '/contacto',
    background: 'brand',
  } satisfies CTAData,
  contact_form: {
    title: 'Contáctanos',
    subtitle: 'Completa el formulario y te responderemos pronto.',
    fields: [
      { name: 'name', label: 'Nombre', type: 'text', placeholder: 'Tu nombre', required: true },
      { name: 'email', label: 'Correo electrónico', type: 'email', placeholder: 'correo@ejemplo.com', required: true },
      { name: 'message', label: 'Mensaje', type: 'textarea', placeholder: 'Tu mensaje...', required: true },
    ],
    submitLabel: 'Enviar mensaje',
    successMessage: 'Gracias, pronto nos pondremos en contacto.',
  } satisfies ContactFormData,
  faq: {
    title: 'Preguntas frecuentes',
    items: [
      { question: '¿Cuál es tu primera pregunta?', answer: 'Escribe aquí la respuesta.' },
      { question: '¿Cuál es tu segunda pregunta?', answer: 'Escribe aquí la respuesta.' },
    ],
  } satisfies FAQData,
  image_text: {
    imageUrl: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800',
    imageAlt: 'Imagen descriptiva',
    title: 'Título de la sección',
    body: '<p>Escribe el contenido de esta sección aquí.</p>',
    imagePosition: 'right',
  } satisfies ImageTextData,
  testimonials: {
    title: 'Lo que dicen nuestros clientes',
    items: [
      { quote: 'Excelente servicio, muy recomendado.', author: 'Cliente Satisfecho', role: 'Empresa XYZ' },
    ],
    background: 'gray',
  } satisfies TestimonialsData,
  visual_clone_section: {
    label: 'Sección clonada',
    html: '<div><p>Contenido importado</p></div>',
    css: '',
    blockId: 'vcs-default',
    editableFields: {},
    assets: [],
    styleTokens: {},
  } satisfies VisualCloneSectionData,
};

// ── Block normalizer ──────────────────────────────────────────────────────────
// Handles blocks stored in legacy format (fields at root) or with data:null.
// Converts both to the canonical { type, data: {...} } shape.


function normalizeLegacyHero(raw: Record<string, unknown>): HeroData {
  return {
    eyebrow: (raw.eyebrow ?? raw.label ?? '') as string,
    title: (raw.title ?? '') as string,
    subtitle: (raw.subtitle ?? raw.description ?? '') as string,
    primaryButtonText: (raw.primaryButtonText ?? raw.ctaText ?? raw.buttonText ?? '') as string,
    primaryButtonUrl: (raw.primaryButtonUrl ?? raw.ctaLink ?? raw.buttonUrl ?? raw.buttonLink ?? '/contacto') as string,
    secondaryButtonText: (raw.secondaryButtonText ?? '') as string,
    secondaryButtonUrl: (raw.secondaryButtonUrl ?? '') as string,
    backgroundImage: (raw.backgroundImage ?? raw.imageUrl ?? '') as string,
    align: (raw.align as 'left' | 'center') ?? 'center',
  };
}

function normalizeLegacyFeatureGrid(raw: Record<string, unknown>): FeatureGridData {
  const rawItems = (raw.items ?? raw.features ?? raw.cards ?? []) as Record<string, unknown>[];
  return {
    eyebrow: (raw.eyebrow ?? raw.tag ?? '') as string,
    title: (raw.title ?? '') as string,
    subtitle: (raw.subtitle ?? '') as string,
    columns: (raw.columns as 2 | 3 | 4) ?? 3,
    items: rawItems.map(it => ({
      icon: (it.icon ?? it.emoji ?? '') as string,
      title: (it.title ?? it.name ?? '') as string,
      description: (it.description ?? it.text ?? it.body ?? '') as string,
    })),
    background: (raw.background as 'white' | 'gray') ?? 'white',
  };
}

function normalizeLegacyCta(raw: Record<string, unknown>): CTAData {
  return {
    title: (raw.title ?? '') as string,
    subtitle: (raw.subtitle ?? raw.description ?? '') as string,
    primaryButtonText: (raw.primaryButtonText ?? raw.buttonText ?? raw.ctaText ?? '') as string,
    primaryButtonUrl: (raw.primaryButtonUrl ?? raw.buttonUrl ?? raw.ctaLink ?? raw.buttonLink ?? '/contacto') as string,
    secondaryButtonText: (raw.secondaryButtonText ?? '') as string,
    secondaryButtonUrl: (raw.secondaryButtonUrl ?? '') as string,
    background: (raw.background as 'brand' | 'dark' | 'light') ?? 'brand',
  };
}

function normalizeLegacyImageText(raw: Record<string, unknown>): ImageTextData {
  return {
    imageUrl: (raw.imageUrl ?? raw.image ?? '') as string,
    imageAlt: (raw.imageAlt ?? raw.alt ?? '') as string,
    eyebrow: (raw.eyebrow ?? '') as string,
    title: (raw.title ?? '') as string,
    body: (raw.body ?? raw.text ?? raw.description ?? raw.content ?? '') as string,
    buttonText: (raw.buttonText ?? raw.ctaText ?? '') as string,
    buttonUrl: (raw.buttonUrl ?? raw.buttonLink ?? raw.ctaLink ?? '') as string,
    imagePosition: (raw.imagePosition ?? raw.align === 'right' ? 'right' : 'left') as 'left' | 'right',
  };
}

function normalizeLegacyTestimonials(raw: Record<string, unknown>): TestimonialsData {
  const rawItems = (raw.items ?? raw.testimonials ?? []) as Record<string, unknown>[];
  return {
    eyebrow: (raw.eyebrow ?? '') as string,
    title: (raw.title ?? '') as string,
    items: rawItems.map(it => ({
      quote: (it.quote ?? it.text ?? it.body ?? '') as string,
      author: (it.author ?? it.name ?? '') as string,
      role: (it.role ?? it.position ?? it.company ?? '') as string,
      avatarUrl: (it.avatarUrl ?? it.imageUrl ?? it.image ?? '') as string,
    })),
    background: (raw.background as 'white' | 'gray') ?? 'gray',
  };
}

function normalizeLegacyFaq(raw: Record<string, unknown>): FAQData {
  const rawItems = (raw.items ?? raw.questions ?? raw.faqs ?? []) as Record<string, unknown>[];
  return {
    eyebrow: (raw.eyebrow ?? '') as string,
    title: (raw.title ?? '') as string,
    items: rawItems.map(it => ({
      question: (it.question ?? it.q ?? '') as string,
      answer: (it.answer ?? it.a ?? it.text ?? '') as string,
    })),
  };
}

function normalizeLegacyContactForm(raw: Record<string, unknown>): ContactFormData {
  const rawFields = (raw.fields ?? []) as Record<string, unknown>[];
  return {
    title: (raw.title ?? '') as string,
    subtitle: (raw.subtitle ?? raw.description ?? '') as string,
    fields: rawFields.map(f => ({
      name: (f.name ?? '') as string,
      label: (f.label ?? f.name ?? '') as string,
      type: (f.type as ContactFormField['type']) ?? 'text',
      placeholder: (f.placeholder ?? '') as string,
      required: Boolean(f.required),
    })),
    submitLabel: (raw.submitLabel ?? raw.submitText ?? 'Enviar') as string,
    successMessage: (raw.successMessage ?? '') as string,
    showContactInfo: Boolean(raw.showContactInfo),
    email: (raw.email ?? '') as string,
    phone: (raw.phone ?? '') as string,
    whatsapp: (raw.whatsapp ?? '') as string,
  };
}

function normalizeLegacyTextSection(raw: Record<string, unknown>): TextSectionData {
  return {
    eyebrow: (raw.eyebrow ?? '') as string,
    title: (raw.title ?? '') as string,
    body: (raw.body ?? raw.text ?? raw.content ?? raw.html ?? '') as string,
    align: (raw.align as 'left' | 'center') ?? 'left',
  };
}

export function normalizeBlock(raw: unknown): Block {
  if (!raw || typeof raw !== 'object') {
    return { type: 'text_section', data: { body: '', align: 'left' } };
  }

  const r = raw as Record<string, unknown>;
  const type = r.type as string;

  // Merge root-level fields with nested data (if present) so both formats are handled
  const merged: Record<string, unknown> = r.data && typeof r.data === 'object' && !Array.isArray(r.data)
    ? { ...r, ...(r.data as Record<string, unknown>) }
    : r;

  switch (type) {
    case 'hero':
      return { type: 'hero', data: normalizeLegacyHero(merged) };
    case 'feature_grid':
    case 'features':
    case 'grid':
      return { type: 'feature_grid', data: normalizeLegacyFeatureGrid(merged) };
    case 'cta':
    case 'call_to_action':
      return { type: 'cta', data: normalizeLegacyCta(merged) };
    case 'image_text':
    case 'image_content':
    case 'content_image':
      return { type: 'image_text', data: normalizeLegacyImageText(merged) };
    case 'testimonials':
    case 'reviews':
      return { type: 'testimonials', data: normalizeLegacyTestimonials(merged) };
    case 'faq':
    case 'faqs':
      return { type: 'faq', data: normalizeLegacyFaq(merged) };
    case 'contact_form':
    case 'form':
    case 'contact':
      return { type: 'contact_form', data: normalizeLegacyContactForm(merged) };
    case 'visual_clone_section':
      if (r.data && typeof r.data === 'object' && !Array.isArray(r.data)) {
        return { type: 'visual_clone_section', data: r.data as VisualCloneSectionData };
      }
      return { type: 'visual_clone_section', data: BLOCK_DEFAULTS.visual_clone_section as VisualCloneSectionData };
    case 'text_section':
    case 'text':
    case 'content':
    case 'section':
    default:
      return { type: 'text_section', data: normalizeLegacyTextSection(merged) };
  }
}

export function normalizeBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeBlock);
}

