'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import type { Page, PageInsert, PageUpdate } from '@/lib/supabase/types';
import type { Block } from '@/lib/blocks/types';
import { normalizeBlocks } from '@/lib/blocks/types';
import { BlockEditor } from './BlockEditor';

function toSlug(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

interface PageEditorProps {
  siteId: string;
  siteSlug: string;
  page?: Page;
  onSave: (data: Omit<PageInsert, 'site_id'> | PageUpdate) => Promise<Page>;
  backHref: string;
}

export function PageEditor({ siteId, siteSlug, page, onSave, backHref }: PageEditorProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [showSeo, setShowSeo] = useState(false);
  const [showGeo, setShowGeo] = useState(false);
  const [blocks, setBlocks] = useState<Block[]>(() => {
    const raw = page?.blocks;
    if (Array.isArray(raw) && raw.length > 0) return normalizeBlocks(raw);
    return [];
  });
  const [form, setForm] = useState({
    title: page?.title ?? '',
    slug: page?.slug ?? '',
    content: page?.content ?? '',
    meta_title: page?.meta_title ?? '',
    meta_description: page?.meta_description ?? '',
    og_title: page?.og_title ?? '',
    og_description: page?.og_description ?? '',
    og_image_url: page?.og_image_url ?? '',
    canonical_url: page?.canonical_url ?? '',
    status: page?.status ?? 'published' as 'draft' | 'published',
    sort_order: page?.sort_order ?? 0,
    semantic_keywords: page?.semantic_keywords ?? [] as string[],
    topical_entities: page?.topical_entities ?? [] as string[],
    ai_summary: page?.ai_summary ?? '',
    ai_context: page?.ai_context ?? '',
    content_topics: page?.content_topics ?? [] as string[],
  });

  const handleTitleChange = (title: string) => {
    setForm(prev => ({
      ...prev,
      title,
      slug: prev.slug || toSlug(title),
      meta_title: prev.meta_title || title,
      og_title: prev.og_title || title,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const saved = await onSave({ ...form, blocks: blocks as any } as any);
      toast.success('Página guardada');
      if (!page) {
        router.replace(`/dashboard/sites/${siteId}/pages/${saved.id}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar';
      toast.error(msg.includes('unique') ? 'Este slug ya está en uso en este sitio' : msg);
    }
    setSaving(false);
  };

  // For an existing saved page, use the secure dashboard preview route
  // For unsaved new pages, fall back to the public URL (may be draft/not-found)
  const previewUrl = page
    ? `/dashboard/sites/${siteId}/pages/${page.id}/preview`
    : form.slug === 'home'
    ? `/site/${siteSlug}`
    : `/site/${siteSlug}/${form.slug}`;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-50">
      {/* Top bar */}
      <div className="h-14 bg-white border-b border-gray-200 flex items-center gap-4 px-6 flex-shrink-0">
        <Link href={backHref} className="text-gray-400 hover:text-gray-600 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-gray-900 text-sm truncate">
            {page ? `Editando: ${page.title}` : 'Nueva página'}
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            href={previewUrl}
            target="_blank"
            className="flex items-center gap-1.5 text-sm text-gray-600 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Eye className="w-4 h-4" />
            {page ? 'Vista previa' : 'Vista previa (guarda primero)'}
          </Link>
          <select
            value={form.status}
            onChange={e => setForm(prev => ({ ...prev, status: e.target.value as 'draft' | 'published' }))}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
          </select>
          <button
            form="page-form"
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <form id="page-form" onSubmit={handleSave} className="max-w-3xl mx-auto px-6 py-8 space-y-6">
          {/* Title */}
          <div>
            <input
              type="text"
              value={form.title}
              onChange={e => handleTitleChange(e.target.value)}
              required
              placeholder="Título de la página"
              className="w-full text-3xl font-bold text-gray-900 placeholder-gray-300 border-none outline-none bg-transparent"
            />
          </div>

          {/* Slug row */}
          <div className="flex items-center gap-3 pb-4 border-b border-gray-200">
            <span className="text-sm text-gray-400">URL:</span>
            <div className="flex items-center gap-0 border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 text-sm">
              <span className="px-2 py-1.5 bg-gray-50 text-gray-400 border-r border-gray-200">/</span>
              <input
                type="text"
                value={form.slug}
                onChange={e => setForm(prev => ({ ...prev, slug: toSlug(e.target.value) }))}
                required
                className="px-2 py-1.5 text-gray-700 focus:outline-none w-48"
              />
            </div>
            <span className="text-sm text-gray-400">Orden:</span>
            <input
              type="number"
              value={form.sort_order}
              onChange={e => setForm(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
              min={0}
              className="w-16 text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Blocks */}
          <div className="border border-gray-200 rounded-xl p-5 bg-white">
            <BlockEditor blocks={blocks} onChange={setBlocks} />
          </div>

          {/* Content (legacy HTML fallback) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contenido HTML (legacy)
              </label>
              {blocks.length > 0 && (
                <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                  Ignorado — se usan los bloques
                </span>
              )}
            </div>
            <textarea
              value={form.content}
              onChange={e => setForm(prev => ({ ...prev, content: e.target.value }))}
              placeholder="HTML de respaldo cuando no hay bloques configurados."
              rows={10}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y font-mono leading-relaxed"
            />
            <p className="text-xs text-gray-400 mt-1">
              Usado como fallback si no hay bloques. Los bloques tienen prioridad.
            </p>
          </div>

          {/* SEO section */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSeo(v => !v)}
              className="w-full flex items-center justify-between px-5 py-3.5 bg-white hover:bg-gray-50 transition-colors"
            >
              <span className="font-medium text-gray-700 text-sm">SEO & Open Graph</span>
              {showSeo ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>

            {showSeo && (
              <div className="px-5 py-5 space-y-4 border-t border-gray-100 bg-gray-50">
                <div className="grid grid-cols-1 gap-4">
                  <Field
                    label="Meta título"
                    hint="Aparece en la pestaña del navegador y en los resultados de búsqueda"
                    value={form.meta_title}
                    onChange={v => setForm(prev => ({ ...prev, meta_title: v }))}
                    placeholder="Título de la página para buscadores"
                    maxLength={60}
                  />
                  <Field
                    label="Meta descripción"
                    hint="Fragmento en resultados de búsqueda (máx. 160 caracteres)"
                    value={form.meta_description}
                    onChange={v => setForm(prev => ({ ...prev, meta_description: v }))}
                    placeholder="Descripción breve para buscadores..."
                    maxLength={160}
                    textarea
                  />
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Open Graph</p>
                  <div className="grid grid-cols-1 gap-4">
                    <Field
                      label="OG Título"
                      value={form.og_title}
                      onChange={v => setForm(prev => ({ ...prev, og_title: v }))}
                      placeholder="Título para redes sociales"
                    />
                    <Field
                      label="OG Descripción"
                      value={form.og_description}
                      onChange={v => setForm(prev => ({ ...prev, og_description: v }))}
                      placeholder="Descripción para redes sociales"
                      textarea
                    />
                    <Field
                      label="OG URL de imagen"
                      value={form.og_image_url}
                      onChange={v => setForm(prev => ({ ...prev, og_image_url: v }))}
                      placeholder="https://ejemplo.com/imagen.png"
                    />
                    <Field
                      label="URL canónica"
                      hint="Sobreescribe la URL canónica por defecto"
                      value={form.canonical_url}
                      onChange={v => setForm(prev => ({ ...prev, canonical_url: v }))}
                      placeholder="https://ejemplo.com/pagina"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GEO / AI Optimization section */}
          <div className="border border-blue-100 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGeo(v => !v)}
              className="w-full flex items-center justify-between px-5 py-3.5 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium text-blue-800 text-sm">GEO & Optimización para IA</span>
                <span className="text-xs bg-blue-200 text-blue-700 px-2 py-0.5 rounded-full font-medium">Nuevo</span>
              </div>
              {showGeo ? <ChevronUp className="w-4 h-4 text-blue-400" /> : <ChevronDown className="w-4 h-4 text-blue-400" />}
            </button>

            {showGeo && (
              <div className="px-5 py-5 space-y-5 border-t border-blue-100 bg-blue-50/40">
                <p className="text-xs text-blue-700 bg-blue-100 px-3 py-2 rounded-lg">
                  Estos campos optimizan la visibilidad en motores de IA como ChatGPT, Gemini, Perplexity y Google AI Overviews.
                </p>

                <TagField
                  label="Palabras clave semánticas"
                  hint="Keywords objetivo para SEO semántico. Separa con coma y Enter."
                  values={form.semantic_keywords}
                  onChange={v => setForm(prev => ({ ...prev, semantic_keywords: v }))}
                  placeholder="seguro de auto, agente de seguros..."
                />

                <TagField
                  label="Entidades tópicas"
                  hint="Entidades nombradas y temas para contexto LLM."
                  values={form.topical_entities}
                  onChange={v => setForm(prev => ({ ...prev, topical_entities: v }))}
                  placeholder="protección financiera, seguros en México..."
                />

                <TagField
                  label="Temas de contenido"
                  hint="Clusters temáticos principales de la página."
                  values={form.content_topics}
                  onChange={v => setForm(prev => ({ ...prev, content_topics: v }))}
                  placeholder="seguros de vida, asesoría patrimonial..."
                />

                <Field
                  label="Resumen para IA (AI Summary)"
                  hint="Resumen conciso optimizado para AI Overviews y respuestas generativas (máx. 300 caracteres)"
                  value={form.ai_summary}
                  onChange={v => setForm(prev => ({ ...prev, ai_summary: v }))}
                  placeholder="Resumen claro de qué trata esta página y qué problema resuelve..."
                  maxLength={300}
                  textarea
                />

                <Field
                  label="Contexto adicional para IA"
                  hint="Información extra para que los LLMs entiendan mejor el contenido"
                  value={form.ai_context}
                  onChange={v => setForm(prev => ({ ...prev, ai_context: v }))}
                  placeholder="Esta página está dirigida a... El servicio consiste en..."
                  textarea
                />
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function TagField({
  label, hint, values, onChange, placeholder,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState('');

  const addTag = (raw: string) => {
    const tags = raw.split(',').map(t => t.trim()).filter(Boolean);
    const next = Array.from(new Set([...values, ...tags]));
    onChange(next);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input);
    }
  };

  return (
    <div>
      {hint && <p className="text-xs text-gray-400 mb-1">{hint}</p>}
      <label className="block text-sm font-medium text-gray-600 mb-1.5">{label}</label>
      <div className="min-h-[40px] w-full border border-gray-200 rounded-lg bg-white px-2 py-1.5 flex flex-wrap gap-1.5 focus-within:ring-2 focus-within:ring-blue-500">
        {values.map((tag, i) => (
          <span key={i} className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full">
            {tag}
            <button type="button" onClick={() => onChange(values.filter((_, j) => j !== i))} className="hover:text-blue-900">×</button>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => input.trim() && addTag(input)}
          placeholder={values.length ? '' : placeholder}
          className="flex-1 min-w-[120px] text-sm text-gray-700 focus:outline-none bg-transparent"
        />
      </div>
      <p className="text-xs text-gray-400 mt-1">Presiona Enter o escribe una coma para agregar.</p>
    </div>
  );
}

function Field({
  label, hint, value, onChange, placeholder, maxLength, textarea,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  textarea?: boolean;
}) {
  const inputClass = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white";
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-gray-600">{label}</label>
        {maxLength && (
          <span className={`text-xs ${value.length > maxLength * 0.9 ? 'text-amber-500' : 'text-gray-400'}`}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      {hint && <p className="text-xs text-gray-400 mb-1.5">{hint}</p>}
      {textarea ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          maxLength={maxLength}
          className={`${inputClass} resize-none`}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className={inputClass}
        />
      )}
    </div>
  );
}
