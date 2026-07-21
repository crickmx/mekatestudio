'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Globe, LayoutTemplate, Plus, Search,
  Check, ArrowRight, Sparkles, Building2, Store, Briefcase,
} from 'lucide-react';
import { useSites } from '@/lib/hooks/use-sites';
import { useTemplates } from '@/lib/hooks/use-templates';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { SiteTemplate } from '@/lib/supabase/types';
import type { Block } from '@/lib/blocks/types';

type Step = 'choose' | 'gallery' | 'customize';

function toSlug(str: string) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'servicios-profesionales': <Briefcase className="w-4 h-4" />,
  'negocios-locales': <Store className="w-4 h-4" />,
  'empresas': <Building2 className="w-4 h-4" />,
};

const CATEGORY_LABELS: Record<string, string> = {
  'servicios-profesionales': 'Servicios Profesionales',
  'negocios-locales': 'Negocios Locales',
  'empresas': 'Empresas',
};

interface FormState {
  name: string;
  slug: string;
  description: string;
  primary_color: string;
  secondary_color: string;
}

function TemplateCard({
  template,
  selected,
  onSelect,
  onPreview,
}: {
  template: SiteTemplate;
  selected: boolean;
  onSelect: () => void;
  onPreview: () => void;
}) {
  return (
    <div
      className={`group relative rounded-xl border-2 overflow-hidden cursor-pointer transition-all duration-200 ${
        selected
          ? 'border-blue-500 shadow-lg shadow-blue-100'
          : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
      }`}
      onClick={onSelect}
    >
      {selected && (
        <div className="absolute top-3 right-3 z-10 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
          <Check className="w-3.5 h-3.5 text-white" />
        </div>
      )}

      {/* Template preview image */}
      <div className="aspect-video bg-gray-100 overflow-hidden relative">
        {template.preview_image_url ? (
          <img
            src={template.preview_image_url}
            alt={template.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ backgroundColor: template.primary_color + '20' }}
          >
            <LayoutTemplate className="w-12 h-12" style={{ color: template.primary_color }} />
          </div>
        )}
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-200 flex items-center justify-center">
          <button
            onClick={e => { e.stopPropagation(); onPreview(); }}
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white text-gray-900 text-xs font-medium px-3 py-1.5 rounded-lg shadow-lg hover:bg-gray-50"
          >
            Vista previa
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: template.primary_color }} />
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: template.secondary_color }} />
        </div>
        <h3 className="font-semibold text-gray-900 text-sm">{template.name}</h3>
        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{template.description}</p>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="text-xs text-gray-400">
            {CATEGORY_LABELS[template.category] ?? template.category}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function NewSitePage() {
  const router = useRouter();
  const { createSite } = useSites();
  const { templates, categories, loading: templatesLoading } = useTemplates();
  const supabase = createClient();

  const [step, setStep] = useState<Step>('choose');
  const [selectedTemplate, setSelectedTemplate] = useState<SiteTemplate | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [previewTemplate, setPreviewTemplate] = useState<SiteTemplate | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<FormState>({
    name: '',
    slug: '',
    description: '',
    primary_color: '#2563eb',
    secondary_color: '#64748b',
  });

  const handleNameChange = (name: string) => {
    setForm(prev => ({ ...prev, name, slug: prev.slug || toSlug(name) }));
  };

  const filteredTemplates = templates.filter(t => {
    const matchesCategory = activeCategory === 'all' || t.category === activeCategory;
    const matchesSearch =
      !searchQuery ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSelectTemplate = (template: SiteTemplate) => {
    setSelectedTemplate(template);
    setForm(prev => ({
      ...prev,
      primary_color: template.primary_color,
      secondary_color: template.secondary_color,
    }));
  };

  const handleUseTemplate = () => {
    if (!selectedTemplate) return;
    setForm(prev => ({
      ...prev,
      primary_color: selectedTemplate.primary_color,
      secondary_color: selectedTemplate.secondary_color,
    }));
    setStep('customize');
  };

  const handleCreateFromScratch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.slug.match(/^[a-z0-9-]+$/)) {
      toast.error('El slug solo puede contener letras minúsculas, números y guiones');
      return;
    }
    setSubmitting(true);
    try {
      const site = await createSite({
        name: form.name,
        slug: form.slug,
        description: form.description,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        status: 'published',
      });
      toast.success('¡Sitio creado!');
      router.push(`/dashboard/sites/${site.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear el sitio';
      toast.error(msg.includes('unique') ? 'Este slug ya está en uso, elige otro' : msg);
      setSubmitting(false);
    }
  };

  const handleCreateFromTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;
    if (!form.slug.match(/^[a-z0-9-]+$/)) {
      toast.error('El slug solo puede contener letras minúsculas, números y guiones');
      return;
    }
    setSubmitting(true);
    try {
      const site = await createSite({
        name: form.name,
        slug: form.slug,
        description: form.description,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
        status: 'published',
      });

      // Create pages from template
      const templatePages = (selectedTemplate.default_pages as unknown as Array<{
        title: string;
        slug: string;
        meta_title: string;
        meta_description: string;
        blocks: Block[];
        sort_order: number;
        semantic_keywords?: string[];
        topical_entities?: string[];
        ai_summary?: string;
      }>) ?? [];

      for (const tplPage of templatePages) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error: pageError } = await (supabase as any)
          .from('pages')
          .insert({
            site_id: site.id,
            title: tplPage.title,
            slug: tplPage.slug,
            meta_title: tplPage.meta_title ?? tplPage.title,
            meta_description: tplPage.meta_description ?? '',
            blocks: tplPage.blocks,
            sort_order: tplPage.sort_order ?? 1,
            semantic_keywords: tplPage.semantic_keywords ?? [],
            topical_entities: tplPage.topical_entities ?? [],
            ai_summary: tplPage.ai_summary ?? '',
            status: 'published',
          });
        if (pageError) throw pageError;
      }

      toast.success(`¡Sitio creado desde plantilla "${selectedTemplate.name}"!`);
      router.push(`/dashboard/sites/${site.id}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al crear el sitio';
      toast.error(msg.includes('unique') ? 'Este slug ya está en uso, elige otro' : msg);
      setSubmitting(false);
    }
  };

  // ── Preview modal ─────────────────────────────────────────────────────────────
  if (previewTemplate) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: previewTemplate.primary_color }} />
              <div>
                <h3 className="font-semibold text-gray-900">{previewTemplate.name}</h3>
                <p className="text-xs text-gray-500">{previewTemplate.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  handleSelectTemplate(previewTemplate);
                  setPreviewTemplate(null);
                  setStep('gallery');
                }}
                className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
              >
                Usar plantilla <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="text-sm text-gray-600 hover:text-gray-900 font-medium px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
          <div className="overflow-auto flex-1 p-6">
            {previewTemplate.preview_image_url && (
              <img
                src={previewTemplate.preview_image_url}
                alt={previewTemplate.name}
                className="w-full rounded-xl border border-gray-200"
              />
            )}
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 mb-2">Colores</p>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md border border-gray-200" style={{ backgroundColor: previewTemplate.primary_color }} />
                    <span className="text-xs text-gray-600 font-mono">{previewTemplate.primary_color}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md border border-gray-200" style={{ backgroundColor: previewTemplate.secondary_color }} />
                    <span className="text-xs text-gray-600 font-mono">{previewTemplate.secondary_color}</span>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 mb-2">Páginas incluidas</p>
                <div className="flex flex-wrap gap-1.5">
                  {((previewTemplate.default_pages as unknown as Array<{ title: string }>) ?? []).map((p, i) => (
                    <span key={i} className="text-xs bg-white border border-gray-200 text-gray-700 px-2 py-0.5 rounded-full">
                      {p.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Step: Choose ──────────────────────────────────────────────────────────────
  if (step === 'choose') {
    return (
      <div className="p-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-10">
          <Link href="/dashboard/sites" className="text-gray-400 hover:text-gray-600 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Crear nuevo sitio</h1>
            <p className="text-gray-500 text-sm mt-0.5">¿Cómo quieres empezar?</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* From scratch */}
          <button
            onClick={() => setStep('customize')}
            className="group text-left rounded-2xl border-2 border-gray-200 hover:border-blue-300 p-7 transition-all duration-200 hover:shadow-lg bg-white"
          >
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-5 group-hover:bg-blue-100 transition-colors">
              <Plus className="w-6 h-6 text-blue-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Desde cero</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              Configura tu sitio libremente. Elige nombre, colores y agrega las páginas y bloques que necesites.
            </p>
            <div className="mt-5 flex items-center gap-1.5 text-sm text-blue-600 font-medium">
              Comenzar <ArrowRight className="w-4 h-4" />
            </div>
          </button>

          {/* From template */}
          <button
            onClick={() => setStep('gallery')}
            className="group text-left rounded-2xl border-2 border-gray-200 hover:border-emerald-300 p-7 transition-all duration-200 hover:shadow-lg bg-white relative overflow-hidden"
          >
            <div className="absolute top-3 right-3 bg-emerald-50 text-emerald-600 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Recomendado
            </div>
            <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center mb-5 group-hover:bg-emerald-100 transition-colors">
              <LayoutTemplate className="w-6 h-6 text-emerald-600" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Desde plantilla</h2>
            <p className="text-sm text-gray-500 leading-relaxed">
              Empieza con un diseño profesional y completo. Páginas, bloques y SEO ya listos para personalizar.
            </p>
            <div className="mt-5 flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
              Ver plantillas <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ── Step: Gallery ─────────────────────────────────────────────────────────────
  if (step === 'gallery') {
    return (
      <div className="p-8 max-w-6xl">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => setStep('choose')}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">Elegir plantilla</h1>
            <p className="text-gray-500 text-sm mt-0.5">Selecciona una plantilla como punto de partida</p>
          </div>
          {selectedTemplate && (
            <button
              onClick={handleUseTemplate}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Usar plantilla <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar plantillas..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setActiveCategory('all')}
              className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                activeCategory === 'all'
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Todas
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {CATEGORY_ICONS[cat.slug]}
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {templatesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-xl border border-gray-200 overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-100" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-gray-100 rounded w-2/3" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <LayoutTemplate className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No se encontraron plantillas</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTemplates.map(template => (
              <TemplateCard
                key={template.id}
                template={template}
                selected={selectedTemplate?.id === template.id}
                onSelect={() => handleSelectTemplate(template)}
                onPreview={() => setPreviewTemplate(template)}
              />
            ))}
          </div>
        )}

        {/* Bottom bar when selection made */}
        {selectedTemplate && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-4 z-40">
            <div className="flex items-center gap-2.5">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedTemplate.primary_color }} />
              <span className="text-sm font-medium">{selectedTemplate.name} seleccionada</span>
            </div>
            <button
              onClick={handleUseTemplate}
              className="bg-white text-gray-900 text-sm font-medium px-4 py-1.5 rounded-xl hover:bg-gray-100 transition-colors flex items-center gap-1.5"
            >
              Continuar <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── Step: Customize ───────────────────────────────────────────────────────────
  const isFromTemplate = step === 'customize' && !!selectedTemplate;
  const onSubmit = isFromTemplate ? handleCreateFromTemplate : handleCreateFromScratch;

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => {
            if (isFromTemplate) {
              setStep('gallery');
            } else {
              setStep('choose');
              setForm({ name: '', slug: '', description: '', primary_color: '#2563eb', secondary_color: '#64748b' });
            }
          }}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isFromTemplate ? 'Personalizar plantilla' : 'Crear sitio desde cero'}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {isFromTemplate
              ? `Basado en "${selectedTemplate.name}"`
              : 'Configura los detalles de tu sitio'}
          </p>
        </div>
      </div>

      {isFromTemplate && (
        <div className="mb-5 flex items-center gap-3 p-3.5 bg-blue-50 border border-blue-100 rounded-xl">
          <div
            className="w-8 h-8 rounded-lg flex-shrink-0"
            style={{ backgroundColor: selectedTemplate.primary_color }}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-blue-900">{selectedTemplate.name}</p>
            <p className="text-xs text-blue-600 truncate">{selectedTemplate.description}</p>
          </div>
          <div className="flex gap-1">
            {((selectedTemplate.default_pages as unknown as Array<{ title: string }>) ?? [])
              .slice(0, 4)
              .map((p, i) => (
                <span key={i} className="text-xs bg-white border border-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full hidden sm:inline">
                  {p.title}
                </span>
              ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Nombre del sitio <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={e => handleNameChange(e.target.value)}
              required
              placeholder="Mi sitio increíble"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Slug del sitio <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
              <span className="px-3 py-2.5 bg-gray-50 text-gray-400 text-sm border-r border-gray-200 whitespace-nowrap">
                /site/
              </span>
              <input
                type="text"
                value={form.slug}
                onChange={e => setForm(prev => ({ ...prev, slug: toSlug(e.target.value) }))}
                required
                placeholder="mi-sitio-increible"
                className="flex-1 px-3 py-2.5 text-sm focus:outline-none"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Solo letras minúsculas, números y guiones</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Descripción
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              placeholder="Descripción breve de tu sitio web"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Color principal</label>
              <div className="flex items-center gap-2.5 border border-gray-200 rounded-lg px-3 py-2.5">
                <input
                  type="color"
                  value={form.primary_color}
                  onChange={e => setForm(prev => ({ ...prev, primary_color: e.target.value }))}
                  className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                />
                <span className="text-sm text-gray-600 font-mono">{form.primary_color}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Color secundario</label>
              <div className="flex items-center gap-2.5 border border-gray-200 rounded-lg px-3 py-2.5">
                <input
                  type="color"
                  value={form.secondary_color}
                  onChange={e => setForm(prev => ({ ...prev, secondary_color: e.target.value }))}
                  className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                />
                <span className="text-sm text-gray-600 font-mono">{form.secondary_color}</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <p className="text-xs font-medium text-gray-500 mb-2">Vista previa</p>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md" style={{ backgroundColor: form.primary_color }} />
              <span className="font-medium text-sm text-gray-800">{form.name || 'Nombre del sitio'}</span>
              <span className="text-xs text-gray-400">/site/{form.slug || 'slug'}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(isFromTemplate ? 'gallery' : 'choose')}
              className="text-sm text-gray-600 hover:text-gray-900 font-medium px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Atrás
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              <Globe className="w-4 h-4" />
              {submitting ? 'Creando...' : isFromTemplate ? 'Crear desde plantilla' : 'Crear sitio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
