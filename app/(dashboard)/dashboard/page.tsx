'use client';

import { useAuth } from '@/lib/auth/context';
import { useSites } from '@/lib/hooks/use-sites';
import Link from 'next/link';
import {
  Globe, Plus, Sparkles, Download, ArrowRight, Zap,
  BookOpen, Bot, Library, Cpu, ExternalLink, Radio, FileText, TrendingUp,
} from 'lucide-react';

const clientsLogos = [
  { name: 'MOVI Digital', href: 'https://movi.digital' },
  { name: 'Agente Total', href: 'https://agentetotal.com' },
  { name: 'Seguuros.com', href: 'https://seguuros.com' },
  { name: 'Grupo JIRO', href: 'https://jiro.mx' },
  { name: 'Seguros.News', href: 'https://seguros.news' },
  { name: 'Querétaro Properties', href: 'https://queretaro.properties' },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { sites, loading } = useSites();

  const publishedCount = sites.filter(s => s.status === 'published').length;
  const draftCount = sites.filter(s => s.status === 'draft').length;
  const nombre = user?.email?.split('@')[0] ?? 'usuario';

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Buen día, <span className="gradient-text">{nombre}</span>
            </h1>
            <p className="text-gray-400 mt-0.5 text-sm">Tu plataforma de creación de contenido y sitios web.</p>
          </div>
          <Link href="/dashboard/content/generate" className="btn-primary text-xs px-4 py-2">
            <Sparkles className="w-3.5 h-3.5" />
            Generar contenido
          </Link>
        </div>
      </div>

      <div className="px-8 py-6 space-y-6">

        {/* ── Content Factory hero ── */}
        <div
          className="rounded-2xl overflow-hidden relative"
          style={{ background: 'linear-gradient(135deg, #0f1a14 0%, #0a1a12 60%, #111 100%)' }}
        >
          {/* decorative glow */}
          <div
            className="absolute top-0 left-0 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)', transform: 'translate(-30%, -30%)' }}
          />
          <div
            className="absolute bottom-0 right-0 w-64 h-64 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)', transform: 'translate(20%, 20%)' }}
          />

          <div className="relative z-10 px-8 py-7">
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-3"
                  style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399', border: '1px solid rgba(16,185,129,0.25)' }}>
                  <Cpu className="w-3 h-3" />
                  Función Principal
                </div>
                <h2 className="text-2xl font-bold text-white mb-1">Content Factory</h2>
                <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
                  Genera copy, imágenes y contenido para redes sociales con IA. Define tus marcas, configura robots y construye tu biblioteca de contenido.
                </p>
              </div>
              <Link
                href="/dashboard/content"
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5 shrink-0"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', boxShadow: '0 8px 24px rgba(16,185,129,0.3)' }}
              >
                Ir a Content Factory
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Content Factory quick actions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              {[
                { href: '/dashboard/content/brands', icon: BookOpen, label: 'Marcas', desc: 'Gestiona tu identidad' },
                { href: '/dashboard/content/robots', icon: Bot, label: 'Robots', desc: 'Configura agentes' },
                { href: '/dashboard/content/generate', icon: Sparkles, label: 'Generar', desc: 'Crear con IA ahora' },
                { href: '/dashboard/content/library', icon: Library, label: 'Biblioteca', desc: 'Ver contenido guardado' },
              ].map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex flex-col gap-2 p-4 rounded-xl transition-all duration-200 group"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(16,185,129,0.15)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(16,185,129,0.1)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(16,185,129,0.15)' }}
                  >
                    <item.icon className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.label}</p>
                    <p className="text-xs text-zinc-500">{item.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* ── Web Creator section ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-orange-400" />
              <h2 className="font-bold text-gray-900 text-sm">Web Creator</h2>
            </div>
            <Link href="/dashboard/sites" className="text-xs text-orange-500 hover:text-orange-600 font-semibold flex items-center gap-1">
              Ver todos los sitios
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <KpiCard
              label="Total de sitios"
              value={loading ? '–' : String(sites.length)}
              icon={Globe}
              gradient="linear-gradient(135deg, #F97316 0%, #ea6c0a 100%)"
              glow="rgba(249,115,22,0.2)"
              sub={`${sites.length} creados`}
            />
            <KpiCard
              label="Publicados"
              value={loading ? '–' : String(publishedCount)}
              icon={TrendingUp}
              gradient="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
              glow="rgba(34,197,94,0.2)"
              sub="En producción"
            />
            <KpiCard
              label="Borradores"
              value={loading ? '–' : String(draftCount)}
              icon={FileText}
              gradient="linear-gradient(135deg, #F59E0B 0%, #d97706 100%)"
              glow="rgba(245,158,11,0.2)"
              sub="Por publicar"
            />
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <QuickAction
              href="/dashboard/sites/new"
              icon={Plus}
              title="Nuevo Sitio"
              desc="Desde plantilla o desde cero"
              color="#F97316"
            />
            <QuickAction
              href="/dashboard/sites/ai-new"
              icon={Sparkles}
              title="Crear con IA"
              desc="Genera páginas automáticamente"
              color="#F59E0B"
            />
            <QuickAction
              href="/dashboard/sites/import"
              icon={Download}
              title="Importar Sitio"
              desc="Clona un sitio existente"
              color="#6366f1"
            />
          </div>

          {/* Recent sites */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
              <h3 className="font-semibold text-gray-900 text-sm">Sitios recientes</h3>
            </div>

            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 bg-gray-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : sites.length === 0 ? (
              <div className="p-10 text-center">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
                  style={{ background: 'rgba(249,115,22,0.08)' }}
                >
                  <Globe className="w-5 h-5 text-orange-400" />
                </div>
                <p className="font-semibold text-gray-900 text-sm mb-1">Aún no tienes sitios</p>
                <p className="text-xs text-gray-400 mb-4">Crea tu primer sitio web para empezar.</p>
                <Link href="/dashboard/sites/new" className="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  Crear sitio
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {sites.slice(0, 5).map(site => (
                  <div key={site.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50/60 transition-colors">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-xs"
                      style={{ background: site.primary_color ? `linear-gradient(135deg, ${site.primary_color}, ${site.secondary_color ?? '#F59E0B'})` : 'linear-gradient(135deg, #F97316, #F59E0B)' }}
                    >
                      {site.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{site.name}</p>
                      <p className="text-xs text-gray-400 truncate">/site/{site.slug}</p>
                    </div>
                    <span className={site.status === 'published' ? 'badge-published' : 'badge-draft'}>
                      <span className={`w-1.5 h-1.5 rounded-full ${site.status === 'published' ? 'bg-green-500' : 'bg-orange-500'}`} />
                      {site.status === 'published' ? 'Publicado' : 'Borrador'}
                    </span>
                    <div className="flex items-center gap-2">
                      {site.status === 'published' && (
                        <Link
                          href={`/site/${site.slug}`}
                          target="_blank"
                          className="text-xs text-green-600 hover:text-green-700 font-semibold flex items-center gap-1"
                        >
                          <Radio className="w-3 h-3" />
                          En vivo
                        </Link>
                      )}
                      <Link
                        href={`/dashboard/sites/${site.id}`}
                        className="text-xs text-orange-500 hover:text-orange-600 font-semibold flex items-center gap-1"
                      >
                        Gestionar
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clients */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-2" style={{ background: 'rgba(249,115,22,0.08)', color: '#F97316' }}>
              <Zap className="w-3 h-3" />
              Experiencia a nivel nacional
            </div>
            <h2 className="text-base font-bold text-gray-900">Empresas que confían en nosotros</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {clientsLogos.map(client => (
              <a
                key={client.name}
                href={client.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center px-3 py-3 rounded-xl border border-gray-100 hover:border-orange-200 hover:shadow-sm transition-all duration-200 group text-center"
              >
                <span className="text-xs font-semibold text-gray-500 group-hover:text-orange-500 transition-colors leading-tight">
                  {client.name}
                </span>
              </a>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

function KpiCard({ label, value, icon: Icon, gradient, glow, sub }: {
  label: string; value: string; icon: React.ElementType;
  gradient: string; glow: string; sub: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: gradient, boxShadow: `0 8px 20px ${glow}` }}
      >
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-xs font-medium text-gray-400 mb-0.5">{label}</p>
        <p className="text-3xl font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-xs text-gray-400 mt-1">{sub}</p>
      </div>
    </div>
  );
}

function QuickAction({ href, icon: Icon, title, desc, color }: {
  href: string; icon: React.ElementType; title: string; desc: string; color: string;
}) {
  return (
    <Link
      href={href}
      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-start gap-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gray-900 text-sm mb-0.5">{title}</p>
        <p className="text-xs text-gray-400 leading-relaxed">{desc}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-orange-400 group-hover:translate-x-0.5 transition-all mt-0.5 shrink-0" />
    </Link>
  );
}
