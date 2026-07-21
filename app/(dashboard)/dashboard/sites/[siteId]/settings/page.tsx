'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Save, Trash2, Globe, AlertCircle, CheckCircle,
  Palette, Image as ImageIcon, Type, Megaphone, Plus, X, Sparkles,
  Upload, FileImage, Loader2, FolderOpen,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useSites } from '@/lib/hooks/use-sites';
import { normalizeDomain, isValidDomain, isReservedDomain } from '@/lib/domain/utils';
import { siteBaseUrl } from '@/lib/domain/urls';
import { toast } from 'sonner';
import type { Site } from '@/lib/supabase/types';
import type { BrandFileRow } from '@/lib/supabase/types';
import type { BrandAssets, BrandColor } from '@/lib/brand/types';
import { defaultBrandAssets } from '@/lib/brand/types';
import { useAuth } from '@/lib/auth/context';

function toSlug(str: string) {
  return str.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
}

const COLOR_ROLE_LABELS: Record<BrandColor['role'], string> = {
  primary: 'Principal', secondary: 'Secundario', accent: 'Acento',
  neutral: 'Neutro', background: 'Fondo', text: 'Texto', other: 'Otro',
};

const TONE_OPTIONS = ['Profesional', 'Confiable', 'Innovador', 'Cercano', 'Premium', 'Dinámico', 'Técnico', 'Amigable', 'Formal', 'Inspirador'];
const STYLE_OPTIONS = ['Minimalista moderno', 'Corporativo premium', 'Tecnológico / Futurista', 'Cálido y humano', 'Bold y enérgico', 'Elegante y sofisticado', 'Fresco y colorido', 'Editorial / Tipográfico'];
const FONT_SUGGESTIONS = ['Inter', 'Geist', 'Montserrat', 'Poppins', 'Raleway', 'Nunito', 'Lato', 'Source Sans Pro', 'Playfair Display', 'DM Sans'];

const ACCEPTED_MIME = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/svg+xml', 'image/avif', 'application/pdf'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageMime(mime: string) {
  return mime.startsWith('image/');
}

// ── File drop zone ─────────────────────────────────────────────────────────────
interface DropZoneProps {
  siteId: string;
  userId: string;
  onUploaded: (files: BrandFileRow[]) => void;
}

function FileDropZone({ siteId, userId, onUploaded }: DropZoneProps) {
  const supabase = createClient();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ name: string; done: boolean; error?: string }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFiles = useCallback(async (files: File[]) => {
    const valid = files.filter(f => {
      if (!ACCEPTED_MIME.includes(f.type)) { toast.error(`${f.name}: tipo no soportado`); return false; }
      if (f.size > MAX_FILE_SIZE) { toast.error(`${f.name}: excede 10 MB`); return false; }
      return true;
    });
    if (!valid.length) return;

    setUploading(true);
    setProgress(valid.map(f => ({ name: f.name, done: false })));

    const results: BrandFileRow[] = [];

    await Promise.all(valid.map(async (file, i) => {
      const ext = file.name.split('.').pop() ?? 'bin';
      const storagePath = `${userId}/${siteId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: uploadErr } = await (supabase as any).storage
        .from('brand-assets')
        .upload(storagePath, file, { contentType: file.type, upsert: false });

      if (uploadErr) {
        setProgress(p => p.map((x, idx) => idx === i ? { ...x, done: true, error: uploadErr.message } : x));
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: urlData } = (supabase as any).storage
        .from('brand-assets')
        .getPublicUrl(storagePath);

      const publicUrl = urlData?.publicUrl ?? '';

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: row, error: dbErr } = await (supabase as any)
        .from('brand_files')
        .insert({
          site_id: siteId,
          user_id: userId,
          filename: file.name,
          storage_path: storagePath,
          public_url: publicUrl,
          mime_type: file.type,
          size_bytes: file.size,
        })
        .select()
        .maybeSingle();

      if (dbErr || !row) {
        setProgress(p => p.map((x, idx) => idx === i ? { ...x, done: true, error: dbErr?.message ?? 'Error DB' } : x));
        return;
      }

      results.push(row as BrandFileRow);
      setProgress(p => p.map((x, idx) => idx === i ? { ...x, done: true } : x));
    }));

    if (results.length) {
      onUploaded(results);
      toast.success(`${results.length} archivo${results.length > 1 ? 's' : ''} subido${results.length > 1 ? 's' : ''}`);
    }
    setUploading(false);
    setTimeout(() => setProgress([]), 2000);
  }, [supabase, siteId, userId, onUploaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) uploadFiles(files);
  }, [uploadFiles]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) uploadFiles(files);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center gap-3 py-10 px-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer select-none
          ${dragging ? 'border-gray-800 bg-gray-50 scale-[1.01]' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/60'}
          ${uploading ? 'pointer-events-none opacity-70' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_MIME.join(',')}
          className="hidden"
          onChange={handleInput}
        />

        {uploading ? (
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        ) : dragging ? (
          <Upload className="w-8 h-8 text-gray-700" />
        ) : (
          <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center">
            <FolderOpen className="w-6 h-6 text-gray-400" />
          </div>
        )}

        <div className="text-center">
          <p className="text-sm font-semibold text-gray-700">
            {dragging ? 'Suelta los archivos aquí' : uploading ? 'Subiendo...' : 'Arrastra archivos o haz clic para seleccionar'}
          </p>
          <p className="text-xs text-gray-400 mt-1">PNG, JPG, SVG, GIF, WEBP, PDF · máx 10 MB por archivo</p>
        </div>

        {dragging && (
          <div className="absolute inset-0 rounded-2xl pointer-events-none ring-2 ring-gray-800 ring-inset" />
        )}
      </div>

      {/* Upload progress */}
      {progress.length > 0 && (
        <div className="space-y-1.5">
          {progress.map((p, i) => (
            <div key={i} className="flex items-center gap-2.5 px-3 py-2 bg-gray-50 rounded-xl text-xs">
              {p.done
                ? p.error
                  ? <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                  : <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                : <Loader2 className="w-3.5 h-3.5 text-gray-400 animate-spin flex-shrink-0" />
              }
              <span className={`flex-1 truncate font-medium ${p.error ? 'text-red-500' : 'text-gray-700'}`}>{p.name}</span>
              {p.error && <span className="text-red-400 text-xs">{p.error}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Brand file gallery ─────────────────────────────────────────────────────────
function BrandFileGallery({ files, onDelete }: { files: BrandFileRow[]; onDelete: (id: string) => void }) {
  if (!files.length) return null;

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
      {files.map(file => (
        <div key={file.id} className="group relative aspect-square rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
          {isImageMime(file.mime_type) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={file.public_url}
              alt={file.filename}
              className="w-full h-full object-contain p-2"
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2">
              <FileImage className="w-8 h-8 text-gray-300" />
              <span className="text-xs text-gray-400 text-center leading-tight break-all">{file.filename.split('.').pop()?.toUpperCase()}</span>
            </div>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex flex-col items-center justify-end p-2 gap-1">
            <p className="text-white text-xs font-medium text-center leading-tight truncate w-full opacity-0 group-hover:opacity-100 transition-opacity">
              {file.filename}
            </p>
            <p className="text-white/70 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
              {formatBytes(file.size_bytes)}
            </p>
            <button
              type="button"
              onClick={() => onDelete(file.id)}
              className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SiteSettingsPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const { user } = useAuth();
  const { updateSite, deleteSite } = useSites();

  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'brand'>('general');
  const [domainError, setDomainError] = useState('');
  const [brandFiles, setBrandFiles] = useState<BrandFileRow[]>([]);

  const [form, setForm] = useState({
    name: '', slug: '', description: '', custom_domain: '',
    primary_color: '#2563eb', secondary_color: '#1e3a8a',
    status: 'draft' as 'draft' | 'published',
  });
  const [brand, setBrand] = useState<BrandAssets>(defaultBrandAssets());
  const [newColorHex, setNewColorHex] = useState('#000000');
  const [newColorName, setNewColorName] = useState('');
  const [newColorRole, setNewColorRole] = useState<BrandColor['role']>('primary');
  const [adjInput, setAdjInput] = useState('');

  useEffect(() => {
    const load = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any;
      const [{ data: siteData }, { data: filesData }] = await Promise.all([
        sb.from('sites').select('*').eq('id', siteId).maybeSingle(),
        sb.from('brand_files').select('*').eq('site_id', siteId).order('created_at', { ascending: false }),
      ]);

      if (!siteData) { router.replace('/dashboard/sites'); return; }
      const s = siteData as Site;
      setSite(s);
      setForm({
        name: s.name, slug: s.slug, description: s.description,
        custom_domain: s.custom_domain ?? '',
        primary_color: s.primary_color, secondary_color: s.secondary_color,
        status: s.status,
      });
      if (s.brand_assets) setBrand({ ...defaultBrandAssets(), ...(s.brand_assets as Partial<BrandAssets>) });
      setBrandFiles((filesData ?? []) as BrandFileRow[]);
      setLoading(false);
    };
    load();
  }, [siteId, supabase, router]);

  const validateDomain = (raw: string) => {
    if (!raw) return '';
    const normalized = normalizeDomain(raw);
    if (!isValidDomain(normalized)) return 'Formato de dominio inválido (ej. ejemplo.com)';
    if (isReservedDomain(normalized)) return 'Este dominio está reservado y no puede usarse';
    return '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const domainErr = validateDomain(form.custom_domain);
    if (domainErr) { setDomainError(domainErr); return; }
    setSaving(true);
    try {
      await updateSite(siteId, {
        name: form.name, slug: form.slug, description: form.description,
        custom_domain: form.custom_domain ? normalizeDomain(form.custom_domain) : null,
        primary_color: form.primary_color, secondary_color: form.secondary_color,
        status: form.status,
        logo_url: site?.logo_url || '',
        brand_assets: brand as unknown as import('@/lib/supabase/types').Json,
      });
      toast.success('Configuración guardada');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar';
      if (msg.includes('sites_slug_unique')) toast.error('El slug ya está en uso');
      else if (msg.includes('custom_domain')) toast.error('El dominio personalizado ya está en uso');
      else toast.error(msg);
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar "${site?.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await deleteSite(siteId);
      toast.success('Sitio eliminado');
      router.replace('/dashboard/sites');
    } catch { toast.error('No se pudo eliminar el sitio'); }
  };

  const handleFileUploaded = (newFiles: BrandFileRow[]) => {
    setBrandFiles(prev => [...newFiles, ...prev]);
  };

  const handleFileDelete = async (id: string) => {
    const file = brandFiles.find(f => f.id === id);
    if (!file) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any;
    await sb.storage.from('brand-assets').remove([file.storage_path]);
    await sb.from('brand_files').delete().eq('id', id);
    setBrandFiles(prev => prev.filter(f => f.id !== id));
    toast.success('Archivo eliminado');
  };

  const addColor = () => {
    if (!newColorName.trim()) return;
    setBrand(b => ({ ...b, color_palette: [...b.color_palette, { hex: newColorHex, name: newColorName.trim(), role: newColorRole }] }));
    setNewColorName(''); setNewColorHex('#000000'); setNewColorRole('primary');
  };
  const removeColor = (i: number) => setBrand(b => ({ ...b, color_palette: b.color_palette.filter((_, idx) => idx !== i) }));

  const addAdjective = () => {
    const t = adjInput.trim();
    if (!t || brand.brand_voice.adjectives.includes(t)) return;
    setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, adjectives: [...b.brand_voice.adjectives, t] } }));
    setAdjInput('');
  };
  const removeAdjective = (a: string) => setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, adjectives: b.brand_voice.adjectives.filter(x => x !== a) } }));

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
      <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#2563eb', borderTopColor: 'transparent' }} />
    </div>
  );

  const publicUrl = site ? siteBaseUrl({ slug: site.slug, custom_domain: form.custom_domain || null }) : '';

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5">
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/sites/${siteId}`} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Configuración del sitio</h1>
            <p className="text-xs text-gray-400 mt-0.5">{site?.name}</p>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 max-w-3xl">
        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-white rounded-xl border border-gray-100 shadow-sm mb-6 w-fit">
          {(['general', 'brand'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === tab ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {tab === 'general' ? <Globe className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              {tab === 'general' ? 'General' : 'Marca'}
              {tab === 'brand' && (brandFiles.length > 0 || brand.color_palette.length > 0) && (
                <span className="w-2 h-2 bg-green-400 rounded-full" />
              )}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className="space-y-5">

          {/* ── GENERAL TAB ── */}
          {activeTab === 'general' && (
            <>
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">General</h2>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre del sitio</label>
                  <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required className="input-premium" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Slug (URL)</label>
                  <div className="flex items-center rounded-xl overflow-hidden border border-gray-200 focus-within:ring-2 focus-within:ring-blue-400/30 focus-within:border-blue-400 transition-all">
                    <span className="px-4 py-3 bg-gray-50 text-gray-400 text-sm border-r border-gray-200 flex-shrink-0">/site/</span>
                    <input type="text" value={form.slug} onChange={e => setForm(p => ({ ...p, slug: toSlug(e.target.value) }))} required className="flex-1 px-4 py-3 text-sm text-gray-900 focus:outline-none bg-white" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Descripción</label>
                  <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} className="input-premium resize-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Estado</label>
                  <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value as 'draft' | 'published' }))} className="input-premium bg-white">
                    <option value="draft">Borrador — no visible públicamente</option>
                    <option value="published">Publicado — visible públicamente</option>
                  </select>
                </div>
              </section>

              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Dominio</h2>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">URL interna</label>
                  <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500 font-mono">
                    <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="truncate">{publicUrl}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Dominio personalizado <span className="ml-1 text-xs text-gray-400 font-normal">opcional</span>
                  </label>
                  <input
                    type="text" value={form.custom_domain}
                    onChange={e => { setForm(p => ({ ...p, custom_domain: e.target.value })); setDomainError(validateDomain(e.target.value)); }}
                    placeholder="ejemplo.com o www.ejemplo.com"
                    className={`input-premium ${domainError ? 'border-red-300 focus:border-red-400' : form.custom_domain && !domainError ? 'border-green-300 focus:border-green-400' : ''}`}
                  />
                  {domainError
                    ? <p className="flex items-center gap-1.5 text-xs text-red-500 mt-2"><AlertCircle className="w-3.5 h-3.5" />{domainError}</p>
                    : form.custom_domain
                    ? <p className="flex items-center gap-1.5 text-xs text-green-600 mt-2"><CheckCircle className="w-3.5 h-3.5" />Dominio válido</p>
                    : <p className="text-xs text-gray-400 mt-2">Apunta el DNS de tu dominio a esta plataforma y luego ingrésalo aquí.</p>
                  }
                </div>
              </section>

              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Colores del sitio</h2>
                  <Palette className="w-3.5 h-3.5 text-gray-400" />
                </div>
                <div className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50">
                  <div className="w-10 h-10 rounded-xl flex-shrink-0" style={{ background: `linear-gradient(135deg, ${form.primary_color}, ${form.secondary_color})` }} />
                  <div className="flex-1 text-sm text-gray-500">Vista previa del gradiente de marca</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {(['primary_color', 'secondary_color'] as const).map((field, i) => (
                    <div key={field}>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">{i === 0 ? 'Color principal' : 'Color secundario'}</label>
                      <div className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-3 bg-white">
                        <input type="color" value={form[field]} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))} className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent" />
                        <span className="text-sm text-gray-600 font-mono">{form[field]}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* ── BRAND TAB ── */}
          {activeTab === 'brand' && (
            <>
              <div className="bg-gradient-to-r from-slate-50 to-gray-50 border border-gray-100 rounded-2xl p-5 flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-gray-900 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Identidad de marca</p>
                  <p className="text-xs text-gray-500 mt-0.5">Sube logos, fotos e ilustraciones de tu marca. La IA las usará automáticamente al generar páginas y bloques.</p>
                </div>
              </div>

              {/* ── File library ── */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-gray-400" />
                    <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Biblioteca de archivos</h2>
                  </div>
                  {brandFiles.length > 0 && (
                    <span className="text-xs text-gray-400">{brandFiles.length} archivo{brandFiles.length > 1 ? 's' : ''}</span>
                  )}
                </div>

                {user && (
                  <FileDropZone
                    siteId={siteId}
                    userId={user.id}
                    onUploaded={handleFileUploaded}
                  />
                )}

                {brandFiles.length > 0 && (
                  <BrandFileGallery files={brandFiles} onDelete={handleFileDelete} />
                )}

                {brandFiles.length === 0 && (
                  <div className="flex items-center gap-3 py-4 px-4 bg-gray-50 rounded-xl border border-gray-100">
                    <Upload className="w-5 h-5 text-gray-300 flex-shrink-0" />
                    <p className="text-sm text-gray-400">Aún no hay archivos. Arrastra o selecciona para comenzar.</p>
                  </div>
                )}
              </section>

              {/* ── Color palette ── */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-gray-400" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Paleta de colores de marca</h2>
                </div>
                <p className="text-xs text-gray-400">Agrega los colores de tu manual de identidad para que la IA los utilice de manera consistente.</p>

                {brand.color_palette.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {brand.color_palette.map((c, i) => (
                      <div key={i} className="group flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl border border-gray-100">
                        <div className="w-5 h-5 rounded-md flex-shrink-0 border border-white/60 shadow-sm" style={{ backgroundColor: c.hex }} />
                        <div className="text-xs">
                          <span className="font-semibold text-gray-800">{c.name}</span>
                          <span className="text-gray-400 ml-1.5 font-mono">{c.hex}</span>
                          <span className="ml-1.5 text-gray-400">· {COLOR_ROLE_LABELS[c.role]}</span>
                        </div>
                        <button type="button" onClick={() => removeColor(i)} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-gray-300 hover:text-red-500 ml-1">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border border-dashed border-gray-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-gray-500">Agregar color</p>
                  <div className="flex items-end gap-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Color</label>
                      <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 bg-white">
                        <input type="color" value={newColorHex} onChange={e => setNewColorHex(e.target.value)} className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent" />
                        <span className="text-xs font-mono text-gray-600">{newColorHex}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Nombre</label>
                      <input type="text" value={newColorName} onChange={e => setNewColorName(e.target.value)} placeholder="Ej. Azul corporativo" className="input-premium text-sm w-full" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addColor())} />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Uso</label>
                      <select value={newColorRole} onChange={e => setNewColorRole(e.target.value as BrandColor['role'])} className="input-premium text-sm bg-white">
                        {(Object.entries(COLOR_ROLE_LABELS) as [BrandColor['role'], string][]).map(([v, l]) => (
                          <option key={v} value={v}>{l}</option>
                        ))}
                      </select>
                    </div>
                    <button type="button" onClick={addColor} disabled={!newColorName.trim()} className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-900 text-white disabled:opacity-40 hover:bg-gray-700 transition-colors flex items-center gap-1.5 flex-shrink-0">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>

              {/* ── Typography ── */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Type className="w-4 h-4 text-gray-400" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Tipografía</h2>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {(['font_primary', 'font_secondary'] as const).map((field, i) => (
                    <div key={field}>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">{i === 0 ? 'Fuente principal' : 'Fuente secundaria'}</label>
                      <input type="text" value={brand[field]} onChange={e => setBrand(b => ({ ...b, [field]: e.target.value }))} placeholder={i === 0 ? 'Ej. Montserrat' : 'Ej. Inter'} className="input-premium" list={`font-list-${i}`} />
                      <datalist id={`font-list-${i}`}>{FONT_SUGGESTIONS.map(f => <option key={f} value={f} />)}</datalist>
                      <p className="text-xs text-gray-400 mt-1.5">{i === 0 ? 'Para títulos y headings' : 'Para cuerpo de texto'}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* ── Visual style ── */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-gray-400" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Estilo visual</h2>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {STYLE_OPTIONS.map(s => (
                    <button key={s} type="button" onClick={() => setBrand(b => ({ ...b, visual_style: b.visual_style === s ? '' : s }))}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${brand.visual_style === s ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}>
                      {s}
                    </button>
                  ))}
                </div>
                <input type="text" value={brand.visual_style} onChange={e => setBrand(b => ({ ...b, visual_style: e.target.value }))} placeholder="O describe el estilo con tus propias palabras..." className="input-premium text-sm" />
              </section>

              {/* ── Brand voice ── */}
              <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-gray-400" />
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Voz y tono de marca</h2>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tono de comunicación</label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {TONE_OPTIONS.map(t => (
                      <button key={t} type="button" onClick={() => setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, tone: b.brand_voice.tone === t ? '' : t } }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${brand.brand_voice.tone === t ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <input type="text" value={brand.brand_voice.tone} onChange={e => setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, tone: e.target.value } }))} placeholder="O describe el tono..." className="input-premium text-sm" />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Adjetivos de marca</label>
                  {brand.brand_voice.adjectives.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {brand.brand_voice.adjectives.map(a => (
                        <span key={a} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-lg text-xs font-semibold text-gray-700">
                          {a}
                          <button type="button" onClick={() => removeAdjective(a)}><X className="w-3 h-3 text-gray-400 hover:text-gray-700" /></button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input type="text" value={adjInput} onChange={e => setAdjInput(e.target.value)} placeholder="Ej. Confiable, Innovador..." className="input-premium flex-1 text-sm" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addAdjective())} />
                    <button type="button" onClick={addAdjective} disabled={!adjInput.trim()} className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-900 text-white disabled:opacity-40 hover:bg-gray-700 transition-colors flex-shrink-0"><Plus className="w-4 h-4" /></button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tagline / Slogan</label>
                  <input type="text" value={brand.brand_voice.tagline} onChange={e => setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, tagline: e.target.value } }))} placeholder="Ej. Transformamos negocios con tecnología" className="input-premium" />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Misión / Propuesta de valor</label>
                  <textarea value={brand.brand_voice.mission} onChange={e => setBrand(b => ({ ...b, brand_voice: { ...b.brand_voice, mission: e.target.value } }))} placeholder="Describe brevemente qué hace tu empresa y cuál es su diferenciador principal..." rows={3} className="input-premium resize-none" />
                </div>
              </section>

              {/* Brand preview */}
              {(brandFiles.length > 0 || brand.color_palette.length > 0 || brand.brand_voice.tagline) && (
                <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-gray-400">Vista previa de marca</h2>
                  <div className="rounded-xl overflow-hidden border border-gray-100">
                    <div className="px-6 py-5 flex items-center gap-4" style={{ backgroundColor: form.primary_color }}>
                      {brandFiles.find(f => isImageMime(f.mime_type)) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={brandFiles.find(f => isImageMime(f.mime_type))!.public_url} alt="Logo" className="h-10 w-auto object-contain" style={{ filter: 'brightness(0) invert(1)' }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-white font-bold text-lg">{form.name.charAt(0).toUpperCase()}</div>
                      )}
                      <div>
                        <p className="font-bold text-white text-base">{form.name}</p>
                        {brand.brand_voice.tagline && <p className="text-white/70 text-xs mt-0.5">{brand.brand_voice.tagline}</p>}
                      </div>
                    </div>
                    {brand.color_palette.length > 0 && (
                      <div className="flex h-2">
                        {brand.color_palette.slice(0, 8).map((c, i) => <div key={i} className="flex-1" style={{ backgroundColor: c.hex }} />)}
                      </div>
                    )}
                    <div className="p-5 bg-gray-50 space-y-2">
                      {brand.font_primary && <p className="text-sm text-gray-500">Tipografía: <span className="font-semibold text-gray-800">{brand.font_primary}</span></p>}
                      {brand.visual_style && <p className="text-sm text-gray-500">Estilo: <span className="font-semibold text-gray-800">{brand.visual_style}</span></p>}
                      {brand.brand_voice.tone && <p className="text-sm text-gray-500">Tono: <span className="font-semibold text-gray-800">{brand.brand_voice.tone}</span></p>}
                      {brandFiles.length > 0 && <p className="text-sm text-gray-500">Archivos de marca: <span className="font-semibold text-gray-800">{brandFiles.length}</span></p>}
                    </div>
                  </div>
                </section>
              )}
            </>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-1">
            <button type="button" onClick={handleDelete} className="btn-danger text-sm">
              <Trash2 className="w-4 h-4" />Eliminar sitio
            </button>
            <button type="submit" disabled={saving || !!domainError} className="btn-primary text-sm">
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
