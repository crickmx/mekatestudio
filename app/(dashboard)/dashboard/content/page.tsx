'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cpu, BookOpen, Bot, Library, ArrowRight, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

export default function ContentFactoryPage() {
  const [stats, setStats] = useState({ brands: 0, robots: 0, pieces: 0 });

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any;
      const [{ count: brands }, { count: robots }, { count: pieces }] = await Promise.all([
        sb.from('content_brands').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'active'),
        sb.from('content_robots').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'active'),
        sb.from('content_items').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      ]);
      setStats({ brands: brands ?? 0, robots: robots ?? 0, pieces: pieces ?? 0 });
    }
    load();
  }, []);

  const steps = [
    {
      step: 1, href: '/dashboard/content/brands', icon: BookOpen,
      label: 'Marca', color: '#3b82f6', lightBg: '#eff6ff',
      desc: 'Configura el perfil completo de tu marca: identidad, voz, colores, tipografia y datos de contacto.',
      stat: `${stats.brands} activa${stats.brands !== 1 ? 's' : ''}`,
      cta: 'Gestionar marcas',
    },
    {
      step: 2, href: '/dashboard/content/robots', icon: Bot,
      label: 'Robot', color: '#f59e0b', lightBg: '#fffbeb',
      desc: 'Configura agentes especializados con prompt maestro y memoria creativa para guiar cada generacion.',
      stat: `${stats.robots} activo${stats.robots !== 1 ? 's' : ''}`,
      cta: 'Gestionar robots',
    },
    {
      step: 3, href: '/dashboard/content/generate', icon: Sparkles,
      label: 'Ejecutar', color: '#10b981', lightBg: '#ecfdf5',
      desc: 'Aplica un robot sobre una marca para generar copys, hashtags e imagenes listos para publicar.',
      stat: `${stats.pieces} pieza${stats.pieces !== 1 ? 's' : ''} generada${stats.pieces !== 1 ? 's' : ''}`,
      cta: 'Generar ahora',
    },
  ];

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center justify-between max-w-5xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Content Factory</h1>
              <p className="text-xs text-gray-400">Motor de contenido con IA</p>
            </div>
          </div>
          <Link
            href="/dashboard/content/generate"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 14px rgba(16,185,129,0.35)' }}
          >
            <Sparkles className="w-4 h-4" />
            Generar Contenido
          </Link>
        </div>
      </div>

      <div className="px-8 py-8 max-w-5xl">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {[
            { label: 'Marcas activas', value: stats.brands, color: '#3b82f6' },
            { label: 'Robots activos', value: stats.robots, color: '#f59e0b' },
            { label: 'Piezas generadas', value: stats.pieces, color: '#10b981' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5">
              <p className="text-3xl font-bold mb-1" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>

        {/* 3-step flow */}
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-5">Flujo de generacion</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {steps.map(({ step, href, icon: Icon, label, color, lightBg, desc, stat, cta }) => (
            <Link
              key={step}
              href={href}
              className="group bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: lightBg }}>
                  <Icon className="w-6 h-6" style={{ color }} />
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ color, backgroundColor: lightBg }}>
                  Paso {step}
                </span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{label}</h3>
              <p className="text-sm text-gray-500 leading-relaxed flex-1 mb-5">{desc}</p>
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                <span className="text-xs text-gray-400">{stat}</span>
                <span className="flex items-center gap-1.5 text-xs font-bold group-hover:gap-2.5 transition-all" style={{ color }}>
                  {cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Library */}
        <Link
          href="/dashboard/content/library"
          className="group flex items-center justify-between bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-5 hover:shadow-md transition-all duration-200"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center">
              <Library className="w-5 h-5 text-cyan-500" />
            </div>
            <div>
              <p className="font-bold text-gray-900">Biblioteca</p>
              <p className="text-xs text-gray-400">Todo el contenido generado — aprueba, filtra y reutiliza</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-cyan-500">
            <span className="text-sm font-bold">{stats.pieces} piezas</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>
    </div>
  );
}
