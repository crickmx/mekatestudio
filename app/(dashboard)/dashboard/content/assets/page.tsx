'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Loader2, Trash2, Star, Upload, Search,
  Image, Layers, Crown, Eye, EyeOff, RefreshCw,
  Sparkles, Filter, Grid3X3, List,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { ContentBrand } from '@/lib/supabase/types';

const supabase = createClient();

const ASSET_TYPES = [
  { value: 'mascot', label: 'Mascota', color: '#f59e0b' },
  { value: 'logo', label: 'Logo', color: '#3b82f6' },
  { value: 'icon', label: 'Icono', color: '#8b5cf6' },
  { value: 'illustration', label: 'Ilustracion', color: '#ec4899' },
  { value: 'pattern', label: 'Patron', color: '#14b8a6' },
  { value: 'background', label: 'Fondo', color: '#6366f1' },
  { value: 'character_pose', label: 'Pose de personaje', color: '#f97316' },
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

function getTypeInfo(type: string) {
  return ASSET_TYPES.find(t => t.value === type) ?? { value: type, label: type, color: '#6b7280' };
}

function AssetCard({ asset, onTogglePrimary, onToggleActive, onDelete, onChangeType }: {
  asset: BrandAssetRow;
  onTogglePrimary: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  onChangeType: (type: AssetType) => void;
}) {
  const typeInfo = getTypeInfo(asset.asset_type);
  const [showTypeSelect, setShowTypeSelect] = useState(false);

  return (
    <div className={`group relative bg-white rounded-2xl border overflow-hidden transition-all hover:shadow-lg ${asset.is_active ? 'border-gray-100' : 'border-red-100 opacity-60'}`}>
      {/* Image */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        <img
          src={asset.public_url}
          alt={asset.name}
          className="w-full h-full object-contain p-2"
        />
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button
            onClick={onTogglePrimary}
            className={`p-2 rounded-xl transition-colors ${asset.is_primary ? 'bg-amber-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'}`}
            title={asset.is_primary ? 'Asset principal' : 'Marcar como principal'}
          >
            <Crown className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleActive}
            className="p-2 rounded-xl bg-white/20 text-white hover:bg-white/30 transition-colors"
            title={asset.is_active ? 'Desactivar' : 'Activar'}
          >
            {asset.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-xl bg-white/20 text-white hover:bg-red-500/80 transition-colors"
            title="Eliminar"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        {/* Primary badge */}
        {asset.is_primary && (
          <div className="absolute top-2 right-2 bg-amber-500 text-white px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1">
            <Star className="w-2.5 h-2.5" /> Principal
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-sm font-semibold text-gray-900 truncate mb-1">{asset.name}</p>
        {asset.description && (
          <p className="text-[11px] text-gray-400 line-clamp-2 mb-2">{asset.description}</p>
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTypeSelect(!showTypeSelect)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors hover:opacity-80"
            style={{ backgroundColor: `${typeInfo.color}15`, color: typeInfo.color }}
          >
            {typeInfo.label}
          </button>
          {asset.width_px && asset.height_px && (
            <span className="text-[10px] text-gray-400">{asset.width_px}x{asset.height_px}</span>
          )}
          {asset.has_transparency && (
            <span className="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">PNG</span>
          )}
        </div>
        {showTypeSelect && (
          <div className="mt-2 grid grid-cols-2 gap-1 bg-gray-50 rounded-xl p-2 border border-gray-100">
            {ASSET_TYPES.map(t => (
              <button
                key={t.value}
                onClick={() => { onChangeType(t.value); setShowTypeSelect(false); }}
                className="text-left px-2 py-1.5 rounded-lg text-[11px] font-medium hover:bg-white transition-colors"
                style={{ color: t.value === asset.asset_type ? t.color : '#6b7280' }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssetsPage() {
  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(null);
  const [assets, setAssets] = useState<BrandAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [filterType, setFilterType] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const loadBrands = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brands').select('*').eq('user_id', user.id).order('name');
    setBrands(data ?? []);
    if (data?.length && !selectedBrandId) {
      setSelectedBrandId(data[0].id);
    }
    setLoading(false);
  }, [selectedBrandId]);

  const loadAssets = useCallback(async () => {
    if (!selectedBrandId) return;
    setAssetsLoading(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('brand_asset_library')
      .select('*')
      .eq('brand_id', selectedBrandId)
      .eq('is_active', true)
      .order('is_primary', { ascending: false })
      .order('asset_type')
      .order('created_at', { ascending: false });
    setAssets(data ?? []);
    setAssetsLoading(false);
  }, [selectedBrandId]);

  useEffect(() => { loadBrands(); }, [loadBrands]);
  useEffect(() => { if (selectedBrandId) loadAssets(); }, [selectedBrandId, loadAssets]);

  async function handleUpload(files: FileList) {
    if (!selectedBrandId) return;
    setUploading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setUploading(false); toast.error('Debes iniciar sesion'); return; }

    const selectedBrand = brands.find(b => b.id === selectedBrandId);

    let successCount = 0;
    let lastError = '';
    for (const file of Array.from(files)) {
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('brandId', selectedBrandId);
        fd.append('brandName', selectedBrand?.name || 'Brand');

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
    setUploading(false);
    if (successCount > 0) {
      toast.success(`${successCount} asset${successCount > 1 ? 's' : ''} subido${successCount > 1 ? 's' : ''} correctamente`);
      await loadAssets();
    } else {
      toast.error(lastError ? `Error: ${lastError}` : 'No se pudieron subir los assets. Intenta de nuevo.');
    }
  }

  async function classifyExistingDocs() {
    if (!selectedBrandId) return;
    setClassifying(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setClassifying(false); return; }

    // Load design docs that haven't been classified yet
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: docs } = await (supabase as any)
      .from('brand_design_documents')
      .select('*')
      .eq('brand_id', selectedBrandId);

    if (!docs?.length) { setClassifying(false); return; }

    const existingUrls = new Set(assets.map(a => a.public_url));
    const unclassified = docs.filter((d: { public_url: string; mime_type: string }) =>
      d.mime_type?.startsWith('image/') && !existingUrls.has(d.public_url)
    );

    const brand = brands.find(b => b.id === selectedBrandId);
    for (const doc of unclassified.slice(0, 10)) {
      try {
        await fetch('/api/brand-assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brandId: selectedBrandId,
            userId: user.id,
            imageUrl: doc.public_url,
            storagePath: doc.storage_path,
            brandName: brand?.name ?? 'Brand',
          }),
        });
      } catch {
        // continue
      }
    }
    setClassifying(false);
    await loadAssets();
  }

  async function togglePrimary(asset: BrandAssetRow) {
    // Unset other primaries of same type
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
    await loadAssets();
  }

  async function toggleActive(asset: BrandAssetRow) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('brand_asset_library')
      .update({ is_active: !asset.is_active })
      .eq('id', asset.id);
    await loadAssets();
  }

  async function deleteAsset(asset: BrandAssetRow) {
    if (!confirm('Eliminar este asset permanentemente?')) return;
    await supabase.storage.from('content-assets').remove([asset.storage_path]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('brand_asset_library').delete().eq('id', asset.id);
    await loadAssets();
  }

  async function changeType(asset: BrandAssetRow, newType: AssetType) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from('brand_asset_library')
      .update({ asset_type: newType })
      .eq('id', asset.id);
    await loadAssets();
  }

  const filteredAssets = assets.filter(a => {
    if (filterType && a.asset_type !== filterType) return false;
    if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.description?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const typeCounts = assets.reduce<Record<string, number>>((acc, a) => {
    acc[a.asset_type] = (acc[a.asset_type] ?? 0) + 1;
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#f5f5f5' }}>
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-7xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-50">
              <Layers className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Biblioteca de Assets</h1>
              <p className="text-xs text-gray-400">Activos visuales reutilizables para composicion automatica</p>
            </div>
          </div>

          {/* Brand selector */}
          <select
            value={selectedBrandId ?? ''}
            onChange={e => setSelectedBrandId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-amber-300/40"
          >
            {brands.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {/* Classify button */}
          <button
            onClick={classifyExistingDocs}
            disabled={classifying || !selectedBrandId}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 transition-colors border border-amber-200"
          >
            {classifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {classifying ? 'Clasificando...' : 'Auto-clasificar'}
          </button>

          {/* Upload */}
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 transition-colors cursor-pointer">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Subiendo...' : 'Subir Assets'}
            <input
              type="file"
              className="hidden"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              multiple
              disabled={uploading || !selectedBrandId}
              onChange={e => { if (e.target.files?.length) handleUpload(e.target.files); e.target.value = ''; }}
            />
          </label>
        </div>
      </div>

      <div className="px-8 py-6 max-w-7xl">
        {/* Filter bar */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar assets..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300/40 text-gray-700 bg-white"
            />
          </div>

          {/* Type filter chips */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setFilterType(null)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border ${
                !filterType ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              Todos ({assets.length})
            </button>
            {ASSET_TYPES.filter(t => typeCounts[t.value]).map(t => (
              <button
                key={t.value}
                onClick={() => setFilterType(filterType === t.value ? null : t.value)}
                className="px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border"
                style={{
                  backgroundColor: filterType === t.value ? `${t.color}15` : 'white',
                  color: filterType === t.value ? t.color : '#6b7280',
                  borderColor: filterType === t.value ? `${t.color}40` : '#e5e7eb',
                }}
              >
                {t.label} ({typeCounts[t.value]})
              </button>
            ))}
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-1 ml-auto bg-white border border-gray-200 rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-gray-100 text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-gray-100 text-gray-700' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Assets grid */}
        {assetsLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Cargando assets...
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mb-4">
              <Image className="w-8 h-8 text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">
              {assets.length === 0 ? 'Sin assets clasificados' : 'Sin resultados'}
            </h2>
            <p className="text-sm text-gray-400 mb-6 max-w-md">
              {assets.length === 0
                ? 'Sube imagenes de tu marca (mascota, logos, iconos, ilustraciones) y el sistema las clasificara automaticamente. La IA usara los assets reales en las composiciones en lugar de redibujarlos.'
                : 'No se encontraron assets con los filtros actuales.'
              }
            </p>
            {assets.length === 0 && (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors cursor-pointer">
                  <Upload className="w-4 h-4" /> Subir Assets
                  <input
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    multiple
                    disabled={uploading || !selectedBrandId}
                    onChange={e => { if (e.target.files?.length) handleUpload(e.target.files); e.target.value = ''; }}
                  />
                </label>
                <button
                  onClick={classifyExistingDocs}
                  disabled={classifying}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 transition-colors border border-amber-200"
                >
                  <RefreshCw className="w-4 h-4" /> Importar desde Material de marca
                </button>
              </div>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filteredAssets.map(asset => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onTogglePrimary={() => togglePrimary(asset)}
                onToggleActive={() => toggleActive(asset)}
                onDelete={() => deleteAsset(asset)}
                onChangeType={type => changeType(asset, type)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Asset</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Tipo</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Dimensiones</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Estado</th>
                  <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map(asset => {
                  const typeInfo = getTypeInfo(asset.asset_type);
                  return (
                    <tr key={asset.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img src={asset.public_url} alt={asset.name} className="w-10 h-10 rounded-lg object-contain bg-gray-50 border border-gray-100" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{asset.name}</p>
                            {asset.description && <p className="text-[11px] text-gray-400 truncate max-w-[200px]">{asset.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 rounded-lg text-[11px] font-bold" style={{ backgroundColor: `${typeInfo.color}15`, color: typeInfo.color }}>
                          {typeInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {asset.width_px && asset.height_px ? `${asset.width_px}x${asset.height_px}` : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {asset.is_primary && (
                            <span className="flex items-center gap-1 text-[11px] font-bold text-amber-600">
                              <Star className="w-3 h-3" /> Principal
                            </span>
                          )}
                          <span className={`text-[11px] font-medium ${asset.is_active ? 'text-emerald-600' : 'text-red-400'}`}>
                            {asset.is_active ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => togglePrimary(asset)} className="p-1.5 rounded-lg hover:bg-amber-50 text-gray-400 hover:text-amber-500 transition-colors">
                            <Crown className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => toggleActive(asset)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                            {asset.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={() => deleteAsset(asset)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Summary stats */}
        {assets.length > 0 && (
          <div className="mt-6 bg-white rounded-2xl border border-gray-100 p-5">
            <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" /> Resumen de la biblioteca
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {ASSET_TYPES.filter(t => typeCounts[t.value]).map(t => (
                <div key={t.value} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                  <span className="text-xs text-gray-600 font-medium">{t.label}</span>
                  <span className="text-xs font-bold text-gray-900 ml-auto">{typeCounts[t.value]}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-gray-400 mt-3">
              La IA usara estos assets reales durante la generacion de contenido. Los assets marcados como "Principal" tendran prioridad en las composiciones.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
