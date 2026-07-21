'use client';

import { useState } from 'react';
import type {
  Block, HeroData, FeatureGridData, CTAData, FAQData,
  TestimonialsData, ImageTextData, TextSectionData, ContactFormData,
} from '@/lib/blocks/types';
import { BLOCK_TYPE_LABELS } from '@/lib/blocks/types';
import type { PageSeoData, PageGeoData } from './use-builder';
import type { AIImproveAction } from '@/lib/ai/schemas';
import type { Site } from '@/lib/supabase/types';
import type { BrandAssets } from '@/lib/brand/types';
import {
  Settings2, X, Trash2, Copy, ChevronUp, ChevronDown, Sparkles,
  Type, Palette, Search, Globe, Code2, Plus, Loader2, ChevronRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

type Tab = 'content' | 'design' | 'seo' | 'geo' | 'advanced';

interface PropertiesPanelProps {
  block: Block;
  index: number;
  total: number;
  seo: PageSeoData;
  geo: PageGeoData;
  site?: Site;
  onUpdate: (data: Block['data']) => void;
  onUpdateSeo: (seo: Partial<PageSeoData>) => void;
  onUpdateGeo: (geo: Partial<PageGeoData>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (dir: -1 | 1) => void;
  onClose: () => void;
}

const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 bg-white transition-all";
const textareaCls = `${inputCls} resize-none`;

function FieldRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</label>
      {hint && <p className="text-xs text-gray-400">{hint}</p>}
      {children}
    </div>
  );
}

function SegmentedControl({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
      {options.map(opt => (
        <button key={opt.value} type="button" onClick={() => onChange(opt.value)}
          className={`flex-1 py-1 text-xs font-medium rounded-md transition-all ${value === opt.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ── Block Content Editors ────────────────────────────────────────────────────

function HeroContent({ data, onChange }: { data: HeroData; onChange: (d: HeroData) => void }) {
  return (
    <div className="space-y-4">
      <FieldRow label="Eyebrow">
        <input className={inputCls} value={data.eyebrow ?? ''} onChange={e => onChange({ ...data, eyebrow: e.target.value })} placeholder="Ej: Nuestros servicios" />
      </FieldRow>
      <FieldRow label="Título *">
        <textarea className={textareaCls} rows={2} value={data.title} onChange={e => onChange({ ...data, title: e.target.value })} placeholder="Título principal" />
      </FieldRow>
      <FieldRow label="Subtítulo">
        <textarea className={textareaCls} rows={3} value={data.subtitle ?? ''} onChange={e => onChange({ ...data, subtitle: e.target.value })} placeholder="Descripción..." />
      </FieldRow>
      <FieldRow label="Alineación">
        <SegmentedControl options={[{ value: 'left', label: 'Izquierda' }, { value: 'center', label: 'Centro' }]} value={data.align ?? 'center'} onChange={v => onChange({ ...data, align: v as 'left' | 'center' })} />
      </FieldRow>
      <FieldRow label="Botón primario">
        <input className={inputCls} value={data.primaryButtonText ?? ''} onChange={e => onChange({ ...data, primaryButtonText: e.target.value })} placeholder="Texto" />
        <input className={`${inputCls} mt-1.5`} value={data.primaryButtonUrl ?? ''} onChange={e => onChange({ ...data, primaryButtonUrl: e.target.value })} placeholder="URL (/contacto)" />
      </FieldRow>
      <FieldRow label="Botón secundario">
        <input className={inputCls} value={data.secondaryButtonText ?? ''} onChange={e => onChange({ ...data, secondaryButtonText: e.target.value })} placeholder="Texto" />
        <input className={`${inputCls} mt-1.5`} value={data.secondaryButtonUrl ?? ''} onChange={e => onChange({ ...data, secondaryButtonUrl: e.target.value })} placeholder="URL" />
      </FieldRow>
      <FieldRow label="Imagen de fondo">
        <input className={inputCls} value={data.backgroundImage ?? ''} onChange={e => onChange({ ...data, backgroundImage: e.target.value })} placeholder="https://..." />
      </FieldRow>
    </div>
  );
}

function TextSectionContent({ data, onChange }: { data: TextSectionData; onChange: (d: TextSectionData) => void }) {
  return (
    <div className="space-y-4">
      <FieldRow label="Eyebrow"><input className={inputCls} value={data.eyebrow ?? ''} onChange={e => onChange({ ...data, eyebrow: e.target.value })} /></FieldRow>
      <FieldRow label="Título"><input className={inputCls} value={data.title ?? ''} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Cuerpo"><textarea className={textareaCls} rows={6} value={data.body} onChange={e => onChange({ ...data, body: e.target.value })} placeholder="<p>Contenido...</p>" /></FieldRow>
      <FieldRow label="Alineación">
        <SegmentedControl options={[{ value: 'left', label: 'Izquierda' }, { value: 'center', label: 'Centro' }]} value={data.align ?? 'left'} onChange={v => onChange({ ...data, align: v as 'left' | 'center' })} />
      </FieldRow>
    </div>
  );
}

function FeatureGridContent({ data, onChange }: { data: FeatureGridData; onChange: (d: FeatureGridData) => void }) {
  const addItem = () => onChange({ ...data, items: [...data.items, { icon: '⭐', title: 'Nueva característica', description: 'Descripción.' }] });
  const rmItem = (i: number) => onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) });
  const upItem = (i: number, k: string, v: string) => onChange({ ...data, items: data.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) });

  return (
    <div className="space-y-4">
      <FieldRow label="Título"><input className={inputCls} value={data.title ?? ''} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Subtítulo"><textarea className={textareaCls} rows={2} value={data.subtitle ?? ''} onChange={e => onChange({ ...data, subtitle: e.target.value })} /></FieldRow>
      <FieldRow label="Columnas">
        <SegmentedControl options={[{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }]} value={String(data.columns ?? 3)} onChange={v => onChange({ ...data, columns: Number(v) as 2 | 3 | 4 })} />
      </FieldRow>
      <FieldRow label="Fondo">
        <SegmentedControl options={[{ value: 'white', label: 'Blanco' }, { value: 'gray', label: 'Gris' }]} value={data.background ?? 'white'} onChange={v => onChange({ ...data, background: v as 'white' | 'gray' })} />
      </FieldRow>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Items ({data.items.length})</label>
          <button type="button" onClick={addItem} className="text-xs text-orange-600 font-medium flex items-center gap-1 hover:text-orange-700"><Plus className="w-3 h-3" />Agregar</button>
        </div>
        <div className="space-y-2">
          {data.items.map((item, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2">
              <div className="flex gap-2 items-center">
                <input className={`${inputCls} w-10 text-center !px-1`} value={item.icon ?? ''} onChange={e => upItem(i, 'icon', e.target.value)} />
                <input className={`${inputCls} flex-1`} value={item.title} onChange={e => upItem(i, 'title', e.target.value)} placeholder="Título" />
                <button type="button" onClick={() => rmItem(i)} className="text-gray-400 hover:text-red-500 flex-shrink-0"><X className="w-3.5 h-3.5" /></button>
              </div>
              <textarea className={`${textareaCls} text-xs`} rows={2} value={item.description} onChange={e => upItem(i, 'description', e.target.value)} placeholder="Descripción..." />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CTAContent({ data, onChange }: { data: CTAData; onChange: (d: CTAData) => void }) {
  return (
    <div className="space-y-4">
      <FieldRow label="Título *"><textarea className={textareaCls} rows={2} value={data.title} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Subtítulo"><textarea className={textareaCls} rows={2} value={data.subtitle ?? ''} onChange={e => onChange({ ...data, subtitle: e.target.value })} /></FieldRow>
      <FieldRow label="Fondo">
        <SegmentedControl options={[{ value: 'brand', label: 'Marca' }, { value: 'dark', label: 'Oscuro' }, { value: 'light', label: 'Claro' }]} value={data.background ?? 'brand'} onChange={v => onChange({ ...data, background: v as 'brand' | 'dark' | 'light' })} />
      </FieldRow>
      <FieldRow label="Botón principal">
        <input className={inputCls} value={data.primaryButtonText} onChange={e => onChange({ ...data, primaryButtonText: e.target.value })} placeholder="Texto" />
        <input className={`${inputCls} mt-1.5`} value={data.primaryButtonUrl} onChange={e => onChange({ ...data, primaryButtonUrl: e.target.value })} placeholder="URL" />
      </FieldRow>
      <FieldRow label="Botón secundario">
        <input className={inputCls} value={data.secondaryButtonText ?? ''} onChange={e => onChange({ ...data, secondaryButtonText: e.target.value })} placeholder="Texto" />
        <input className={`${inputCls} mt-1.5`} value={data.secondaryButtonUrl ?? ''} onChange={e => onChange({ ...data, secondaryButtonUrl: e.target.value })} placeholder="URL" />
      </FieldRow>
    </div>
  );
}

function FAQContent({ data, onChange }: { data: FAQData; onChange: (d: FAQData) => void }) {
  const addItem = () => onChange({ ...data, items: [...data.items, { question: 'Nueva pregunta', answer: 'Respuesta.' }] });
  const rmItem = (i: number) => onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) });
  const upItem = (i: number, k: 'question' | 'answer', v: string) => onChange({ ...data, items: data.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) });

  return (
    <div className="space-y-4">
      <FieldRow label="Eyebrow"><input className={inputCls} value={data.eyebrow ?? ''} onChange={e => onChange({ ...data, eyebrow: e.target.value })} /></FieldRow>
      <FieldRow label="Título"><input className={inputCls} value={data.title ?? ''} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Preguntas ({data.items.length})</label>
          <button type="button" onClick={addItem} className="text-xs text-orange-600 font-medium flex items-center gap-1"><Plus className="w-3 h-3" />Agregar</button>
        </div>
        <div className="space-y-2">
          {data.items.map((item, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2">
              <div className="flex gap-2">
                <input className={`${inputCls} flex-1`} value={item.question} onChange={e => upItem(i, 'question', e.target.value)} placeholder="Pregunta" />
                <button type="button" onClick={() => rmItem(i)} className="text-gray-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
              </div>
              <textarea className={`${textareaCls} text-xs`} rows={2} value={item.answer} onChange={e => upItem(i, 'answer', e.target.value)} placeholder="Respuesta..." />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TestimonialsContent({ data, onChange }: { data: TestimonialsData; onChange: (d: TestimonialsData) => void }) {
  const addItem = () => onChange({ ...data, items: [...data.items, { quote: 'Excelente servicio.', author: 'Cliente', role: 'Empresa' }] });
  const rmItem = (i: number) => onChange({ ...data, items: data.items.filter((_, idx) => idx !== i) });
  const upItem = (i: number, k: string, v: string) => onChange({ ...data, items: data.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) });

  return (
    <div className="space-y-4">
      <FieldRow label="Eyebrow"><input className={inputCls} value={data.eyebrow ?? ''} onChange={e => onChange({ ...data, eyebrow: e.target.value })} /></FieldRow>
      <FieldRow label="Título"><input className={inputCls} value={data.title ?? ''} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Fondo">
        <SegmentedControl options={[{ value: 'white', label: 'Blanco' }, { value: 'gray', label: 'Gris' }]} value={data.background ?? 'gray'} onChange={v => onChange({ ...data, background: v as 'white' | 'gray' })} />
      </FieldRow>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Testimonios</label>
          <button type="button" onClick={addItem} className="text-xs text-orange-600 font-medium flex items-center gap-1"><Plus className="w-3 h-3" />Agregar</button>
        </div>
        {data.items.map((item, i) => (
          <div key={i} className="border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2 mb-2">
            <div className="flex justify-between items-center"><span className="text-xs text-gray-500 font-medium">#{i + 1}</span><button type="button" onClick={() => rmItem(i)} className="text-gray-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button></div>
            <textarea className={`${textareaCls} text-xs`} rows={3} value={item.quote} onChange={e => upItem(i, 'quote', e.target.value)} placeholder="Cita..." />
            <input className={`${inputCls} text-xs`} value={item.author} onChange={e => upItem(i, 'author', e.target.value)} placeholder="Nombre" />
            <input className={`${inputCls} text-xs`} value={item.role ?? ''} onChange={e => upItem(i, 'role', e.target.value)} placeholder="Cargo / Empresa" />
            <input className={`${inputCls} text-xs`} value={item.avatarUrl ?? ''} onChange={e => upItem(i, 'avatarUrl', e.target.value)} placeholder="URL del avatar" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ImageTextContent({ data, onChange }: { data: ImageTextData; onChange: (d: ImageTextData) => void }) {
  return (
    <div className="space-y-4">
      <FieldRow label="Imagen URL *">
        <input className={inputCls} value={data.imageUrl} onChange={e => onChange({ ...data, imageUrl: e.target.value })} placeholder="https://..." />
        {data.imageUrl && <img src={data.imageUrl} alt="" className="w-full h-20 object-cover rounded-lg mt-2 border border-gray-200" />}
      </FieldRow>
      <FieldRow label="Alt"><input className={inputCls} value={data.imageAlt ?? ''} onChange={e => onChange({ ...data, imageAlt: e.target.value })} /></FieldRow>
      <FieldRow label="Posición imagen">
        <SegmentedControl options={[{ value: 'left', label: 'Izquierda' }, { value: 'right', label: 'Derecha' }]} value={data.imagePosition ?? 'right'} onChange={v => onChange({ ...data, imagePosition: v as 'left' | 'right' })} />
      </FieldRow>
      <FieldRow label="Eyebrow"><input className={inputCls} value={data.eyebrow ?? ''} onChange={e => onChange({ ...data, eyebrow: e.target.value })} /></FieldRow>
      <FieldRow label="Título *"><input className={inputCls} value={data.title} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Cuerpo"><textarea className={textareaCls} rows={5} value={data.body} onChange={e => onChange({ ...data, body: e.target.value })} placeholder="<p>...</p>" /></FieldRow>
      <FieldRow label="Botón">
        <input className={inputCls} value={data.buttonText ?? ''} onChange={e => onChange({ ...data, buttonText: e.target.value })} placeholder="Texto del botón" />
        <input className={`${inputCls} mt-1.5`} value={data.buttonUrl ?? ''} onChange={e => onChange({ ...data, buttonUrl: e.target.value })} placeholder="URL" />
      </FieldRow>
    </div>
  );
}

function ContactFormContent({ data, onChange }: { data: ContactFormData; onChange: (d: ContactFormData) => void }) {
  return (
    <div className="space-y-4">
      <FieldRow label="Título"><input className={inputCls} value={data.title ?? ''} onChange={e => onChange({ ...data, title: e.target.value })} /></FieldRow>
      <FieldRow label="Subtítulo"><textarea className={textareaCls} rows={2} value={data.subtitle ?? ''} onChange={e => onChange({ ...data, subtitle: e.target.value })} /></FieldRow>
      <FieldRow label="Botón enviar"><input className={inputCls} value={data.submitLabel ?? 'Enviar'} onChange={e => onChange({ ...data, submitLabel: e.target.value })} /></FieldRow>
      <FieldRow label="Mensaje éxito"><input className={inputCls} value={data.successMessage ?? ''} onChange={e => onChange({ ...data, successMessage: e.target.value })} /></FieldRow>
      <FieldRow label="WhatsApp"><input className={inputCls} value={data.whatsapp ?? ''} onChange={e => onChange({ ...data, whatsapp: e.target.value })} placeholder="+52 55 1234 5678" /></FieldRow>
      <FieldRow label="Email"><input className={inputCls} value={data.email ?? ''} onChange={e => onChange({ ...data, email: e.target.value })} /></FieldRow>
      <FieldRow label="Teléfono"><input className={inputCls} value={data.phone ?? ''} onChange={e => onChange({ ...data, phone: e.target.value })} /></FieldRow>
      <FieldRow label="Horario"><textarea className={textareaCls} rows={2} value={data.hours ?? ''} onChange={e => onChange({ ...data, hours: e.target.value })} /></FieldRow>
    </div>
  );
}

// ── Design Tab ───────────────────────────────────────────────────────────────

function DesignTab({ block, onUpdate }: { block: Block; onUpdate: (data: Block['data']) => void }) {
  const data = block.data as unknown as Record<string, unknown>;

  const upData = (patch: Record<string, unknown>) => onUpdate({ ...data, ...patch } as unknown as Block['data']);

  const ColorField = ({ label, field, value }: { label: string; field: string; value?: string }) => (
    <FieldRow label={label}>
      <div className="flex gap-2 items-center">
        <input type="color" value={value || '#000000'} onChange={e => upData({ [field]: e.target.value })} className="w-10 h-9 rounded-lg border border-gray-200 cursor-pointer p-1 bg-white" />
        <input className={`${inputCls} flex-1`} value={value || ''} onChange={e => upData({ [field]: e.target.value })} placeholder="#000000" />
      </div>
    </FieldRow>
  );

  return (
    <div className="space-y-4">
      {block.type === 'hero' && (
        <>
          <ColorField label="Color de fondo override" field="bgColorOverride" value={(data.bgColorOverride as string) ?? ''} />
          <FieldRow label="Imagen de fondo">
            <input className={inputCls} value={(data.backgroundImage as string) ?? ''} onChange={e => upData({ backgroundImage: e.target.value })} placeholder="https://..." />
          </FieldRow>
        </>
      )}
      {block.type === 'feature_grid' && (
        <FieldRow label="Fondo de sección">
          <SegmentedControl options={[{ value: 'white', label: 'Blanco' }, { value: 'gray', label: 'Gris' }]} value={(data.background as string) ?? 'white'} onChange={v => upData({ background: v })} />
        </FieldRow>
      )}
      {block.type === 'testimonials' && (
        <FieldRow label="Fondo de sección">
          <SegmentedControl options={[{ value: 'white', label: 'Blanco' }, { value: 'gray', label: 'Gris' }]} value={(data.background as string) ?? 'gray'} onChange={v => upData({ background: v })} />
        </FieldRow>
      )}
      {block.type === 'cta' && (
        <FieldRow label="Estilo del bloque">
          <SegmentedControl options={[{ value: 'brand', label: 'Marca' }, { value: 'dark', label: 'Oscuro' }, { value: 'light', label: 'Claro' }]} value={(data.background as string) ?? 'brand'} onChange={v => upData({ background: v })} />
        </FieldRow>
      )}
      <div className="pt-2 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">Opciones de diseño avanzado disponibles en próxima actualización</p>
      </div>
    </div>
  );
}

// ── SEO Tab ──────────────────────────────────────────────────────────────────

function SeoTab({
  seo, geo, onUpdate, onUpdateGeo, pageTitle, blocksSummary,
}: {
  seo: PageSeoData;
  geo: PageGeoData;
  onUpdate: (s: Partial<PageSeoData>) => void;
  onUpdateGeo: (g: Partial<PageGeoData>) => void;
  pageTitle: string;
  blocksSummary: string;
}) {
  const [aiLoading, setAiLoading] = useState(false);

  const handleGenerateWithAI = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/generate-seo-geo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            pageTitle,
            pageContent: blocksSummary,
            siteContext: { name: pageTitle, description: blocksSummary, industry: '' },
          },
        }),
      });
      const data = await res.json() as { result?: { seo: PageSeoData; geo: PageGeoData & { answer_snippets?: string[]; faq_suggestions?: unknown[]; llm_friendly_summary?: string } }; error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? 'Error');
      onUpdate(data.result!.seo);
      onUpdateGeo({
        semantic_keywords: data.result!.geo.semantic_keywords,
        topical_entities: data.result!.geo.topical_entities,
        ai_summary: data.result!.geo.ai_summary,
        ai_context: data.result!.geo.ai_context,
        content_topics: data.result!.geo.content_topics,
      });
      toast.success('SEO y GEO generados con IA');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al generar SEO/GEO');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={handleGenerateWithAI}
        disabled={aiLoading}
        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-60 transition-all"
        style={{ background: 'linear-gradient(135deg, #F97316 0%, #ea580c 100%)' }}
      >
        {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
        {aiLoading ? 'Generando...' : 'Generar SEO y GEO con IA'}
      </button>
      <div className="flex items-center gap-2 p-3 rounded-xl text-xs text-blue-700 bg-blue-50 border border-blue-100">
        <Search className="w-3.5 h-3.5 flex-shrink-0" />
        Configura cómo aparece esta página en buscadores como Google.
      </div>
      <FieldRow label="Meta Título" hint="Ideal: 50–60 caracteres">
        <input className={inputCls} value={seo.meta_title} onChange={e => onUpdate({ meta_title: e.target.value })} placeholder="Título para buscadores" maxLength={70} />
        <p className="text-xs text-gray-400 mt-1">{seo.meta_title.length}/60 caracteres</p>
      </FieldRow>
      <FieldRow label="Meta Descripción" hint="Ideal: 140–160 caracteres">
        <textarea className={textareaCls} rows={3} value={seo.meta_description} onChange={e => onUpdate({ meta_description: e.target.value })} placeholder="Descripción para resultados de búsqueda..." maxLength={180} />
        <p className="text-xs text-gray-400 mt-1">{seo.meta_description.length}/160 caracteres</p>
      </FieldRow>
      <div className="pt-2 border-t border-gray-100">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Open Graph (Redes Sociales)</p>
        <div className="space-y-3">
          <FieldRow label="OG Título"><input className={inputCls} value={seo.og_title} onChange={e => onUpdate({ og_title: e.target.value })} placeholder="Título para compartir" /></FieldRow>
          <FieldRow label="OG Descripción"><textarea className={textareaCls} rows={2} value={seo.og_description} onChange={e => onUpdate({ og_description: e.target.value })} placeholder="Descripción al compartir" /></FieldRow>
          <FieldRow label="OG Imagen URL"><input className={inputCls} value={seo.og_image_url} onChange={e => onUpdate({ og_image_url: e.target.value })} placeholder="https://...imagen.png" /></FieldRow>
          {seo.og_image_url && <img src={seo.og_image_url} alt="" className="w-full h-24 object-cover rounded-lg border border-gray-200" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
        </div>
      </div>
      <FieldRow label="URL Canónica" hint="Solo si difiere de la URL real">
        <input className={inputCls} value={seo.canonical_url} onChange={e => onUpdate({ canonical_url: e.target.value })} placeholder="https://tudominio.com/pagina" />
      </FieldRow>
    </div>
  );
}

// ── GEO Tab ──────────────────────────────────────────────────────────────────

function TagInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [input, setInput] = useState('');
  const add = (raw: string) => {
    const tags = raw.split(',').map(t => t.trim()).filter(Boolean);
    onChange(Array.from(new Set([...values, ...tags])));
    setInput('');
  };
  return (
    <div className="min-h-[40px] w-full border border-gray-200 rounded-lg bg-white px-2 py-1.5 flex flex-wrap gap-1.5 focus-within:ring-2 focus-within:ring-orange-400">
      {values.map((tag, i) => (
        <span key={i} className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 text-xs font-medium px-2 py-0.5 rounded-full">
          {tag}
          <button type="button" onClick={() => onChange(values.filter((_, j) => j !== i))} className="hover:text-orange-900">×</button>
        </span>
      ))}
      <input type="text" value={input} onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(input); } }}
        onBlur={() => input.trim() && add(input)}
        placeholder={values.length ? '' : placeholder}
        className="flex-1 min-w-[100px] text-sm text-gray-700 focus:outline-none bg-transparent" />
    </div>
  );
}

function GeoTab({ geo, onUpdate }: { geo: PageGeoData; onUpdate: (g: Partial<PageGeoData>) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 p-3 rounded-xl text-xs text-emerald-700 bg-emerald-50 border border-emerald-100">
        <Globe className="w-3.5 h-3.5 flex-shrink-0" />
        Optimiza la visibilidad en ChatGPT, Gemini, Perplexity y Google AI.
      </div>
      <FieldRow label="Keywords Semánticas" hint="Separa con coma o Enter">
        <TagInput values={geo.semantic_keywords} onChange={v => onUpdate({ semantic_keywords: v })} placeholder="seguro de auto, asesoría..." />
      </FieldRow>
      <FieldRow label="Entidades Tópicas" hint="Entidades y temas clave">
        <TagInput values={geo.topical_entities} onChange={v => onUpdate({ topical_entities: v })} placeholder="seguros México, CNBV..." />
      </FieldRow>
      <FieldRow label="Temas de Contenido">
        <TagInput values={geo.content_topics} onChange={v => onUpdate({ content_topics: v })} placeholder="seguros de vida, protección..." />
      </FieldRow>
      <FieldRow label="Resumen IA" hint="Máx. 300 caracteres — para AI Overviews">
        <textarea className={textareaCls} rows={3} value={geo.ai_summary} onChange={e => onUpdate({ ai_summary: e.target.value })} placeholder="Resumen de qué trata esta página..." maxLength={300} />
        <p className="text-xs text-gray-400 mt-1">{geo.ai_summary.length}/300</p>
      </FieldRow>
      <FieldRow label="Contexto adicional IA">
        <textarea className={textareaCls} rows={3} value={geo.ai_context} onChange={e => onUpdate({ ai_context: e.target.value })} placeholder="Esta página está dirigida a..." />
      </FieldRow>
    </div>
  );
}

// ── Advanced Tab ─────────────────────────────────────────────────────────────

function AdvancedTab({ block, onUpdate }: { block: Block; onUpdate: (data: Block['data']) => void }) {
  const [showJson, setShowJson] = useState(false);
  const [jsonVal, setJsonVal] = useState(() => JSON.stringify(block.data, null, 2));
  const [jsonErr, setJsonErr] = useState('');

  const handleJsonChange = (v: string) => {
    setJsonVal(v);
    try {
      onUpdate(JSON.parse(v));
      setJsonErr('');
    } catch {
      setJsonErr('JSON inválido');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 p-3 rounded-xl text-xs text-gray-600 bg-gray-50 border border-gray-200">
        <Code2 className="w-3.5 h-3.5 flex-shrink-0" />
        Modo desarrollador — edita el JSON del bloque directamente.
      </div>
      <button type="button" onClick={() => setShowJson(v => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
        <span>Ver JSON del bloque</span>
        <Code2 className="w-4 h-4 text-gray-400" />
      </button>
      <AnimatePresence>
        {showJson && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            {jsonErr && <p className="text-xs text-red-500 mb-1">{jsonErr}</p>}
            <textarea
              value={jsonVal}
              onChange={e => handleJsonChange(e.target.value)}
              rows={14}
              spellCheck={false}
              className={`w-full px-3 py-3 border rounded-lg text-xs font-mono leading-relaxed focus:outline-none focus:ring-2 resize-y ${jsonErr ? 'border-red-300 focus:ring-red-400 bg-red-50' : 'border-gray-200 focus:ring-orange-400 bg-gray-50'}`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Panel ───────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'content', label: 'Contenido', icon: Type },
  { id: 'design', label: 'Diseño', icon: Palette },
  { id: 'seo', label: 'SEO', icon: Search },
  { id: 'geo', label: 'GEO', icon: Globe },
  { id: 'advanced', label: 'Dev', icon: Code2 },
];

export function PropertiesPanel({ block, index, total, seo, geo, site, onUpdate, onUpdateSeo, onUpdateGeo, onDelete, onDuplicate, onMove, onClose }: PropertiesPanelProps) {
  const [tab, setTab] = useState<Tab>('content');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMenuOpen, setAiMenuOpen] = useState(false);

  const AI_ACTIONS: { action: AIImproveAction; label: string }[] = [
    { action: 'improve_copy', label: 'Mejorar copy' },
    { action: 'more_persuasive', label: 'Más persuasivo' },
    { action: 'more_premium', label: 'Más premium' },
    { action: 'shorter', label: 'Más corto' },
    { action: 'clearer', label: 'Más claro' },
    { action: 'optimize_seo', label: 'Optimizar SEO' },
    { action: 'optimize_geo', label: 'Optimizar GEO' },
    { action: 'generate_variation', label: 'Generar variación' },
    { action: 'stronger_cta', label: 'CTA más fuerte' },
  ];

  const applyAI = async (action: AIImproveAction) => {
    setAiMenuOpen(false);
    setAiLoading(true);
    try {
      const brand = site?.brand_assets as BrandAssets | null | undefined;
      const aiMetadata = site?.ai_metadata as { industry?: string; tone?: string } | null | undefined;
      const res = await fetch('/api/ai/improve-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            blockType: block.type,
            blockData: block.data,
            action,
            siteContext: site ? {
              name: site.name,
              industry: aiMetadata?.industry ?? '',
              tone: aiMetadata?.tone ?? '',
              tagline: brand?.brand_voice?.tagline,
              adjectives: brand?.brand_voice?.adjectives,
              visualStyle: brand?.visual_style,
            } : undefined,
          },
        }),
      });
      const data = await res.json() as { improvedData?: Block['data']; error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? 'Error desconocido');
      onUpdate(data.improvedData!);
      toast.success('Bloque mejorado con IA');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al mejorar con IA');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Settings2 className="w-4 h-4 text-orange-500 flex-shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm leading-tight truncate">{BLOCK_TYPE_LABELS[block.type]}</p>
            <p className="text-xs text-gray-400">Bloque {index + 1} de {total}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0">
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Block actions */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-100 bg-gray-50/80 flex-shrink-0">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-white hover:shadow-sm disabled:opacity-30 transition-all border border-transparent hover:border-gray-200">
          <ChevronUp className="w-3.5 h-3.5" /> Subir
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-white hover:shadow-sm disabled:opacity-30 transition-all border border-transparent hover:border-gray-200">
          <ChevronDown className="w-3.5 h-3.5" /> Bajar
        </button>
        <button type="button" onClick={onDuplicate} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-white hover:shadow-sm transition-all border border-transparent hover:border-gray-200">
          <Copy className="w-3.5 h-3.5" /> Copiar
        </button>
        <button type="button" onClick={onDelete} className="flex items-center justify-center p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-all border border-transparent hover:border-red-200">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* AI Improve */}
      {block.type !== 'visual_clone_section' && (
        <div className="px-3 py-2 border-b border-gray-100 flex-shrink-0 relative">
          <div className="flex gap-1.5">
            <motion.button
              type="button"
              onClick={() => applyAI('improve_copy')}
              disabled={aiLoading}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #F97316 0%, #ea580c 100%)' }}
              whileHover={{ scale: aiLoading ? 1 : 1.01 }}
              whileTap={{ scale: aiLoading ? 1 : 0.98 }}
              transition={{ duration: 0.15 }}
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {aiLoading ? 'Mejorando...' : 'Mejorar con IA'}
            </motion.button>
            <button
              type="button"
              onClick={() => setAiMenuOpen(v => !v)}
              disabled={aiLoading}
              className="px-2 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-60 transition-all"
              style={{ background: 'linear-gradient(135deg, #F97316 0%, #ea580c 100%)' }}
            >
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${aiMenuOpen ? 'rotate-90' : ''}`} />
            </button>
          </div>
          <AnimatePresence>
            {aiMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute left-3 right-3 top-full mt-1 bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden z-10"
              >
                {AI_ACTIONS.map(({ action, label }) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => applyAI(action)}
                    className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition-colors font-medium"
                  >
                    {label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-100 flex-shrink-0 overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`flex items-center gap-1 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all ${tab === t.id ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <Icon className="w-3 h-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {tab === 'content' && (
              <>
                {block.type === 'hero' && <HeroContent data={block.data as HeroData} onChange={onUpdate} />}
                {block.type === 'text_section' && <TextSectionContent data={block.data as TextSectionData} onChange={onUpdate} />}
                {block.type === 'feature_grid' && <FeatureGridContent data={block.data as FeatureGridData} onChange={onUpdate} />}
                {block.type === 'cta' && <CTAContent data={block.data as CTAData} onChange={onUpdate} />}
                {block.type === 'faq' && <FAQContent data={block.data as FAQData} onChange={onUpdate} />}
                {block.type === 'testimonials' && <TestimonialsContent data={block.data as TestimonialsData} onChange={onUpdate} />}
                {block.type === 'image_text' && <ImageTextContent data={block.data as ImageTextData} onChange={onUpdate} />}
                {block.type === 'contact_form' && <ContactFormContent data={block.data as ContactFormData} onChange={onUpdate} />}
                {block.type === 'visual_clone_section' && (
                  <div className="text-center py-8">
                    <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                      <Code2 className="w-5 h-5 text-gray-400" />
                    </div>
                    <p className="text-sm text-gray-600 font-medium">Bloque importado</p>
                    <p className="text-xs text-gray-400 mt-1">Usa la pestaña Dev para editar el HTML/CSS.</p>
                  </div>
                )}
              </>
            )}
            {tab === 'design' && <DesignTab block={block} onUpdate={onUpdate} />}
            {tab === 'seo' && <SeoTab seo={seo} geo={geo} onUpdate={onUpdateSeo} onUpdateGeo={onUpdateGeo} pageTitle={seo.meta_title || 'Página'} blocksSummary={JSON.stringify(block.data).substring(0, 500)} />}
            {tab === 'geo' && <GeoTab geo={geo} onUpdate={onUpdateGeo} />}
            {tab === 'advanced' && <AdvancedTab block={block} onUpdate={onUpdate} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
