'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Brain, ArrowLeft, Plus, X, Check, Loader2, Trash2, ThumbsUp, ThumbsDown,
  BookOpen, Filter
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ContentBrandMemory, ContentBrand } from '@/lib/supabase/types';

const supabase = createClient();

const MEMORY_TYPES = [
  { id: 'approved_copy', label: 'Copy aprobado', color: '#059669', bg: '#ecfdf5', icon: ThumbsUp },
  { id: 'approved_design', label: 'Diseño aprobado', color: '#2563eb', bg: '#eff6ff', icon: ThumbsUp },
  { id: 'rejected_copy', label: 'Copy rechazado', color: '#dc2626', bg: '#fef2f2', icon: ThumbsDown },
  { id: 'rejected_design', label: 'Diseño rechazado', color: '#dc2626', bg: '#fef2f2', icon: ThumbsDown },
  { id: 'brand_note', label: 'Nota de marca', color: '#7c3aed', bg: '#f5f3ff', icon: BookOpen },
  { id: 'campaign_learning', label: 'Aprendizaje', color: '#d97706', bg: '#fffbeb', icon: Brain },
];

function MemoryCard({ memory, onDelete }: { memory: ContentBrandMemory; onDelete: () => void }) {
  const type = MEMORY_TYPES.find(t => t.id === memory.type) ?? MEMORY_TYPES[4];
  const Icon = type.icon;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex gap-3">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: type.bg }}>
        <Icon className="w-4 h-4" style={{ color: type.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ color: type.color, backgroundColor: type.bg }}>{type.label}</span>
            <p className="font-semibold text-gray-900 text-sm mt-1.5">{memory.title}</p>
          </div>
          <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
        {memory.content && <p className="text-xs text-gray-500 mt-1.5 leading-relaxed line-clamp-3">{memory.content}</p>}
        <p className="text-xs text-gray-300 mt-2">
          {new Date(memory.created_at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      </div>
    </div>
  );
}

export default function MemoryPage() {
  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [memories, setMemories] = useState<ContentBrandMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('');

  const [showForm, setShowForm] = useState(false);
  const [formType, setFormType] = useState('brand_note');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBrands = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brands').select('id, name, primary_color').eq('user_id', user.id).eq('status', 'active').order('name');
    const brands = (data ?? []) as ContentBrand[];
    setBrands(brands);
    if (brands.length > 0 && !selectedBrand) setSelectedBrand(brands[0].id);
  }, [selectedBrand]);

  const loadMemories = useCallback(async () => {
    if (!selectedBrand) { setLoading(false); return; }
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('content_brand_memory')
      .select('*')
      .eq('brand_id', selectedBrand)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setMemories(data ?? []);
    setLoading(false);
  }, [selectedBrand]);

  useEffect(() => { loadBrands(); }, [loadBrands]);
  useEffect(() => { loadMemories(); }, [loadMemories]);

  async function handleSave() {
    if (!formTitle.trim() || !selectedBrand) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_brand_memory').insert({
      brand_id: selectedBrand,
      user_id: user.id,
      type: formType,
      title: formTitle.trim(),
      content: formContent.trim(),
    });

    setFormTitle('');
    setFormContent('');
    setShowForm(false);
    setSaving(false);
    await loadMemories();
  }

  async function handleDelete(id: string) {
    if (!confirm('¿Eliminar esta memoria?')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_brand_memory').delete().eq('id', id);
    setMemories(prev => prev.filter(m => m.id !== id));
  }

  const filtered = typeFilter ? memories.filter(m => m.type === typeFilter) : memories;

  const approvedCount = memories.filter(m => m.type.startsWith('approved')).length;
  const rejectedCount = memories.filter(m => m.type.startsWith('rejected')).length;

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-5xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-pink-50">
              <Brain className="w-5 h-5 text-pink-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Memoria Creativa</h1>
              <p className="text-xs text-gray-400">Historial de aprobaciones, rechazos y aprendizajes por marca</p>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-pink-500 hover:bg-pink-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Agregar memoria
          </button>
        </div>
      </div>

      <div className="px-8 py-8 max-w-5xl">
        {/* Brand selector */}
        {brands.length > 1 && (
          <div className="flex items-center gap-2 mb-5 flex-wrap">
            {brands.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBrand(b.id)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-sm font-semibold transition-all"
                style={{
                  borderColor: selectedBrand === b.id ? (b.primary_color || '#ec4899') : '#e5e7eb',
                  backgroundColor: selectedBrand === b.id ? `${b.primary_color || '#ec4899'}15` : 'white',
                  color: selectedBrand === b.id ? (b.primary_color || '#ec4899') : '#6b7280',
                }}
              >
                <BookOpen className="w-3.5 h-3.5" /> {b.name}
              </button>
            ))}
          </div>
        )}

        {brands.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
            <Brain className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="font-bold text-gray-700 mb-2">Sin marcas configuradas</p>
            <p className="text-sm text-gray-400 mb-5">Crea una marca primero para gestionar su memoria creativa.</p>
            <Link href="/dashboard/content/brands" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-pink-500 hover:bg-pink-600 transition-colors">
              Ir a Marcas
            </Link>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label: 'Total memorias', value: memories.length, color: '#6b7280', bg: '#f3f4f6' },
                { label: 'Aprobados', value: approvedCount, color: '#059669', bg: '#ecfdf5' },
                { label: 'Rechazados', value: rejectedCount, color: '#dc2626', bg: '#fef2f2' },
              ].map(stat => (
                <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-center">
                  <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Info banner */}
            <div className="bg-pink-50 border border-pink-100 rounded-2xl p-4 mb-5 flex items-start gap-3">
              <Brain className="w-4 h-4 text-pink-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-pink-700">La IA usa automáticamente esta memoria al generar contenido para reforzar lo que funciona y evitar lo que no.</p>
            </div>

            {/* Add form */}
            {showForm && (
              <div className="bg-white rounded-2xl border border-pink-100 shadow-sm mb-5">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                  <h2 className="font-bold text-gray-900">Nueva memoria</h2>
                  <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400"><X className="w-4 h-4" /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">Tipo</label>
                    <div className="flex flex-wrap gap-2">
                      {MEMORY_TYPES.map(t => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFormType(t.id)}
                          className="px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                          style={{
                            borderColor: formType === t.id ? t.color : '#e5e7eb',
                            backgroundColor: formType === t.id ? t.bg : 'white',
                            color: formType === t.id ? t.color : '#6b7280',
                          }}
                        >{t.label}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Título <span className="text-red-400">*</span></label>
                    <input
                      value={formTitle}
                      onChange={e => setFormTitle(e.target.value)}
                      placeholder="Ej: Post sobre seguridad vial — alta interacción"
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/30 text-gray-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Contenido / Notas</label>
                    <textarea
                      value={formContent}
                      onChange={e => setFormContent(e.target.value)}
                      placeholder="Describe qué funcionó, qué no, o qué aprendizaje clave hay aquí..."
                      rows={3}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/30 resize-none text-gray-800"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-50">
                  <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">Cancelar</button>
                  <button
                    onClick={handleSave}
                    disabled={!formTitle.trim() || saving}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-pink-500 hover:bg-pink-600 disabled:opacity-40 transition-colors"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    {saving ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}

            {/* Filter */}
            {memories.length > 0 && (
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <button
                  onClick={() => setTypeFilter('')}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all"
                  style={{ borderColor: !typeFilter ? '#ec4899' : '#e5e7eb', backgroundColor: !typeFilter ? '#fdf2f8' : 'white', color: !typeFilter ? '#ec4899' : '#6b7280' }}
                >Todos ({memories.length})</button>
                {MEMORY_TYPES.filter(t => memories.some(m => m.type === t.id)).map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTypeFilter(typeFilter === t.id ? '' : t.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all"
                    style={{ borderColor: typeFilter === t.id ? t.color : '#e5e7eb', backgroundColor: typeFilter === t.id ? t.bg : 'white', color: typeFilter === t.id ? t.color : '#6b7280' }}
                  >{t.label} ({memories.filter(m => m.type === t.id).length})</button>
                ))}
              </div>
            )}

            {/* List */}
            {loading ? (
              <div className="flex items-center gap-2 text-gray-400 py-8">
                <Loader2 className="w-4 h-4 animate-spin" /> Cargando memoria...
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <Brain className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-semibold text-gray-700 mb-1">Sin memorias todavía</p>
                <p className="text-sm text-gray-400 mb-4">Las aprobaciones y rechazos de la Biblioteca se reflejan aquí automáticamente.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtered.map(m => (
                  <MemoryCard key={m.id} memory={m} onDelete={() => handleDelete(m.id)} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
