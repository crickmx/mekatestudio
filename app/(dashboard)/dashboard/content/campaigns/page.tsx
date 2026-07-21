'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Megaphone, Plus, ArrowLeft, X, Check, Calendar } from 'lucide-react';

export default function CampaignsPage() {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [saved, setSaved] = useState<Array<{ name: string; objective: string }>>([]);

  function handleSave() {
    if (!name.trim()) return;
    setSaved(prev => [...prev, { name: name.trim(), objective: objective.trim() }]);
    setName('');
    setObjective('');
    setShowForm(false);
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-50">
              <Megaphone className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Campañas</h1>
              <p className="text-xs text-gray-400">Organiza tu contenido por campaña</p>
            </div>
          </div>
          <div className="ml-auto">
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Nueva Campaña
            </button>
          </div>
        </div>
      </div>

      <div className="px-8 py-8 max-w-5xl">
        {showForm && (
          <div className="bg-white rounded-2xl border border-amber-100 shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Nueva Campaña</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre de la campaña</label>
                <input
                  autoFocus
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ej: Lanzamiento Q1 2026"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Objetivo</label>
                <input
                  value={objective}
                  onChange={e => setObjective(e.target.value)}
                  placeholder="Ej: Generar leads para seguros de auto"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800"
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={!name.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-40 transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar
              </button>
            </div>
          </div>
        )}

        {saved.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {saved.map((campaign, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Megaphone className="w-5 h-5 text-amber-500" />
                  </div>
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <Calendar className="w-3 h-3" />
                    Activa
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{campaign.name}</h3>
                {campaign.objective && <p className="text-sm text-gray-400">{campaign.objective}</p>}
              </div>
            ))}
          </div>
        ) : !showForm && (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
              <Megaphone className="w-7 h-7 text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">Sin campañas todavía</h2>
            <p className="text-sm text-gray-400 mb-6 max-w-xs">Agrupa piezas de contenido por campaña para organizar tu estrategia de comunicación.</p>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Nueva Campaña
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
