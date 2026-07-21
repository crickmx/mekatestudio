import type { Page, Site } from '@/lib/supabase/types';
import type { Block, VisualCloneSectionData } from '@/lib/blocks/types';
import { normalizeBlocks } from '@/lib/blocks/types';
import { BlockRenderer } from '@/components/public/BlockRenderer';

interface PageContentProps {
  page: Page | null;
  site?: Site;
}

export function parseBlocks(raw: unknown): Block[] {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return [];
  return normalizeBlocks(raw);
}

/** Returns whether a page's blocks contain an imported nav or footer. */
export function detectImportedLayout(blocks: Block[]): { hasNav: boolean; hasFooter: boolean } {
  let hasNav = false;
  let hasFooter = false;
  for (const block of blocks) {
    if (block.type === 'visual_clone_section') {
      const d = block.data as VisualCloneSectionData;
      if (d.hasImportedNav) hasNav = true;
      if (d.hasImportedFooter) hasFooter = true;
    }
  }
  return { hasNav, hasFooter };
}

export function PageContent({ page, site }: PageContentProps) {
  if (!page) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Bienvenido</h1>
        <p className="text-gray-500">Este sitio aún no tiene páginas publicadas.</p>
      </div>
    );
  }

  const blocks = parseBlocks(page.blocks);

  // Block-based rendering
  if (blocks.length > 0 && site) {
    return <BlockRenderer blocks={blocks} site={site} page={page} />;
  }

  // Legacy HTML content fallback
  if (page.content) {
    return (
      <>
        <style>{`
          /* ── Hero ──────────────────────────────────────────── */
          .site-hero {
            background: linear-gradient(135deg, var(--site-primary, #0F4C81) 0%, color-mix(in srgb, var(--site-primary, #0F4C81) 70%, #000) 100%);
            color: #fff;
            padding: 5rem 1.5rem 4rem;
            text-align: center;
          }
          .site-hero h1 {
            font-size: clamp(1.75rem, 4vw, 2.75rem);
            font-weight: 800;
            line-height: 1.2;
            margin-bottom: 1.25rem;
            max-width: 700px;
            margin-left: auto;
            margin-right: auto;
          }
          .site-hero-sm { padding: 3rem 1.5rem 2.5rem; }
          .site-hero-sm h1 { font-size: clamp(1.5rem, 3vw, 2rem); }
          .site-hero-sub {
            font-size: 1.125rem;
            opacity: .88;
            max-width: 560px;
            margin: 0 auto 2rem;
            line-height: 1.6;
          }
          .site-cta-btn {
            display: inline-block;
            background: var(--site-secondary, #00A6A6);
            color: #fff;
            font-weight: 700;
            padding: .875rem 2rem;
            border-radius: 0.5rem;
            font-size: 1rem;
            text-decoration: none;
            transition: opacity .2s, transform .15s;
            box-shadow: 0 4px 14px rgba(0,0,0,.18);
          }
          .site-cta-btn:hover { opacity: .9; transform: translateY(-1px); }
          .site-cta-btn-outline {
            display: inline-block;
            border: 2px solid var(--site-primary, #0F4C81);
            color: var(--site-primary, #0F4C81);
            font-weight: 600;
            padding: .625rem 1.5rem;
            border-radius: 0.5rem;
            font-size: .9rem;
            text-decoration: none;
            transition: background .18s, color .18s;
            margin-top: 1.25rem;
          }
          .site-cta-btn-outline:hover { background: var(--site-primary, #0F4C81); color: #fff; }
          .site-section { max-width: 1100px; margin: 0 auto; padding: 4rem 1.5rem; }
          .site-section h2 { font-size: clamp(1.375rem, 2.5vw, 1.875rem); font-weight: 700; color: #111827; margin-bottom: 2rem; text-align: center; }
          .site-section-alt { background: #f8fafc; max-width: unset; padding: 4rem 0; }
          .site-section-alt > * { max-width: 1100px; margin-left: auto; margin-right: auto; padding-left: 1.5rem; padding-right: 1.5rem; }
          .site-section-alt h2 { text-align: center; }
          .site-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1.25rem; }
          .site-card { background: #fff; border: 1px solid #e5e7eb; border-radius: .75rem; padding: 1.5rem; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,.05); transition: box-shadow .2s, transform .15s; }
          .site-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,.09); transform: translateY(-2px); }
          .site-card-icon { font-size: 2.25rem; margin-bottom: .75rem; }
          .site-card h3 { font-size: 1rem; font-weight: 700; color: #111827; margin-bottom: .5rem; }
          .site-card p { font-size: .875rem; color: #6b7280; line-height: 1.6; }
          .site-benefits { display: flex; flex-direction: column; gap: 1.25rem; max-width: 680px; margin: 0 auto; }
          .site-benefit { display: flex; gap: 1rem; align-items: flex-start; }
          .site-benefit-check { width: 2rem; height: 2rem; border-radius: 50%; background: var(--site-secondary, #00A6A6); color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: .85rem; }
          .site-benefit strong { display: block; font-weight: 700; color: #111827; margin-bottom: .25rem; }
          .site-benefit p { font-size: .9rem; color: #6b7280; margin: 0; line-height: 1.5; }
          .site-cta-section { background: linear-gradient(135deg, var(--site-primary, #0F4C81) 0%, color-mix(in srgb, var(--site-primary, #0F4C81) 80%, #000) 100%); color: #fff; text-align: center; padding: 4rem 1.5rem; }
          .site-cta-section h2 { font-size: clamp(1.375rem, 3vw, 2rem); font-weight: 700; margin-bottom: .75rem; }
          .site-cta-section p { font-size: 1.05rem; opacity: .85; margin-bottom: 2rem; }
          .site-service-block { display: flex; gap: 2rem; align-items: flex-start; padding: 2.5rem 0; border-bottom: 1px solid #e5e7eb; }
          .site-service-block:last-child { border-bottom: none; }
          .site-service-icon { font-size: 3rem; line-height: 1; flex-shrink: 0; width: 4rem; text-align: center; }
          .site-service-body h2 { font-size: 1.375rem; font-weight: 700; color: #111827; margin-bottom: .75rem; text-align: left; }
          .site-service-body p { color: #4b5563; line-height: 1.65; margin-bottom: 1rem; }
          .site-list { list-style: none; padding: 0; margin: 0 0 1.25rem; display: flex; flex-direction: column; gap: .4rem; }
          .site-list li { padding-left: 1.5rem; position: relative; color: #374151; font-size: .9rem; }
          .site-list li::before { content: '\\2713'; position: absolute; left: 0; color: var(--site-secondary, #00A6A6); font-weight: 700; }
          .site-about-block { max-width: 760px; margin: 0 auto; }
          .site-lead { font-size: 1.125rem; color: #374151; line-height: 1.75; margin-bottom: 1.25rem; }
          .site-about-text p { color: #4b5563; line-height: 1.7; }
          .site-contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: flex-start; }
          @media (max-width: 768px) { .site-contact-grid { grid-template-columns: 1fr; } .site-service-block { flex-direction: column; gap: 1rem; } }
          .site-contact-form-wrap h2, .site-contact-info h2 { font-size: 1.25rem; font-weight: 700; color: #111827; margin-bottom: 1.5rem; text-align: left; }
          .site-form { display: flex; flex-direction: column; gap: 1rem; }
          .site-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
          @media (max-width: 480px) { .site-form-row { grid-template-columns: 1fr; } }
          .site-form-field { display: flex; flex-direction: column; gap: .375rem; }
          .site-form-field label { font-size: .875rem; font-weight: 600; color: #374151; }
          .site-form-field input, .site-form-field select, .site-form-field textarea { border: 1px solid #d1d5db; border-radius: .5rem; padding: .625rem .875rem; font-size: .9rem; color: #111827; background: #fff; transition: border-color .15s, box-shadow .15s; font-family: inherit; width: 100%; box-sizing: border-box; }
          .site-form-field input:focus, .site-form-field select:focus, .site-form-field textarea:focus { outline: none; border-color: var(--site-primary, #0F4C81); box-shadow: 0 0 0 3px rgba(15,76,129,.12); }
          .site-submit-btn { background: var(--site-primary, #0F4C81); color: #fff; font-weight: 700; padding: .875rem; border-radius: .5rem; border: none; font-size: 1rem; cursor: pointer; transition: opacity .2s; font-family: inherit; }
          .site-submit-btn:hover { opacity: .88; }
          .site-form-trust { font-size: .8rem; color: #9ca3af; text-align: center; margin: 0; }
          .site-contact-item { display: flex; gap: 1rem; align-items: flex-start; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: .75rem; padding: 1.25rem; margin-bottom: .875rem; }
          .site-contact-item > span { font-size: 1.5rem; line-height: 1; flex-shrink: 0; }
          .site-contact-item strong { display: block; font-weight: 700; color: #111827; margin-bottom: .25rem; }
          .site-contact-item p { font-size: .875rem; color: #4b5563; margin: 0; line-height: 1.5; }
          .site-contact-item a { display: inline-block; margin-top: .5rem; font-size: .875rem; font-weight: 600; color: var(--site-primary, #0F4C81); text-decoration: none; }
          .site-contact-item a:hover { text-decoration: underline; }
          .site-whatsapp-btn { border-color: rgba(34,197,94,.2); background: #f0fdf4; }
          .site-whatsapp-btn a { color: #16a34a; }
        `}</style>
        <article>
          <div dangerouslySetInnerHTML={{ __html: page.content }} />
        </article>
      </>
    );
  }

  // Empty page fallback
  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="text-4xl font-bold text-gray-900 leading-tight mb-3">{page.title}</h1>
        {page.meta_description && (
          <p className="text-xl text-gray-500 leading-relaxed">{page.meta_description}</p>
        )}
      </header>
      <div className="py-16 text-center border-2 border-dashed border-gray-200 rounded-xl">
        <p className="text-gray-400">Esta página aún no tiene contenido.</p>
      </div>
    </div>
  );
}
