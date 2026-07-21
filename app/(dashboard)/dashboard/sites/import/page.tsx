'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  ArrowLeft, ArrowRight, Globe, Search, Check, Loader2,
  AlertTriangle, Image as ImageIcon, FileText, ExternalLink, X,
  ShieldAlert, Info, Layers, Eye, EyeOff, ChevronDown, ChevronUp,
  Layout, Wand2, Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ImportAnalysisResult, PageImportConfig } from '@/lib/import/types';
import { convertExtractedPageToBlocks } from '@/lib/import/convert-to-blocks';
import { segmentPageIntoVisualBlocks, extractStylesheetUrls } from '@/lib/import/segment-page-into-visual-blocks';
import type { VisualBlock, VisualBlockType } from '@/lib/import/segment-page-into-visual-blocks';
import type { Block } from '@/lib/blocks/types';

// ── Types ─────────────────────────────────────────────────────────────────────

type Step = 0 | 1 | 2 | 3 | 4;
type ImportMode = 'smart' | 'visual' | 'clone';

const STEPS = ['URL', 'Analizando', 'Páginas', 'Configurar', 'Crear'];

const MAX_PAGES_OPTIONS = [
  { value: 1, label: '1 página' },
  { value: 5, label: '5 páginas' },
  { value: 10, label: '10 páginas' },
  { value: 25, label: '25 páginas' },
] as const;

const IMPORT_MODES: { id: ImportMode; label: string; desc: string; icon: React.ElementType }[] = [
  {
    id: 'smart',
    label: 'Bloques inteligentes',
    desc: 'Convierte el sitio a bloques nativos editables. Más editable, menos fiel visualmente.',
    icon: Wand2,
  },
  {
    id: 'visual',
    label: 'Bloques visualmente clonados',
    desc: 'Divide la página en secciones conservando HTML/CSS parcial. Editable y visualmente fiel.',
    icon: Layers,
  },
  {
    id: 'clone',
    label: 'Clon visual completo',
    desc: 'Guarda la página completa como un bloque. Máxima fidelidad visual, mínima edición.',
    icon: Copy,
  },
];

const VISUAL_BLOCK_TYPE_LABELS: Record<VisualBlockType, string> = {
  header_nav: 'Navegación',
  hero: 'Hero',
  text_section: 'Texto',
  image_text: 'Imagen + Texto',
  feature_grid: 'Grid de servicios',
  testimonials: 'Testimonios',
  faq: 'FAQ',
  contact_form: 'Formulario',
  footer: 'Footer',
  visual_clone_section: 'Sección clonada',
};

const VISUAL_BLOCK_TYPE_COLORS: Record<VisualBlockType, string> = {
  header_nav: 'bg-slate-100 text-slate-700 border-slate-200',
  hero: 'bg-blue-50 text-blue-700 border-blue-200',
  text_section: 'bg-gray-50 text-gray-700 border-gray-200',
  image_text: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  feature_grid: 'bg-amber-50 text-amber-700 border-amber-200',
  testimonials: 'bg-rose-50 text-rose-700 border-rose-200',
  faq: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  contact_form: 'bg-violet-50 text-violet-700 border-violet-200',
  footer: 'bg-slate-50 text-slate-600 border-slate-200',
  visual_clone_section: 'bg-teal-50 text-teal-700 border-teal-200',
};

/** Strip HTML entities and extra whitespace from a string */
function decodeEntities(str: string): string {
  return str
    .replace(/&#\d+;/g, ' ')
    .replace(/&[a-zA-Z]+;/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function toSlug(str: string) {
  return decodeEntities(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .trim();
}

/** Convert a URL path to a short, clean slug using only the meaningful path segments */
function urlToSlug(url: string): string {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname
      .split('/')
      .map(p => p.trim())
      .filter(p => p.length > 0 && p !== 'index' && !/\.(html|htm|php|asp)$/i.test(p));

    if (parts.length === 0) return 'inicio';

    // Use only the last meaningful segment (e.g. /services/web-design → web-design)
    const lastPart = parts[parts.length - 1];
    return toSlug(lastPart) || 'inicio';
  } catch {
    return 'pagina';
  }
}

/** Extract a short site name from a page title, removing pipes, dashes and duplicated segments */
function cleanSiteName(rawTitle: string, domain: string): string {
  const decoded = decodeEntities(rawTitle);
  // Titles like "Crick Studio | Marketing, Business, Design & Tech" → "Crick Studio"
  const parts = decoded.split(/[|–—-]/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 0 && parts[0].length >= 2 && parts[0].length <= 60) {
    return parts[0];
  }
  // Fall back to domain capitalized
  return domain.split('.')[0].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getDomainName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Clean page title from HTML entities and trim separator artifacts */
function cleanPageTitle(raw: string): string {
  const decoded = decodeEntities(raw);
  // Remove common suffix patterns like "- Crick Studio", "| Company", etc.
  return decoded.replace(/\s*[-|–—]\s*[^-|–—]{2,50}$/, '').trim() || decoded;
}

// ── Preview block badge ────────────────────────────────────────────────────────

function BlockPreviewBadge({ type }: { type: VisualBlockType }) {
  const label = VISUAL_BLOCK_TYPE_LABELS[type] ?? type;
  const cls = VISUAL_BLOCK_TYPE_COLORS[type] ?? 'bg-gray-50 text-gray-700 border-gray-200';
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${cls}`}>
      {label}
    </span>
  );
}

// ── Visual blocks preview panel ────────────────────────────────────────────────

function VisualBlocksPreview({
  blocks,
  onToggle,
  onTypeChange,
  onMove,
}: {
  blocks: Array<VisualBlock & { include: boolean }>;
  onToggle: (i: number) => void;
  onTypeChange: (i: number, type: VisualBlockType) => void;
  onMove: (i: number, dir: -1 | 1) => void;
}) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  return (
    <div className="space-y-2">
      {blocks.map((block, i) => (
        <div
          key={i}
          className={`border rounded-xl overflow-hidden transition-all ${
            block.include ? 'border-emerald-200 bg-white' : 'border-gray-200 bg-gray-50 opacity-60'
          }`}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            {/* Toggle */}
            <button
              onClick={() => onToggle(i)}
              className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                block.include ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300 bg-white'
              }`}
            >
              {block.include && <Check className="w-3 h-3 text-white" />}
            </button>

            {/* Block info */}
            <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-gray-900 truncate">{block.data.label}</span>
              <BlockPreviewBadge type={block.type} />
              {block.data.assets.length > 0 && (
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3" />
                  {block.data.assets.length}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={() => onMove(i, -1)}
                disabled={i === 0}
                className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30 rounded"
                title="Subir"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onMove(i, 1)}
                disabled={i === blocks.length - 1}
                className="p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30 rounded"
                title="Bajar"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setExpandedIdx(prev => prev === i ? null : i)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded"
                title="Ver opciones"
              >
                {expandedIdx === i ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Expanded: type selector + HTML preview */}
          {expandedIdx === i && (
            <div className="border-t border-gray-100 px-4 pb-4 pt-3 space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-500 block mb-1">Tipo de bloque</label>
                <select
                  value={block.type}
                  onChange={e => onTypeChange(i, e.target.value as VisualBlockType)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  {Object.entries(VISUAL_BLOCK_TYPE_LABELS).map(([val, lbl]) => (
                    <option key={val} value={val}>{lbl}</option>
                  ))}
                </select>
              </div>

              {block.data.editableFields.title && (
                <p className="text-xs text-gray-600">
                  <span className="font-medium">Título:</span> {block.data.editableFields.title.slice(0, 80)}
                </p>
              )}
              {block.data.editableFields.subtitle && (
                <p className="text-xs text-gray-500">
                  <span className="font-medium">Subtítulo:</span> {block.data.editableFields.subtitle.slice(0, 100)}
                </p>
              )}

              {/* HTML snippet preview */}
              <details className="group">
                <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 select-none">
                  Ver HTML ({block.data.html.length} chars)
                </summary>
                <pre className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg p-3 overflow-x-auto max-h-32 border border-gray-100">
                  {block.data.html.slice(0, 500)}{block.data.html.length > 500 ? '…' : ''}
                </pre>
              </details>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function ImportSitePage() {
  const router = useRouter();
  const supabase = createClient();
  const [step, setStep] = useState<Step>(0);

  // Step 0 form
  const [url, setUrl] = useState('');
  const [maxPages, setMaxPages] = useState<1 | 5 | 10 | 25>(5);
  const [includeInternal, setIncludeInternal] = useState(true);
  const [permissionChecked, setPermissionChecked] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('visual');

  // Step 1-2 analysis result
  const [analysisResult, setAnalysisResult] = useState<ImportAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // Step 2 page configs
  const [pageConfigs, setPageConfigs] = useState<PageImportConfig[]>([]);

  // Visual blocks per page (for 'visual' and 'clone' modes)
  const [pageVisualBlocks, setPageVisualBlocks] = useState<Map<number, Array<VisualBlock & { include: boolean }>>>(new Map());
  const [segmenting, setSegmenting] = useState(false);

  // Step 3 site settings
  const [siteName, setSiteName] = useState('');
  const [siteSlug, setSiteSlug] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#2563eb');
  const [secondaryColor, setSecondaryColor] = useState('#64748b');

  const [submitting, setSubmitting] = useState(false);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleAnalyze = async () => {
    if (!url.trim()) { toast.error('Ingresa una URL'); return; }
    if (!permissionChecked) { toast.error('Debes confirmar que tienes permiso para importar este sitio'); return; }

    setAnalyzing(true);
    setAnalysisError(null);
    setStep(1);

    try {
      const res = await fetch('/api/import-site/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), maxPages, includeInternalPages: includeInternal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalysisError(data.error ?? 'Error al analizar el sitio');
        setStep(0);
        setAnalyzing(false);
        return;
      }

      const result = data as ImportAnalysisResult;
      setAnalysisResult(result);

      const domain = getDomainName(result.rootUrl);

      // Build a de-duplicated slug set to avoid collisions
      const usedSlugs = new Set<string>();
      const assignSlug = (preferred: string): string => {
        let slug = toSlug(preferred) || 'pagina';
        if (!usedSlugs.has(slug)) { usedSlugs.add(slug); return slug; }
        let i = 2;
        while (usedSlugs.has(`${slug}-${i}`)) i++;
        const unique = `${slug}-${i}`;
        usedSlugs.add(unique);
        return unique;
      };

      const rootTitle = cleanPageTitle(result.rootPage.title || result.rootPage.h1 || domain);
      usedSlugs.add('inicio');

      const configs: PageImportConfig[] = [
        {
          url: result.rootUrl,
          title: rootTitle || domain,
          slug: 'inicio',
          include: true,
          extractedPage: result.rootPage,
        },
        ...result.internalPages.map(p => {
          const rawTitle = cleanPageTitle(p.title || p.h1 || urlToSlug(p.url));
          const preferredSlug = urlToSlug(p.url);
          return {
            url: p.url,
            title: rawTitle,
            slug: assignSlug(preferredSlug),
            include: true,
            extractedPage: p,
          };
        }),
      ];
      setPageConfigs(configs);

      // Pre-fill site settings — short name from domain/title, short slug from domain
      const defaultName = cleanSiteName(result.rootPage.title || domain, domain);
      const defaultSlug = toSlug(domain.split('.')[0]); // e.g. "crick" from "crick.mx"
      setSiteName(defaultName);
      setSiteSlug(defaultSlug || toSlug(defaultName));

      // For visual/clone modes, segment pages into visual blocks
      if (importMode === 'visual' || importMode === 'clone') {
        setSegmenting(true);
        const visualMap = new Map<number, Array<VisualBlock & { include: boolean }>>();
        for (let i = 0; i < configs.length; i++) {
          const cfg = configs[i];
          try {
            const rawHtml = cfg.extractedPage.rawHtml;
            if (rawHtml && rawHtml.length > 100) {
              const { blocks } = segmentPageIntoVisualBlocks(rawHtml, cfg.url);
              visualMap.set(i, blocks.map(b => ({ ...b, include: true })));
            }
          } catch (e) {
            console.warn('[import] segmentation failed for', cfg.url, e);
          }
        }
        setPageVisualBlocks(visualMap);
        setSegmenting(false);
      }

      setStep(2);
    } catch (e) {
      setAnalysisError((e as Error).message ?? 'Error desconocido');
      setStep(0);
    }
    setAnalyzing(false);
  };

  const handleCreate = async () => {
    const selected = pageConfigs.filter(p => p.include);
    if (selected.length === 0) { toast.error('Selecciona al menos una página'); return; }
    if (!siteName.trim()) { toast.error('El nombre del sitio es requerido'); return; }
    if (!siteSlug.match(/^[a-z0-9-]+$/)) { toast.error('El slug solo puede contener letras minúsculas, números y guiones'); return; }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error('Tu sesión expiró, vuelve a iniciar sesión'); setSubmitting(false); return; }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: siteData, error: siteError } = await (supabase as any)
        .from('sites')
        .insert({
          user_id: user.id,
          name: siteName,
          slug: siteSlug,
          description: selected[0]?.extractedPage?.metaDescription ?? '',
          primary_color: primaryColor || '#2563eb',
          secondary_color: secondaryColor || '#64748b',
          status: 'draft',
        })
        .select()
        .single();

      if (siteError) {
        toast.error(siteError.message.includes('unique') ? 'Este slug ya está en uso, elige otro' : siteError.message);
        setSubmitting(false);
        return;
      }

      // Deduplicate page slugs within this site to avoid unique constraint violations
      const usedPageSlugs = new Set<string>();
      const dedupeSlug = (base: string): string => {
        let slug = base || 'pagina';
        if (!usedPageSlugs.has(slug)) { usedPageSlugs.add(slug); return slug; }
        let n = 2;
        while (usedPageSlugs.has(`${slug}-${n}`)) n++;
        const unique = `${slug}-${n}`;
        usedPageSlugs.add(unique);
        return unique;
      };

      for (let i = 0; i < selected.length; i++) {
        const pg = selected[i];
        const originalIdx = pageConfigs.indexOf(pg);

        let blocks: Block[];

        if (importMode === 'smart') {
          blocks = convertExtractedPageToBlocks(pg.extractedPage);
        } else if (importMode === 'clone') {
          const rawHtml = pg.extractedPage.rawHtml ?? '';
          const cloneStylesheets = extractStylesheetUrls(rawHtml, pg.url);
          blocks = [{
            type: 'visual_clone_section' as const,
            data: {
              label: pg.title,
              sourceUrl: pg.url,
              html: rawHtml.slice(0, 40000),
              css: '',
              blockId: `clone-${i}`,
              editableFields: { title: pg.extractedPage.h1 || pg.extractedPage.title },
              assets: pg.extractedPage.images.slice(0, 10).map(img => ({
                type: 'image' as const,
                url: img.url,
                alt: img.alt,
              })),
              styleTokens: {},
              stylesheets: cloneStylesheets,
            },
          }];
        } else {
          const visualBlocksForPage = pageVisualBlocks.get(originalIdx);
          if (visualBlocksForPage && visualBlocksForPage.length > 0) {
            blocks = visualBlocksForPage
              .filter(b => b.include)
              .map(b => ({
                type: 'visual_clone_section' as const,
                data: b.data,
              }));
            if (blocks.length === 0) blocks = convertExtractedPageToBlocks(pg.extractedPage);
          } else {
            blocks = convertExtractedPageToBlocks(pg.extractedPage);
          }
        }

        const rawMetaTitle = pg.extractedPage.ogTitle || pg.extractedPage.title || pg.title;
        const cleanTitle = cleanPageTitle(rawMetaTitle);
        const metaTitle = cleanTitle.slice(0, 120);
        const metaDesc = (pg.extractedPage.metaDescription || pg.extractedPage.ogDescription || pg.extractedPage.paragraphs[0] || '').slice(0, 320);
        const rawKw = [
          decodeEntities(pg.extractedPage.h1),
          ...pg.extractedPage.headings.filter(h => h.level === 2).map(h => decodeEntities(h.text)),
        ].filter(Boolean).slice(0, 6);
        const keywords = rawKw.filter((v, idx, arr) => v && arr.indexOf(v) === idx);

        const pageSlug = dedupeSlug(toSlug(pg.slug) || `pagina-${i + 1}`);

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: pageError } = await (supabase as any).from('pages').insert({
          site_id: siteData.id,
          title: decodeEntities(pg.title) || `Página ${i + 1}`,
          slug: pageSlug,
          blocks,
          meta_title: metaTitle,
          meta_description: metaDesc,
          og_title: cleanPageTitle(pg.extractedPage.ogTitle || metaTitle),
          og_description: (pg.extractedPage.ogDescription || metaDesc).slice(0, 200),
          og_image_url: pg.extractedPage.ogImage || '',
          semantic_keywords: keywords,
          topical_entities: [],
          ai_summary: metaDesc.slice(0, 200),
          content_topics: [],
          sort_order: i + 1,
          status: 'published',
        });

        if (pageError) {
          console.error('[import] page error:', pageError.message);
          toast.error(`Error en página "${pg.title}": ${pageError.message}`);
          setSubmitting(false);
          return;
        }
      }

      toast.success('¡Sitio importado correctamente!');
      router.push(`/dashboard/sites/${siteData.id}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e) || 'Error al crear el sitio';
      toast.error(msg.includes('unique') ? 'Este slug ya está en uso, elige otro' : msg);
      setSubmitting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/dashboard/sites" className="text-gray-400 hover:text-gray-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-600" />
              <h1 className="text-xl font-bold text-gray-900">Importar sitio web</h1>
            </div>
            <p className="text-gray-500 text-sm mt-0.5">Clona un sitio propio y conviértelo en un sitio editable</p>
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-semibold transition-colors ${
                i < step ? 'bg-emerald-600 text-white' :
                i === step ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' :
                'bg-gray-200 text-gray-500'
              }`}>
                {i < step ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i === step ? 'text-gray-900' : 'text-gray-400'}`}>
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-px ${i < step ? 'bg-emerald-300' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>

        {/* Legal notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800 mb-1">Aviso importante de uso</p>
            <p className="text-xs text-amber-700 leading-relaxed">
              Solo debes importar sitios web propios, de tus clientes o donde tengas permiso para reutilizar el contenido.
              No uses esta herramienta para copiar contenido protegido sin autorización.
              Revisa los derechos de uso antes de publicar.
            </p>
          </div>
        </div>

        {/* Step 0: URL & permissions */}
        {step === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-0.5">URL del sitio a importar</h2>
              <p className="text-sm text-gray-500">Ingresa la URL raíz del sitio que deseas clonar</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">URL del sitio</label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://mi-sitio-actual.com"
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  onKeyDown={e => e.key === 'Enter' && handleAnalyze()}
                />
              </div>
              {analysisError && (
                <p className="mt-2 text-xs text-red-600 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {analysisError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Máximo de páginas</label>
                <select
                  value={maxPages}
                  onChange={e => setMaxPages(Number(e.target.value) as 1 | 5 | 10 | 25)}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {MAX_PAGES_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Alcance</label>
                <div className="space-y-2 mt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" checked={!includeInternal} onChange={() => setIncludeInternal(false)} className="text-emerald-600" />
                    <span className="text-sm text-gray-700">Solo página inicial</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" checked={includeInternal} onChange={() => setIncludeInternal(true)} className="text-emerald-600" />
                    <span className="text-sm text-gray-700">Páginas internas detectadas</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Import mode selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Modo de importación</label>
              <div className="space-y-2">
                {IMPORT_MODES.map(mode => {
                  const Icon = mode.icon;
                  const selected = importMode === mode.id;
                  return (
                    <label
                      key={mode.id}
                      className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50'
                          : 'border-gray-200 hover:border-emerald-200 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        checked={selected}
                        onChange={() => setImportMode(mode.id)}
                        className="sr-only"
                      />
                      <div className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                        selected ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300'
                      }`}>
                        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${selected ? 'text-emerald-600' : 'text-gray-400'}`} />
                      <div className="flex-1">
                        <p className={`text-sm font-semibold ${selected ? 'text-emerald-900' : 'text-gray-800'}`}>
                          {mode.label}
                          {mode.id === 'visual' && (
                            <span className="ml-2 text-xs font-medium bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">Recomendado</span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{mode.desc}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Permission checkbox */}
            <label className="flex items-start gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-emerald-300 transition-colors">
              <div className={`mt-0.5 w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                permissionChecked ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300'
              }`} onClick={() => setPermissionChecked(!permissionChecked)}>
                {permissionChecked && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className="text-sm text-gray-700 leading-relaxed">
                <strong>Confirmo</strong> que tengo permiso para importar este sitio y reutilizar su contenido.
                Entiendo que debo verificar los derechos de uso antes de publicarlo.
              </span>
            </label>

            {/* Technical notices */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-medium text-gray-600 flex items-center gap-1.5 mb-2">
                <Info className="w-3.5 h-3.5" /> Notas del importador
              </p>
              {[
                'Este importador no garantiza copiar diseños exactos.',
                'El modo "Bloques visualmente clonados" preserva HTML/CSS por sección.',
                'Las imágenes externas dependen del sitio original hasta que se descarguen.',
                'Revisa derechos de uso antes de publicar.',
              ].map((note, i) => (
                <p key={i} className="text-xs text-gray-500">• {note}</p>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleAnalyze}
                disabled={!url.trim() || !permissionChecked}
                className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <Search className="w-4 h-4" />
                Analizar sitio
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Analyzing */}
        {step === 1 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            </div>
            <h3 className="font-semibold text-gray-900 text-lg mb-2">Analizando el sitio...</h3>
            <p className="text-gray-500 text-sm mb-1">Extrayendo contenido, metadatos, imágenes y páginas</p>
            <p className="text-xs text-gray-400">{url}</p>
          </div>
        )}

        {/* Step 2: Page review */}
        {step === 2 && analysisResult && (
          <div className="space-y-5">
            {/* Summary card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Globe className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{analysisResult.rootPage.title || getDomainName(analysisResult.rootUrl)}</h3>
                  <p className="text-xs text-gray-500 truncate">{analysisResult.rootUrl}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-xs text-gray-600 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {pageConfigs.length} páginas detectadas
                    </span>
                    <span className="text-xs text-gray-600 flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {analysisResult.detectedAssets.length} imágenes
                    </span>
                    <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      {importMode === 'visual' ? <Layers className="w-3 h-3" /> : importMode === 'clone' ? <Copy className="w-3 h-3" /> : <Wand2 className="w-3 h-3" />}
                      {IMPORT_MODES.find(m => m.id === importMode)?.label}
                    </span>
                  </div>
                </div>
                <a href={analysisResult.rootUrl} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Warnings */}
            {analysisResult.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-sm font-medium text-amber-800 mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Advertencias
                </p>
                {analysisResult.warnings.map((w, i) => (
                  <p key={i} className="text-xs text-amber-700">• {w}</p>
                ))}
              </div>
            )}

            {/* Segmenting indicator */}
            {segmenting && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                <p className="text-sm text-blue-700">Segmentando páginas en bloques visuales...</p>
              </div>
            )}

            {/* Page configs + visual blocks */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Páginas a importar</h3>
                <div className="flex gap-2">
                  <button onClick={() => setPageConfigs(prev => prev.map(p => ({ ...p, include: true })))} className="text-xs text-emerald-600 hover:text-emerald-700 font-medium">Todas</button>
                  <span className="text-gray-300">|</span>
                  <button onClick={() => setPageConfigs(prev => prev.map(p => ({ ...p, include: false })))} className="text-xs text-gray-500 hover:text-gray-700 font-medium">Ninguna</button>
                </div>
              </div>
              <div className="space-y-4">
                {pageConfigs.map((config, i) => {
                  const visualBlocks = pageVisualBlocks.get(i);
                  return (
                    <div key={i} className={`rounded-xl border-2 transition-colors ${config.include ? 'border-emerald-200' : 'border-gray-200'}`}>
                      {/* Page header */}
                      <div className={`flex items-center gap-3 p-3 ${config.include ? 'bg-emerald-50' : 'bg-gray-50'} rounded-t-xl`}>
                        <button
                          onClick={() => setPageConfigs(prev => prev.map((p, idx) => idx === i ? { ...p, include: !p.include } : p))}
                          className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${config.include ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300 bg-white'}`}
                        >
                          {config.include && <Check className="w-3 h-3 text-white" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <input
                            value={config.title}
                            onChange={e => setPageConfigs(prev => prev.map((p, idx) => idx === i ? { ...p, title: e.target.value } : p))}
                            className="text-sm font-medium text-gray-900 bg-transparent border-0 focus:outline-none focus:bg-white focus:border focus:border-emerald-300 focus:rounded px-1 w-full"
                          />
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-gray-400">/</span>
                            <input
                              value={config.slug}
                              onChange={e => setPageConfigs(prev => prev.map((p, idx) => idx === i ? { ...p, slug: toSlug(e.target.value) } : p))}
                              className="text-xs text-gray-500 font-mono bg-transparent border-0 focus:outline-none focus:bg-white focus:border focus:border-emerald-300 focus:rounded px-1"
                            />
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-gray-400">{config.extractedPage.images.length} imgs</p>
                          {visualBlocks && (
                            <p className="text-xs text-emerald-600 font-medium">{visualBlocks.length} bloques</p>
                          )}
                        </div>
                      </div>

                      {/* Visual blocks for this page */}
                      {(importMode === 'visual') && config.include && visualBlocks && visualBlocks.length > 0 && (
                        <div className="px-3 pb-3 pt-2">
                          <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                            <Layout className="w-3 h-3" />
                            Bloques detectados ({visualBlocks.filter(b => b.include).length}/{visualBlocks.length})
                          </p>
                          <VisualBlocksPreview
                            blocks={visualBlocks}
                            onToggle={bi => {
                              const updated = new Map(pageVisualBlocks);
                              const arr = [...(updated.get(i) ?? [])];
                              arr[bi] = { ...arr[bi], include: !arr[bi].include };
                              updated.set(i, arr);
                              setPageVisualBlocks(updated);
                            }}
                            onTypeChange={(bi, type) => {
                              const updated = new Map(pageVisualBlocks);
                              const arr = [...(updated.get(i) ?? [])];
                              arr[bi] = { ...arr[bi], type };
                              updated.set(i, arr);
                              setPageVisualBlocks(updated);
                            }}
                            onMove={(bi, dir) => {
                              const updated = new Map(pageVisualBlocks);
                              const arr = [...(updated.get(i) ?? [])];
                              const target = bi + dir;
                              if (target < 0 || target >= arr.length) return;
                              [arr[bi], arr[target]] = [arr[target], arr[bi]];
                              updated.set(i, arr);
                              setPageVisualBlocks(updated);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(0)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium px-4 py-2.5 rounded-lg hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Volver
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={pageConfigs.filter(p => p.include).length === 0}
                className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                Continuar <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Configure */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-0.5">Configura tu nuevo sitio</h2>
                <p className="text-sm text-gray-500">Personaliza el nombre y apariencia del sitio importado</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre del sitio <span className="text-red-500">*</span></label>
                <input
                  value={siteName}
                  onChange={e => { setSiteName(e.target.value); setSiteSlug(prev => prev || toSlug(e.target.value)); }}
                  placeholder="Nombre del sitio"
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Slug (URL)</label>
                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500">
                  <span className="px-3 py-2.5 bg-gray-50 text-gray-400 text-sm border-r border-gray-200 whitespace-nowrap">/site/</span>
                  <input
                    value={siteSlug}
                    onChange={e => setSiteSlug(toSlug(e.target.value))}
                    className="flex-1 px-3 py-2.5 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Color principal</label>
                  <div className="flex items-center gap-2.5 border border-gray-200 rounded-lg px-3 py-2.5">
                    <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent" />
                    <span className="text-sm text-gray-600 font-mono">{primaryColor}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Color secundario</label>
                  <div className="flex items-center gap-2.5 border border-gray-200 rounded-lg px-3 py-2.5">
                    <input type="color" value={secondaryColor} onChange={e => setSecondaryColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent" />
                    <span className="text-sm text-gray-600 font-mono">{secondaryColor}</span>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 mb-2">Resumen de importación</p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{pageConfigs.filter(p => p.include).length}</p>
                    <p className="text-xs text-gray-500">páginas</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{analysisResult?.detectedAssets.length ?? 0}</p>
                    <p className="text-xs text-gray-500">imágenes</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      {importMode === 'visual'
                        ? Array.from(pageVisualBlocks.values()).reduce((acc, arr) => acc + arr.filter(b => b.include).length, 0)
                        : pageConfigs.filter(p => p.include).reduce((acc, p) => acc + p.extractedPage.headings.length, 0)
                      }
                    </p>
                    <p className="text-xs text-gray-500">{importMode === 'visual' ? 'bloques' : 'secciones'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(2)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium px-4 py-2.5 rounded-lg hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Volver
              </button>
              <button
                onClick={() => setStep(4)}
                className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
              >
                Revisar y crear <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Create */}
        {step === 4 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{ backgroundColor: primaryColor + '20' }}>
              <Globe className="w-8 h-8" style={{ color: primaryColor }} />
            </div>
            <h3 className="font-bold text-gray-900 text-xl mb-2">¡Listo para importar!</h3>
            <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
              Se importarán <strong>{pageConfigs.filter(p => p.include).length} páginas</strong> con sus contenidos
              {importMode === 'visual' ? ' convertidos a bloques visualmente clonados.' : importMode === 'clone' ? ' como clon visual completo.' : ' convertidos a bloques editables.'}
            </p>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left space-y-2">
              {[
                ['Sitio', siteName],
                ['URL', `/site/${siteSlug}`],
                ['Origen', analysisResult?.rootUrl ?? url],
                ['Páginas', `${pageConfigs.filter(p => p.include).length}`],
                ['Modo', IMPORT_MODES.find(m => m.id === importMode)?.label ?? importMode],
                ['Estado', 'Borrador'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-900 truncate max-w-xs text-right">{value}</span>
                </div>
              ))}
            </div>

            <button
              onClick={handleCreate}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Globe className="w-5 h-5" />}
              {submitting ? 'Importando sitio...' : 'Crear sitio importado'}
            </button>

            <button
              onClick={() => setStep(3)}
              disabled={submitting}
              className="mt-3 text-sm text-gray-500 hover:text-gray-700 font-medium"
            >
              Volver a configurar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
