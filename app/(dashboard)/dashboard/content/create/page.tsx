'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRight, Check, Loader2, Sparkles, BookOpen, Bot,
  Instagram, Facebook, Linkedin, Twitter, Music2, Copy, CheckCheck,
  Hash, MessageSquare, AlignLeft, Target, ChevronDown, ChevronUp,
  Layers, Eye, EyeOff, RefreshCw, LayoutGrid, FileText, ImageIcon,
  AlertCircle, Info, X, Maximize2, Download
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth/context';
import type { ContentBrand, ContentRobot, ContentCampaign } from '@/lib/supabase/types';
import type { ContentGenerationRequest, ContentGenerationResult, GeneratedSlide } from '@/app/api/ai/generate-content-piece/route';
import type { GeneratedContentAsset } from '@/app/api/ai/generate-content-images/route';

const supabase = createClient();

const NETWORKS = [
  { id: 'instagram', label: 'Instagram', Icon: Instagram, color: '#E1306C', bg: '#fdf2f8' },
  { id: 'facebook', label: 'Facebook', Icon: Facebook, color: '#1877F2', bg: '#eff6ff' },
  { id: 'linkedin', label: 'LinkedIn', Icon: Linkedin, color: '#0A66C2', bg: '#eff6ff' },
  { id: 'tiktok', label: 'TikTok', Icon: Music2, color: '#010101', bg: '#f8f8f8' },
  { id: 'x', label: 'X / Twitter', Icon: Twitter, color: '#000000', bg: '#f8f8f8' },
];

const CAROUSEL_NETWORKS = new Set(['instagram', 'facebook', 'linkedin']);
const CAROUSEL_ELIGIBLE_FORMAT = (fid: string) => ['square', 'portrait', 'landscape'].includes(fid);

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
  tiktok: [
    { id: 'vertical', label: 'Vertical', dimensions: '1080x1920' },
  ],
  x: [
    { id: 'landscape', label: 'Paisaje', dimensions: '1200x675' },
    { id: 'square', label: 'Cuadrado', dimensions: '1080x1080' },
  ],
};

type FormatSelection = { network: string; format: string; dimensions: string; isCarousel?: boolean };

const STEPS = ['Marca', 'Robot', 'Redes & Formatos', 'Contenido', 'Resultado'];

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-1.5 rounded-full transition-all duration-300"
          style={{
            width: i === current ? 24 : 8,
            backgroundColor: i <= current ? '#10b981' : '#e5e7eb',
          }}
        />
      ))}
    </div>
  );
}

export default function CreateContentPage() {
  const [step, setStep] = useState(0);
  const { session } = useAuth();

  // Step 0: Brand
  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [primaryBrand, setPrimaryBrand] = useState<ContentBrand | null>(null);
  const [secondaryBrands, setSecondaryBrands] = useState<ContentBrand[]>([]);
  const [showSecondary, setShowSecondary] = useState(false);
  const [loadingBrands, setLoadingBrands] = useState(true);

  // Step 1: Robot
  const [robots, setRobots] = useState<ContentRobot[]>([]);
  const [selectedRobot, setSelectedRobot] = useState<ContentRobot | null>(null);
  const [loadingRobots, setLoadingRobots] = useState(false);

  // Step 2: Networks & Formats
  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<FormatSelection[]>([]);

  // Step 3: Content
  const [topic, setTopic] = useState('');
  const [objective, setObjective] = useState('');
  const [campaignContext, setCampaignContext] = useState('');
  const [extraInstructions, setExtraInstructions] = useState('');
  const [campaigns, setCampaigns] = useState<ContentCampaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>('');

  // Step 4: Result
  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<'copy' | 'images' | null>(null);
  const [result, setResult] = useState<ContentGenerationResult | null>(null);
  const [assets, setAssets] = useState<GeneratedContentAsset[]>([]);
  const [previewAsset, setPreviewAsset] = useState<{ url: string; filename: string } | null>(null);
  const [savedContentId, setSavedContentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [expandedSlide, setExpandedSlide] = useState<number | null>(null);
  const [showAiDetails, setShowAiDetails] = useState(false);

  const loadBrands = useCallback(async () => {
    setLoadingBrands(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoadingBrands(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brands').select('*').eq('user_id', user.id).eq('status', 'active').order('name');
    setBrands(data ?? []);
    setLoadingBrands(false);
  }, []);

  const loadRobots = useCallback(async () => {
    setLoadingRobots(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoadingRobots(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_robots').select('*').eq('user_id', user.id).eq('status', 'active').order('name');
    setRobots(data ?? []);
    setLoadingRobots(false);
  }, []);

  const loadCampaigns = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !primaryBrand) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_campaigns').select('*').eq('user_id', user.id).eq('brand_id', primaryBrand.id).neq('status', 'archived').order('name');
    setCampaigns(data ?? []);
  }, [primaryBrand]);

  useEffect(() => { loadBrands(); }, [loadBrands]);
  useEffect(() => { if (step === 1) loadRobots(); }, [step, loadRobots]);
  useEffect(() => { if (step === 3 && primaryBrand) loadCampaigns(); }, [step, primaryBrand, loadCampaigns]);

  function toggleNetwork(nid: string) {
    setSelectedNetworks(prev => {
      const has = prev.includes(nid);
      if (has) {
        setSelectedFormats(f => f.filter(x => x.network !== nid));
        return prev.filter(x => x !== nid);
      }
      return [...prev, nid];
    });
  }

  function toggleFormat(network: string, format: string, dimensions: string) {
    const key = `${network}:${format}`;
    setSelectedFormats(prev => {
      const has = prev.some(f => f.network === network && f.format === format);
      if (has) return prev.filter(f => !(f.network === network && f.format === format));
      return [...prev, { network, format, dimensions }];
    });
  }

  function toggleCarousel(network: string) {
    setSelectedFormats(prev => {
      const eligible = prev.filter(f => f.network === network && CAROUSEL_ELIGIBLE_FORMAT(f.format));
      if (!eligible.length) return prev;
      const currentlyOn = eligible.some(f => f.isCarousel);
      return prev.map(f =>
        f.network === network && CAROUSEL_ELIGIBLE_FORMAT(f.format)
          ? { ...f, isCarousel: !currentlyOn }
          : f,
      );
    });
  }

  function isCarouselActive(network: string): boolean {
    return selectedFormats.some(f => f.network === network && f.isCarousel);
  }

  function isFormatSelected(network: string, format: string) {
    return selectedFormats.some(f => f.network === network && f.format === format);
  }

  async function handleGenerate() {
    if (!primaryBrand || !selectedRobot || !selectedNetworks.length || !selectedFormats.length || !topic.trim() || !objective.trim()) return;

    setLoading(true);
    setLoadingPhase('copy');
    setError(null);
    setResult(null);
    setAssets([]);
    setSavedContentId(null);

    const { data: { user } } = await supabase.auth.getUser();
    const memory = user && primaryBrand ? await (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).from('content_brand_memory').select('*').eq('brand_id', primaryBrand.id).order('created_at', { ascending: false }).limit(20);
      return data ?? [];
    })() : [];

    const reqBody: ContentGenerationRequest = {
      topic: topic.trim(),
      objective: objective.trim(),
      primaryBrand,
      secondaryBrands: secondaryBrands.length ? secondaryBrands : undefined,
      robot: selectedRobot,
      networks: selectedNetworks,
      formats: selectedFormats,
      campaignContext: selectedCampaign ? campaigns.find(c => c.id === selectedCampaign)?.description : campaignContext || undefined,
      memory,
      extraInstructions: extraInstructions || undefined,
    };

    try {
      // Phase 1: generate copy + image prompts
      const copyRes = await fetch('/api/ai/generate-content-piece', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
      });
      const copyData = await copyRes.json();
      if (!copyRes.ok) throw new Error(copyData.error ?? 'Error al generar contenido');
      const copyResult: ContentGenerationResult = copyData.result;
      setResult(copyResult);

      // Save to content_items
      let contentId: string | null = null;
      if (user && primaryBrand) {
        const token = session?.access_token ?? '';
        const saveRes = await fetch('/api/ai/save-content-item', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            user_id: user.id,
            primary_brand_id: primaryBrand.id,
            campaign_id: selectedCampaign || null,
            title: topic.trim().substring(0, 100),
            topic: topic.trim(),
            objective: objective.trim(),
            networks: selectedNetworks,
            formats: selectedFormats,
            final_copy: copyResult.copyMain,
            short_copy: copyResult.copyShort,
            linkedin_copy: copyResult.copyLinkedin,
            hashtags: copyResult.hashtags,
            cta: copyResult.cta,
            alt_text: copyResult.altText,
            carousel_slides: copyResult.slides,
            robot_id: selectedRobot.id,
            robot_used: selectedRobot.name,
            secondary_brands: secondaryBrands.map(b => b.id),
            output: copyResult,
            approval_status: 'draft',
          }),
        });
        const saveData = await saveRes.json();
        if (saveRes.ok && saveData.id) {
          contentId = saveData.id;
          setSavedContentId(contentId);
        }
        // Non-blocking: if save failed, content was still generated
      }

      setStep(4);

      // Phase 2: generate real images (non-blocking for UX, shows progress)
      if (copyResult.imagePrompts?.length && user) {
        setLoadingPhase('images');
        const imgRes = await fetch('/api/ai/generate-content-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formats: selectedFormats,
            imagePrompts: copyResult.imagePrompts,
            slides: copyResult.slides ?? [],
            primaryBrand,
            contentId: contentId ?? undefined,
            userId: user.id,
          }),
        });
        const imgData = await imgRes.json();
        if (imgRes.ok && imgData.assets) {
          setAssets(imgData.assets);
        }
      }

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
      setLoadingPhase(null);
    }
  }

  async function handleRegenerateImages() {
    if (!result?.imagePrompts?.length || !primaryBrand) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setLoadingPhase('images');
    setAssets([]);
    try {
      const imgRes = await fetch('/api/ai/generate-content-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formats: selectedFormats,
          imagePrompts: result.imagePrompts,
          slides: result.slides ?? [],
          primaryBrand,
          contentId: savedContentId ?? undefined,
          userId: user.id,
        }),
      });
      const imgData = await imgRes.json();
      if (imgRes.ok && imgData.assets) setAssets(imgData.assets);
    } finally {
      setLoadingPhase(null);
    }
  }

  async function copyText(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  const canNext = [
    !!primaryBrand,
    !!selectedRobot,
    selectedNetworks.length > 0 && selectedFormats.length > 0,
    topic.trim().length > 0 && objective.trim().length > 0,
  ];

  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-4xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-emerald-50">
              <Sparkles className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h1 className="text-base font-bold text-gray-900">Crear Contenido</h1>
                <span className="text-xs text-gray-400 font-medium">{STEPS[step]}</span>
              </div>
              <StepIndicator current={step} total={STEPS.length} />
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 py-8 max-w-4xl">

        {/* ── STEP 0: Brand ─────────────────────────────────── */}
        {step === 0 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Selecciona una marca</h2>
              <p className="text-sm text-gray-400">La IA usará toda la identidad de marca para generar contenido coherente.</p>
            </div>

            {loadingBrands ? (
              <div className="flex items-center gap-2 text-gray-400 py-8">
                <Loader2 className="w-4 h-4 animate-spin" /> Cargando marcas...
              </div>
            ) : brands.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-bold text-gray-700 mb-1">No tienes marcas configuradas</p>
                <p className="text-sm text-gray-400 mb-5">Debes crear una marca antes de generar contenido.</p>
                <Link href="/dashboard/content/brands" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
                  Crear primera marca
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-2">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Marca Principal <span className="text-red-400">*</span></p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {brands.map(brand => {
                      const active = primaryBrand?.id === brand.id;
                      return (
                        <button
                          key={brand.id}
                          type="button"
                          onClick={() => { setPrimaryBrand(brand); setSecondaryBrands([]); }}
                          className="text-left rounded-2xl border-2 p-4 transition-all duration-150 flex items-start gap-3"
                          style={{
                            borderColor: active ? (brand.primary_color || '#10b981') : '#e5e7eb',
                            backgroundColor: active ? `${brand.primary_color || '#10b981'}10` : 'white',
                          }}
                        >
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-100"
                            style={{ backgroundColor: brand.primary_color ? `${brand.primary_color}20` : '#f0fdf4' }}>
                            {brand.logo_url ? (
                              <img src={brand.logo_url} alt={brand.name} className="w-8 h-8 object-contain" />
                            ) : (
                              <BookOpen className="w-5 h-5" style={{ color: brand.primary_color || '#10b981' }} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="font-bold text-gray-900 text-sm">{brand.name}</p>
                              {active && <Check className="w-4 h-4" style={{ color: brand.primary_color || '#10b981' }} />}
                            </div>
                            {brand.tagline && <p className="text-xs text-gray-400 mt-0.5 truncate">{brand.tagline}</p>}
                            {brand.tone && <p className="text-xs text-gray-500 mt-1">Tono: {brand.tone}</p>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {primaryBrand && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => setShowSecondary(!showSecondary)}
                      className="flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      {showSecondary ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      Co-branding: agregar marcas secundarias (opcional)
                    </button>

                    {showSecondary && (
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {brands.filter(b => b.id !== primaryBrand.id).map(brand => {
                          const active = secondaryBrands.some(b => b.id === brand.id);
                          return (
                            <button
                              key={brand.id}
                              type="button"
                              onClick={() => setSecondaryBrands(prev => active ? prev.filter(b => b.id !== brand.id) : [...prev, brand])}
                              className="text-left rounded-xl border-2 px-3 py-2.5 transition-all text-sm flex items-center gap-2"
                              style={{
                                borderColor: active ? '#6366f1' : '#e5e7eb',
                                backgroundColor: active ? '#eef2ff' : 'white',
                              }}
                            >
                              <div className="w-6 h-6 rounded-lg flex items-center justify-center overflow-hidden border border-gray-100"
                                style={{ backgroundColor: brand.primary_color ? `${brand.primary_color}20` : '#f5f5f5' }}>
                                {brand.logo_url ? (
                                  <img src={brand.logo_url} alt={brand.name} className="w-5 h-5 object-contain" />
                                ) : (
                                  <BookOpen className="w-3 h-3 text-gray-400" />
                                )}
                              </div>
                              <span className="font-medium text-gray-800">{brand.name}</span>
                              {active && <Check className="w-3.5 h-3.5 text-indigo-500 ml-auto" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {primaryBrand && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors"
                >
                  Siguiente: Robot <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 1: Robot ─────────────────────────────────── */}
        {step === 1 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Selecciona un robot</h2>
              <p className="text-sm text-gray-400">El robot define el estilo, rol y prompt maestro de generación.</p>
            </div>

            {loadingRobots ? (
              <div className="flex items-center gap-2 text-gray-400 py-8">
                <Loader2 className="w-4 h-4 animate-spin" /> Cargando robots...
              </div>
            ) : robots.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <Bot className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-bold text-gray-700 mb-1">No tienes robots configurados</p>
                <p className="text-sm text-gray-400 mb-5">Crea un robot con su prompt maestro para guiar la generación.</p>
                <Link href="/dashboard/content/robots" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
                  Crear primer robot
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {robots.map(robot => {
                  const active = selectedRobot?.id === robot.id;
                  return (
                    <button
                      key={robot.id}
                      type="button"
                      onClick={() => setSelectedRobot(robot)}
                      className="text-left rounded-2xl border-2 p-4 transition-all duration-150"
                      style={{
                        borderColor: active ? '#f59e0b' : '#e5e7eb',
                        backgroundColor: active ? '#fffbeb' : 'white',
                      }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                          <Bot className="w-5 h-5 text-amber-500" />
                        </div>
                        {active && (
                          <span className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-gray-900 text-sm mb-1">{robot.name}</p>
                      {robot.description && <p className="text-xs text-gray-400 line-clamp-2">{robot.description}</p>}
                      {robot.robot_type && (
                        <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-semibold">{robot.robot_type}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button onClick={() => setStep(0)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Atrás
              </button>
              {selectedRobot && (
                <button onClick={() => setStep(2)} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
                  Siguiente: Redes <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 2: Networks & Formats ────────────────────── */}
        {step === 2 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Redes sociales y formatos</h2>
              <p className="text-sm text-gray-400">Elige las redes y los formatos específicos que necesitas. Puedes activar modo carrusel por formato.</p>
            </div>

            <div className="space-y-4">
              {NETWORKS.map(({ id, label, Icon, color, bg }) => {
                const active = selectedNetworks.includes(id);
                return (
                  <div key={id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleNetwork(id)}
                      className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: bg }}>
                        <Icon className="w-5 h-5" style={{ color }} />
                      </div>
                      <span className="font-bold text-gray-900 flex-1">{label}</span>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${active ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                        {active && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                    </button>

                    {active && (
                      <div className="px-5 pb-4 border-t border-gray-50 pt-3">
                        <p className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Formatos</p>
                        <div className="flex flex-wrap gap-2">
                          {FORMAT_OPTIONS[id]?.map(({ id: fid, label: flabel, dimensions }) => {
                            const sel = isFormatSelected(id, fid);
                            return (
                              <button
                                key={fid}
                                type="button"
                                onClick={() => toggleFormat(id, fid, dimensions)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                                style={{
                                  borderColor: sel ? color : '#e5e7eb',
                                  backgroundColor: sel ? `${color}15` : 'white',
                                  color: sel ? color : '#6b7280',
                                }}
                              >
                                <LayoutGrid className="w-3 h-3" />
                                {flabel}
                                <span className="text-gray-400 font-normal">{dimensions}</span>
                              </button>
                            );
                          })}
                        </div>
                        {/* Single carousel toggle per network */}
                        {CAROUSEL_NETWORKS.has(id) && selectedFormats.some(f => f.network === id && CAROUSEL_ELIGIBLE_FORMAT(f.format)) && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => toggleCarousel(id)}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                              style={{
                                borderColor: isCarouselActive(id) ? '#f59e0b' : '#e5e7eb',
                                backgroundColor: isCarouselActive(id) ? '#fffbeb' : 'white',
                                color: isCarouselActive(id) ? '#d97706' : '#9ca3af',
                              }}
                            >
                              <Layers className="w-3 h-3" />
                              {isCarouselActive(id) ? 'Carrusel activo' : 'Agregar Carrusel'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedFormats.length > 0 && (
              <div className="mt-4 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 text-xs text-emerald-700 font-medium">
                {selectedFormats.length} formato{selectedFormats.length > 1 ? 's' : ''} seleccionado{selectedFormats.length > 1 ? 's' : ''}:
                {' '}{selectedFormats.map(f => `${f.network} ${f.format}${f.isCarousel ? ' (carrusel)' : ''}`).join(' · ')}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Atrás
              </button>
              {canNext[2] && (
                <button onClick={() => setStep(3)} className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors">
                  Siguiente: Contenido <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 3: Topic & Objective ─────────────────────── */}
        {step === 3 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Define el contenido</h2>
              <p className="text-sm text-gray-400">El tema y objetivo son obligatorios. El contexto adicional mejora los resultados.</p>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Tema del contenido <span className="text-red-400">*</span>
                </label>
                <input
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  placeholder="Ej: Los 5 beneficios del seguro de vida para familias jóvenes"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800"
                />
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Objetivo del contenido <span className="text-red-400">*</span>
                </label>
                <input
                  value={objective}
                  onChange={e => setObjective(e.target.value)}
                  placeholder="Ej: Generar leads de padres de familia de 30-45 años"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800"
                />
              </div>

              {campaigns.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Campaña (opcional)</label>
                  <select
                    value={selectedCampaign}
                    onChange={e => setSelectedCampaign(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-700 bg-white"
                  >
                    <option value="">Sin campaña</option>
                    {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <label className="block text-sm font-bold text-gray-700 mb-2">Instrucciones adicionales (opcional)</label>
                <textarea
                  value={extraInstructions}
                  onChange={e => setExtraInstructions(e.target.value)}
                  placeholder="Ej: Menciona la promoción de verano, usa emojis moderados, incluye precio desde $X..."
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800"
                />
              </div>
            </div>

            {/* Summary */}
            <div className="mt-5 bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs space-y-1.5">
              <p className="font-bold text-gray-600 uppercase tracking-widest text-[10px] mb-2">Resumen de generación</p>
              <div className="flex gap-2"><span className="text-gray-400 w-24">Marca:</span><span className="font-semibold text-gray-700">{primaryBrand?.name}</span></div>
              <div className="flex gap-2"><span className="text-gray-400 w-24">Robot:</span><span className="font-semibold text-gray-700">{selectedRobot?.name}</span></div>
              <div className="flex gap-2"><span className="text-gray-400 w-24">Formatos:</span><span className="font-semibold text-gray-700">{selectedFormats.length} seleccionados</span></div>
              {secondaryBrands.length > 0 && <div className="flex gap-2"><span className="text-gray-400 w-24">Co-branding:</span><span className="font-semibold text-gray-700">{secondaryBrands.map(b => b.name).join(', ')}</span></div>}
            </div>

            {error && (
              <div className="mt-4 bg-red-50 border border-red-100 rounded-2xl p-4 text-sm text-red-600">{error}</div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button onClick={() => setStep(2)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Atrás
              </button>
              <button
                onClick={handleGenerate}
                disabled={!canNext[3] || loading}
                className="flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: canNext[3] && !loading ? '0 4px 14px rgba(16,185,129,0.35)' : 'none' }}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? 'Generando contenido...' : 'Generar Contenido'}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Result ────────────────────────────────── */}
        {step === 4 && result && (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-1">Contenido generado</h2>
                <p className="text-sm text-gray-400">Imágenes, copys y formatos listos para publicar.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAiDetails(!showAiDetails)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-100 border border-gray-200 transition-colors"
                >
                  <Info className="w-3.5 h-3.5" />
                  {showAiDetails ? 'Ocultar detalles IA' : 'Ver detalles IA'}
                </button>
                <button
                  onClick={() => { setStep(3); setResult(null); setAssets([]); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Regenerar todo
                </button>
              </div>
            </div>

            {/* AI Details (hidden by default) */}
            {showAiDetails && (
              <div className="mb-5 bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs space-y-1.5">
                <p className="font-bold text-gray-600 uppercase tracking-widest text-[10px] mb-2">Detalles IA</p>
                {result.brandContextUsed && <p className="text-gray-500"><span className="font-semibold">Contexto de marca:</span> {result.brandContextUsed}</p>}
                <p className="text-gray-500"><span className="font-semibold">Marca:</span> {primaryBrand?.name}</p>
                <p className="text-gray-500"><span className="font-semibold">Robot:</span> {selectedRobot?.name}</p>
              </div>
            )}

            <div className="space-y-5">
              {/* ── IMAGES GALLERY ───────────────────────────── */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-2 mb-4">
                  <ImageIcon className="w-4 h-4 text-emerald-500" />
                  <span className="text-sm font-bold text-gray-800">Imágenes Generadas</span>
                  {loadingPhase === 'images' && (
                    <span className="flex items-center gap-1.5 text-xs text-amber-500 ml-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Generando imágenes...
                    </span>
                  )}
                  {assets.length > 0 && !loadingPhase && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-semibold ml-1">{assets.filter(a => a.status === 'ready').length} listas</span>
                  )}
                  {!loadingPhase && (
                    <button
                      onClick={handleRegenerateImages}
                      className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 border border-gray-200 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" /> Regenerar imágenes
                    </button>
                  )}
                </div>

                {/* Image grid */}
                {loadingPhase === 'images' && assets.length === 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {selectedFormats.map((f, i) => (
                      <div key={i} className="aspect-square rounded-xl bg-gray-100 animate-pulse flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 text-gray-300 animate-spin" />
                        <span className="text-xs text-gray-400">{f.network} {f.format}</span>
                      </div>
                    ))}
                  </div>
                ) : assets.length > 0 ? (
                  <>
                    {previewAsset && (
                      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={() => setPreviewAsset(null)}>
                        <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
                        <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-between px-4 py-3 bg-black/70 rounded-t-2xl border border-white/10 shrink-0">
                            <span className="text-sm font-medium text-white/80 truncate">{previewAsset.filename}</span>
                            <div className="flex items-center gap-2 ml-4 shrink-0">
                              <a href={previewAsset.url} download={previewAsset.filename} onClick={e => e.stopPropagation()} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold text-white transition-colors">
                                <Download className="w-3.5 h-3.5" /> Descargar
                              </a>
                              <button type="button" onClick={() => setPreviewAsset(null)} className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="bg-black/40 rounded-b-2xl overflow-hidden border border-t-0 border-white/10 flex items-center justify-center" style={{ maxHeight: 'calc(90vh - 52px)' }}>
                            <img src={previewAsset.url} alt={previewAsset.filename} className="max-w-full max-h-full object-contain" style={{ maxHeight: 'calc(90vh - 52px)' }} />
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {assets.map((asset, i) => (
                        <div key={i} className="rounded-xl overflow-hidden border border-gray-100 shadow-sm">
                          {asset.status === 'ready' && asset.fileUrl ? (
                            <div className="relative group">
                              <img
                                src={asset.fileUrl}
                                alt={`${asset.network} ${asset.format}`}
                                className="w-full aspect-square object-cover cursor-zoom-in"
                                onClick={() => setPreviewAsset({ url: asset.fileUrl, filename: `${asset.network}-${asset.format}.png` })}
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button type="button" onClick={() => setPreviewAsset({ url: asset.fileUrl, filename: `${asset.network}-${asset.format}.png` })} title="Ver imagen completa" className="p-2 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors">
                                  <Maximize2 className="w-4 h-4" />
                                </button>
                                {asset.fileUrl.startsWith('data:') ? (
                                  <a href={asset.fileUrl} download={`${asset.network}-${asset.format}.png`} className="px-3 py-1.5 bg-white rounded-lg text-xs font-bold text-gray-800 hover:bg-gray-100">Descargar</a>
                                ) : (
                                  <a href={asset.fileUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 bg-white rounded-lg text-xs font-bold text-gray-800 hover:bg-gray-100">Abrir</a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="aspect-square bg-red-50 flex flex-col items-center justify-center gap-2 p-3 text-center">
                              <AlertCircle className="w-5 h-5 text-red-400" />
                              <span className="text-xs text-red-500 font-medium">Error al generar</span>
                              {asset.error && <span className="text-[10px] text-red-400">{asset.error.substring(0, 60)}</span>}
                            </div>
                          )}
                          <div className="px-2.5 py-2 bg-gray-50 border-t border-gray-100">
                            <p className="text-xs font-semibold text-gray-600 capitalize">{asset.network}</p>
                            <p className="text-[10px] text-gray-400">{asset.format} · {asset.dimensions}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="bg-gray-50 rounded-xl p-8 text-center">
                    <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Las imágenes aparecerán aquí</p>
                    <button onClick={handleRegenerateImages} className="mt-3 text-xs text-emerald-500 font-semibold hover:text-emerald-700">
                      Generar imágenes
                    </button>
                  </div>
                )}
              </div>

              {/* ── COPY MAIN ──────────────────────────────── */}
              <CopyBlock
                icon={<AlignLeft className="w-4 h-4 text-blue-500" />}
                title="Copy Principal"
                badge="Principal"
                badgeColor="#3b82f6"
                content={result.copyMain}
                field="copyMain"
                copiedField={copiedField}
                onCopy={copyText}
              />

              {/* ── COPY SHORT ─────────────────────────────── */}
              <CopyBlock
                icon={<MessageSquare className="w-4 h-4 text-emerald-500" />}
                title="Caption Corto"
                badge={`${result.copyShort?.length ?? 0} chars`}
                badgeColor="#10b981"
                content={result.copyShort}
                field="copyShort"
                copiedField={copiedField}
                onCopy={copyText}
              />

              {/* ── LINKEDIN ───────────────────────────────── */}
              {result.copyLinkedin && (
                <CopyBlock
                  icon={<Linkedin className="w-4 h-4 text-[#0A66C2]" />}
                  title="Copy LinkedIn"
                  badge="LinkedIn"
                  badgeColor="#0A66C2"
                  content={result.copyLinkedin}
                  field="copyLinkedin"
                  copiedField={copiedField}
                  onCopy={copyText}
                />
              )}

              {/* ── HASHTAGS + CTA + ALT ───────────────────── */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Hash className="w-4 h-4 text-pink-500" />
                    <span className="text-sm font-bold text-gray-800">Hashtags</span>
                    <button onClick={() => copyText(result.hashtags.map(h => `#${h}`).join(' '), 'hashtags')} className="ml-auto p-1 rounded-lg hover:bg-gray-50 text-gray-400">
                      {copiedField === 'hashtags' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags.map(h => (
                      <span key={h} className="text-xs px-2 py-1 rounded-full bg-pink-50 text-pink-600 font-medium">#{h}</span>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Target className="w-4 h-4 text-amber-500" />
                    <span className="text-sm font-bold text-gray-800">CTA</span>
                    <button onClick={() => copyText(result.cta, 'cta')} className="ml-auto p-1 rounded-lg hover:bg-gray-50 text-gray-400">
                      {copiedField === 'cta' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-sm text-gray-700 font-medium">{result.cta}</p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Eye className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-bold text-gray-800">Alt Text</span>
                    <button onClick={() => copyText(result.altText, 'altText')} className="ml-auto p-1 rounded-lg hover:bg-gray-50 text-gray-400">
                      {copiedField === 'altText' ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-sm text-gray-500 italic">{result.altText}</p>
                </div>
              </div>

              {/* ── CAROUSEL SLIDES ────────────────────────── */}
              {result.slides?.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Layers className="w-4 h-4 text-amber-500" />
                    <span className="text-sm font-bold text-gray-800">Slides del Carrusel</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-semibold">{result.slides.length} slides</span>
                  </div>
                  <div className="space-y-2">
                    {result.slides.map((slide: GeneratedSlide, i) => (
                      <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setExpandedSlide(expandedSlide === i ? null : i)}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                        >
                          <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 text-xs font-bold flex items-center justify-center flex-shrink-0">{slide.index + 1}</span>
                          <span className="text-sm text-gray-700 flex-1 truncate">{slide.hook || slide.copy}</span>
                          {expandedSlide === i ? <ChevronUp className="w-3.5 h-3.5 text-gray-400" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400" />}
                        </button>
                        {expandedSlide === i && (
                          <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
                            {slide.hook && <div><p className="text-xs font-bold text-amber-600 mb-1">Hook</p><p className="text-sm text-gray-700">{slide.hook}</p></div>}
                            <div><p className="text-xs font-bold text-gray-500 mb-1">Copy</p><p className="text-sm text-gray-700">{slide.copy}</p></div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <Link href="/dashboard/content/library" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors border border-gray-200">
                <FileText className="w-3.5 h-3.5" /> Ver biblioteca
              </Link>
              <button
                onClick={() => { setStep(0); setPrimaryBrand(null); setSelectedRobot(null); setSelectedNetworks([]); setSelectedFormats([]); setTopic(''); setObjective(''); setResult(null); setAssets([]); setError(null); }}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors"
              >
                <Sparkles className="w-4 h-4" /> Crear otro
              </button>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {loading && step === 3 && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl p-8 text-center max-w-xs mx-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7 text-emerald-500 animate-pulse" />
              </div>
              <p className="font-bold text-gray-900 mb-1">
                {loadingPhase === 'images' ? 'Generando imágenes...' : 'Generando contenido...'}
              </p>
              <p className="text-sm text-gray-400">
                {loadingPhase === 'images'
                  ? `Creando ${selectedFormats.length} imagen${selectedFormats.length > 1 ? 'es' : ''} con IA`
                  : `La IA está construyendo todas las piezas para ${primaryBrand?.name}`}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CopyBlock({
  icon, title, badge, badgeColor, content, field, copiedField, onCopy
}: {
  icon: React.ReactNode;
  title: string;
  badge: string;
  badgeColor: string;
  content: string;
  field: string;
  copiedField: string | null;
  onCopy: (text: string, field: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = content?.length > 300;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <span className="text-sm font-bold text-gray-800">{title}</span>
        <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: `${badgeColor}15`, color: badgeColor }}>{badge}</span>
        <div className="ml-auto flex items-center gap-2">
          {isLong && (
            <button onClick={() => setExpanded(!expanded)} className="p-1 rounded-lg hover:bg-gray-50 text-gray-400">
              {expanded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          )}
          <button onClick={() => onCopy(content, field)} className="p-1 rounded-lg hover:bg-gray-50 text-gray-400">
            {copiedField === field ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      <p className={`text-sm text-gray-700 leading-relaxed whitespace-pre-wrap ${isLong && !expanded ? 'line-clamp-4' : ''}`}>
        {content}
      </p>
      {isLong && !expanded && (
        <button onClick={() => setExpanded(true)} className="mt-2 text-xs text-emerald-500 font-semibold hover:text-emerald-700">Ver completo</button>
      )}
    </div>
  );
}
