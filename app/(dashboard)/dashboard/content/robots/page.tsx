'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bot, Plus, ArrowLeft, X, Check, Loader2, Trash2, Edit2,
  Sparkles, Brain, ThumbsUp, ThumbsDown, BookOpen, Tag, Target,
  MessageSquare, Cpu, LayoutGrid, Layers, Instagram, Linkedin, Music2, Twitter
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ContentRobot } from '@/lib/supabase/types';

const supabase = createClient();

const ROBOT_TYPES = [
  { value: 'specialist', label: 'Especialista' },
  { value: 'team', label: 'Equipo' },
  { value: 'campaign', label: 'Campana' },
];

type FormatSelection = { network: string; format: string; dimensions: string; isCarousel?: boolean };

const NETWORK_OPTIONS = [
  { id: 'instagram', label: 'Instagram', Icon: Instagram, color: '#E1306C', bg: '#fff0f5' },
  { id: 'facebook', label: 'Facebook', Icon: Tag, color: '#1877F2', bg: '#eff6ff' },
  { id: 'linkedin', label: 'LinkedIn', Icon: Linkedin, color: '#0A66C2', bg: '#eff6ff' },
  { id: 'tiktok', label: 'TikTok', Icon: Music2, color: '#010101', bg: '#f8f8f8' },
  { id: 'x', label: 'X / Twitter', Icon: Twitter, color: '#000000', bg: '#f8f8f8' },
];
const PLATFORM_OPTIONS = NETWORK_OPTIONS.map(n => n.id);
const CAROUSEL_NETWORKS = new Set(['instagram', 'facebook', 'linkedin']);
const CAROUSEL_ELIGIBLE = (fid: string) => ['square', 'portrait', 'landscape'].includes(fid);

const FORMAT_OPTIONS: Record<string, Array<{ id: string; label: string; dimensions: string }>> = {
  instagram: [
    { id: 'square', label: 'Cuadrado', dimensions: '1080x1080' },
    { id: 'portrait', label: 'Retrato', dimensions: '1080x1350' },
    { id: 'story', label: 'Story/Reel', dimensions: '1080x1920' },
  ],
  facebook: [
    { id: 'square', label: 'Cuadrado', dimensions: '1080x1080' },
    { id: 'landscape', label: 'Paisaje', dimensions: '1200x630' },
    { id: 'story', label: 'Story', dimensions: '1080x1920' },
  ],
  linkedin: [
    { id: 'landscape', label: 'Paisaje', dimensions: '1200x627' },
    { id: 'square', label: 'Cuadrado', dimensions: '1080x1080' },
  ],
  tiktok: [{ id: 'vertical', label: 'Vertical', dimensions: '1080x1920' }],
  x: [
    { id: 'landscape', label: 'Paisaje', dimensions: '1200x675' },
    { id: 'square', label: 'Cuadrado', dimensions: '1080x1080' },
  ],
};

const MEMORY_TYPES = [
  { id: 'approved_copy', label: 'Copy aprobado', color: '#059669', bg: '#ecfdf5', icon: ThumbsUp },
  { id: 'rejected_copy', label: 'Copy rechazado', color: '#dc2626', bg: '#fef2f2', icon: ThumbsDown },
  { id: 'brand_note', label: 'Nota de estilo', color: '#2563eb', bg: '#eff6ff', icon: BookOpen },
  { id: 'campaign_learning', label: 'Aprendizaje', color: '#d97706', bg: '#fffbeb', icon: Brain },
];

type RobotFormData = {
  name: string; description: string; robot_type: string;
  master_prompt: string; role: string; objective: string;
  default_platforms: string[];
  default_format_selections: FormatSelection[];
  default_objective: string;
};

type RobotMemory = {
  id: string; robot_id: string; brand_id: string; user_id: string;
  type: string; title: string; content: string; created_at: string;
};

const defaultForm = (): RobotFormData => ({
  name: '', description: '', robot_type: 'specialist',
  master_prompt: '', role: '', objective: '', default_platforms: [],
  default_format_selections: [],
  default_objective: '',
});

type FormSection = 'identity' | 'behavior' | 'defaults' | 'memory';

function RobotForm({ initial, onSave, onCancel, saving }: {
  initial?: ContentRobot | null; onSave: (data: RobotFormData) => void; onCancel: () => void; saving: boolean;
}) {
  const [form, setForm] = useState<RobotFormData>(initial ? {
    name: initial.name ?? '',
    description: initial.description ?? '',
    robot_type: initial.robot_type ?? 'specialist',
    master_prompt: initial.master_prompt ?? '',
    role: initial.role ?? '',
    objective: initial.objective ?? '',
    default_platforms: initial.default_platforms ?? [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    default_format_selections: ((initial as any).default_format_selections as FormatSelection[]) ?? [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    default_objective: ((initial as any).default_objective as string) ?? '',
  } : defaultForm());

  const [activeSection, setActiveSection] = useState<FormSection>('identity');
  const [memories, setMemories] = useState<RobotMemory[]>([]);
  const [loadingMemory, setLoadingMemory] = useState(false);
  const [memoryForm, setMemoryForm] = useState(false);
  const [memType, setMemType] = useState('brand_note');
  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');
  const [savingMem, setSavingMem] = useState(false);

  const set = (field: keyof RobotFormData, val: string | string[]) =>
    setForm(f => ({ ...f, [field]: val }));

  function togglePlatform(p: string) {
    setForm(f => {
      const hasPlatform = f.default_platforms.includes(p);
      return {
        ...f,
        default_platforms: hasPlatform ? f.default_platforms.filter(x => x !== p) : [...f.default_platforms, p],
        // Also remove all format selections for this network when toggling off
        default_format_selections: hasPlatform
          ? f.default_format_selections.filter(s => s.network !== p)
          : f.default_format_selections,
      };
    });
  }

  function toggleFormat(network: string, formatId: string, dimensions: string) {
    setForm(f => {
      const exists = f.default_format_selections.some(s => s.network === network && s.format === formatId);
      return {
        ...f,
        default_format_selections: exists
          ? f.default_format_selections.filter(s => !(s.network === network && s.format === formatId))
          : [...f.default_format_selections, { network, format: formatId, dimensions }],
      };
    });
  }

  function toggleCarouselDefault(network: string) {
    setForm(f => {
      const eligible = f.default_format_selections.filter(s => s.network === network && CAROUSEL_ELIGIBLE(s.format));
      const currentlyOn = eligible.some(s => s.isCarousel);
      if (currentlyOn) {
        return { ...f, default_format_selections: f.default_format_selections.map(s => s.network === network && CAROUSEL_ELIGIBLE(s.format) ? { ...s, isCarousel: false } : s) };
      }
      if (eligible.length > 0) {
        return { ...f, default_format_selections: f.default_format_selections.map(s => s.network === network && CAROUSEL_ELIGIBLE(s.format) ? { ...s, isCarousel: true } : s) };
      }
      // Auto-add square as carousel
      const sq = FORMAT_OPTIONS[network]?.find(x => x.id === 'square') ?? FORMAT_OPTIONS[network]?.[0];
      if (!sq) return f;
      return { ...f, default_format_selections: [...f.default_format_selections, { network, format: sq.id, dimensions: sq.dimensions, isCarousel: true }] };
    });
  }

  function isCarouselOnDefault(network: string) {
    return form.default_format_selections.some(s => s.network === network && s.isCarousel);
  }

  const loadMemories = useCallback(async () => {
    if (!initial?.id) return;
    setLoadingMemory(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoadingMemory(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brand_memory')
      .select('*').eq('robot_id', initial.id).eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setMemories(data ?? []);
    setLoadingMemory(false);
  }, [initial?.id]);

  useEffect(() => {
    if (activeSection === 'memory') loadMemories();
  }, [activeSection, loadMemories]);

  async function saveMemory() {
    if (!memTitle.trim() || !initial?.id) return;
    setSavingMem(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSavingMem(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_brand_memory').insert({
      robot_id: initial.id,
      brand_id: null,
      user_id: user.id,
      type: memType,
      title: memTitle.trim(),
      content: memContent.trim(),
    });
    setMemTitle(''); setMemContent(''); setMemoryForm(false); setSavingMem(false);
    await loadMemories();
  }

  async function deleteMemory(id: string) {
    if (!confirm('Eliminar esta memoria?')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_brand_memory').delete().eq('id', id);
    setMemories(prev => prev.filter(m => m.id !== id));
  }

  const sections: Array<{ id: FormSection; label: string; icon: React.ElementType }> = [
    { id: 'identity', label: 'Identidad', icon: Tag },
    { id: 'behavior', label: 'Comportamiento', icon: Cpu },
    { id: 'defaults', label: 'Defaults', icon: Target },
    { id: 'memory', label: 'Memoria', icon: Brain },
  ];

  return (
    <div className="bg-white rounded-2xl border border-amber-100 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
        <h2 className="font-bold text-gray-900">{initial ? 'Editar robot' : 'Nuevo robot'}</h2>
        <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400"><X className="w-4 h-4" /></button>
      </div>

      {/* Section tabs */}
      <div className="flex border-b border-gray-100 px-6 gap-1 overflow-x-auto">
        {sections.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setActiveSection(id)}
            className="flex items-center gap-1.5 px-3 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all"
            style={{ borderBottomColor: activeSection === id ? '#f59e0b' : 'transparent', color: activeSection === id ? '#d97706' : '#9ca3af' }}
          >
            <Icon className="w-3.5 h-3.5" />{label}
            {id === 'memory' && initial?.id && memories.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-600 text-[10px] font-bold">{memories.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* IDENTITY */}
        {activeSection === 'identity' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre del robot <span className="text-red-400">*</span></label>
                <input autoFocus value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ej: Agente Redes Sociales Seguros" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tipo</label>
                <select value={form.robot_type} onChange={e => set('robot_type', e.target.value)} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-700 bg-white">
                  {ROBOT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Descripcion breve</label>
              <input value={form.description} onChange={e => set('description', e.target.value)} placeholder="Que tipo de contenido genera este robot?" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800" />
            </div>
          </div>
        )}

        {/* BEHAVIOR */}
        {activeSection === 'behavior' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Rol del agente</label>
              <p className="text-xs text-gray-400 mb-2">Como se presenta la IA al generar contenido.</p>
              <input value={form.role} onChange={e => set('role', e.target.value)} placeholder="Ej: Eres un experto en marketing de seguros con 15 anos de experiencia" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Objetivo de generacion</label>
              <input value={form.objective} onChange={e => set('objective', e.target.value)} placeholder="Ej: Generar contenido que convierta prospectos en clientes" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Prompt maestro</label>
              <p className="text-xs text-gray-400 mb-2">Instrucciones detalladas que guian todos los outputs. Sé especifico sobre tono, formato, restricciones y estilo.</p>
              <textarea
                value={form.master_prompt}
                onChange={e => set('master_prompt', e.target.value)}
                placeholder={`Ej:\n- Siempre incluye datos estadisticos reales.\n- Usa un tono cercano pero profesional.\n- Nunca uses lenguaje tecnico.\n- Siempre termina con una pregunta a la audiencia.\n- Usa emojis con moderacion (max 3 por post).`}
                rows={8}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 resize-none text-gray-800 font-mono"
              />
            </div>
          </div>
        )}

        {/* DEFAULTS */}
        {activeSection === 'defaults' && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-gray-700 mb-1">Redes y formatos por defecto</p>
              <p className="text-xs text-gray-400 mb-3">Al ejecutar este robot, estas redes y formatos se cargarán automáticamente.</p>
              <div className="space-y-3">
                {NETWORK_OPTIONS.map(({ id, label, Icon, color, bg }) => {
                  const active = form.default_platforms.includes(id);
                  return (
                    <div key={id} className="border border-gray-100 rounded-xl p-3 transition-all" style={{ backgroundColor: active ? bg : undefined }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" style={{ color }} />
                          <span className="text-sm font-semibold text-gray-800">{label}</span>
                        </div>
                        <button type="button" onClick={() => togglePlatform(id)}
                          className="w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0"
                          style={{ borderColor: active ? color : '#d1d5db', backgroundColor: active ? color : 'white' }}
                        >
                          {active && <Check className="w-3 h-3 text-white" />}
                        </button>
                      </div>
                      {active && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {FORMAT_OPTIONS[id]?.map(({ id: fid, label: flabel, dimensions }) => {
                            const sel = form.default_format_selections.some(s => s.network === id && s.format === fid);
                            return (
                              <button key={fid} type="button" onClick={() => toggleFormat(id, fid, dimensions)}
                                className="flex items-center gap-1 px-2 py-1 rounded-lg border-2 text-xs font-semibold transition-all"
                                style={{ borderColor: sel ? color : '#e5e7eb', backgroundColor: sel ? `${color}18` : 'white', color: sel ? color : '#6b7280' }}
                              >
                                <LayoutGrid className="w-3 h-3" />{flabel} <span className="text-gray-400 font-normal">{dimensions}</span>
                              </button>
                            );
                          })}
                          {CAROUSEL_NETWORKS.has(id) && (
                            <button type="button" onClick={() => toggleCarouselDefault(id)}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg border-2 text-xs font-semibold transition-all"
                              style={{ borderColor: isCarouselOnDefault(id) ? '#f59e0b' : '#e5e7eb', backgroundColor: isCarouselOnDefault(id) ? '#fffbeb' : 'white', color: isCarouselOnDefault(id) ? '#d97706' : '#9ca3af' }}
                            >
                              <Layers className="w-3 h-3" />
                              {isCarouselOnDefault(id) ? 'Carrusel activo' : 'Agregar Carrusel'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Objetivo por defecto</label>
              <p className="text-xs text-gray-400 mb-2">Se pre-llenará en el campo "Objetivo del contenido" al ejecutar este robot.</p>
              <textarea
                value={form.default_objective}
                onChange={e => set('default_objective', e.target.value)}
                placeholder="Ej: Generar leads de conductores de 25-45 años con auto propio"
                rows={3}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/30 resize-none text-gray-800"
              />
            </div>
          </div>
        )}

        {/* MEMORY */}
        {activeSection === 'memory' && (
          <div className="space-y-4">
            {!initial?.id ? (
              <div className="bg-gray-50 rounded-xl p-6 text-center">
                <Brain className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Guarda el robot primero para agregar memoria creativa.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-800">Memoria Creativa del Robot</p>
                    <p className="text-xs text-gray-400 mt-0.5">La IA usa esta memoria en cada generacion para aprender de lo que funciona.</p>
                  </div>
                  <button
                    onClick={() => setMemoryForm(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar
                  </button>
                </div>

                {memoryForm && (
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {MEMORY_TYPES.map(t => (
                        <button key={t.id} type="button" onClick={() => setMemType(t.id)}
                          className="px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all"
                          style={{ borderColor: memType === t.id ? t.color : '#e5e7eb', backgroundColor: memType === t.id ? t.bg : 'white', color: memType === t.id ? t.color : '#6b7280' }}
                        >{t.label}</button>
                      ))}
                    </div>
                    <input
                      value={memTitle} onChange={e => setMemTitle(e.target.value)}
                      placeholder="Titulo / Aprendizaje clave"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400/30 text-gray-800"
                    />
                    <textarea
                      value={memContent} onChange={e => setMemContent(e.target.value)}
                      placeholder="Describe el aprendizaje, que funciono, que evitar..."
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400/30 resize-none text-gray-800"
                    />
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => { setMemoryForm(false); setMemTitle(''); setMemContent(''); }} className="px-3 py-1.5 rounded-lg text-xs text-gray-500 hover:bg-gray-50">Cancelar</button>
                      <button onClick={saveMemory} disabled={!memTitle.trim() || savingMem}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-40 transition-colors"
                      >
                        {savingMem ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                        Guardar
                      </button>
                    </div>
                  </div>
                )}

                {loadingMemory ? (
                  <div className="flex items-center gap-2 text-gray-400 py-4">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cargando memoria...
                  </div>
                ) : memories.length === 0 ? (
                  <div className="bg-gray-50 rounded-xl p-6 text-center">
                    <Brain className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs text-gray-500">Sin memoria todavia. Los aprendizajes se agregan automaticamente cuando apruebas o rechazas contenido en la Biblioteca.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {memories.map(m => {
                      const t = MEMORY_TYPES.find(x => x.id === m.type) ?? MEMORY_TYPES[2];
                      const Icon = t.icon;
                      return (
                        <div key={m.id} className="flex items-start gap-3 bg-white border border-gray-100 rounded-xl p-3">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: t.bg }}>
                            <Icon className="w-3.5 h-3.5" style={{ color: t.color }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full" style={{ color: t.color, backgroundColor: t.bg }}>{t.label}</span>
                            <p className="text-xs font-semibold text-gray-800 mt-1">{m.title}</p>
                            {m.content && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{m.content}</p>}
                          </div>
                          <button onClick={() => deleteMemory(m.id)} className="p-1 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-50">
        <div className="flex gap-1 overflow-x-auto">
          {sections.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => setActiveSection(id)}
              className="text-xs px-2 py-1 rounded-lg transition-colors"
              style={{ backgroundColor: activeSection === id ? '#fffbeb' : 'transparent', color: activeSection === id ? '#d97706' : '#9ca3af' }}
            >{label}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={onCancel} className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">Cancelar</button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.name.trim() || saving}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 disabled:opacity-40 transition-colors"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            {saving ? 'Guardando...' : 'Guardar robot'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RobotCard({ robot, onEdit, onDelete, onSelect }: {
  robot: ContentRobot; onEdit: () => void; onDelete: () => void; onSelect: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 flex-1">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
              <Bot className="w-5 h-5 text-amber-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-gray-900">{robot.name}</p>
              {robot.robot_type && (
                <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-semibold">
                  {ROBOT_TYPES.find(t => t.value === robot.robot_type)?.label ?? robot.robot_type}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 ml-2">
            <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 hover:text-gray-700 transition-colors">
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {robot.description && <p className="text-xs text-gray-500 line-clamp-2 mb-3">{robot.description}</p>}

        {robot.default_platforms?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {robot.default_platforms.map(p => (
              <span key={p} className="text-[11px] px-2 py-0.5 bg-amber-50 rounded-full text-amber-700 font-medium capitalize">{p}</span>
            ))}
          </div>
        )}

        {robot.master_prompt && (
          <div className="mt-3 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
            <div className="flex items-center gap-1.5 mb-1">
              <MessageSquare className="w-3 h-3 text-gray-400" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Prompt maestro</span>
            </div>
            <p className="text-xs text-gray-600 line-clamp-2">{robot.master_prompt}</p>
          </div>
        )}
      </div>

      <div className="px-5 pb-5">
        <button
          onClick={onSelect}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', boxShadow: '0 4px 12px rgba(245,158,11,0.3)' }}
        >
          <Sparkles className="w-4 h-4" />
          Aplicar robot
        </button>
      </div>
    </div>
  );
}

export default function RobotsPage() {
  const router = useRouter();
  const [robots, setRobots] = useState<ContentRobot[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRobot, setEditingRobot] = useState<ContentRobot | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadRobots = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_robots').select('*').eq('user_id', user.id).order('name');
    setRobots(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadRobots(); }, [loadRobots]);

  async function handleSave(form: RobotFormData) {
    setSaving(true);
    setSaveError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); setSaveError('No autenticado'); return; }

    const slug = form.name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || `robot-${Date.now()}`;
    const payload = {
      name: form.name.trim(), slug,
      description: form.description.trim(),
      robot_type: form.robot_type || 'specialist',
      master_prompt: form.master_prompt.trim(),
      role: form.role.trim(),
      objective: form.objective.trim(),
      default_platforms: form.default_platforms,
      default_format_selections: form.default_format_selections,
      default_objective: form.default_objective.trim(),
      status: 'active',
    };

    let error: { message: string } | null = null;
    if (editingRobot) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase as any).from('content_robots').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editingRobot.id);
      error = res.error;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase as any).from('content_robots').insert({ ...payload, user_id: user.id });
      error = res.error;
    }

    if (error) { setSaveError(error.message); setSaving(false); return; }
    setShowForm(false);
    setEditingRobot(null);
    setSaving(false);
    await loadRobots();
  }

  async function handleDelete(id: string) {
    if (!confirm('Eliminar este robot?')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_robots').delete().eq('id', id);
    await loadRobots();
  }

  function handleSelect(robot: ContentRobot) {
    router.push(`/dashboard/content/generate?robotId=${robot.id}`);
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-5xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-50">
              <Bot className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Robots</h1>
              <p className="text-xs text-gray-400">Agentes IA con prompt maestro y memoria creativa</p>
            </div>
          </div>
          <button
            onClick={() => { setEditingRobot(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nuevo Robot
          </button>
        </div>
      </div>

      <div className="px-8 py-8 max-w-5xl">
        {showForm && (
          <div className="mb-6">
            <RobotForm
              initial={editingRobot}
              onSave={handleSave}
              onCancel={() => { setShowForm(false); setEditingRobot(null); setSaveError(null); }}
              saving={saving}
            />
            {saveError && (
              <div className="mt-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">{saveError}</div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 py-8">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando robots...
          </div>
        ) : robots.length === 0 && !showForm ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
              <Bot className="w-7 h-7 text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">Sin robots todavia</h2>
            <p className="text-sm text-gray-400 mb-6 max-w-xs">Crea agentes especializados con prompt maestro y memoria creativa para blogs, redes sociales, email marketing y mas.</p>
            <button
              onClick={() => { setEditingRobot(null); setShowForm(true); }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors"
            >
              <Plus className="w-4 h-4" /> Nuevo Robot
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {robots.map(robot => (
              <RobotCard
                key={robot.id}
                robot={robot}
                onEdit={() => { setEditingRobot(robot); setShowForm(true); }}
                onDelete={() => handleDelete(robot.id)}
                onSelect={() => handleSelect(robot)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
