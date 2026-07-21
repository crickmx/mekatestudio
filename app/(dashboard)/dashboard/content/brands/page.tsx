'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen, Plus, ArrowLeft, X, Check, Loader2, Trash2, Edit2,
  Phone, Palette, Tag, Megaphone, Globe, Mail, MessageCircle,
  Sparkles, MapPin, Share2, Upload, FolderOpen, Image,
  Layers, Crown, Eye, EyeOff, Search, RefreshCw, Star,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { ContentBrand } from '@/lib/supabase/types';

const supabase = createClient();

const TONE_OPTIONS = ['Profesional', 'Cercano', 'Divertido', 'Inspirador', 'Directo', 'Sofisticado', 'Educativo', 'Urgente'];
const STYLE_OPTIONS = ['Minimalista', 'Moderno', 'Clasico', 'Vibrante', 'Elegante', 'Casual', 'Corporativo', 'Artistico'];
const FONT_OPTIONS = ['Inter', 'Montserrat', 'Poppins', 'Raleway', 'Georgia', 'Merriweather', 'Playfair Display', 'Lato', 'Open Sans', 'Nunito'];
const SOCIAL_OPTIONS = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'X/Twitter', 'YouTube', 'Pinterest', 'Threads'];

type PaletteEntry = { hex: string; name: string; role: string };

type BrandFormData = {
  name: string; tagline: string; mission: string; description: string;
  tone: string; adjectives: string; keywords: string;
  visual_style: string; primary_color: string; secondary_color: string; accent_color: string;
  color_palette: PaletteEntry[];
  font_primary: string; font_secondary: string;
  logo_url: string; logo_dark_url: string; logo_icon_url: string;
  contact_phone: string; contact_email: string; contact_website: string;
  contact_whatsapp: string; contact_address: string;
  social_networks: string[]; services: string;
};

const defaultForm = (): BrandFormData => ({
  name: '', tagline: '', mission: '', description: '',
  tone: '', adjectives: '', keywords: '',
  visual_style: '', primary_color: '#1a1a2e', secondary_color: '#ffffff', accent_color: '#10b981',
  color_palette: [],
  font_primary: '', font_secondary: '',
  logo_url: '', logo_dark_url: '', logo_icon_url: '',
  contact_phone: '', contact_email: '', contact_website: '',
  contact_whatsapp: '', contact_address: '',
  social_networks: [], services: '',
});

function completeness(b: ContentBrand): number {
  const fields = [
    b.name, b.tagline, b.mission, b.tone, b.visual_style,
    b.primary_color, b.font_primary, b.logo_url,
    b.contact_email, b.contact_website,
    b.adjectives?.length, b.services?.length,
  ];
  const filled = fields.filter(Boolean).length;
  return Math.round((filled / fields.length) * 100);
}

function BrandCard({ brand, onEdit, onDelete, onSelect }: {
  brand: ContentBrand; onEdit: () => void; onDelete: () => void; onSelect: () => void;
}) {
  const pct = completeness(brand);
  const barColor = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
      <div className="h-1 w-full bg-gray-100">
        <div className="h-1 transition-all" style={{ width: `${pct}%`, backgroundColor: barColor }} />
      </div>

      <div className="p-5 flex-1">
        <div className="flex items-start gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-100"
            style={{ backgroundColor: brand.primary_color ? `${brand.primary_color}20` : '#f0fdf4' }}
          >
            {brand.logo_url ? (
              <img src={brand.logo_url} alt={brand.name} className="w-10 h-10 object-contain" />
            ) : (
              <BookOpen className="w-5 h-5" style={{ color: brand.primary_color || '#10b981' }} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-gray-900">{brand.name}</h3>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 hover:text-gray-700 transition-colors">
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {brand.tagline && <p className="text-xs text-gray-400 mt-0.5 truncate italic">"{brand.tagline}"</p>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 mb-3">
          {[brand.primary_color, brand.secondary_color, brand.accent_color].filter(Boolean).map((c, i) => (
            <div key={i} className="w-5 h-5 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: c }} />
          ))}
          {Array.isArray(brand.color_palette) && (brand.color_palette as Array<{hex: string}>).slice(0, 4).map((c, i) => (
            <div key={`p${i}`} className="w-4 h-4 rounded-full border border-white shadow-sm" style={{ backgroundColor: c.hex }} />
          ))}
          {brand.tone && <span className="text-xs text-gray-500 ml-1">· {brand.tone}</span>}
          {brand.visual_style && <span className="text-xs text-gray-400">· {brand.visual_style}</span>}
        </div>

        {brand.services?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {brand.services.slice(0, 3).map(s => (
              <span key={s} className="text-[11px] px-2 py-0.5 bg-gray-50 rounded-full text-gray-500 border border-gray-100">{s}</span>
            ))}
            {brand.services.length > 3 && (
              <span className="text-[11px] px-2 py-0.5 bg-gray-50 rounded-full text-gray-400 border border-gray-100">+{brand.services.length - 3}</span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mt-2">
          <span className="text-[11px] font-semibold" style={{ color: barColor }}>Perfil {pct}% completo</span>
        </div>
      </div>

      <div className="px-5 pb-5">
        <button
          onClick={onSelect}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 12px rgba(16,185,129,0.3)' }}
        >
          <Sparkles className="w-4 h-4" />
          Seleccionar para generar
        </button>
      </div>
    </div>
  );
}

// Section type: visual now covers both visual + design docs; contact covers contact + social
type Section = 'identity' | 'voice' | 'visual' | 'assets' | 'contact';

const ASSET_TYPES = [
  { value: 'mascot', label: 'Mascota', color: '#f59e0b' },
  { value: 'logo', label: 'Logo', color: '#3b82f6' },
  { value: 'icon', label: 'Icono', color: '#8b5cf6' },
  { value: 'illustration', label: 'Ilustracion', color: '#ec4899' },
  { value: 'pattern', label: 'Patron', color: '#14b8a6' },
  { value: 'background', label: 'Fondo', color: '#6366f1' },
  { value: 'character_pose', label: 'Personaje', color: '#f97316' },
  { value: 'graphic_element', label: 'Elemento grafico', color: '#10b981' },
  { value: 'shape', label: 'Forma', color: '#06b6d4' },
  { value: 'badge', label: 'Insignia', color: '#eab308' },
  { value: 'frame', label: 'Marco', color: '#a855f7' },
  { value: 'overlay', label: 'Overlay', color: '#64748b' },
  { value: 'texture', label: 'Textura', color: '#84cc16' },
  { value: 'sticker', label: 'Sticker', color: '#f43f5e' },
  { value: 'cta', label: 'CTA', color: '#059669' },
  { value: 'decoration', label: 'Decoracion', color: '#d946ef' },
  { value: 'photograph', label: 'Fotografia', color: '#0ea5e9' },
  { value: 'mockup', label: 'Mockup', color: '#78716c' },
  { value: 'approved_example', label: 'Ejemplo aprobado', color: '#22c55e' },
  { value: 'rejected_example', label: 'Ejemplo rechazado', color: '#ef4444' },
] as const;

type AssetType = typeof ASSET_TYPES[number]['value'];

interface BrandAssetRow {
  id: string;
  brand_id: string;
  user_id: string;
  asset_type: AssetType;
  name: string;
  description: string | null;
  storage_path: string;
  public_url: string;
  width_px: number | null;
  height_px: number | null;
  has_transparency: boolean;
  safe_margin_px: number;
  suggested_max_width_percent: number;
  suggested_positions: string[];
  layer_priority: number;
  tags: string[];
  is_primary: boolean;
  is_active: boolean;
  created_at: string;
}

function getAssetTypeInfo(type: string) {
  return ASSET_TYPES.find(t => t.value === type) ?? { value: type, label: type, color: '#6b7280' };
}

function BrandForm({ initial, onSave, onCancel, saving }: {
  initial?: ContentBrand | null; onSave: (data: BrandFormData) => void; onCancel: () => void; saving: boolean;
}) {
  const [form, setForm] = useState<BrandFormData>(initial ? {
    name: initial.name ?? '',
    tagline: initial.tagline ?? '',
    mission: initial.mission ?? '',
    description: (initial as Record<string, unknown>).description as string ?? '',
    tone: initial.tone ?? '',
    adjectives: initial.adjectives?.join(', ') ?? '',
    keywords: ((initial as Record<string, unknown>).keywords as string[])?.join(', ') ?? '',
    visual_style: initial.visual_style ?? '',
    primary_color: initial.primary_color ?? '#1a1a2e',
    secondary_color: initial.secondary_color ?? '#ffffff',
    accent_color: initial.accent_color ?? '#10b981',
    color_palette: (Array.isArray(initial.color_palette) ? initial.color_palette : []) as PaletteEntry[],
    font_primary: initial.font_primary ?? '',
    font_secondary: initial.font_secondary ?? '',
    logo_url: initial.logo_url ?? '',
    logo_dark_url: initial.logo_dark_url ?? '',
    logo_icon_url: initial.logo_icon_url ?? '',
    contact_phone: initial.contact_phone ?? '',
    contact_email: initial.contact_email ?? '',
    contact_website: initial.contact_website ?? '',
    contact_whatsapp: initial.contact_whatsapp ?? '',
    contact_address: initial.contact_address ?? '',
    social_networks: initial.social_networks ?? [],
    services: initial.services?.join(', ') ?? '',
  } : defaultForm());

  const [activeSection, setActiveSection] = useState<Section>('identity');

  // Logo file upload state
  const [logoUploading, setLogoUploading] = useState<'main' | 'dark' | 'icon' | null>(null);

  // General brand assets (design docs without type labels)
  const [assets, setAssets] = useState<Array<{ id: string; name: string; public_url: string; mime_type: string; storage_path: string }>>([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [assetUploading, setAssetUploading] = useState(false);

  // Smart asset library state
  const [libraryAssets, setLibraryAssets] = useState<BrandAssetRow[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryUploading, setLibraryUploading] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [assetFilterType, setAssetFilterType] = useState<string | null>(null);
  const [assetSearch, setAssetSearch] = useState('');

  useEffect(() => {
    if (!initial?.id) return;
    setAssetsLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from('brand_design_documents').select('*').eq('brand_id', initial.id).order('created_at', { ascending: false }).then(({ data }: { data: Array<{ id: string; name: string; description: string; public_url: string; mime_type: string; storage_path: string }> | null }) => {
      setAssets(data ?? []);
      setAssetsLoading(false);
    });
  }, [initial?.id]);

  useEffect(() => {
    if (!initial?.id) return;
    setLibraryLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any)
      .from('brand_asset_library')
      .select('*')
      .eq('brand_id', initial.id)
      .order('is_primary', { ascending: false })
      .order('asset_type')
      .order('created_at', { ascending: false })
      .then(({ data }: { data: BrandAssetRow[] | null }) => {
        setLibraryAssets(data ?? []);
        setLibraryLoading(false);
      });
  }, [initial?.id]);

  async function uploadLogo(file: File, slot: 'main' | 'dark' | 'icon') {
    if (!initial?.id || !file) return;
    setLogoUploading(slot);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const ext = file.name.split('.').pop() ?? 'png';
      const prefix = slot === 'main' ? 'logo' : slot === 'dark' ? 'logo-dark' : 'logo-icon';
      const path = `brand-logos/${user.id}/${initial.id}/${prefix}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('content-assets').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('content-assets').getPublicUrl(path);
      const url = urlData.publicUrl;
      const field = slot === 'main' ? 'logo_url' : slot === 'dark' ? 'logo_dark_url' : 'logo_icon_url';
      set(field, url);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('content_brands').update({ [field]: url }).eq('id', initial.id);
    } catch {
      // fail silently — user can retry
    } finally {
      setLogoUploading(null);
    }
  }

  async function uploadAsset(file: File) {
    if (!initial?.id || !file) return;
    setAssetUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const ext = file.name.split('.').pop() ?? 'bin';
      const path = `design-docs/${user.id}/${initial.id}/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('content-assets').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('content-assets').getPublicUrl(path);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: row } = await (supabase as any).from('brand_design_documents').insert({
        brand_id: initial.id,
        user_id: user.id,
        name: file.name,
        description: '',
        storage_path: path,
        public_url: urlData.publicUrl,
        mime_type: file.type,
        size_bytes: file.size,
      }).select().single();
      if (row) setAssets(prev => [row, ...prev]);
    } catch {
      // fail silently — user can retry
    } finally {
      setAssetUploading(false);
    }
  }

  async function deleteAsset(assetId: string, storagePath: string) {
    await supabase.storage.from('content-assets').remove([storagePath]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('brand_design_documents').delete().eq('id', assetId);
    setAssets(prev => prev.filter(a => a.id !== assetId));
  }

  async function loadLibraryAssets() {
    if (!initial?.id) return;
    setLibraryLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('brand_asset_library')
      .select('*')
      .eq('brand_id', initial.id)
      .eq('is_active', true)
      .order('is_primary', { ascending: false })
      .order('asset_type')
      .order('created_at', { ascending: false });
    setLibraryAssets(data ?? []);
    setLibraryLoading(false);
  }

  async function handleLibraryUpload(files: FileList) {
    if (!initial?.id) return;
    setLibraryUploading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLibraryUploading(false); toast.error('Debes iniciar sesion para subir assets'); return; }

    let successCount = 0;
    let lastError = '';
    for (const file of Array.from(files)) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('brandId', initial.id);
        fd.append('brandName', initial.name || 'Brand');

        const res = await fetch('/api/brand-assets', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.access_token}` },
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          lastError = json.error || `HTTP ${res.status}`;
          console.error('[asset-upload] api error:', lastError);
          continue;
        }
        successCount++;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Unknown error';
        console.error('[asset-upload] unexpected error:', err);
      }
    }
    setLibraryUploading(false);
    if (successCount > 0) {
      toast.success(`${successCount} asset${successCount > 1 ? 's' : ''} subido${successCount > 1 ? 's' : ''} correctamente`);
      await loadLibraryAssets();
    } else {
      toast.error(lastError ? `Error: ${lastError}` : 'No se pudieron subir los assets. Intenta de nuevo.');
    }
  }

  async function classifyExistingDocs() {
    if (!initial?.id) return;
    setClassifying(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setClassifying(false); return; }

    const existingUrls = new Set(libraryAssets.map(a => a.public_url));
    const unclassified = assets.filter(d =>
      d.mime_type?.startsWith('image/') && !existingUrls.has(d.public_url)
    );

    for (const doc of unclassified.slice(0, 10)) {
      try {
        await fetch('/api/brand-assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brandId: initial.id,
            userId: user.id,
            imageUrl: doc.public_url,
            storagePath: doc.storage_path,
            brandName: form.name || 'Brand',
          }),
        });
      } catch {
        // continue
      }
    }
    setClassifying(false);
    await loadLibraryAssets();
  }

  async function toggleLibraryPrimary(asset: BrandAssetRow) {
    if (!asset.is_primary) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from('brand_asset_library')
        .update({ is_primary: false })
        .eq('brand_id', asset.brand_id)
        .eq('asset_type', asset.asset_type);
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('brand_asset_library')
      .update({ is_primary: !asset.is_primary })
      .eq('id', asset.id);
    await loadLibraryAssets();
  }

  async function toggleLibraryActive(asset: BrandAssetRow) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('brand_asset_library')
      .update({ is_active: !asset.is_active })
      .eq('id', asset.id);
    await loadLibraryAssets();
  }

  async function deleteLibraryAsset(asset: BrandAssetRow) {
    if (!confirm('Eliminar este asset permanentemente?')) return;
    await supabase.storage.from('content-assets').remove([asset.storage_path]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('brand_asset_library').delete().eq('id', asset.id);
    await loadLibraryAssets();
  }

  async function changeLibraryType(asset: BrandAssetRow, newType: AssetType) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('brand_asset_library')
      .update({ asset_type: newType })
      .eq('id', asset.id);
    await loadLibraryAssets();
  }

  const filteredLibraryAssets = libraryAssets.filter(a => {
    if (assetFilterType && a.asset_type !== assetFilterType) return false;
    if (assetSearch && !a.name.toLowerCase().includes(assetSearch.toLowerCase()) && !a.description?.toLowerCase().includes(assetSearch.toLowerCase())) return false;
    return true;
  });

  const libraryTypeCounts = libraryAssets.reduce<Record<string, number>>((acc, a) => {
    acc[a.asset_type] = (acc[a.asset_type] ?? 0) + 1;
    return acc;
  }, {});

  const set = (field: keyof BrandFormData, val: string | string[]) =>
    setForm(f => ({ ...f, [field]: val }));

  function toggleSocial(s: string) {
    setForm(f => ({
      ...f,
      social_networks: f.social_networks.includes(s)
        ? f.social_networks.filter(x => x !== s)
        : [...f.social_networks, s],
    }));
  }

  const sections: Array<{ id: Section; label: string; icon: React.ElementType }> = [
    { id: 'identity', label: 'Identidad', icon: Tag },
    { id: 'voice', label: 'Voz', icon: Megaphone },
    { id: 'visual', label: 'Visual', icon: Palette },
    { id: 'assets', label: 'Assets', icon: Layers },
    { id: 'contact', label: 'Contacto y Social', icon: Phone },
  ];

  return (
    <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
        <h2 className="font-bold text-gray-900">{initial ? 'Editar marca' : 'Nueva marca'}</h2>
        <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-gray-50 text-gray-400"><X className="w-4 h-4" /></button>
      </div>

      {/* Section tabs */}
      <div className="flex border-b border-gray-100 px-6 gap-1 overflow-x-auto">
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveSection(id)}
            className="flex items-center gap-1.5 px-3 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all"
            style={{
              borderBottomColor: activeSection === id ? '#10b981' : 'transparent',
              color: activeSection === id ? '#059669' : '#9ca3af',
            }}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* IDENTITY */}
        {activeSection === 'identity' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Nombre <span className="text-red-400">*</span></label>
                <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ej: Mekate Studio" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tagline</label>
                <input value={form.tagline} onChange={e => set('tagline', e.target.value)} placeholder="Ej: Diseno que conecta" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Mision / Proposito</label>
              <textarea value={form.mission} onChange={e => set('mission', e.target.value)} placeholder="Para que existe esta marca? Cual es su promesa principal?" rows={3} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Descripcion de la empresa</label>
              <textarea value={form.description} onChange={e => set('description', e.target.value)} placeholder="Breve descripcion del negocio, historia, que hace, a quien sirve..." rows={3} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Servicios / Productos (separados por coma)</label>
              <input value={form.services} onChange={e => set('services', e.target.value)} placeholder="Ej: Seguros de auto, Seguros de vida, Seguros de gastos medicos" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
            </div>
          </div>
        )}

        {/* VOICE */}
        {activeSection === 'voice' && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Tono de comunicacion</label>
              <div className="flex flex-wrap gap-2">
                {TONE_OPTIONS.map(t => (
                  <button key={t} type="button" onClick={() => set('tone', form.tone === t ? '' : t)}
                    className="px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                    style={{ borderColor: form.tone === t ? '#10b981' : '#e5e7eb', backgroundColor: form.tone === t ? '#ecfdf5' : 'white', color: form.tone === t ? '#059669' : '#6b7280' }}
                  >{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Adjetivos de marca (separados por coma)</label>
              <input value={form.adjectives} onChange={e => set('adjectives', e.target.value)} placeholder="Ej: confiable, innovador, cercano, moderno" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Palabras clave del sector (separadas por coma)</label>
              <input value={form.keywords} onChange={e => set('keywords', e.target.value)} placeholder="Ej: proteccion familiar, tranquilidad, futuro seguro" className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
              <p className="text-xs text-gray-400 mt-1">La IA usara estas palabras clave para mantener coherencia en el vocabulario.</p>
            </div>
          </div>
        )}

        {/* VISUAL — colors, fonts, logos (file upload), brand assets */}
        {activeSection === 'visual' && (
          <div className="space-y-6">
            {/* Style */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Estilo visual</label>
              <div className="flex flex-wrap gap-2">
                {STYLE_OPTIONS.map(s => (
                  <button key={s} type="button" onClick={() => set('visual_style', form.visual_style === s ? '' : s)}
                    className="px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                    style={{ borderColor: form.visual_style === s ? '#3b82f6' : '#e5e7eb', backgroundColor: form.visual_style === s ? '#eff6ff' : 'white', color: form.visual_style === s ? '#2563eb' : '#6b7280' }}
                  >{s}</button>
                ))}
              </div>
            </div>

            {/* Colors — main 3 + extended palette */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1.5"><Palette className="w-3.5 h-3.5" /> Colores de marca</label>
              <div className="grid grid-cols-3 gap-3 mb-3">
                {([['primary_color', 'Color principal'], ['secondary_color', 'Color secundario'], ['accent_color', 'Color acento']] as const).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">{label}</label>
                    <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-xl">
                      <input type="color" value={form[key]} onChange={e => set(key, e.target.value)} className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent" />
                      <span className="text-xs text-gray-500 font-mono">{form[key]}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Extended palette */}
              <div className="border border-gray-100 rounded-xl p-3 bg-gray-50/50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-semibold text-gray-500">Paleta extendida (colores de apoyo)</span>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, color_palette: [...prev.color_palette, { hex: '#cccccc', name: '', role: '' }] }))}
                    className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 transition-colors"
                  >
                    <Plus className="w-3 h-3" /> Agregar color
                  </button>
                </div>
                {form.color_palette.length === 0 && (
                  <p className="text-[11px] text-gray-400 py-2">Agrega colores adicionales que la IA usara para crear variedad en los disenos.</p>
                )}
                <div className="space-y-2">
                  {form.color_palette.map((entry, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-white rounded-lg px-2.5 py-2 border border-gray-100">
                      <input
                        type="color"
                        value={entry.hex}
                        onChange={e => {
                          const updated = [...form.color_palette];
                          updated[idx] = { ...updated[idx], hex: e.target.value };
                          setForm(prev => ({ ...prev, color_palette: updated }));
                        }}
                        className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent flex-shrink-0"
                      />
                      <span className="text-[10px] font-mono text-gray-400 w-16 flex-shrink-0">{entry.hex}</span>
                      <input
                        placeholder="Nombre (ej: Dorado)"
                        value={entry.name}
                        onChange={e => {
                          const updated = [...form.color_palette];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setForm(prev => ({ ...prev, color_palette: updated }));
                        }}
                        className="flex-1 text-xs px-2 py-1 border border-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-300 text-gray-700 min-w-0"
                      />
                      <input
                        placeholder="Rol (ej: fondos, acentos)"
                        value={entry.role}
                        onChange={e => {
                          const updated = [...form.color_palette];
                          updated[idx] = { ...updated[idx], role: e.target.value };
                          setForm(prev => ({ ...prev, color_palette: updated }));
                        }}
                        className="flex-1 text-xs px-2 py-1 border border-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-300 text-gray-700 min-w-0"
                      />
                      <button
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, color_palette: prev.color_palette.filter((_, i) => i !== idx) }))}
                        className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors flex-shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Fonts */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tipografia principal</label>
                <select value={form.font_primary} onChange={e => set('font_primary', e.target.value)} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-700 bg-white">
                  <option value="">Seleccionar...</option>
                  {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tipografia secundaria</label>
                <select value={form.font_secondary} onChange={e => set('font_secondary', e.target.value)} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-700 bg-white">
                  <option value="">Seleccionar...</option>
                  {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>

            {/* Logo uploads — 3 named variant slots */}
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-1 flex items-center gap-1.5"><Image className="w-3.5 h-3.5" /> Logotipos</p>
              <p className="text-[11px] text-gray-400 mb-3">Sube varias versiones del logo. La IA seleccionara automaticamente la version adecuada segun el fondo y formato de cada diseno.</p>
              {!initial?.id && (
                <p className="text-xs text-gray-400 mb-3">Guarda la marca primero para poder subir archivos de logo.</p>
              )}
              <div className="grid grid-cols-3 gap-3">
                {([
                  ['main', 'Logo principal', 'Version a color para fondos claros', form.logo_url] as const,
                  ['dark', 'Logo fondo oscuro', 'Version blanca/clara para fondos oscuros', form.logo_dark_url] as const,
                  ['icon', 'Icono / Isotipo', 'Simbolo compacto sin texto', form.logo_icon_url] as const,
                ]).map(([slot, label, hint, currentUrl]) => (
                  <div key={slot} className="border border-dashed border-gray-200 rounded-xl p-3 flex flex-col items-center gap-2 text-center">
                    {currentUrl ? (
                      <img src={currentUrl} alt={label} className="h-14 w-full object-contain rounded-lg mb-1" />
                    ) : (
                      <div className="w-full h-14 bg-gray-50 rounded-lg flex items-center justify-center mb-1">
                        <Image className="w-5 h-5 text-gray-300" />
                      </div>
                    )}
                    <p className="text-[11px] font-semibold text-gray-600">{label}</p>
                    <p className="text-[10px] text-gray-400 leading-tight">{hint}</p>
                    {initial?.id && (
                      <label className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors">
                        {logoUploading === slot ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                        {logoUploading === slot ? 'Subiendo...' : 'Subir'}
                        <input type="file" className="hidden" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={logoUploading !== null} onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f, slot); e.target.value = ''; }} />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Brand assets — no type labels, single folder */}
            <div>
              <p className="text-xs font-semibold text-gray-600 mb-1 flex items-center gap-1.5"><FolderOpen className="w-3.5 h-3.5" /> Material de marca</p>
              <p className="text-xs text-gray-400 mb-3">Sube imagenes de referencia, ejemplos de diseno u otro material. La IA los usara para mantener consistencia visual.</p>

              {initial?.id ? (
                <div className="mb-3">
                  <label className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold cursor-pointer transition-colors w-fit">
                    {assetUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    {assetUploading ? 'Subiendo...' : 'Subir archivo'}
                    <input type="file" className="hidden" accept="image/*,.pdf" disabled={assetUploading} onChange={e => { const f = e.target.files?.[0]; if (f) uploadAsset(f); e.target.value = ''; }} />
                  </label>
                  <p className="text-[10px] text-gray-400 mt-1">PNG, JPG, PDF. Max 10 MB.</p>
                </div>
              ) : (
                <p className="text-xs text-gray-400 mb-3">Guarda la marca primero para poder subir archivos.</p>
              )}

              {assetsLoading ? (
                <div className="flex items-center gap-2 text-gray-400 text-xs"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Cargando...</div>
              ) : assets.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {assets.map(asset => (
                    <div key={asset.id} className="relative group rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
                      {asset.mime_type.startsWith('image/') ? (
                        <img src={asset.public_url} alt={asset.name} className="w-full h-20 object-cover" />
                      ) : (
                        <div className="w-full h-20 flex items-center justify-center bg-red-50">
                          <span className="text-[10px] text-red-400 font-semibold uppercase">{asset.mime_type.split('/').pop()}</span>
                        </div>
                      )}
                      <div className="p-1.5 flex items-center justify-between gap-1">
                        <a href={asset.public_url} target="_blank" rel="noreferrer" className="text-[10px] text-gray-500 truncate hover:text-emerald-600 transition-colors flex-1">{asset.name}</a>
                        <button type="button" onClick={() => deleteAsset(asset.id, asset.storage_path)} className="p-0.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : initial?.id ? (
                <div className="text-center py-5 text-gray-300 border border-dashed border-gray-200 rounded-xl">
                  <FolderOpen className="w-7 h-7 mx-auto mb-1" />
                  <p className="text-xs">Sin archivos</p>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* ASSETS — Smart Brand Asset Library */}
        {activeSection === 'assets' && (
          <div className="space-y-5">
            {!initial?.id ? (
              <div className="text-center py-10 text-gray-400">
                <Layers className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                <p className="text-sm font-medium text-gray-600 mb-1">Guarda la marca primero</p>
                <p className="text-xs">Necesitas crear la marca para poder subir assets a la biblioteca inteligente.</p>
              </div>
            ) : (
              <>
                {/* Header bar */}
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-1">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-50">
                      <Layers className="w-4 h-4 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900">Biblioteca Inteligente de Assets</p>
                      <p className="text-[10px] text-gray-400">La IA reutilizara estos assets en las composiciones. Nunca los redibujara.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={classifyExistingDocs}
                    disabled={classifying || assets.length === 0}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 transition-colors border border-amber-200"
                  >
                    {classifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    {classifying ? 'Clasificando...' : 'Auto-clasificar material'}
                  </button>
                  <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors cursor-pointer">
                    {libraryUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    {libraryUploading ? 'Subiendo...' : 'Subir Assets'}
                    <input
                      type="file"
                      className="hidden"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      multiple
                      disabled={libraryUploading}
                      onChange={e => { if (e.target.files?.length) handleLibraryUpload(e.target.files); e.target.value = ''; }}
                    />
                  </label>
                </div>

                {/* Search + type filter */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative flex-1 max-w-[200px]">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      value={assetSearch}
                      onChange={e => setAssetSearch(e.target.value)}
                      placeholder="Buscar..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-amber-300/40 text-gray-700 bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setAssetFilterType(null)}
                      className={`px-2.5 py-1.5 rounded-md text-[10px] font-bold transition-all border ${
                        !assetFilterType ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      Todos ({libraryAssets.length})
                    </button>
                    {ASSET_TYPES.filter(t => libraryTypeCounts[t.value]).map(t => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setAssetFilterType(assetFilterType === t.value ? null : t.value)}
                        className="px-2.5 py-1.5 rounded-md text-[10px] font-bold transition-all border"
                        style={{
                          backgroundColor: assetFilterType === t.value ? `${t.color}15` : 'white',
                          color: assetFilterType === t.value ? t.color : '#6b7280',
                          borderColor: assetFilterType === t.value ? `${t.color}40` : '#e5e7eb',
                        }}
                      >
                        {t.label} ({libraryTypeCounts[t.value]})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Asset grid */}
                {libraryLoading ? (
                  <div className="flex items-center justify-center py-10 text-gray-400 gap-2 text-xs">
                    <Loader2 className="w-4 h-4 animate-spin" /> Cargando assets...
                  </div>
                ) : filteredLibraryAssets.length === 0 ? (
                  <div className="border border-dashed border-gray-200 rounded-xl p-10 flex flex-col items-center justify-center text-center">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-3">
                      <Image className="w-6 h-6 text-amber-400" />
                    </div>
                    <p className="text-sm font-bold text-gray-700 mb-1">
                      {libraryAssets.length === 0 ? 'Sin assets clasificados' : 'Sin resultados'}
                    </p>
                    <p className="text-[11px] text-gray-400 max-w-sm mb-4">
                      {libraryAssets.length === 0
                        ? 'Sube mascotas, logos, iconos, ilustraciones y elementos de tu marca. La IA los clasificara automaticamente y los reutilizara en cada composicion.'
                        : 'No se encontraron assets con los filtros actuales.'
                      }
                    </p>
                    {libraryAssets.length === 0 && assets.length > 0 && (
                      <button
                        type="button"
                        onClick={classifyExistingDocs}
                        disabled={classifying}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors border border-amber-200"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Importar y clasificar material existente ({assets.filter(a => a.mime_type.startsWith('image/')).length} imagenes)
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {filteredLibraryAssets.map(asset => {
                      const typeInfo = getAssetTypeInfo(asset.asset_type);
                      return (
                        <div key={asset.id} className={`group relative bg-white rounded-xl border overflow-hidden transition-all hover:shadow-md ${asset.is_active ? 'border-gray-100' : 'border-red-100 opacity-60'}`}>
                          <div className="relative aspect-square bg-gray-50 overflow-hidden">
                            <img src={asset.public_url} alt={asset.name} className="w-full h-full object-contain p-1.5" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                              <button type="button" onClick={() => toggleLibraryPrimary(asset)} className={`p-1.5 rounded-lg transition-colors ${asset.is_primary ? 'bg-amber-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'}`} title={asset.is_primary ? 'Principal' : 'Marcar principal'}>
                                <Crown className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => toggleLibraryActive(asset)} className="p-1.5 rounded-lg bg-white/20 text-white hover:bg-white/30 transition-colors" title={asset.is_active ? 'Desactivar' : 'Activar'}>
                                {asset.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button type="button" onClick={() => deleteLibraryAsset(asset)} className="p-1.5 rounded-lg bg-white/20 text-white hover:bg-red-500/80 transition-colors" title="Eliminar">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {asset.is_primary && (
                              <div className="absolute top-1.5 right-1.5 bg-amber-500 text-white px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5">
                                <Star className="w-2 h-2" /> Principal
                              </div>
                            )}
                          </div>
                          <div className="p-2">
                            <p className="text-[11px] font-semibold text-gray-900 truncate">{asset.name}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <select
                                value={asset.asset_type}
                                onChange={e => changeLibraryType(asset, e.target.value as AssetType)}
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded border-0 appearance-none cursor-pointer focus:outline-none"
                                style={{ backgroundColor: `${typeInfo.color}15`, color: typeInfo.color }}
                              >
                                {ASSET_TYPES.map(t => (
                                  <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                              </select>
                              {asset.has_transparency && (
                                <span className="text-[9px] text-gray-400 bg-gray-50 px-1 rounded">PNG</span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Summary */}
                {libraryAssets.length > 0 && (
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      {ASSET_TYPES.filter(t => libraryTypeCounts[t.value]).map(t => (
                        <div key={t.value} className="flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-gray-100">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: t.color }} />
                          <span className="text-[10px] text-gray-600">{t.label}</span>
                          <span className="text-[10px] font-bold text-gray-900">{libraryTypeCounts[t.value]}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-2">Los assets marcados como "Principal" tienen prioridad en las composiciones generadas por IA.</p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* CONTACT + SOCIAL — merged */}
        {activeSection === 'contact' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {([
                ['contact_phone', 'Telefono', '+52 55 1234 5678', Phone],
                ['contact_whatsapp', 'WhatsApp', '+52 55 1234 5678', MessageCircle],
                ['contact_email', 'Email', 'hola@marca.com', Mail],
                ['contact_website', 'Sitio web', 'https://marca.com', Globe],
              ] as const).map(([field, label, ph, Icon]) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-gray-600 mb-1 flex items-center gap-1"><Icon className="w-3 h-3" />{label}</label>
                  <input value={form[field]} onChange={e => set(field, e.target.value)} placeholder={ph} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" />Direccion</label>
              <textarea value={form.contact_address} onChange={e => set('contact_address', e.target.value)} placeholder="Ciudad, Estado, Pais..." rows={2} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800" />
            </div>

            <div className="border-t border-gray-100 pt-4">
              <label className="block text-xs font-semibold text-gray-600 mb-2 flex items-center gap-1.5"><Share2 className="w-3.5 h-3.5" />Redes sociales activas</label>
              <div className="flex flex-wrap gap-2">
                {SOCIAL_OPTIONS.map(s => {
                  const on = form.social_networks.includes(s);
                  return (
                    <button key={s} type="button" onClick={() => toggleSocial(s)}
                      className="px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                      style={{ borderColor: on ? '#3b82f6' : '#e5e7eb', backgroundColor: on ? '#eff6ff' : 'white', color: on ? '#2563eb' : '#6b7280' }}
                    >
                      {on && <Check className="w-3 h-3 inline mr-1" />}{s}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-2">La IA ajustara el tono y formato del contenido segun las redes activas.</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-50">
        <div className="flex gap-2 overflow-x-auto">
          {sections.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => setActiveSection(id)}
              className="text-xs px-2 py-1 rounded-lg transition-colors"
              style={{ backgroundColor: activeSection === id ? '#ecfdf5' : 'transparent', color: activeSection === id ? '#059669' : '#9ca3af' }}
            >{label}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={onCancel} className="px-4 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition-colors">Cancelar</button>
          <button
            onClick={() => onSave(form)}
            disabled={!form.name.trim() || saving}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 transition-colors"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            {saving ? 'Guardando...' : 'Guardar marca'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BrandsPage() {
  const router = useRouter();
  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBrand, setEditingBrand] = useState<ContentBrand | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadBrands = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brands').select('*').eq('user_id', user.id).order('name');
    setBrands(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadBrands(); }, [loadBrands]);

  async function handleSave(form: BrandFormData) {
    setSaving(true);
    setSaveError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); setSaveError('No autenticado'); return; }

    const slug = form.name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || `brand-${Date.now()}`;

    const payload = {
      name: form.name.trim(),
      slug,
      tagline: form.tagline.trim(),
      mission: form.mission.trim(),
      tone: form.tone,
      adjectives: form.adjectives.split(',').map(a => a.trim()).filter(Boolean),
      visual_style: form.visual_style,
      primary_color: form.primary_color,
      secondary_color: form.secondary_color,
      accent_color: form.accent_color,
      color_palette: form.color_palette.filter(c => c.hex),
      font_primary: form.font_primary,
      font_secondary: form.font_secondary,
      logo_url: form.logo_url.trim(),
      logo_dark_url: form.logo_dark_url.trim(),
      logo_icon_url: form.logo_icon_url.trim(),
      contact_phone: form.contact_phone.trim(),
      contact_email: form.contact_email.trim(),
      contact_website: form.contact_website.trim(),
      contact_whatsapp: form.contact_whatsapp.trim(),
      contact_address: form.contact_address.trim(),
      social_networks: form.social_networks,
      services: form.services.split(',').map(s => s.trim()).filter(Boolean),
      status: 'active',
    };

    let error: { message: string } | null = null;
    if (editingBrand) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase as any).from('content_brands').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editingBrand.id);
      error = res.error;
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (supabase as any).from('content_brands').insert({ ...payload, user_id: user.id });
      error = res.error;
    }

    if (error) { setSaveError(error.message); setSaving(false); return; }

    setShowForm(false);
    setEditingBrand(null);
    setSaving(false);
    await loadBrands();
  }

  async function handleDelete(id: string) {
    if (!confirm('Eliminar esta marca?')) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('content_brands').delete().eq('id', id);
    await loadBrands();
  }

  function handleSelect(brand: ContentBrand) {
    router.push(`/dashboard/content/generate?brandId=${brand.id}`);
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-5xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-blue-50">
              <BookOpen className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Marcas</h1>
              <p className="text-xs text-gray-400">Define el perfil completo de cada marca para generacion de contenido con IA</p>
            </div>
          </div>
          <button
            onClick={() => { setEditingBrand(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-500 hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Nueva Marca
          </button>
        </div>
      </div>

      <div className="px-8 py-8 max-w-5xl">
        {showForm && (
          <div className="mb-6">
            <BrandForm
              initial={editingBrand}
              onSave={handleSave}
              onCancel={() => { setShowForm(false); setEditingBrand(null); setSaveError(null); }}
              saving={saving}
            />
            {saveError && (
              <div className="mt-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">{saveError}</div>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 py-8">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando marcas...
          </div>
        ) : brands.length === 0 && !showForm ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
              <BookOpen className="w-7 h-7 text-blue-400" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">Sin marcas todavia</h2>
            <p className="text-sm text-gray-400 mb-6 max-w-xs">Define la identidad visual, voz y personalidad de cada marca para que la IA genere contenido consistente.</p>
            <button
              onClick={() => { setEditingBrand(null); setShowForm(true); }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-500 hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-4 h-4" /> Nueva Marca
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {brands.map(brand => (
              <BrandCard
                key={brand.id}
                brand={brand}
                onEdit={() => { setEditingBrand(brand); setShowForm(true); }}
                onDelete={() => handleDelete(brand.id)}
                onSelect={() => handleSelect(brand)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
