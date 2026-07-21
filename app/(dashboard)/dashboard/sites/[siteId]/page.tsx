'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Plus, Eye, Trash2, Globe, Settings,
  FileText, ExternalLink, Check, X, BarChart2, Network, ChevronRight, Wand2, Sparkles, Radio,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { usePages } from '@/lib/hooks/use-pages';
import { toast } from 'sonner';
import type { Site, Page } from '@/lib/supabase/types';
import { AiChangesModal } from '@/components/site/AiChangesModal';

export default function SiteManagePage() {
  const { siteId } = useParams<{ siteId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [loadingSite, setLoadingSite] = useState(true);
  const [showAiModal, setShowAiModal] = useState(false);
  const { pages, loading: loadingPages, deletePage, updatePage } = usePages(siteId);

  useEffect(() => {
    const fetchSite = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).from('sites').select('*').eq('id', siteId).maybeSingle();
      if (!data) { router.replace('/dashboard/sites'); return; }
      setSite(data as Site);
      setLoadingSite(false);
    };
    fetchSite();
  }, [siteId, supabase, router]);

  const handleDeletePage = async (page: Page) => {
    if (!confirm(`¿Eliminar la página "${page.title}"?`)) return;
    try {
      await deletePage(page.id);
      toast.success('Página eliminada');
    } catch {
      toast.error('No se pudo eliminar la página');
    }
  };

  const handleTogglePageStatus = async (page: Page) => {
    const newStatus = page.status === 'published' ? 'draft' : 'published';
    try {
      await updatePage(page.id, { status: newStatus });
      toast.success(newStatus === 'published' ? 'Página publicada' : 'Página despublicada');
    } catch {
      toast.error('No se pudo actualizar el estado');
    }
  };

  if (loadingSite) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#F97316', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  if (!site) return null;

  const primaryColor = site.primary_color || '#F97316';
  const secondaryColor = site.secondary_color || '#7E3AF2';

  const quickLinks = [
    { href: `/dashboard/sites/${siteId}/preview`, icon: Eye, label: 'Preview', target: '_blank' },
    { href: `/site/${site.slug}`, icon: ExternalLink, label: 'Ver en vivo', target: '_blank', show: site.status === 'published' },
    { href: `/dashboard/sites/${siteId}/domains`, icon: Network, label: 'Dominios' },
    { href: `/dashboard/sites/${siteId}/publish`, icon: BarChart2, label: 'Publicación' },
    { href: `/dashboard/sites/${siteId}/settings`, icon: Settings, label: 'Configuración' },
  ].filter(l => l.show !== false);

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/sites" className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold"
              style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
            >
              {site.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900 truncate">{site.name}</h1>
                <span className={site.status === 'published' ? 'badge-published' : 'badge-draft'}>
                  <span className={`w-1.5 h-1.5 rounded-full ${site.status === 'published' ? 'bg-green-500' : 'bg-orange-500'}`} />
                  {site.status === 'published' ? 'Publicado' : 'Borrador'}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono">/site/{site.slug}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white transition-all hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 2px 8px rgba(16,185,129,0.3)' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Cambios IA
            </button>
            {quickLinks.map(({ href, icon: Icon, label, target }) => (
              <Link
                key={href}
                href={href}
                target={target as '_blank' | undefined}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 border border-gray-200 hover:border-gray-300 bg-white hover:text-gray-900 transition-all"
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="px-8 py-6">
        {/* Pages section */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'rgba(249,115,22,0.1)' }}>
                <FileText className="w-4 h-4 text-orange-400" />
              </div>
              <div>
                <h2 className="font-bold text-gray-900 text-sm">Páginas</h2>
                <p className="text-xs text-gray-400">{pages.length} página{pages.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/dashboard/sites/${siteId}/pages/new`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 border border-gray-200 hover:border-gray-300 bg-white hover:text-gray-900 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Nueva página
              </Link>
              <Link
                href={`/dashboard/sites/${siteId}/pages/new?ai=1`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white transition-all hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                IA
              </Link>
            </div>
          </div>

          {loadingPages ? (
            <div className="p-8 space-y-3">
              {[1,2,3].map(i => <div key={i} className="h-12 bg-gray-50 rounded-xl animate-pulse" />)}
            </div>
          ) : pages.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(249,115,22,0.08)' }}>
                <FileText className="w-5 h-5 text-orange-400" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">Aún no hay páginas</h3>
              <p className="text-sm text-gray-400 mb-5">Agrega una página de inicio para empezar.</p>
              <Link href={`/dashboard/sites/${siteId}/pages/new`} className="btn-primary text-sm">
                <Plus className="w-4 h-4" />
                Crear primera página
              </Link>
            </div>
          ) : (
            <div>
              {/* Table header */}
              <div className="grid grid-cols-[2.5rem_1fr_auto_auto_auto] gap-4 px-6 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider bg-gray-50 border-b border-gray-50">
                <span className="text-center">#</span>
                <span>Página</span>
                <span>Slug</span>
                <span>Estado</span>
                <span>Acciones</span>
              </div>
              <div className="divide-y divide-gray-50/80">
                {pages.map(page => (
                  <div key={page.id} className="grid grid-cols-[2.5rem_1fr_auto_auto_auto] gap-4 items-center px-6 py-4 hover:bg-gray-50/50 transition-colors">
                    <span className="text-xs text-gray-400 text-center font-mono">{page.sort_order}</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 text-sm truncate">{page.title}</p>
                      {page.meta_description && (
                        <p className="text-xs text-gray-400 truncate mt-0.5 max-w-xs">{page.meta_description}</p>
                      )}
                    </div>
                    <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100">
                      /{page.slug}
                    </span>
                    <span className={page.status === 'published' ? 'badge-published' : 'badge-draft'}>
                      <span className={`w-1.5 h-1.5 rounded-full ${page.status === 'published' ? 'bg-green-500' : 'bg-orange-500'}`} />
                      {page.status === 'published' ? 'Publicado' : 'Borrador'}
                    </span>
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/dashboard/sites/${siteId}/builder?pageId=${page.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-xl transition-all hover:opacity-90"
                        style={{ background: 'linear-gradient(135deg, #F97316, #ea580c)' }}
                        title="Editar visualmente"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        Editar
                      </Link>
                      <Link
                        href={`/dashboard/sites/${siteId}/pages/${page.id}/preview`}
                        target="_blank"
                        className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-colors"
                        title="Vista previa"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      {page.status === 'published' && (
                        <Link
                          href={page.slug === 'home' ? `/site/${site.slug}` : `/site/${site.slug}/${page.slug}`}
                          target="_blank"
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-xl transition-colors"
                          title="Ver en vivo"
                        >
                          <Radio className="w-3.5 h-3.5" />
                        </Link>
                      )}
                      <button
                        onClick={() => handleTogglePageStatus(page)}
                        className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-xl transition-colors"
                        title={page.status === 'published' ? 'Despublicar' : 'Publicar'}
                      >
                        {page.status === 'published' ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleDeletePage(page)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick nav cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
          {[
            { href: `/dashboard/sites/${siteId}/publish`, icon: BarChart2, label: 'SEO & Publicación', desc: 'Checklist y puntuación SEO' },
            { href: `/dashboard/sites/${siteId}/domains`, icon: Globe, label: 'Dominios', desc: 'Conecta tu propio dominio' },
            { href: `/dashboard/sites/${siteId}/settings`, icon: Settings, label: 'Configuración', desc: 'Nombre, colores y más' },
          ].map(({ href, icon: Icon, label, desc }) => (
            <Link
              key={href}
              href={href}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(249,115,22,0.08)' }}>
                <Icon className="w-4 h-4 text-orange-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-900 text-sm">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-orange-400 transition-colors" />
            </Link>
          ))}
        </div>
      </div>

      {showAiModal && site && (
        <AiChangesModal
          siteId={siteId}
          siteName={site.name}
          pageCount={pages.length}
          onClose={() => setShowAiModal(false)}
          onApplied={() => {
            toast.success('Cambios aplicados al sitio');
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
