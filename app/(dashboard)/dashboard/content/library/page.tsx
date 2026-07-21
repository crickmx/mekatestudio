'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Library, ArrowLeft, Search, Loader2, Sparkles, ThumbsUp, ThumbsDown,
  Copy, CheckCheck, Hash, Target, AlignLeft, Layers, Eye, BookOpen, Bot,
  Instagram, Facebook, Linkedin, Music2, Twitter, Filter, X, Image, ChevronLeft, ChevronRight,
  ImageOff,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ContentItem, ContentBrand, ContentRobot } from '@/lib/supabase/types';

const supabase = createClient();

const NETWORK_ICONS: Record<string, React.ElementType> = {
  instagram: Instagram, facebook: Facebook, linkedin: Linkedin, tiktok: Music2, x: Twitter,
};

const STATUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  draft:     { label: 'Borrador',   color: '#6b7280', bg: '#f3f4f6' },
  generated: { label: 'Generado',   color: '#0891b2', bg: '#ecfeff' },
  approved:  { label: 'Aprobado',   color: '#059669', bg: '#ecfdf5' },
  rejected:  { label: 'Rechazado',  color: '#dc2626', bg: '#fef2f2' },
  edited:    { label: 'Editado',    color: '#2563eb', bg: '#eff6ff' },
  published: { label: 'Publicado',  color: '#7c3aed', bg: '#f5f3ff' },
};

interface GeneratedImage {
  network: string;
  format: string;
  dimensions: string;
  fileUrl: string;
  storagePath?: string | null;
  isCarousel?: boolean;
  slideIndex?: number | null;
}

function parseImages(raw: unknown): GeneratedImage[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as GeneratedImage[];
  if (typeof raw === 'string') {
    try { const p = JSON.parse(raw); return Array.isArray(p) ? p as GeneratedImage[] : []; } catch { return []; }
  }
  return [];
}

// ── Image gallery carousel ────────────────────────────────────────────────────
function ImageGallery({ images }: { images: GeneratedImage[] }) {
  const [idx, setIdx] = useState(0);
  if (!images.length) return null;
  const img = images[idx];

  return (
    <div className="relative rounded-xl overflow-hidden bg-gray-900 aspect-square flex items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img.fileUrl}
        alt={`${img.network} ${img.format}`}
        className="w-full h-full object-contain"
        onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
      />
      {/* label */}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-lg text-white text-[10px] font-semibold" style={{ background: 'rgba(0,0,0,0.55)' }}>
        {(() => { const Icon = NETWORK_ICONS[img.network]; return Icon ? <Icon className="w-3 h-3" /> : null; })()}
        {img.format}
        {img.isCarousel && img.slideIndex != null && ` · Slide ${img.slideIndex + 1}`}
      </div>
      {/* counter */}
      {images.length > 1 && (
        <div className="absolute top-2 right-2 px-2 py-1 rounded-lg text-white text-[10px] font-bold" style={{ background: 'rgba(0,0,0,0.55)' }}>
          {idx + 1}/{images.length}
        </div>
      )}
      {/* prev/next */}
      {images.length > 1 && (
        <>
          <button
            onClick={() => setIdx(i => (i - 1 + images.length) % images.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            style={{ background: 'rgba(0,0,0,0.4)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIdx(i => (i + 1) % images.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            style={{ background: 'rgba(0,0,0,0.4)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {/* dot strip */}
          <div className="absolute bottom-2 right-2 flex gap-1">
            {images.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)} className="w-1.5 h-1.5 rounded-full transition-all" style={{ background: i === idx ? '#fff' : 'rgba(255,255,255,0.4)' }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── Card ──────────────────────────────────────────────────────────────────────
function ContentItemCard({ item, brandName, onApprove, onReject, onOpen }: {
  item: ContentItem; brandName?: string;
  onApprove: () => void; onReject: () => void;
  onOpen: () => void;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  async function copyText(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  }

  const status = STATUS_LABELS[item.approval_status] ?? STATUS_LABELS.draft;
  const slides = Array.isArray(item.carousel_slides) ? item.carousel_slides : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const images = parseImages((item as any).generated_images);
  const hasImages = images.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
      {/* Image preview */}
      {hasImages ? (
        <div className="p-3 pb-0">
          <ImageGallery images={images} />
        </div>
      ) : (
        <div className="mx-3 mt-3 h-32 rounded-xl bg-gray-50 border border-dashed border-gray-200 flex flex-col items-center justify-center gap-1.5">
          <ImageOff className="w-5 h-5 text-gray-300" />
          <span className="text-[10px] text-gray-300 font-medium">Sin imágenes generadas</span>
        </div>
      )}

      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* Meta */}
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ color: status.color, backgroundColor: status.bg }}>{status.label}</span>
            {brandName && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> {brandName}
              </span>
            )}
            {item.robot_used && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Bot className="w-3 h-3" /> {item.robot_used}
              </span>
            )}
          </div>
          <h3 className="font-bold text-gray-900 text-sm line-clamp-2">{item.title || item.topic}</h3>
          {item.objective && <p className="text-xs text-gray-400 line-clamp-1 mt-0.5">{item.objective}</p>}
        </div>

        {/* Networks + image count */}
        <div className="flex items-center gap-2">
          {item.networks?.length > 0 && (
            <div className="flex items-center gap-1.5">
              {item.networks.map(n => {
                const Icon = NETWORK_ICONS[n];
                return Icon ? <Icon key={n} className="w-3.5 h-3.5 text-gray-400" /> : null;
              })}
            </div>
          )}
          {slides.length > 0 && (
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Layers className="w-3 h-3" /> {slides.length} slides
            </span>
          )}
          {hasImages && (
            <span className="text-xs text-cyan-500 flex items-center gap-1 ml-auto font-semibold">
              <Image className="w-3 h-3" /> {images.length} imagen{images.length !== 1 ? 'es' : ''}
            </span>
          )}
        </div>

        {/* Copy preview */}
        {item.final_copy && (
          <div className="bg-gray-50 rounded-xl px-3 py-2.5">
            <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{item.final_copy}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 pb-4 flex items-center gap-2 flex-wrap border-t border-gray-50 pt-3">
        {item.final_copy && (
          <button onClick={() => copyText(item.final_copy, 'copy')} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 transition-colors border border-gray-200">
            {copiedField === 'copy' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />} Copy
          </button>
        )}
        {item.hashtags?.length > 0 && (
          <button onClick={() => copyText(item.hashtags.map(h => `#${h}`).join(' '), 'hashtags')} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 transition-colors border border-gray-200">
            {copiedField === 'hashtags' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Hash className="w-3 h-3" />} #
          </button>
        )}
        <button onClick={onOpen} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 transition-colors border border-gray-200">
          <Eye className="w-3 h-3" /> Ver todo
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          {item.approval_status !== 'approved' && (
            <button onClick={onApprove} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 transition-colors">
              <ThumbsUp className="w-3 h-3" /> Aprobar
            </button>
          )}
          {item.approval_status !== 'rejected' && (
            <button onClick={onReject} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-500 bg-red-50 hover:bg-red-100 transition-colors">
              <ThumbsDown className="w-3 h-3" /> Rechazar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Detail modal ──────────────────────────────────────────────────────────────
function DetailModal({ item, brandName, onClose, onApprove, onReject }: {
  item: ContentItem; brandName?: string;
  onClose: () => void; onApprove: () => void; onReject: () => void;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  async function copyText(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }

  function openImage(url: string, network: string, format: string) {
    if (url.startsWith('data:')) {
      const [header, b64] = url.split(',');
      const mime = header.match(/:(.*?);/)?.[1] ?? 'image/png';
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } else {
      window.open(url, '_blank');
    }
  }

  function downloadImage(url: string, name: string) {
    const link = document.createElement('a');
    if (url.startsWith('data:')) {
      link.href = url;
    } else {
      link.href = url;
    }
    link.download = `${name}.png`;
    link.click();
  }

  const status = STATUS_LABELS[item.approval_status] ?? STATUS_LABELS.draft;
  const slides = Array.isArray(item.carousel_slides) ? item.carousel_slides as Array<{ index: number; copy: string; hook?: string }> : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const images = parseImages((item as any).generated_images);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-3 z-10 rounded-t-2xl">
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ color: status.color, backgroundColor: status.bg }}>{status.label}</span>
          <h2 className="font-bold text-gray-900 text-sm flex-1 line-clamp-1">{item.title || item.topic}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Images */}
          {images.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Image className="w-3.5 h-3.5 text-cyan-500" /> Imágenes generadas ({images.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map((img, i) => (
                  <div key={i} className="rounded-xl overflow-hidden bg-gray-900 relative group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.fileUrl}
                      alt={`${img.network} ${img.format}`}
                      className="w-full aspect-square object-contain"
                    />
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 flex items-center gap-1.5" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)' }}>
                      {(() => { const Icon = NETWORK_ICONS[img.network]; return Icon ? <Icon className="w-3 h-3 text-white" /> : null; })()}
                      <span className="text-[10px] text-white font-semibold truncate">{img.format}</span>
                      {img.isCarousel && img.slideIndex != null && (
                        <span className="text-[10px] text-white/70">· Slide {img.slideIndex + 1}</span>
                      )}
                    </div>
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 bg-black/30 transition-opacity">
                      <button
                        onClick={() => openImage(img.fileUrl, img.network, img.format)}
                        className="text-white text-xs font-bold bg-black/60 px-3 py-1.5 rounded-lg hover:bg-black/80 transition-colors"
                      >Abrir</button>
                      <button
                        onClick={() => downloadImage(img.fileUrl, `${img.network}-${img.format}`)}
                        className="text-white text-xs font-bold bg-black/60 px-3 py-1.5 rounded-lg hover:bg-black/80 transition-colors"
                      >Descargar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Copy */}
          <div className="space-y-4">
            {item.final_copy && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <AlignLeft className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-xs font-bold text-gray-600">Copy principal</span>
                  <button onClick={() => copyText(item.final_copy, 'copy-full')} className="ml-auto p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 border border-gray-200">
                    {copiedField === 'copy-full' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50 rounded-xl px-4 py-3">{item.final_copy}</p>
              </div>
            )}
            {item.short_copy && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-gray-600">Caption corto</span>
                  <button onClick={() => copyText(item.short_copy!, 'short')} className="ml-auto p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 border border-gray-200">
                    {copiedField === 'short' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-3">{item.short_copy}</p>
              </div>
            )}
            {item.linkedin_copy && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Linkedin className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-xs font-bold text-gray-600">LinkedIn</span>
                  <button onClick={() => copyText(item.linkedin_copy!, 'linkedin')} className="ml-auto p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 border border-gray-200">
                    {copiedField === 'linkedin' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-xl px-4 py-3">{item.linkedin_copy}</p>
              </div>
            )}
            {item.cta && (
              <div className="flex items-center gap-2 px-4 py-3 bg-amber-50 rounded-xl">
                <Target className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                <span className="text-xs font-bold text-amber-700">CTA:</span>
                <span className="text-xs text-amber-800">{item.cta}</span>
              </div>
            )}
            {item.hashtags?.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Hash className="w-3.5 h-3.5 text-pink-400" />
                  <span className="text-xs font-bold text-gray-600">Hashtags</span>
                  <button onClick={() => copyText(item.hashtags.map(h => `#${h}`).join(' '), 'tags')} className="ml-auto p-1.5 rounded-lg hover:bg-gray-50 text-gray-400 border border-gray-200">
                    {copiedField === 'tags' ? <CheckCheck className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {item.hashtags.map(h => <span key={h} className="text-xs px-2 py-0.5 rounded-full bg-pink-50 text-pink-600 font-medium">#{h}</span>)}
                </div>
              </div>
            )}
            {slides.length > 0 && (
              <div>
                <p className="text-xs font-bold text-gray-600 mb-2 flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-amber-500" /> {slides.length} slides de carrusel
                </p>
                <div className="space-y-1.5">
                  {slides.map((s, i) => (
                    <div key={i} className="bg-amber-50 rounded-lg px-3 py-2.5 text-sm text-gray-700">
                      <span className="font-bold text-amber-600 mr-2">{s.index + 1}.</span>{s.hook || s.copy}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Meta footer */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-50 flex-wrap gap-3">
            <div className="flex items-center gap-3 text-xs text-gray-400">
              {brandName && <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" /> {brandName}</span>}
              {item.robot_used && <span className="flex items-center gap-1"><Bot className="w-3 h-3" /> {item.robot_used}</span>}
              <span>{new Date(item.created_at).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
            <div className="flex items-center gap-2">
              {item.approval_status !== 'approved' && (
                <button onClick={() => { onApprove(); onClose(); }} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
                  <ThumbsUp className="w-3.5 h-3.5" /> Aprobar
                </button>
              )}
              {item.approval_status !== 'rejected' && (
                <button onClick={() => { onReject(); onClose(); }} className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-red-500 bg-red-50 hover:bg-red-100 transition-colors">
                  <ThumbsDown className="w-3.5 h-3.5" /> Rechazar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function LibraryPage() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [robots, setRobots] = useState<ContentRobot[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [robotFilter, setRobotFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [openItem, setOpenItem] = useState<ContentItem | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any;

    const [itemsRes, { data: brandsData }, { data: robotsData }] = await Promise.all([
      fetch(`/api/ai/save-content-item?user_id=${user.id}`).then(r => r.json()),
      sb.from('content_brands').select('id, name, primary_color').eq('user_id', user.id).eq('status', 'active').order('name'),
      sb.from('content_robots').select('id, name').eq('user_id', user.id).eq('status', 'active').order('name'),
    ]);
    setItems(itemsRes?.items ?? []);
    setBrands(brandsData ?? []);
    setRobots(robotsData ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function updateStatus(id: string, status: string) {
    await fetch('/api/ai/save-content-item', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, user_id: (await supabase.auth.getUser()).data.user?.id ?? '', approval_status: status }),
    });
    setItems(prev => prev.map(item => item.id === id ? { ...item, approval_status: status } : item));
    if (openItem?.id === id) setOpenItem(prev => prev ? { ...prev, approval_status: status } : prev);
  }

  const brandMap = Object.fromEntries(brands.map(b => [b.id, b.name]));
  const activeFilterCount = [statusFilter, brandFilter, robotFilter].filter(Boolean).length;

  const filtered = items.filter(item => {
    const matchSearch = !search || [item.title, item.topic, item.objective, item.final_copy].some(t => t?.toLowerCase().includes(search.toLowerCase()));
    const matchStatus = !statusFilter || item.approval_status === statusFilter;
    const matchBrand = !brandFilter || item.primary_brand_id === brandFilter;
    const matchRobot = !robotFilter || item.robot_id === robotFilter || item.robot_used === robotFilter;
    return matchSearch && matchStatus && matchBrand && matchRobot;
  });

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-6xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-cyan-50">
              <Library className="w-5 h-5 text-cyan-500" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Biblioteca</h1>
              <p className="text-xs text-gray-400">{items.length} pieza{items.length !== 1 ? 's' : ''} de contenido generadas</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
              <Search className="w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="bg-transparent text-sm outline-none w-36 text-gray-600 placeholder-gray-400"
              />
              {search && <button onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">{activeFilterCount}</span>
              )}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="max-w-6xl mt-4 pt-4 border-t border-gray-50">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-500">Estado:</span>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 outline-none">
                  <option value="">Todos</option>
                  <option value="generated">Generado</option>
                  <option value="draft">Borrador</option>
                  <option value="approved">Aprobado</option>
                  <option value="rejected">Rechazado</option>
                  <option value="published">Publicado</option>
                </select>
              </div>
              {brands.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500">Marca:</span>
                  <select value={brandFilter} onChange={e => setBrandFilter(e.target.value)} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 outline-none">
                    <option value="">Todas</option>
                    {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              )}
              {robots.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500">Robot:</span>
                  <select value={robotFilter} onChange={e => setRobotFilter(e.target.value)} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-600 outline-none">
                    <option value="">Todos</option>
                    {robots.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              )}
              {activeFilterCount > 0 && (
                <button onClick={() => { setStatusFilter(''); setBrandFilter(''); setRobotFilter(''); }} className="text-xs text-red-500 hover:text-red-700 font-semibold flex items-center gap-1">
                  <X className="w-3 h-3" /> Limpiar
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="px-8 py-8 max-w-6xl">
        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 py-12">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando biblioteca...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-cyan-50 flex items-center justify-center mb-4">
              <Library className="w-7 h-7 text-cyan-400" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-2">Biblioteca vacía</h2>
            <p className="text-sm text-gray-400 mb-6 max-w-xs">Las piezas de contenido que generes aparecerán aquí con sus imágenes y copy para aprobar, editar y reutilizar.</p>
            <Link href="/dashboard/content/generate" className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
              <Sparkles className="w-4 h-4" /> Generar contenido
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
            <p className="text-gray-500 text-sm">Sin resultados para la búsqueda o filtros aplicados.</p>
            <button onClick={() => { setSearch(''); setStatusFilter(''); setBrandFilter(''); setRobotFilter(''); }} className="mt-3 text-xs text-emerald-500 font-semibold hover:text-emerald-700">Limpiar filtros</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-500">
                {filtered.length} pieza{filtered.length !== 1 ? 's' : ''}
                {activeFilterCount > 0 || search ? ' filtradas' : ''}
              </p>
              <div className="flex gap-2 flex-wrap">
                {(['generated', 'approved', 'draft', 'rejected', 'published'] as const).map(s => {
                  const count = filtered.filter(i => i.approval_status === s).length;
                  if (!count) return null;
                  const st = STATUS_LABELS[s];
                  return <span key={s} className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ color: st.color, backgroundColor: st.bg }}>{count} {st.label.toLowerCase()}</span>;
                })}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(item => (
                <ContentItemCard
                  key={item.id}
                  item={item}
                  brandName={brandMap[item.primary_brand_id]}
                  onApprove={() => updateStatus(item.id, 'approved')}
                  onReject={() => updateStatus(item.id, 'rejected')}
                  onOpen={() => setOpenItem(item)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {openItem && (
        <DetailModal
          item={openItem}
          brandName={brandMap[openItem.primary_brand_id]}
          onClose={() => setOpenItem(null)}
          onApprove={() => updateStatus(openItem.id, 'approved')}
          onReject={() => updateStatus(openItem.id, 'rejected')}
        />
      )}
    </div>
  );
}
