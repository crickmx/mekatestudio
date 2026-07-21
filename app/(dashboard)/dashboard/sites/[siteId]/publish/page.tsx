'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle2, Globe, FileText, MapIcon,
  Bot, Clock, AlertTriangle, ExternalLink, ChevronRight,
  Zap,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { siteBaseUrl, sitemapUrl, robotsUrl } from '@/lib/domain/urls';
import type { Site, Page } from '@/lib/supabase/types';

interface SiteDomain {
  id: string;
  domain: string;
  normalized_domain: string;
  is_primary: boolean;
  status: 'pending' | 'verified' | 'failed' | 'disabled';
  verified_at: string | null;
}

interface CheckItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
  action?: { label: string; href: string };
}

function CheckRow({ item }: { item: CheckItem }) {
  return (
    <div className={`flex items-start gap-3 px-4 py-3.5 rounded-xl border transition-all ${
      item.passed
        ? 'bg-green-50/60 border-green-100'
        : 'bg-orange-50/60 border-orange-100'
    }`}>
      {item.passed ? (
        <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0 text-green-500" />
      ) : (
        <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0 text-orange-400" />
      )}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${item.passed ? 'text-green-800' : 'text-orange-800'}`}>{item.label}</p>
        <p className={`text-xs mt-0.5 leading-relaxed ${item.passed ? 'text-green-600' : 'text-orange-600'}`}>{item.description}</p>
      </div>
      {!item.passed && item.action && (
        <Link
          href={item.action.href}
          className="flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-800 bg-white border border-orange-200 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors flex-shrink-0"
        >
          {item.action.label}
          <ChevronRight className="w-3 h-3" />
        </Link>
      )}
    </div>
  );
}

export default function PublishStatusPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [domains, setDomains] = useState<SiteDomain[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: siteData } = await (supabase as any).from('sites').select('*').eq('id', siteId).maybeSingle();
    if (!siteData) return;
    setSite(siteData as Site);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: pagesData } = await (supabase as any).from('pages').select('*').eq('site_id', siteId).order('sort_order');
    setPages((pagesData ?? []) as Page[]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: domainsData } = await (supabase as any).from('site_domains').select('*').eq('site_id', siteId).order('created_at');
    setDomains((domainsData ?? []) as SiteDomain[]);
    setLoading(false);
  }, [siteId, supabase]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading || !site) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#F97316', borderTopColor: 'transparent' }} />
      </div>
    );
  }

  const publishedPages = pages.filter(p => p.status === 'published');
  const homePage = publishedPages.find(p => p.slug === 'inicio' || p.slug === 'home') ?? publishedPages[0];
  const primaryDomain = domains.find(d => d.is_primary && d.status === 'verified');
  const verifiedDomains = domains.filter(d => d.status === 'verified');

  const publicUrl = siteBaseUrl({ slug: site.slug, custom_domain: primaryDomain?.normalized_domain ?? site.custom_domain ?? null });
  const sitemap = sitemapUrl({ slug: site.slug, custom_domain: primaryDomain?.normalized_domain ?? site.custom_domain ?? null });
  const robots = robotsUrl({ slug: site.slug, custom_domain: primaryDomain?.normalized_domain ?? site.custom_domain ?? null });

  const checks: CheckItem[] = [
    { id: 'site_published', label: 'Sitio publicado', description: site.status === 'published' ? 'El sitio es visible públicamente.' : 'El sitio está en borrador y no es público.', passed: site.status === 'published', action: { label: 'Configuración', href: `/dashboard/sites/${siteId}/settings` } },
    { id: 'home_published', label: 'Página de inicio publicada', description: homePage ? `Página de inicio: "${homePage.title}"` : 'No hay página de inicio publicada.', passed: !!homePage, action: { label: 'Páginas', href: `/dashboard/sites/${siteId}` } },
    { id: 'meta_title', label: 'Meta title en página principal', description: homePage?.meta_title ? `"${homePage.meta_title}"` : 'La página principal no tiene meta title.', passed: !!(homePage?.meta_title), action: homePage ? { label: 'Editar', href: `/dashboard/sites/${siteId}/pages/${homePage.id}` } : undefined },
    { id: 'meta_desc', label: 'Meta description en página principal', description: homePage?.meta_description ? `"${homePage.meta_description.slice(0, 80)}${homePage.meta_description.length > 80 ? '…' : ''}"` : 'La página principal no tiene meta description.', passed: !!(homePage?.meta_description), action: homePage ? { label: 'Editar', href: `/dashboard/sites/${siteId}/pages/${homePage.id}` } : undefined },
    { id: 'custom_domain', label: 'Dominio personalizado verificado', description: primaryDomain ? `Dominio principal: ${primaryDomain.normalized_domain}` : verifiedDomains.length > 0 ? 'Hay dominios verificados pero ninguno como principal.' : 'Sin dominio personalizado. El sitio usa la URL de plataforma.', passed: !!primaryDomain, action: { label: 'Dominios', href: `/dashboard/sites/${siteId}/domains` } },
    { id: 'sitemap', label: 'Sitemap activo', description: site.status === 'published' ? `Disponible en ${sitemap}` : 'Publica el sitio para activar el sitemap.', passed: site.status === 'published' && publishedPages.length > 0, action: { label: 'Ver sitemap', href: sitemap } },
    { id: 'robots', label: 'Robots.txt activo', description: site.status === 'published' ? `Disponible en ${robots}` : 'Publica el sitio para activar robots.txt.', passed: site.status === 'published', action: { label: 'Ver robots.txt', href: robots } },
  ];

  const passedCount = checks.filter(c => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const scoreColor = score >= 80 ? '#22c55e' : score >= 50 ? '#f97316' : '#ef4444';

  const lastUpdated = pages.reduce((latest, p) => {
    const t = p.updated_at ? new Date(p.updated_at).getTime() : 0;
    return t > latest ? t : latest;
  }, 0);

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/sites/${siteId}`} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Publicación & SEO</h1>
            <p className="text-xs text-gray-400 mt-0.5">{site.name}</p>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 max-w-2xl space-y-5">
        {/* Score card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-5">
            <div className="relative w-20 h-20 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f3f4f6" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="15.9" fill="none"
                  stroke={scoreColor} strokeWidth="3"
                  strokeDasharray={`${score} ${100 - score}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold" style={{ color: scoreColor }}>{score}</span>
                <span className="text-[9px] text-gray-400 font-semibold uppercase">SEO</span>
              </div>
            </div>
            <div className="flex-1">
              <p className="font-bold text-gray-900 text-lg mb-1">
                {score >= 80 ? 'Excelente optimización' : score >= 50 ? 'Optimización parcial' : 'Necesita mejoras'}
              </p>
              <p className="text-sm text-gray-400">{passedCount} de {checks.length} elementos completados</p>
              <div className="flex items-center gap-2 mt-3">
                <div className="flex-1 bg-gray-100 rounded-full h-2">
                  <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${score}%`, backgroundColor: scoreColor }} />
                </div>
                <span className="text-xs font-semibold" style={{ color: scoreColor }}>{score}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Site status */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Estado del sitio</h2>
          <div className="space-y-3">
            <InfoRow icon={Globe} label="URL pública" value={publicUrl} href={site.status === 'published' ? publicUrl : undefined} />
            <InfoRow icon={FileText} label="Páginas publicadas" value={`${publishedPages.length} de ${pages.length}`} />
            <InfoRow icon={MapIcon} label="Dominios personalizados" value={domains.length === 0 ? 'Ninguno' : `${verifiedDomains.length} verificado(s), ${domains.length - verifiedDomains.length} pendiente(s)`} href={`/dashboard/sites/${siteId}/domains`} />
            <InfoRow icon={Bot} label="Sitemap" value={site.status === 'published' ? sitemap : 'No disponible (sitio en borrador)'} href={site.status === 'published' ? sitemap : undefined} />
            <InfoRow icon={Clock} label="Último cambio" value={lastUpdated ? new Date(lastUpdated).toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Sin cambios'} />
          </div>
        </div>

        {/* Custom domains list */}
        {domains.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Dominios</h2>
              <Link href={`/dashboard/sites/${siteId}/domains`} className="text-xs font-semibold text-orange-500 hover:text-orange-600">
                Administrar
              </Link>
            </div>
            <div className="space-y-2">
              {domains.map(d => (
                <div key={d.id} className="flex items-center justify-between gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-sm text-gray-800 truncate">{d.normalized_domain}</span>
                    {d.is_primary && (
                      <span className="badge-verified flex-shrink-0">Principal</span>
                    )}
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${
                    d.status === 'verified' ? 'badge-published' :
                    d.status === 'pending' ? 'badge-pending' :
                    d.status === 'failed' ? 'badge-failed' : 'badge-draft'
                  }`}>
                    {d.status === 'verified' ? 'Verificado' : d.status === 'pending' ? 'Pendiente' : d.status === 'failed' ? 'Falló' : 'Deshabilitado'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SEO Checklist */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-xl flex items-center justify-center" style={{ background: 'rgba(249,115,22,0.1)' }}>
              <Zap className="w-3.5 h-3.5 text-orange-400" />
            </div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Checklist SEO</h2>
          </div>
          <div className="space-y-2.5">
            {checks.map(item => <CheckRow key={item.id} item={item} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, href }: { icon: React.ElementType; label: string; value: string; href?: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-gray-50">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400 mb-0.5">{label}</p>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm text-orange-500 hover:text-orange-600 font-semibold truncate flex items-center gap-1">
            <span className="truncate">{value}</span>
            <ExternalLink className="w-3 h-3 flex-shrink-0" />
          </a>
        ) : (
          <p className="text-sm text-gray-900 font-medium truncate">{value}</p>
        )}
      </div>
    </div>
  );
}
