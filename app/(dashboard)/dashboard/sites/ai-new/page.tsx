'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRight, Sparkles, Globe, Building2, Users, MapPin,
  Check, Loader2, AlertCircle, ChevronDown, ChevronUp, Wand2,
  FileText, RefreshCw, Palette, Target, Phone,
  Image as ImageIcon, Network, List, X, Trash2, Plus, PenLine, Edit2, GripVertical, Link as LinkIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { AIGeneratedSite, AIGeneratedPage } from '@/lib/ai/schemas';
import { buildSiteStructureSystemPrompt, buildSiteStructureUserPrompt } from '@/lib/ai/prompts/generate-site-structure';

// ── Constants ─────────────────────────────────────────────────────────────────

const TONES = [
  { value: 'profesional', label: 'Profesional', desc: 'Formal y confiable' },
  { value: 'cercano', label: 'Cercano', desc: 'Amigable y directo' },
  { value: 'premium', label: 'Premium', desc: 'Exclusivo y elegante' },
  { value: 'moderno', label: 'Moderno', desc: 'Dinámico y tech' },
  { value: 'corporativo', label: 'Corporativo', desc: 'Serio y estructurado' },
];

const GOALS = [
  { value: 'generar_prospectos', label: 'Generar prospectos' },
  { value: 'mostrar_servicios', label: 'Mostrar servicios' },
  { value: 'posicionamiento_seo', label: 'Posicionamiento SEO' },
  { value: 'vender_productos', label: 'Vender productos' },
  { value: 'agendar_citas', label: 'Agendar citas' },
];

const IMAGE_STYLES = [
  { value: 'fotorealista-profesional', label: 'Fotorrealista' },
  { value: 'corporativo', label: 'Corporativo' },
  { value: 'creativo-agencia', label: 'Creativo / Agencia' },
  { value: 'startup-saas', label: 'Startup / SaaS' },
  { value: 'tecnologia-ia', label: 'Tecnología / IA' },
  { value: 'ilustracion-moderna', label: 'Ilustración Moderna' },
  { value: '3d-premium', label: '3D Premium' },
  { value: 'abstracto-premium', label: 'Abstracto Premium' },
  { value: 'inmobiliario', label: 'Inmobiliario' },
  { value: 'salud', label: 'Salud' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'restaurantes', label: 'Restaurantes' },
  { value: 'turismo', label: 'Turismo' },
];

const INDUSTRIES = [
  'Tecnología', 'Salud', 'Legal', 'Finanzas', 'Educación', 'Marketing',
  'Inmobiliario', 'Restaurante / Gastronomía', 'Turismo', 'E-commerce',
  'Construcción', 'Consultoría', 'Seguros', 'Moda', 'Otro',
];

type Step = 'form' | 'generating' | 'preview' | 'creating' | 'done';

interface BriefForm {
  prompt: string;
  businessName: string;
  industry: string;
  targetAudience: string;
  services: string;
  location: string;
  tone: string;
  goal: string;
  imageStyle: string;
  visualStyle: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
}

interface GenerationProgress {
  stage: string;
  pagesTotal: number;
  pagesDone: number;
}

interface PageSpec {
  title: string;
  slug: string;
  menuLabel: string;
  pageType: string;
  pagePrompt: string;
  sort_order: number;
}

// ── Safe JSON parser ──────────────────────────────────────────────────────────

function safeParseJSON(raw: string): unknown {
  const stripped = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  try {
    return JSON.parse(stripped);
  } catch {
    let attempt = stripped;
    const opens = (attempt.match(/\{/g) ?? []).length - (attempt.match(/\}/g) ?? []).length;
    const opens2 = (attempt.match(/\[/g) ?? []).length - (attempt.match(/\]/g) ?? []).length;
    attempt = attempt.replace(/,\s*$/, '');
    attempt += ']'.repeat(Math.max(opens2, 0)) + '}'.repeat(Math.max(opens, 0));
    return JSON.parse(attempt);
  }
}

// ── OpenAI client-side call ───────────────────────────────────────────────────

async function openAIChat(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 6000,
): Promise<string> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(errData?.error?.message ?? `OpenAI error ${res.status}`);
  }

  const data = await res.json() as { choices: Array<{ message: { content: string } }> };
  return data.choices[0]?.message?.content ?? '';
}

function repairSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function buildPageContentPrompt(page: PageSpec, site: AIGeneratedSite['site'], imageStyle: string): string {
  const isHome = page.slug === 'home' || page.slug === 'inicio';

  return `Genera una página web COMPLETA de nivel corporativo premium en JSON.
REFERENTES: Qualitas.com.mx · AXA · Zurich · Stripe · HubSpot · Salesforce

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CONTEXTO DEL SITIO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Negocio: ${site.name}
Industria: ${site.industry}
Tono: ${site.tone}
Público objetivo: ${site.targetAudience}
Color principal: ${site.primaryColor}
Estilo de imágenes: ${imageStyle}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PÁGINA A GENERAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Título: ${page.title}
Slug: ${page.slug}
Tipo: ${page.pageType}
Descripción y objetivo:
${page.pagePrompt}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ARQUITECTURA VISUAL OBLIGATORIA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PROHIBIDO:
- Hero centrado sin formulario
- Estructura plana sin jerarquía visual
- Diseño tipo WordPress/Bootstrap genérico
- Header igual al Footer
- Imágenes placeholder o gradientes vacíos en hero

OBLIGATORIO:
- Hero layout 50/50: copy izquierda + formulario flotante derecha
- Hero con backgroundImage Pexels + overlay oscuro
- heroForm embebido en el hero con campos de cotización
- Alternancia de bloques: grid → image_text → grid → testimonials → faq → cta → contact_form
- Footer oscuro multi-columna (generado por la plataforma, no como bloque)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
HERO — LAYOUT 50/50 OBLIGATORIO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
El hero SIEMPRE debe tener:
- align: "left"
- backgroundImage: URL Pexels real (alta resolución)
- heroForm: objeto con campos Nombre, Teléfono, Email + submitLabel "Cotizar Ahora"
- bullets: array de 3 beneficios clave (para mostrar en columna izquierda)
- Columna izquierda: eyebrow + H1 SEO + subtítulo + bullets + 2 CTAs
- Columna derecha: tarjeta flotante blanca con formulario (shadow-2xl, rounded-2xl)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ESTRUCTURA DE BLOQUES OBLIGATORIA
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${isHome ? `
HOME — mínimo 10 bloques:
1. hero (align left, backgroundImage Pexels, heroForm con Nombre+Teléfono+Email)
2. feature_grid (3 cols — 3 propuestas de valor principales con íconos emoji)
3. contact_form (formulario completo: nombre, teléfono, email, empresa, mensaje)
4. image_text (servicio/producto estrella, imagePosition right, imagen Pexels)
5. feature_grid (4 cols — servicios disponibles con íconos emoji específicos)
6. image_text (proceso de contratación paso a paso, imagePosition left)
7. testimonials (3 testimonios con nombre, cargo, empresa real)
8. feature_grid (3 cols — por qué elegirnos vs competencia)
9. faq (mínimo 6 preguntas con respuestas de párrafo completo)
10. cta (fondo dark, urgencia, CTA principal + CTA secundario)
11. contact_form (cierre: teléfono, email, whatsapp, horario de atención)
` : `
PÁGINA INTERNA — mínimo 10 bloques:
1. hero (align left, H1 con keyword, backgroundImage Pexels, heroForm Nombre+Teléfono+Email)
2. feature_grid (3 cols — beneficios específicos de este servicio/página)
3. contact_form (cotización: nombre, teléfono, email, empresa, ¿qué necesitas?)
4. image_text (explicación profunda del servicio, imagePosition right, imagen Pexels)
5. feature_grid (4 cols — coberturas o características incluidas, íconos emoji)
6. image_text (casos de uso / proceso paso a paso, imagePosition left)
7. text_section (¿por qué elegirnos? con HTML: <h2>, <ul>, <strong> comparativa)
8. testimonials (testimonios específicos del servicio, con nombre y empresa)
9. faq (mínimo 6 FAQs que responden objeciones de compra, respuestas largas)
10. cta (fondo brand o dark, urgencia real, 2 botones)
11. contact_form (cierre con teléfono, email, whatsapp, horario)
`}
Contenido 100% específico al negocio — NUNCA genérico ni Lorem Ipsum.
Cada feature_grid: ícono emoji relevante + título concreto + descripción 20-30 palabras.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
IMÁGENES DE PEXELS REALES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Formato: https://images.pexels.com/photos/{ID}/pexels-photo-{ID}.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2

IDs verificados por industria:
Transporte/tractocamiones: 2199293, 1427107, 2547446, 1030687
Seguros/finanzas: 3760067, 4386466, 7688336, 6801874
Automóviles: 164634, 210019, 1392617, 2244746
Negocios/corporativo: 3184291, 3184292, 3184418, 1181396, 3182812
Legal/abogados: 5668473, 5668858, 4427611, 6077185
Salud/médico: 4386466, 5452201, 3985163, 6823567
Tecnología/SaaS: 1181244, 574069, 3861958, 8386434
Inmobiliario: 1396122, 280229, 1475938, 2462015
Restaurante: 1640777, 958545, 3338942, 1267320
Construcción: 2219024, 1078884, 159358, 3990359
Educación: 289737, 3184299, 1181345, 5212345
Turismo/hotel: 1268855, 261169, 1320686, 3155666

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SEO Y GEO — OBLIGATORIO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- meta_title: keyword principal al inicio, máx 60 chars
- meta_description: qué es + para quién + beneficio, máx 155 chars
- semantic_keywords: 8-12 keywords de cola larga específicas
- topical_entities: 5-8 entidades nombradas
- ai_summary: párrafo 2-3 oraciones para ChatGPT/Gemini/Perplexity

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CHECKLIST VALIDACIÓN — ANTES DE RESPONDER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
□ ¿Hero tiene align left + heroForm con campos?
□ ¿backgroundImage es URL Pexels real?
□ ¿Tiene mínimo 10 bloques?
□ ¿FAQ tiene 6+ preguntas con respuestas completas?
□ ¿contact_form aparece en posición 3 Y al final?
□ ¿Parece aseguradora / fintech / SaaS premium?
□ ¿Supera visualmente a cualquier WordPress estándar?
Si alguna respuesta es NO → rediseñar antes de responder.

JSON exacto a devolver:
{
  "title": "${page.title}",
  "slug": "${page.slug}",
  "menuLabel": "${page.menuLabel}",
  "pageType": "${page.pageType}",
  "status": "published",
  "sort_order": ${page.sort_order},
  "parentSlug": null,
  "blocks": [],
  "seo": { "meta_title": "", "meta_description": "", "og_title": "", "og_description": "", "canonical_url": "" },
  "geo": { "semantic_keywords": [], "topical_entities": [], "ai_summary": "", "ai_context": "", "content_topics": [] },
  "imagePlan": []
}`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, icon: Icon, children, action }: { title: string; icon: React.ElementType; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-50">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(249,115,22,0.1)' }}>
          <Icon className="w-4 h-4 text-orange-500" />
        </div>
        <h3 className="font-bold text-gray-900 text-sm flex-1">{title}</h3>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function PagePreviewCard({
  page, index, onDelete, isGenerating,
}: {
  page: AIGeneratedPage;
  index: number;
  onDelete: () => void;
  isGenerating: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const isHome = page.slug === 'home' || page.slug === 'inicio';

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden group">
      <div className="flex items-center bg-gray-50 hover:bg-gray-100 transition-colors">
        <button
          type="button"
          onClick={() => setExpanded(v => !v)}
          className="flex-1 flex items-center gap-3 px-4 py-3 text-left"
        >
          <span className="text-xs font-mono text-gray-400 w-5">{index + 1}</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">{page.title}</p>
            <p className="text-xs text-gray-400 font-mono">/{page.slug}</p>
          </div>
          {page.blocks?.length > 0 && (
            <span className="text-xs bg-orange-50 text-orange-600 font-medium px-2 py-0.5 rounded-full shrink-0">
              {page.blocks.length} bloques
            </span>
          )}
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
        </button>
        {!isHome && (
          <button
            type="button"
            onClick={onDelete}
            disabled={isGenerating}
            title="Eliminar página"
            className="px-3 py-3 text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40 border-l border-gray-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {expanded && (
        <div className="px-4 py-3 space-y-3">
          {page.blocks?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Bloques</p>
              <div className="flex flex-wrap gap-1.5">
                {page.blocks.map((b, bi) => (
                  <span key={bi} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">{b.type}</span>
                ))}
              </div>
            </div>
          )}
          {page.seo?.meta_description && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">SEO</p>
              <p className="text-xs text-gray-700 font-medium">{page.seo.meta_title}</p>
              <p className="text-xs text-gray-500 mt-0.5">{page.seo.meta_description}</p>
            </div>
          )}
          {page.geo?.semantic_keywords?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Keywords GEO</p>
              <div className="flex flex-wrap gap-1">
                {page.geo.semantic_keywords.slice(0, 6).map((kw, ki) => (
                  <span key={ki} className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">{kw}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Add Page Modal ────────────────────────────────────────────────────────────

function AddPageModal({
  onClose,
  onAdd,
  isGenerating,
}: {
  onClose: () => void;
  onAdd: (title: string, desc: string) => void;
  isGenerating: boolean;
}) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Agregar página</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Título de la página *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 text-gray-800"
              placeholder="Ej: Seguro de Vida"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Descripción / objetivo <span className="font-normal text-gray-400">(opcional)</span></label>
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none text-gray-800"
              placeholder="Ej: Página de venta de seguro de vida con cotizador y testimonios"
            />
          </div>
        </div>
        <div className="px-6 pb-6 flex gap-3 justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 transition-colors">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => { if (title.trim()) { onAdd(title.trim(), desc.trim()); } }}
            disabled={!title.trim() || isGenerating}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold text-white disabled:opacity-40 transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}
          >
            {isGenerating ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generando...</> : <><Sparkles className="w-3.5 h-3.5" /> Generar con IA</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MenuItemChip ─────────────────────────────────────────────────────────────

function MenuItemChip({
  label,
  onChange,
  onRemove,
  accentColor,
  accentBg,
}: {
  label: string;
  onChange: (v: string) => void;
  onRemove: () => void;
  accentColor: string;
  accentBg: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(label);

  function commit() {
    if (draft.trim()) onChange(draft.trim());
    else setDraft(label);
    setEditing(false);
  }

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border-2 text-xs font-semibold" style={{ borderColor: accentColor, backgroundColor: accentBg }}>
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setDraft(label); setEditing(false); } }}
          className="bg-transparent focus:outline-none w-20 min-w-0"
          style={{ color: accentColor }}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium group cursor-pointer" style={{ backgroundColor: accentBg, color: accentColor }}>
      <button type="button" onClick={() => { setDraft(label); setEditing(true); }} className="hover:underline">{label}</button>
      <button type="button" onClick={onRemove} className="opacity-0 group-hover:opacity-100 transition-opacity ml-0.5 text-current hover:text-red-500">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

// ── FooterColumnEditor ────────────────────────────────────────────────────────

function FooterColumnEditor({
  column,
  onTitleChange,
  onRemove,
  onLinkAdd,
  onLinkChange,
  onLinkRemove,
}: {
  column: { title: string; links?: Array<{ label: string; slug: string }> };
  onTitleChange: (v: string) => void;
  onRemove: () => void;
  onLinkAdd: () => void;
  onLinkChange: (i: number, label: string) => void;
  onLinkRemove: (i: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(column.title);

  function commitTitle() {
    if (draftTitle.trim()) onTitleChange(draftTitle.trim());
    else setDraftTitle(column.title);
    setEditingTitle(false);
  }

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors">
        <button type="button" onClick={() => setOpen(v => !v)} className="flex items-center gap-1.5 flex-1 min-w-0">
          {open ? <ChevronUp className="w-3.5 h-3.5 text-gray-400 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
          {editingTitle ? (
            <input
              autoFocus
              value={draftTitle}
              onChange={e => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={e => { if (e.key === 'Enter') commitTitle(); if (e.key === 'Escape') { setDraftTitle(column.title); setEditingTitle(false); } }}
              onClick={e => e.stopPropagation()}
              className="flex-1 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded px-2 py-0.5 focus:outline-none focus:border-orange-400"
            />
          ) : (
            <span className="text-xs font-semibold text-gray-700 truncate">{column.title}</span>
          )}
          <span className="text-xs text-gray-400 shrink-0">({column.links?.length ?? 0} enlaces)</span>
        </button>
        <button type="button" onClick={e => { e.stopPropagation(); setDraftTitle(column.title); setEditingTitle(true); setOpen(true); }} className="p-1 text-gray-400 hover:text-gray-600 shrink-0">
          <Edit2 className="w-3 h-3" />
        </button>
        <button type="button" onClick={onRemove} className="p-1 text-gray-400 hover:text-red-500 shrink-0">
          <X className="w-3 h-3" />
        </button>
      </div>
      {open && (
        <div className="px-3 py-2.5 space-y-1.5 border-t border-gray-100">
          {(column.links ?? []).map((lk, li) => (
            <div key={li} className="flex items-center gap-2 group">
              <LinkIcon className="w-3 h-3 text-gray-300 shrink-0" />
              <input
                value={lk.label}
                onChange={e => onLinkChange(li, e.target.value)}
                className="flex-1 text-xs text-gray-600 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-orange-400 focus:outline-none py-0.5 transition-colors"
              />
              <button type="button" onClick={() => onLinkRemove(li)} className="opacity-0 group-hover:opacity-100 p-0.5 text-gray-400 hover:text-red-500 shrink-0 transition-opacity">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
          <button type="button" onClick={onLinkAdd} className="flex items-center gap-1 text-xs text-gray-400 hover:text-orange-500 transition-colors pt-0.5">
            <Plus className="w-3 h-3" /> Agregar enlace
          </button>
        </div>
      )}
    </div>
  );
}

// ── Color Editor ──────────────────────────────────────────────────────────────

function ColorEditor({
  primaryColor,
  secondaryColor,
  accentColor,
  onChange,
}: {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  onChange: (key: 'primaryColor' | 'secondaryColor' | 'accentColor', value: string) => void;
}) {
  const colors = [
    { key: 'primaryColor' as const, label: 'Primario', value: primaryColor },
    { key: 'secondaryColor' as const, label: 'Secundario', value: secondaryColor },
    { key: 'accentColor' as const, label: 'Acento', value: accentColor },
  ];

  return (
    <div className="flex flex-wrap gap-4">
      {colors.filter(c => c.value).map(({ key, label, value }) => (
        <label key={key} className="flex items-center gap-2 cursor-pointer group">
          <div className="relative">
            <div
              className="w-9 h-9 rounded-xl border-2 border-gray-200 group-hover:border-gray-400 transition-colors overflow-hidden"
              style={{ backgroundColor: value }}
            />
            <input
              type="color"
              value={value}
              onChange={e => onChange(key, e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              title={`Cambiar color ${label.toLowerCase()}`}
            />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-700 leading-none mb-0.5">{label}</p>
            <p className="text-[10px] text-gray-400 font-mono">{value}</p>
          </div>
          <PenLine className="w-3 h-3 text-gray-300 group-hover:text-gray-500 transition-colors" />
        </label>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function AiNewSitePage() {
  const router = useRouter();
  const { user } = useAuth();
  const supabase = createClient();

  const [step, setStep] = useState<Step>('form');
  const [error, setError] = useState('');
  const [generatedSite, setGeneratedSite] = useState<AIGeneratedSite | null>(null);
  const [progress, setProgress] = useState<GenerationProgress>({ stage: '', pagesTotal: 0, pagesDone: 0 });
  const [showSitemap, setShowSitemap] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [addingPage, setAddingPage] = useState(false);

  const [form, setForm] = useState<BriefForm>({
    prompt: '',
    businessName: '',
    industry: '',
    targetAudience: '',
    services: '',
    location: '',
    tone: 'profesional',
    goal: 'mostrar_servicios',
    imageStyle: 'fotorealista-profesional',
    visualStyle: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
  });

  const set = (k: keyof BriefForm, v: string) => setForm(prev => ({ ...prev, [k]: v }));
  const isValid = form.prompt.trim().length >= 30;

  // ── API key helper ─────────────────────────────────────────────────────────
  const getApiCredentials = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) throw new Error('Debes iniciar sesión para usar esta función.');

    const tokenRes = await fetch('/api/ai/token', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const tokenData = await tokenRes.json() as { apiKey?: string; model?: string; error?: string };
    if (!tokenRes.ok || !tokenData.apiKey) throw new Error(tokenData.error ?? 'No se pudo obtener credenciales.');
    return { apiKey: tokenData.apiKey!, model: tokenData.model ?? 'gpt-4.1', accessToken };
  };

  // ── Generate full site ────────────────────────────────────────────────────

  const handleGenerate = async () => {
    if (!isValid) return;
    setError('');
    setStep('generating');
    setProgress({ stage: 'Obteniendo credenciales...', pagesTotal: 0, pagesDone: 0 });

    try {
      const { apiKey, model } = await getApiCredentials();

      const brief = {
        prompt: form.prompt,
        businessName: form.businessName || undefined,
        industry: form.industry || undefined,
        targetAudience: form.targetAudience || undefined,
        services: form.services ? form.services.split(',').map(s => s.trim()).filter(Boolean) : undefined,
        location: form.location || undefined,
        tone: form.tone,
        goal: form.goal,
        visualStyle: form.visualStyle || undefined,
        imageStyle: form.imageStyle,
        phone: form.phone || undefined,
        whatsapp: form.whatsapp || undefined,
        email: form.email || undefined,
        address: form.address || undefined,
      };

      setProgress({ stage: 'Generando estructura del sitio...', pagesTotal: 0, pagesDone: 0 });
      const structureRaw = await openAIChat(
        apiKey, model,
        buildSiteStructureSystemPrompt(),
        buildSiteStructureUserPrompt(brief),
        10000,
      );

      let structure: AIGeneratedSite;
      try {
        structure = safeParseJSON(structureRaw) as AIGeneratedSite;
      } catch {
        throw new Error('La IA devolvió formato inválido en estructura. Intenta de nuevo.');
      }

      if (structure.site?.slug) structure.site.slug = repairSlug(structure.site.slug);
      const slugsSeen = new Set<string>();
      const pageSpecs: PageSpec[] = (structure.pages ?? []).map((p, i) => {
        const slug = repairSlug((p as unknown as PageSpec).slug || repairSlug(p.title));
        const unique = slugsSeen.has(slug) ? `${slug}-${i + 1}` : slug;
        slugsSeen.add(unique);
        return {
          title: p.title,
          slug: unique,
          menuLabel: (p as unknown as PageSpec).menuLabel || p.title,
          pageType: (p as unknown as PageSpec).pageType || 'page',
          pagePrompt: (p as unknown as PageSpec).pagePrompt || `Página de ${p.title}`,
          sort_order: i,
        };
      });

      if (!pageSpecs.some(p => ['home', 'inicio'].includes(p.slug)) && pageSpecs.length > 0) {
        pageSpecs[0].slug = 'home';
      }

      setProgress({ stage: 'Generando contenido de páginas...', pagesTotal: pageSpecs.length, pagesDone: 0 });

      const batches = chunk(pageSpecs, 2);
      const allPages: AIGeneratedPage[] = [];

      const pageSystemPrompt = `Eres un generador de páginas web de nivel agencia premium para AI Website OS.
Tu objetivo es crear páginas que superen en calidad visual y de conversión a cualquier landing de WordPress.
Cada página debe tener mínimo 8 bloques con contenido específico, formularios visibles y estructura SEO/GEO completa.
REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido. Sin texto extra, sin markdown, sin comentarios.`;

      for (const batch of batches) {
        const batchResults = await Promise.allSettled(
          batch.map(pageSpec =>
            openAIChat(
              apiKey, model,
              pageSystemPrompt,
              buildPageContentPrompt(pageSpec, structure.site, form.imageStyle),
              8000,
            ).then(raw => {
              let parsed: AIGeneratedPage;
              try {
                parsed = safeParseJSON(raw) as AIGeneratedPage;
              } catch {
                parsed = { title: pageSpec.title, slug: pageSpec.slug, menuLabel: pageSpec.menuLabel, pageType: pageSpec.pageType, status: 'published', sort_order: pageSpec.sort_order, parentSlug: null, blocks: [], seo: { meta_title: pageSpec.title, meta_description: '', og_title: pageSpec.title, og_description: '', canonical_url: '' }, geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] }, imagePlan: [] };
              }
              parsed.slug = pageSpec.slug;
              parsed.sort_order = pageSpec.sort_order;
              parsed.status = 'published';
              if (!parsed.seo) parsed.seo = { meta_title: pageSpec.title, meta_description: '', og_title: pageSpec.title, og_description: '', canonical_url: '' };
              if (!parsed.geo) parsed.geo = { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] };
              if (!parsed.blocks) parsed.blocks = [];
              return parsed;
            }),
          ),
        );

        for (const r of batchResults) {
          if (r.status === 'fulfilled') {
            allPages.push(r.value);
          } else {
            const spec = batch[batchResults.indexOf(r)];
            allPages.push({ title: spec.title, slug: spec.slug, menuLabel: spec.menuLabel, pageType: spec.pageType, status: 'published', sort_order: spec.sort_order, parentSlug: null, blocks: [], seo: { meta_title: spec.title, meta_description: '', og_title: spec.title, og_description: '', canonical_url: '' }, geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] }, imagePlan: [] });
          }
        }
        setProgress(prev => ({ ...prev, pagesDone: prev.pagesDone + batch.length }));
      }

      allPages.sort((a, b) => a.sort_order - b.sort_order);
      setGeneratedSite({ ...structure, pages: allPages });
      setStep('preview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar el sitio.');
      setStep('form');
    }
  };

  // ── Delete page ───────────────────────────────────────────────────────────

  const handleDeletePage = (index: number) => {
    if (!generatedSite) return;
    const pages = generatedSite.pages.filter((_, i) => i !== index);
    setGeneratedSite({ ...generatedSite, pages });
    toast.success('Página eliminada');
  };

  // ── Add new page via AI ───────────────────────────────────────────────────

  const handleAddPage = async (title: string, desc: string) => {
    if (!generatedSite) return;
    setAddingPage(true);
    try {
      const { apiKey, model } = await getApiCredentials();

      const slug = repairSlug(title);
      const existingSlugs = new Set(generatedSite.pages.map(p => p.slug));
      const uniqueSlug = existingSlugs.has(slug) ? `${slug}-${Date.now().toString(36)}` : slug;

      const spec: PageSpec = {
        title,
        slug: uniqueSlug,
        menuLabel: title,
        pageType: 'page',
        pagePrompt: desc || `Página de ${title}`,
        sort_order: generatedSite.pages.length,
      };

      const pageSystemPrompt = `Eres un generador de páginas web de nivel agencia premium para AI Website OS.
Cada página debe tener mínimo 8 bloques con contenido específico, formularios visibles y estructura SEO/GEO completa.
REGLA CRÍTICA: Responde ÚNICAMENTE con JSON válido. Sin texto extra, sin markdown, sin comentarios.`;

      const raw = await openAIChat(
        apiKey, model,
        pageSystemPrompt,
        buildPageContentPrompt(spec, generatedSite.site, form.imageStyle),
        8000,
      );

      let parsed: AIGeneratedPage;
      try {
        parsed = safeParseJSON(raw) as AIGeneratedPage;
      } catch {
        parsed = { title, slug: uniqueSlug, menuLabel: title, pageType: 'page', status: 'published', sort_order: spec.sort_order, parentSlug: null, blocks: [], seo: { meta_title: title, meta_description: '', og_title: title, og_description: '', canonical_url: '' }, geo: { semantic_keywords: [], topical_entities: [], ai_summary: '', ai_context: '', content_topics: [] }, imagePlan: [] };
      }
      parsed.slug = uniqueSlug;
      parsed.sort_order = spec.sort_order;
      parsed.status = 'published';
      if (!parsed.blocks) parsed.blocks = [];

      setGeneratedSite(prev => prev ? { ...prev, pages: [...prev.pages, parsed] } : prev);
      setShowAddPageModal(false);
      toast.success(`Página "${title}" generada`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al generar la página');
    } finally {
      setAddingPage(false);
    }
  };

  // ── Update colors ─────────────────────────────────────────────────────────

  const handleColorChange = (key: 'primaryColor' | 'secondaryColor' | 'accentColor', value: string) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => prev ? { ...prev, site: { ...prev.site, [key]: value } } : prev);
  };

  const handleSiteFieldChange = (key: 'name' | 'description' | 'logoUrl', value: string) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => prev ? { ...prev, site: { ...prev.site, [key]: value } } : prev);
  };

  const handleMenuItemChange = (i: number, label: string) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const mainMenu = [...(prev.navigation.mainMenu ?? [])];
      mainMenu[i] = { ...mainMenu[i], label };
      return { ...prev, navigation: { ...prev.navigation, mainMenu } };
    });
  };

  const handleMenuItemRemove = (i: number) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const mainMenu = (prev.navigation.mainMenu ?? []).filter((_, idx) => idx !== i);
      return { ...prev, navigation: { ...prev.navigation, mainMenu } };
    });
  };

  const handleMenuItemAdd = () => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const label = 'Nuevo ítem';
      const slug = label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const mainMenu = [...(prev.navigation.mainMenu ?? []), { label, slug }];
      return { ...prev, navigation: { ...prev.navigation, mainMenu } };
    });
  };

  const handleFooterColChange = (i: number, title: string) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = [...(prev.navigation.footerColumns ?? [])];
      footerColumns[i] = { ...footerColumns[i], title };
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  const handleFooterColRemove = (i: number) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = (prev.navigation.footerColumns ?? []).filter((_, idx) => idx !== i);
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  const handleFooterColAdd = () => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = [...(prev.navigation.footerColumns ?? []), { title: 'Nueva columna', links: [] }];
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  const handleFooterLinkAdd = (colIdx: number) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = (prev.navigation.footerColumns ?? []).map((col, i) =>
        i === colIdx ? { ...col, links: [...(col.links ?? []), { label: 'Enlace', slug: 'enlace' }] } : col
      );
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  const handleFooterLinkChange = (colIdx: number, linkIdx: number, label: string) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = (prev.navigation.footerColumns ?? []).map((col, i) => {
        if (i !== colIdx) return col;
        const links = (col.links ?? []).map((lk, li) => li === linkIdx ? { ...lk, label } : lk);
        return { ...col, links };
      });
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  const handleFooterLinkRemove = (colIdx: number, linkIdx: number) => {
    if (!generatedSite) return;
    setGeneratedSite(prev => {
      if (!prev) return prev;
      const footerColumns = (prev.navigation.footerColumns ?? []).map((col, i) => {
        if (i !== colIdx) return col;
        return { ...col, links: (col.links ?? []).filter((_, li) => li !== linkIdx) };
      });
      return { ...prev, navigation: { ...prev.navigation, footerColumns } };
    });
  };

  // ── Confirm / save ────────────────────────────────────────────────────────

  const handleConfirm = async () => {
    if (!generatedSite || !user?.id) return;
    setStep('creating');
    setError('');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      const res = await fetch('/api/ai/generate-site', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          site: generatedSite,
          brief: {
            prompt: form.prompt,
            phone: form.phone || undefined,
            whatsapp: form.whatsapp || undefined,
            email: form.email || undefined,
            address: form.address || undefined,
          },
          userId: user.id,
          imageStyle: form.imageStyle,
        }),
      });

      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('application/json')) throw new Error(`Error del servidor (${res.status}).`);
      const data = await res.json() as { siteId?: string; error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? 'Error desconocido');

      setStep('done');
      toast.success('Sitio creado exitosamente');
      setTimeout(() => router.push(`/dashboard/sites/${data.siteId}`), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear el sitio.');
      setStep('preview');
    }
  };

  const handleRegenerate = () => {
    setGeneratedSite(null);
    setProgress({ stage: '', pagesTotal: 0, pagesDone: 0 });
    setStep('form');
  };

  // ── Loading state ─────────────────────────────────────────────────────────

  if (step === 'generating') {
    const pct = progress.pagesTotal > 0
      ? Math.round((progress.pagesDone / progress.pagesTotal) * 100)
      : null;

    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <div className="text-center max-w-sm w-full px-6">
          <div className="relative w-20 h-20 mx-auto mb-6">
            <div className="absolute inset-0 rounded-2xl" style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }} />
            <div className="absolute inset-0 rounded-2xl animate-ping opacity-25" style={{ background: '#F97316' }} />
            <div className="relative flex items-center justify-center w-full h-full">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Generando tu sitio web...</h2>
          <p className="text-sm text-gray-500 mb-5">{progress.stage}</p>

          {pct !== null && (
            <div className="mb-5">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                <span>{progress.pagesDone} de {progress.pagesTotal} páginas</span>
                <span>{pct}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className="h-2 rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #F97316, #ea580c)' }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 justify-center text-xs text-gray-400">
            <Loader2 className="w-3 h-3 animate-spin" />
            La generación se ejecuta en tu navegador — sin límites de tiempo
          </div>
        </div>
      </div>
    );
  }

  if (step === 'creating' || step === 'done') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl flex items-center justify-center" style={{ background: step === 'done' ? '#22c55e' : 'linear-gradient(135deg, #F97316, #ea580c)' }}>
            {step === 'done' ? <Check className="w-8 h-8 text-white" /> : <Loader2 className="w-8 h-8 text-white animate-spin" />}
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            {step === 'done' ? '¡Sitio creado!' : 'Guardando tu sitio...'}
          </h2>
          <p className="text-sm text-gray-500">
            {step === 'done' ? 'Redirigiendo al dashboard...' : 'Guardando páginas y metadatos en la base de datos.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Preview ───────────────────────────────────────────────────────────────

  if (step === 'preview' && generatedSite) {
    const { site, navigation, siteArchitecture, pages } = generatedSite;
    return (
      <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
        {showAddPageModal && (
          <AddPageModal
            onClose={() => setShowAddPageModal(false)}
            onAdd={handleAddPage}
            isGenerating={addingPage}
          />
        )}

        <div className="bg-white border-b border-gray-100 px-4 sm:px-8 py-5 sticky top-0 z-10">
          <div className="flex items-center gap-3 max-w-5xl mx-auto">
            <button onClick={handleRegenerate} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors shrink-0">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-gray-900">Vista previa del sitio generado</h1>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-orange-50 text-orange-600 shrink-0">{pages.length} páginas</span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">Revisa la propuesta antes de crear el sitio</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={handleRegenerate} className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 border border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50 transition-all">
                <RefreshCw className="w-3.5 h-3.5" /> Regenerar
              </button>
              <button onClick={handleConfirm} className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90" style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}>
                <Check className="w-3.5 h-3.5" /> Crear sitio
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-4">
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {error}
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 space-y-5">
          {/* Site info + color editor */}
          <SectionCard title="Información del sitio" icon={Globe}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                {/* Logo + name row */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-xl flex-shrink-0 overflow-hidden border border-gray-100" style={{ background: `linear-gradient(135deg, ${site.primaryColor}, ${site.secondaryColor})` }}>
                    {(site as { logoUrl?: string }).logoUrl
                      ? <img src={(site as { logoUrl?: string }).logoUrl} alt="Logo" className="w-full h-full object-contain" />
                      : site.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      value={site.name}
                      onChange={e => handleSiteFieldChange('name', e.target.value)}
                      className="w-full font-bold text-gray-900 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-orange-400 focus:outline-none px-0 py-0.5 text-base transition-colors"
                    />
                    <p className="text-sm text-gray-400 font-mono">/{site.slug}</p>
                  </div>
                </div>
                {/* Logo URL */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1 font-medium">URL del logo</label>
                  <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 focus-within:border-orange-400 transition-colors bg-white">
                    <LinkIcon className="w-3.5 h-3.5 text-gray-300 shrink-0" />
                    <input
                      value={(site as { logoUrl?: string }).logoUrl ?? ''}
                      onChange={e => handleSiteFieldChange('logoUrl', e.target.value)}
                      placeholder="https://... o déjalo en blanco para usar iniciales"
                      className="flex-1 text-xs text-gray-700 bg-transparent focus:outline-none placeholder:text-gray-300"
                    />
                  </div>
                </div>
                {/* Description */}
                <div>
                  <label className="block text-xs text-gray-400 mb-1 font-medium">Descripción</label>
                  <textarea
                    value={site.description}
                    onChange={e => handleSiteFieldChange('description', e.target.value)}
                    rows={3}
                    className="w-full text-sm text-gray-600 border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-orange-400 resize-none transition-colors"
                  />
                </div>
                {site.industry && <p className="text-xs text-gray-400">Industria: {site.industry}</p>}
                {site.tone && <p className="text-xs text-gray-400">Tono: {site.tone}</p>}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Palette className="w-3.5 h-3.5 text-orange-500" />
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Paleta de colores</p>
                  <span className="text-xs text-gray-400">— haz clic para editar</span>
                </div>
                <ColorEditor
                  primaryColor={site.primaryColor}
                  secondaryColor={site.secondaryColor}
                  accentColor={site.accentColor}
                  onChange={handleColorChange}
                />
                {site.targetAudience && (
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Público objetivo</p>
                    <p className="text-sm text-gray-600">{site.targetAudience}</p>
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Navegación" icon={Network}>
            {/* ── Main menu editor ── */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Menú principal ({navigation?.mainMenu?.length ?? 0} items)</p>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {navigation?.mainMenu?.map((item, i) => (
                  <MenuItemChip
                    key={i}
                    label={item.label}
                    onChange={label => handleMenuItemChange(i, label)}
                    onRemove={() => handleMenuItemRemove(i)}
                    accentColor="#3b82f6"
                    accentBg="#eff6ff"
                  />
                ))}
                <button
                  type="button"
                  onClick={handleMenuItemAdd}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-gray-300 text-xs text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Agregar
                </button>
              </div>
            </div>

            {/* ── Footer columns editor ── */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Footer ({navigation?.footerColumns?.length ?? navigation?.footerMenu?.length ?? 0} columnas)</p>
              </div>
              <div className="space-y-2">
                {(navigation?.footerColumns ?? []).map((col, ci) => (
                  <FooterColumnEditor
                    key={ci}
                    column={col}
                    onTitleChange={t => handleFooterColChange(ci, t)}
                    onRemove={() => handleFooterColRemove(ci)}
                    onLinkAdd={() => handleFooterLinkAdd(ci)}
                    onLinkChange={(li, label) => handleFooterLinkChange(ci, li, label)}
                    onLinkRemove={li => handleFooterLinkRemove(ci, li)}
                  />
                ))}
                {!navigation?.footerColumns?.length && navigation?.footerMenu?.map((item, i) => (
                  <span key={i} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">{item.label}</span>
                ))}
                <button
                  type="button"
                  onClick={handleFooterColAdd}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-dashed border-gray-300 text-xs text-gray-400 hover:border-gray-500 hover:text-gray-600 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Agregar columna
                </button>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Arquitectura del sitio" icon={List}>
            <button onClick={() => setShowSitemap(v => !v)} className="w-full text-left flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Sitemap ({siteArchitecture?.sitemap?.length ?? 0} páginas)</span>
              {showSitemap ? <ChevronUp className="w-3.5 h-3.5 text-gray-400" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400" />}
            </button>
            {showSitemap && (
              <ul className="space-y-1">
                {siteArchitecture?.sitemap?.map((item, i) => (
                  <li key={i} className="text-xs text-gray-700">
                    <span className="font-mono text-gray-400 mr-2">/{item.slug}</span>{item.title}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title={`Páginas generadas (${pages.length})`}
            icon={FileText}
            action={
              <button
                type="button"
                onClick={() => setShowAddPageModal(true)}
                disabled={addingPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-orange-200 text-orange-600 hover:bg-orange-50 transition-colors disabled:opacity-40"
              >
                {addingPage ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                Nueva página
              </button>
            }
          >
            <div className="space-y-2">
              {pages.map((page, i) => (
                <PagePreviewCard
                  key={`${page.slug}-${i}`}
                  page={page}
                  index={i}
                  onDelete={() => handleDeletePage(i)}
                  isGenerating={addingPage}
                />
              ))}
            </div>
          </SectionCard>

          <div className="flex gap-3 justify-end pb-8">
            <button onClick={handleRegenerate} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 border border-gray-200 hover:border-gray-300 bg-white transition-all">
              <RefreshCw className="w-4 h-4" /> Regenerar todo
            </button>
            <button onClick={handleConfirm} className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90" style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}>
              <Check className="w-4 h-4" /> Crear sitio con este contenido
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-4 sm:px-8 py-5">
        <div className="flex items-center gap-4 max-w-2xl mx-auto">
          <Link href="/dashboard/sites" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Crear sitio con IA</h1>
              <p className="text-xs text-gray-400">Powered by OpenAI {process.env.NEXT_PUBLIC_OPENAI_MODEL_DISPLAY ?? 'GPT-4.1'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Error al generar el sitio</p>
              <p>{error}</p>
            </div>
            <button onClick={() => setError('')} className="ml-auto flex-shrink-0 text-red-400 hover:text-red-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Wand2 className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-gray-900">Prompt principal *</h2>
          </div>
          <textarea
            value={form.prompt}
            onChange={e => set('prompt', e.target.value)}
            rows={5}
            placeholder='Describe el sitio que quieres crear. Ej: "Sitio para una aseguradora de tractocamiones. Incluir al menos 10 páginas con artículos SEO. Formulario de contacto en el hero. Enfocado en venta de seguros."'
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 resize-none transition-all placeholder-gray-400"
          />
          <div className="flex items-center justify-between mt-2">
            <p className={`text-xs ${form.prompt.length < 30 ? 'text-red-400' : 'text-gray-400'}`}>
              {form.prompt.length} caracteres {form.prompt.length < 30 ? '(mínimo 30)' : ''}
            </p>
            <p className="text-xs text-gray-400">Más detalle = mejor resultado</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <Building2 className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-gray-900">Contexto del negocio <span className="text-gray-400 font-normal">(opcional)</span></h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Nombre del negocio</label>
              <input value={form.businessName} onChange={e => set('businessName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="SeguroTotal" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Industria</label>
              <select value={form.industry} onChange={e => set('industry', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white">
                <option value="">Seleccionar...</option>
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                <Users className="w-3 h-3 inline mr-1" />Público objetivo
              </label>
              <input value={form.targetAudience} onChange={e => set('targetAudience', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="Transportistas y empresas de logística" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
                <MapPin className="w-3 h-3 inline mr-1" />Ubicación
              </label>
              <input value={form.location} onChange={e => set('location', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="Ciudad de México, México" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Servicios principales</label>
              <input value={form.services} onChange={e => set('services', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" placeholder="Seguro de tractocamión, Seguro de carga, RC Federal (separar con comas)" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <Target className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-gray-900">Tono y objetivo</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Tono del sitio</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {TONES.map(t => (
                  <button key={t.value} type="button" onClick={() => set('tone', t.value)}
                    className={`flex flex-col items-center gap-0.5 py-2.5 px-2 rounded-xl border-2 transition-all text-center ${form.tone === t.value ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    <span className="text-xs font-semibold">{t.label}</span>
                    <span className="text-[10px] text-gray-400">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Objetivo principal</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {GOALS.map(g => (
                  <button key={g.value} type="button" onClick={() => set('goal', g.value)}
                    className={`py-2 px-3 rounded-xl border-2 text-xs font-medium transition-all ${form.goal === g.value ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-3">
            <Phone className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-gray-900">Datos de contacto <span className="text-gray-400 font-normal">(opcional)</span></h2>
          </div>
          <p className="text-xs text-gray-400 mb-4">La IA usará estos datos en el footer, página de contacto, formularios y CTAs.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Teléfono</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Ej: 4421234567" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">WhatsApp</label>
              <input value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Ej: 5214421234567" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Email</label>
              <input value={form.email} onChange={e => set('email', e.target.value)} type="email"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Ej: hola@empresa.mx" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Dirección</label>
              <input value={form.address} onChange={e => set('address', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Ej: Av. Juárez 123, CDMX" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <Palette className="w-4 h-4 text-orange-500" />
            <h2 className="font-bold text-gray-900">Estilo visual</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Estilo visual deseado <span className="font-normal text-gray-400">(opcional)</span></label>
              <input value={form.visualStyle} onChange={e => set('visualStyle', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                placeholder="Ej: Azul corporativo oscuro, estilo financiero confiable..." />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                <ImageIcon className="w-3 h-3 inline mr-1" />Estilo de imágenes IA
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {IMAGE_STYLES.map(s => (
                  <button key={s.value} type="button" onClick={() => set('imageStyle', s.value)}
                    className={`py-1.5 px-2.5 rounded-lg border text-xs font-medium transition-all text-left ${form.imageStyle === s.value ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pb-8">
          <button
            onClick={handleGenerate}
            disabled={!isValid}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-base font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 shadow-lg"
            style={{ background: isValid ? 'linear-gradient(135deg, #F97316, #ea580c)' : '#d1d5db' }}
          >
            <Sparkles className="w-5 h-5" />
            Generar sitio con OpenAI
            <ArrowRight className="w-5 h-5" />
          </button>
          <p className="text-xs text-center text-gray-400 mt-3">
            La generación ocurre directamente en tu navegador. Sin límites de tiempo del servidor.
          </p>
        </div>
      </div>
    </div>
  );
}
