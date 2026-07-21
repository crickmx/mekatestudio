'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Globe, Settings, Trash2, Eye, Sparkles, Download, ArrowRight, Search, MoreVertical } from 'lucide-react';
import { useSites } from '@/lib/hooks/use-sites';
import { seedDemoInsuranceSite } from '@/lib/demo/seed-insurance-site';
import { toast } from 'sonner';
import type { Site } from '@/lib/supabase/types';

export default function SitesPage() {
  const { sites, loading, deleteSite, updateSite, fetchSites } = useSites();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [search, setSearch] = useState('');

  const handleDelete = async (site: Site) => {
    if (!confirm(`¿Eliminar "${site.name}"? Se eliminarán todas sus páginas.`)) return;
    setDeletingId(site.id);
    try {
      await deleteSite(site.id);
      toast.success('Sitio eliminado');
    } catch {
      toast.error('No se pudo eliminar el sitio');
    }
    setDeletingId(null);
  };

  const handleCreateDemo = async () => {
    setSeedingDemo(true);
    try {
      const { created } = await seedDemoInsuranceSite();
      if (created) {
        toast.success('Sitio demo creado correctamente');
        await fetchSites();
      } else {
        toast.info('El sitio demo ya existe');
      }
    } catch (err) {
      toast.error('No se pudo crear el sitio demo');
      console.error(err);
    }
    setSeedingDemo(false);
  };

  const handleToggleStatus = async (site: Site) => {
    const newStatus = site.status === 'published' ? 'draft' : 'published';
    try {
      await updateSite(site.id, { status: newStatus });
      toast.success(newStatus === 'published' ? 'Sitio publicado' : 'Sitio despublicado');
    } catch {
      toast.error('No se pudo actualizar el estado');
    }
  };

  const filtered = sites.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Mis Sitios</h1>
            <p className="text-gray-400 mt-0.5 text-sm">Administra todos tus sitios web en un solo lugar.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCreateDemo}
              disabled={seedingDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-600 border border-gray-200 hover:bg-gray-50 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              {seedingDemo ? 'Creando...' : 'Demo'}
            </button>
            <Link href="/dashboard/sites/import" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-700 border border-gray-200 hover:border-gray-300 bg-white transition-all">
              <Download className="w-3.5 h-3.5" />
              Importar
            </Link>
            <Link href="/dashboard/sites/ai-new" className="btn-secondary text-xs px-3 py-2">
              <Sparkles className="w-3.5 h-3.5" />
              Crear con IA
            </Link>
            <Link href="/dashboard/sites/new" className="btn-primary text-xs px-3 py-2">
              <Plus className="w-3.5 h-3.5" />
              Nuevo sitio
            </Link>
          </div>
        </div>
        {sites.length > 0 && (
          <div className="mt-4 relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar sitios..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400/30 focus:border-orange-400 transition-all"
            />
          </div>
        )}
      </div>

      <div className="px-8 py-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 animate-pulse">
                <div className="w-12 h-12 bg-gray-100 rounded-xl mb-4" />
                <div className="h-4 bg-gray-100 rounded-lg w-3/4 mb-2" />
                <div className="h-3 bg-gray-50 rounded-lg w-1/2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 && sites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{ background: 'linear-gradient(135deg, rgba(249,115,22,0.1), rgba(126,58,242,0.1))' }}>
              <Globe className="w-8 h-8 text-orange-400" />
            </div>
            <h3 className="font-bold text-gray-900 text-lg mb-2">Aún no tienes sitios</h3>
            <p className="text-gray-400 text-sm mb-8 max-w-xs mx-auto">Crea tu primer sitio web para empezar a gestionar páginas y SEO.</p>
            <div className="flex items-center justify-center gap-3">
              <Link href="/dashboard/sites/ai-new" className="btn-secondary text-sm">
                <Sparkles className="w-4 h-4" /> Crear con IA
              </Link>
              <Link href="/dashboard/sites/new" className="btn-primary text-sm">
                <Plus className="w-4 h-4" /> Crear sitio
              </Link>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-sm">No hay sitios que coincidan con &ldquo;{search}&rdquo;</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map(site => (
              <SiteCard
                key={site.id}
                site={site}
                onDelete={handleDelete}
                onToggleStatus={handleToggleStatus}
                isDeleting={deletingId === site.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SiteCard({ site, onDelete, onToggleStatus, isDeleting }: {
  site: Site;
  onDelete: (s: Site) => void;
  onToggleStatus: (s: Site) => void;
  isDeleting: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const primaryColor = site.primary_color || '#F97316';
  const secondaryColor = site.secondary_color || '#7E3AF2';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      <div className="h-1" style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }} />
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-lg"
            style={{ background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})` }}
          >
            {site.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex items-center gap-2">
            <span className={site.status === 'published' ? 'badge-published' : 'badge-draft'}>
              <span className={`w-1.5 h-1.5 rounded-full ${site.status === 'published' ? 'bg-green-500' : 'bg-orange-500'}`} />
              {site.status === 'published' ? 'Publicado' : 'Borrador'}
            </span>
            <div className="relative">
              <button
                onClick={() => setMenuOpen(v => !v)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 top-8 bg-white border border-gray-100 rounded-xl shadow-xl py-1.5 w-40 z-10"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <button
                    onClick={() => { onToggleStatus(site); setMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                  >
                    {site.status === 'published' ? 'Despublicar' : 'Publicar'}
                  </button>
                  <button
                    onClick={() => { onDelete(site); setMenuOpen(false); }}
                    disabled={isDeleting}
                    className="w-full text-left px-3 py-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                  >
                    Eliminar sitio
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <h3 className="font-bold text-gray-900 mb-1 truncate">{site.name}</h3>
        {site.description && (
          <p className="text-sm text-gray-400 mb-3 line-clamp-2 leading-relaxed">{site.description}</p>
        )}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-50 rounded-lg mb-4">
          <Globe className="w-3 h-3 text-gray-400 flex-shrink-0" />
          <span className="text-xs text-gray-400 font-mono truncate">/site/{site.slug}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/sites/${site.id}`}
            className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-xl transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Gestionar
          </Link>
          <Link
            href={`/dashboard/sites/${site.id}/preview`}
            target="_blank"
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl transition-all"
            style={{ background: 'rgba(249,115,22,0.1)', color: '#F97316' }}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </Link>
          <button
            onClick={() => onDelete(site)}
            disabled={isDeleting}
            className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-50 flex items-center justify-between">
        <span className="text-xs text-gray-400">
          {new Date(site.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
        <Link href={`/dashboard/sites/${site.id}`} className="text-xs font-semibold text-orange-500 hover:text-orange-600 flex items-center gap-1">
          Administrar <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
