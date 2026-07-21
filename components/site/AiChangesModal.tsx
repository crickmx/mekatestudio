'use client';

import { useState } from 'react';
import {
  Sparkles, X, Loader2, CheckCircle2, AlertCircle,
  FileText, Type, Mail, MousePointerClick, Palette, Search,
  PlusCircle, Phone, BarChart2, Globe, Mic, Layers, Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { normalizeBlocks } from '@/lib/blocks/types';
import type { Block } from '@/lib/blocks/types';

interface Props {
  siteId: string;
  siteName: string;
  pageCount: number;
  onClose: () => void;
  onApplied: () => void;
}

// ── Types ─────────────────────────────────────────────────────────────────────

type ChangeCategory =
  | 'text' | 'forms' | 'cta_buttons' | 'colors' | 'seo'
  | 'pages_structure' | 'design' | 'tone' | 'contact';

interface ChangeItem {
  category: ChangeCategory;
  description: string;
  affectedPages: string[];
  affectedCount: number;
}

interface ChangePlan {
  summary: string;
  changes: ChangeItem[];
  totalAffectedPages: number;
  totalAffectedElements: number;
  pagesToCreate?: Array<{ title: string; slug: string }>;
  pagesToDelete?: string[];
  siteUpdates?: { primary_color?: string; secondary_color?: string; name?: string };
}

interface PageRow {
  id: string;
  title: string;
  slug: string;
  blocks: Block[];
  meta_title: string;
  meta_description: string;
  semantic_keywords: string[];
  sort_order: number;
}

// ── UI constants ──────────────────────────────────────────────────────────────

const CATEGORY_ICONS: Record<ChangeCategory, React.ElementType> = {
  text: Type, forms: Mail, cta_buttons: MousePointerClick, colors: Palette,
  seo: BarChart2, pages_structure: Layers, design: Globe, tone: Mic, contact: Phone,
};
const CATEGORY_LABELS: Record<ChangeCategory, string> = {
  text: 'Textos y marca', forms: 'Formularios', cta_buttons: 'Botones y CTA',
  colors: 'Colores', seo: 'SEO', pages_structure: 'Estructura de páginas',
  design: 'Diseño', tone: 'Tono de voz', contact: 'Datos de contacto',
};
const CATEGORY_COLORS: Record<ChangeCategory, string> = {
  text: '#3b82f6', forms: '#8b5cf6', cta_buttons: '#f59e0b', colors: '#ec4899',
  seo: '#10b981', pages_structure: '#6366f1', design: '#14b8a6', tone: '#f97316', contact: '#84cc16',
};
const EXAMPLES = [
  'Cambia Coca Cola por Pepsi en todo el sitio',
  'Todos los formularios deben enviarse a hola@empresa.mx',
  'Cambia el teléfono por 4421234567',
  'Todos los botones deben apuntar a https://mekate.mx',
  'Agrega WhatsApp 4421234567 en todos los CTA',
  'Cambia los colores del sitio a azul marino y blanco',
  'Convierte el tono a más corporativo y profesional',
  'Agrega una sección de testimonios en todas las páginas',
  'Elimina la página de Blog y agrega una de Casos de Éxito',
  'Reemplaza GNP por AXA en todos los textos',
];

type Step = 'input' | 'analyzing' | 'preview' | 'applying' | 'done' | 'error';

// ── Safe JSON parse (strips markdown fences) ──────────────────────────────────

function safeParseJSON(raw: string): unknown {
  const stripped = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  try { return JSON.parse(stripped); } catch {
    let attempt = stripped;
    const opens = (attempt.match(/\{/g) ?? []).length - (attempt.match(/\}/g) ?? []).length;
    const opens2 = (attempt.match(/\[/g) ?? []).length - (attempt.match(/\]/g) ?? []).length;
    attempt = attempt.replace(/,\s*$/, '');
    attempt += ']'.repeat(Math.max(opens2, 0)) + '}'.repeat(Math.max(opens, 0));
    return JSON.parse(attempt);
  }
}

// ── OpenAI direct call ────────────────────────────────────────────────────────

async function aiChat(
  apiKey: string, model: string,
  system: string, user: string,
  maxTokens = 6000,
): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model, max_tokens: maxTokens, temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err?.error?.message ?? `OpenAI error ${res.status}`);
  }
  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? '';
}

// ── Prompts ───────────────────────────────────────────────────────────────────

const PLAN_SYSTEM = `Eres un editor masivo de sitios web. Analiza el sitio y genera el plan de cambios solicitados.
Responde SOLO con JSON válido (sin markdown):
{
  "summary": "Resumen breve",
  "changes": [
    { "category": "text|forms|cta_buttons|colors|seo|pages_structure|design|tone|contact", "description": "...", "affectedPages": ["Inicio"], "affectedCount": 3 }
  ],
  "totalAffectedPages": 2,
  "totalAffectedElements": 10,
  "pagesToCreate": [{ "title": "Nueva Página", "slug": "nueva-pagina" }],
  "pagesToDelete": ["slug-a-eliminar"],
  "siteUpdates": { "primary_color": "#hex", "secondary_color": "#hex", "name": "..." }
}
Omite pagesToCreate, pagesToDelete, siteUpdates si no aplican.`;

const APPLY_SYSTEM = `Eres un editor de páginas web. Aplica los cambios solicitados a esta página específica.
Devuelve SOLO JSON (sin markdown) con la página completamente actualizada:
{
  "blocks": [ ...todos los bloques actualizados... ],
  "meta_title": "...",
  "meta_description": "...",
  "semantic_keywords": ["..."]
}
Reglas:
- Aplica TODOS los cambios del prompt a esta página
- Reemplaza cada ocurrencia en títulos, cuerpos, botones, formularios, URLs
- Para cambios de tono: reescribe los textos conservando el significado
- Para agregar secciones: inserta el bloque en posición apropiada
- Para eliminar secciones: quita el bloque correspondiente
- Mantén TODOS los bloques existentes excepto los que el cambio requiera eliminar`;

const NEW_PAGE_SYSTEM = `Crea una nueva página web profesional. Responde SOLO con JSON (sin markdown):
{
  "title": "...",
  "slug": "url-slug",
  "blocks": [...],
  "meta_title": "...",
  "meta_description": "..."
}
Usa estos tipos de bloque: hero, text_section, feature_grid, cta, contact_form, faq, image_text, testimonials
Incluye al menos 5 bloques con contenido real y detallado.`;

// ── Component ─────────────────────────────────────────────────────────────────

export function AiChangesModal({ siteId, siteName, pageCount, onClose, onApplied }: Props) {
  const [step, setStep] = useState<Step>('input');
  const [prompt, setPrompt] = useState('');
  const [plan, setPlan] = useState<ChangePlan | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [applyLog, setApplyLog] = useState<string[]>([]);
  const [applyProgress, setApplyProgress] = useState(0);
  const [applyTotal, setApplyTotal] = useState(0);

  const supabase = createClient();

  async function getCredentials(): Promise<{ apiKey: string; model: string; token: string }> {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token ?? '';
    if (!token) throw new Error('Debes iniciar sesión.');
    const res = await fetch('/api/ai/token', { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json() as { apiKey?: string; model?: string; error?: string };
    if (!res.ok || !data.apiKey) throw new Error(data.error ?? 'No se pudo obtener credenciales.');
    return { apiKey: data.apiKey, model: data.model ?? 'gpt-4.1', token };
  }

  async function fetchPages(): Promise<PageRow[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('pages')
      .select('id, title, slug, blocks, meta_title, meta_description, semantic_keywords, sort_order')
      .eq('site_id', siteId)
      .order('sort_order');
    return (data ?? []).map((p: PageRow) => ({
      ...p,
      blocks: normalizeBlocks(p.blocks),
      meta_title: p.meta_title ?? '',
      meta_description: p.meta_description ?? '',
      semantic_keywords: p.semantic_keywords ?? [],
    }));
  }

  async function handleAnalyze() {
    if (!prompt.trim()) return;
    setStep('analyzing');
    setErrorMsg('');
    try {
      const { apiKey, model } = await getCredentials();
      const pages = await fetchPages();

      const siteInfo = {
        name: siteName,
        pages: pages.map(p => ({
          id: p.id, title: p.title, slug: p.slug,
          meta_title: p.meta_title,
          blockTypes: p.blocks.map((b: Block) => b.type),
        })),
      };

      const raw = await aiChat(
        apiKey, model, PLAN_SYSTEM,
        `SITIO:\n${JSON.stringify(siteInfo, null, 2)}\n\nINSTRUCCIÓN: "${prompt.trim()}"\n\nGenera el plan:`,
        2000,
      );
      setPlan(safeParseJSON(raw) as ChangePlan);
      setStep('preview');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error desconocido');
      setStep('error');
    }
  }

  async function handleApply() {
    if (!plan) return;
    setStep('applying');
    setApplyLog([]);
    setApplyProgress(0);

    const log = (msg: string) => setApplyLog(prev => [...prev, msg]);

    try {
      const { apiKey, model, token } = await getCredentials();
      const pages = await fetchPages();

      // Create snapshot BEFORE changes
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: siteSnap } = await (supabase as any).from('sites').select('*').eq('id', siteId).maybeSingle();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('site_versions').insert({
        site_id: siteId,
        user_id: (await supabase.auth.getUser()).data.user?.id,
        label: `Antes de: ${prompt.slice(0, 100)}`,
        pages_snapshot: pages,
        site_snapshot: siteSnap,
      });

      // ── Site-level updates (colors, name) ──────────────────────────────────
      if (plan.siteUpdates && Object.keys(plan.siteUpdates).length > 0) {
        log('Actualizando configuración del sitio...');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from('sites').update({
          ...plan.siteUpdates,
          updated_at: new Date().toISOString(),
        }).eq('id', siteId);
        log('Configuracion del sitio actualizada.');
      }

      // ── Delete pages ───────────────────────────────────────────────────────
      if (plan.pagesToDelete?.length) {
        for (const slugOrTitle of plan.pagesToDelete) {
          const page = pages.find(
            p => p.slug === slugOrTitle || p.title === slugOrTitle || p.title.toLowerCase() === slugOrTitle.toLowerCase()
          );
          if (page) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await (supabase as any).from('pages').delete().eq('id', page.id);
            log(`Página eliminada: ${page.title}`);
          }
        }
      }

      // ── Determine pages to update ──────────────────────────────────────────
      const affectedTitles = new Set(
        (plan.changes ?? []).flatMap(c => c.affectedPages ?? []).map(t => t.toLowerCase())
      );
      const updateAll = affectedTitles.size === 0;
      const deletedSlugs = new Set(plan.pagesToDelete ?? []);

      const pagesToUpdate = pages.filter(p => {
        if (deletedSlugs.has(p.slug) || deletedSlugs.has(p.title)) return false;
        if (updateAll) return true;
        return affectedTitles.has(p.title.toLowerCase()) || affectedTitles.has(p.slug.toLowerCase());
      });

      setApplyTotal(pagesToUpdate.length + (plan.pagesToCreate?.length ?? 0));

      // ── Update pages via AI ────────────────────────────────────────────────
      for (const page of pagesToUpdate) {
        log(`Editando página: ${page.title}...`);
        try {
          const pageData = JSON.stringify({
            title: page.title, slug: page.slug,
            blocks: page.blocks, meta_title: page.meta_title,
            meta_description: page.meta_description, semantic_keywords: page.semantic_keywords,
          });

          const raw = await aiChat(
            apiKey, model, APPLY_SYSTEM,
            `Sitio: ${siteName}\n\nPÁGINA:\n${pageData}\n\nCAMBIOS A APLICAR: "${prompt.trim()}"`,
            8000,
          );

          const updated = safeParseJSON(raw) as {
            blocks?: Block[]; meta_title?: string;
            meta_description?: string; semantic_keywords?: string[];
          };

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error } = await (supabase as any).from('pages').update({
            blocks: updated.blocks ?? page.blocks,
            meta_title: updated.meta_title ?? page.meta_title,
            meta_description: updated.meta_description ?? page.meta_description,
            semantic_keywords: updated.semantic_keywords ?? page.semantic_keywords,
            updated_at: new Date().toISOString(),
          }).eq('id', page.id);

          if (error) log(`Error guardando ${page.title}: ${error.message}`);
          else log(`Pagina actualizada: ${page.title}`);
        } catch (pageErr) {
          log(`Error en ${page.title}: ${pageErr instanceof Error ? pageErr.message : 'desconocido'}`);
        }
        setApplyProgress(prev => prev + 1);
      }

      // ── Create new pages ───────────────────────────────────────────────────
      if (plan.pagesToCreate?.length) {
        for (const spec of plan.pagesToCreate) {
          log(`Creando nueva página: ${spec.title}...`);
          try {
            const raw = await aiChat(
              apiKey, model, NEW_PAGE_SYSTEM,
              `Sitio: ${siteName}\nPáginas existentes: ${pages.map(p => p.title).join(', ')}\n\nNUEVA PÁGINA: "${spec.title}" (slug: ${spec.slug})`,
              6000,
            );
            const newPage = safeParseJSON(raw) as {
              title?: string; slug?: string; blocks?: Block[];
              meta_title?: string; meta_description?: string;
            };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await (supabase as any).from('pages').insert({
              site_id: siteId,
              title: newPage.title ?? spec.title,
              slug: newPage.slug ?? spec.slug,
              blocks: newPage.blocks ?? [],
              meta_title: newPage.meta_title ?? spec.title,
              meta_description: newPage.meta_description ?? '',
              status: 'published',
              sort_order: pages.length + (plan.pagesToCreate?.indexOf(spec) ?? 0) + 1,
            });
            log(`Nueva página creada: ${spec.title}`);
          } catch (e) {
            log(`Error creando ${spec.title}: ${e instanceof Error ? e.message : 'desconocido'}`);
          }
          setApplyProgress(prev => prev + 1);
        }
      }

      // Keep token used so ESLint is happy
      void token;

      setStep('done');
      setTimeout(() => { onApplied(); onClose(); }, 2000);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error desconocido');
      setStep('error');
    }
  }

  const progressPct = applyTotal > 0 ? Math.round((applyProgress / applyTotal) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.55)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden" style={{ maxHeight: '92vh' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900 text-sm">Cambios con IA</h2>
              <p className="text-xs text-gray-400">{siteName} &middot; {pageCount} páginas</p>
            </div>
          </div>
          {step !== 'applying' && (
            <button onClick={onClose} className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-50 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="overflow-y-auto" style={{ maxHeight: 'calc(92vh - 73px)' }}>

          {/* INPUT */}
          {step === 'input' && (
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">
                Describe los cambios en lenguaje natural. La IA editará cada página, bloque, formulario, CTA y SEO del sitio completo.
              </p>
              <textarea
                autoFocus
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder='Ej: "Cambia GNP por AXA en todo el sitio y actualiza los formularios para enviar a hola@empresa.mx"'
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800 mb-4"
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAnalyze(); }}
              />
              <div className="mb-5">
                <p className="text-xs font-semibold text-gray-400 mb-2.5 uppercase tracking-wider">Ejemplos</p>
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map(ex => (
                    <button key={ex} type="button" onClick={() => setPrompt(ex)}
                      className="text-xs px-2.5 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 transition-all">
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button onClick={handleAnalyze} disabled={!prompt.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: prompt.trim() ? '0 4px 14px rgba(16,185,129,0.3)' : 'none' }}>
                  <Search className="w-4 h-4" />
                  Analizar Cambios
                </button>
              </div>
            </div>
          )}

          {/* ANALYZING */}
          {step === 'analyzing' && (
            <div className="p-14 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Analizando el sitio...</h3>
              <p className="text-sm text-gray-400 max-w-xs">La IA está revisando las páginas y generando el plan de cambios.</p>
            </div>
          )}

          {/* PREVIEW */}
          {step === 'preview' && plan && (
            <div className="p-6">
              <div className="rounded-xl p-4 mb-5" style={{ background: 'linear-gradient(135deg, #ecfdf5, #f0fdf4)', border: '1px solid #bbf7d0' }}>
                <p className="text-sm font-bold text-emerald-800 mb-2">{plan.summary}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs bg-white border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full font-semibold">
                    {plan.totalAffectedPages} páginas
                  </span>
                  <span className="text-xs bg-white border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full font-semibold">
                    {plan.totalAffectedElements} elementos
                  </span>
                  {plan.pagesToCreate?.length ? (
                    <span className="text-xs bg-white border border-blue-200 text-blue-700 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                      <PlusCircle className="w-3 h-3" />{plan.pagesToCreate.length} nuevas páginas
                    </span>
                  ) : null}
                  {plan.pagesToDelete?.length ? (
                    <span className="text-xs bg-white border border-red-200 text-red-600 px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                      <Trash2 className="w-3 h-3" />{plan.pagesToDelete.length} a eliminar
                    </span>
                  ) : null}
                </div>
              </div>

              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Cambios detectados</h3>
              <div className="space-y-2.5 mb-5">
                {(plan.changes ?? []).map((change, i) => {
                  const Icon = CATEGORY_ICONS[change.category as ChangeCategory] ?? FileText;
                  const color = CATEGORY_COLORS[change.category as ChangeCategory] ?? '#6b7280';
                  const label = CATEGORY_LABELS[change.category as ChangeCategory] ?? change.category;
                  return (
                    <div key={i} className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}18` }}>
                        <Icon className="w-4 h-4" style={{ color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="text-xs font-bold" style={{ color }}>{label}</span>
                          {change.affectedCount > 0 && (
                            <span className="text-xs bg-white border border-gray-200 px-1.5 py-0.5 rounded-full text-gray-500">
                              {change.affectedCount} ocurrencias
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700">{change.description}</p>
                        {change.affectedPages?.length > 0 && (
                          <p className="text-xs text-gray-400 mt-1">
                            {change.affectedPages.slice(0, 4).join(', ')}
                            {change.affectedPages.length > 4 ? ` y ${change.affectedPages.length - 4} más` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {(plan.pagesToDelete?.length || plan.pagesToCreate?.length) && (
                <div className="mb-5 space-y-2">
                  {plan.pagesToDelete?.map(slug => (
                    <div key={slug} className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
                      <Trash2 className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span className="text-sm text-red-700">Eliminar página: <strong>{slug}</strong></span>
                    </div>
                  ))}
                  {plan.pagesToCreate?.map(p => (
                    <div key={p.slug} className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                      <PlusCircle className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      <span className="text-sm text-blue-700">Crear página: <strong>{p.title}</strong></span>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mb-5 text-xs text-amber-700 flex items-start gap-2">
                <span className="font-bold mt-0.5">!</span>
                <span>Se guardará un respaldo automático antes de aplicar los cambios. El proceso puede tardar unos minutos dependiendo del número de páginas.</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                <button onClick={() => setStep('input')} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                  Editar instrucción
                </button>
                <button onClick={handleApply}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 14px rgba(16,185,129,0.3)' }}>
                  <Sparkles className="w-4 h-4" />
                  Aplicar Cambios
                </button>
              </div>
            </div>
          )}

          {/* APPLYING */}
          {step === 'applying' && (
            <div className="p-8 flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                <Sparkles className="w-7 h-7 text-white animate-pulse" />
              </div>
              <h3 className="font-bold text-gray-900 mb-1">Aplicando cambios con IA...</h3>
              <p className="text-sm text-gray-400 mb-5">Editando cada página individualmente. No cierres esta ventana.</p>

              {applyTotal > 0 && (
                <div className="w-full max-w-xs mb-5">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                    <span>{applyProgress} de {applyTotal} páginas</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%`, background: 'linear-gradient(90deg, #10b981, #059669)' }} />
                  </div>
                </div>
              )}

              <div className="w-full max-w-xs space-y-1 max-h-48 overflow-y-auto">
                {applyLog.map((msg, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-gray-500">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                    <span>{msg}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DONE */}
          {step === 'done' && (
            <div className="p-14 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 bg-emerald-50">
                <CheckCircle2 className="w-9 h-9 text-emerald-500" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Cambios aplicados</h3>
              <p className="text-sm text-gray-400">El sitio fue actualizado en todas sus páginas. Se guardó un respaldo automático.</p>
            </div>
          )}

          {/* ERROR */}
          {step === 'error' && (
            <div className="p-6">
              <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl p-4 mb-5">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-red-700 mb-1">Ocurrió un error</p>
                  <p className="text-sm text-red-600">{errorMsg}</p>
                </div>
              </div>
              <div className="flex justify-between">
                <button onClick={onClose} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button onClick={() => setStep('input')}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-gray-800 hover:bg-gray-900 transition-colors">
                  Intentar de nuevo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
