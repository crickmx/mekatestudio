import type { Block, HeroData, TextSectionData, FeatureGridData, CTAData, ContactFormData, FAQData, ImageTextData } from '@/lib/blocks/types';
import type { ExtractedPage } from './types';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Strip HTML entities from a string */
function decodeEntities(str: string): string {
  return str
    .replace(/&#\d+;/g, ' ')
    .replace(/&[a-zA-Z]+;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Clean a page title: decode entities and strip site-name suffixes after | or — */
function cleanTitle(raw: string): string {
  const decoded = decodeEntities(raw);
  return decoded.replace(/\s*[-|–—]\s*[^-|–—]{2,50}$/, '').trim() || decoded;
}

function isContactPage(page: ExtractedPage): boolean {
  const slug = (page.slug ?? page.url ?? '').toLowerCase();
  const title = (page.title + ' ' + page.h1).toLowerCase();
  return (
    slug.includes('contact') ||
    slug.includes('contacto') ||
    title.includes('contact') ||
    title.includes('contacto')
  );
}

/** Extract email addresses from text */
function extractEmails(text: string): string[] {
  const re = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/g;
  return Array.from(new Set(text.match(re) ?? [])).slice(0, 3);
}

/** Extract phone numbers from text */
function extractPhones(text: string): string[] {
  const re = /(?:\+?\d[\d\s\-().]{7,20}\d)/g;
  const matches = text.match(re) ?? [];
  return Array.from(new Set(matches.map(p => p.trim()))).slice(0, 2);
}

/**
 * Returns the text after heading at index i in headings array
 * that falls within the following paragraphs "window" before the next heading.
 */
function paragraphsAfterHeading(
  page: ExtractedPage,
  h2Text: string
): string[] {
  // Try to match paragraphs that seem to follow this heading in document order
  // Since we don't have positional info, use a best-effort heuristic:
  // return the first few paragraphs that mention keywords from the heading
  const words = h2Text
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);

  if (words.length === 0) return page.paragraphs.slice(0, 2);

  const matched = page.paragraphs.filter((p) => {
    const pl = p.toLowerCase();
    return words.some((w) => pl.includes(w));
  });

  return matched.length > 0 ? matched.slice(0, 3) : page.paragraphs.slice(0, 2);
}

function hasFaqContent(paragraphs: string[]): boolean {
  return paragraphs.some((p) => p.trim().endsWith('?'));
}

function hasServiceContent(page: ExtractedPage): boolean {
  const keywords = ['servicio', 'ofrecemos', 'brindamos', 'features', 'feature'];
  const allText = [...page.paragraphs, page.title, page.h1, page.metaDescription]
    .join(' ')
    .toLowerCase();
  return keywords.some((k) => allText.includes(k));
}

/**
 * Picks a simple emoji icon for a feature item based on the heading text.
 * Falls back to ✅.
 */
function pickIcon(title: string): string {
  const t = title.toLowerCase();
  if (t.match(/segur|safe|protect/)) return '🛡️';
  if (t.match(/veloc|speed|fast|rápid/)) return '⚡';
  if (t.match(/soporte|support|ayuda|help/)) return '🤝';
  if (t.match(/precio|price|cost|costo/)) return '💰';
  if (t.match(/diseño|design|ui|ux/)) return '🎨';
  if (t.match(/analiti|analytic|data|datos/)) return '📊';
  if (t.match(/integr/)) return '🔗';
  if (t.match(/global|world|mundo/)) return '🌍';
  if (t.match(/movil|mobile|app/)) return '📱';
  if (t.match(/nube|cloud/)) return '☁️';
  if (t.match(/automatiz|automat/)) return '🤖';
  if (t.match(/usuario|user|client/)) return '👤';
  return '✅';
}

/**
 * Returns the first sentence of a paragraph (up to the first period/!/?).
 */
function firstSentence(text: string): string {
  const m = text.match(/^[^.!?]*[.!?]/);
  return m ? m[0].trim() : text.slice(0, 120).trim();
}

// ---------------------------------------------------------------------------
// Block builders
// ---------------------------------------------------------------------------

function buildHeroBlock(page: ExtractedPage, isContact: boolean): Block {
  const rawTitle = page.h1 || page.ogTitle || page.title || 'Bienvenidos';
  const title = cleanTitle(decodeEntities(rawTitle));

  const subtitle =
    page.metaDescription ||
    page.ogDescription ||
    (page.paragraphs[0] && page.paragraphs[0].length < 200 ? page.paragraphs[0] : undefined) ||
    '';

  const data: HeroData = {
    title,
    subtitle: subtitle || undefined,
    backgroundImage: page.ogImage || undefined,
    align: 'center',
  };

  if (!isContact) {
    data.primaryButtonText = 'Contáctanos';
    data.primaryButtonUrl = '/contacto';
  }

  return { type: 'hero', data };
}

function buildTextSectionBlocks(page: ExtractedPage): Block[] {
  const h2s = page.headings.filter((h) => h.level === 2);
  if (h2s.length === 0) return [];

  // Limit to 4 sections to avoid bloat
  return h2s.slice(0, 4).map((h) => {
    const cleanedTitle = cleanTitle(decodeEntities(h.text));
    const paras = paragraphsAfterHeading(page, h.text);
    const body =
      paras.length > 0
        ? paras.map((p) => `<p>${p}</p>`).join('\n')
        : '<p></p>';

    const data: TextSectionData = {
      title: cleanedTitle,
      body,
      align: 'left',
    };

    return { type: 'text_section', data } as Block;
  });
}

function buildFaqBlock(page: ExtractedPage): Block | null {
  if (!hasFaqContent(page.paragraphs)) return null;

  const questions = page.paragraphs.filter((p) => p.trim().endsWith('?'));
  if (questions.length === 0) return null;

  const data: FAQData = {
    title: 'Preguntas frecuentes',
    items: questions.map((q) => ({ question: q, answer: '' })),
  };

  return { type: 'faq', data };
}

function buildImageTextBlock(page: ExtractedPage): Block | null {
  // Find an image that isn't the og:image (already used in hero)
  const img = page.images.find(
    (i) =>
      i.url !== page.ogImage &&
      !i.url.endsWith('.svg') &&
      !i.url.includes('logo') &&
      !i.url.includes('icon')
  );

  if (!img) return null;

  const data: ImageTextData = {
    imageUrl: img.url,
    imageAlt: img.alt || undefined,
    title: page.h1 || page.title || '',
    body: page.paragraphs[0]
      ? `<p>${page.paragraphs[0]}</p>`
      : '<p></p>',
    imagePosition: 'right',
  };

  return { type: 'image_text', data };
}

function buildContactFormBlock(page?: ExtractedPage): Block {
  const allText = page ? [page.title, page.h1, ...page.paragraphs].join(' ') : '';
  const emails = page ? extractEmails(page.rawHtml || allText) : [];
  const phones = page ? extractPhones(page.rawHtml || allText) : [];

  const data: ContactFormData = {
    title: 'Contáctanos',
    subtitle: 'Completa el formulario y te responderemos pronto.',
    fields: [
      { name: 'name',    label: 'Nombre',              type: 'text',     placeholder: 'Tu nombre',              required: true },
      { name: 'email',   label: 'Correo electrónico',  type: 'email',    placeholder: 'correo@ejemplo.com',     required: true },
      { name: 'phone',   label: 'Teléfono',            type: 'tel',      placeholder: '+1 234 567 8900',        required: false },
      { name: 'message', label: 'Mensaje',             type: 'textarea', placeholder: 'Escribe tu mensaje...', required: true },
    ],
    submitLabel: 'Enviar mensaje',
    successMessage: 'Gracias por contactarnos. Te responderemos pronto.',
    showContactInfo: emails.length > 0 || phones.length > 0,
    email: emails[0] || '',
    phone: phones[0] || '',
  };

  return { type: 'contact_form', data };
}

function buildFeatureGridBlock(page: ExtractedPage): Block | null {
  const h2s = page.headings.filter((h) => h.level === 2).slice(0, 6);
  if (h2s.length < 2) return null;

  const items = h2s.map((h) => {
    const paras = paragraphsAfterHeading(page, h.text);
    const description =
      paras.length > 0 ? firstSentence(paras[0]) : 'Descripción breve.';

    return {
      icon: pickIcon(h.text),
      title: cleanTitle(decodeEntities(h.text)),
      description,
    };
  });

  const data: FeatureGridData = {
    title: 'Nuestros servicios',
    columns: items.length <= 2 ? 2 : items.length <= 4 ? 2 : 3,
    items,
    background: 'white',
  };

  return { type: 'feature_grid', data };
}

function buildCtaBlock(): Block {
  const data: CTAData = {
    title: '¿Listo para empezar?',
    primaryButtonText: 'Contáctanos',
    primaryButtonUrl: '/contacto',
    background: 'brand',
  };

  return { type: 'cta', data };
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Converts a scraped ExtractedPage into an array of Block objects.
 * This function never throws — it returns whatever it can build.
 */
export function convertExtractedPageToBlocks(page: ExtractedPage): Block[] {
  const blocks: Block[] = [];

  try {
    const isContact = isContactPage(page);

    // 1. Hero — always first
    blocks.push(buildHeroBlock(page, isContact));

    // 2. Feature grid — add before text sections if service-oriented content detected
    const hasMultipleShortH2s =
      page.headings.filter((h) => h.level === 2 && h.text.length < 50).length >= 3;

    if (hasServiceContent(page) || hasMultipleShortH2s) {
      try {
        const featureBlock = buildFeatureGridBlock(page);
        if (featureBlock) blocks.push(featureBlock);
      } catch {
        // skip
      }
    }

    // 3. Text sections for each h2
    try {
      const textBlocks = buildTextSectionBlocks(page);
      blocks.push(...textBlocks);
    } catch {
      // skip
    }

    // 4. FAQ block if question paragraphs found
    try {
      const faqBlock = buildFaqBlock(page);
      if (faqBlock) blocks.push(faqBlock);
    } catch {
      // skip
    }

    // 5. Image + Text block if 3+ images and no ogImage dominant
    const hasMultipleImages = page.images.length >= 3;
    const ogImageUsedInHero = !!page.ogImage;
    if (hasMultipleImages && !ogImageUsedInHero) {
      try {
        const imageTextBlock = buildImageTextBlock(page);
        if (imageTextBlock) blocks.push(imageTextBlock);
      } catch {
        // skip
      }
    }

    // 6. Contact form if this is a contact page — always include even if no data found
    if (isContact) {
      try {
        blocks.push(buildContactFormBlock(page));
      } catch {
        blocks.push(buildContactFormBlock());
      }
    }

    // 7. CTA — always last
    blocks.push(buildCtaBlock());
  } catch {
    // Ensure we at least return a minimal set
    if (blocks.length === 0) {
      blocks.push({
        type: 'hero',
        data: {
          title: cleanTitle(decodeEntities(page.h1 || page.title || 'Bienvenidos')),
          subtitle: page.metaDescription || undefined,
          align: 'center',
        },
      });
      blocks.push(buildCtaBlock());
    }
  }

  return blocks;
}
