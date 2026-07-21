'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft, ArrowRight, Check, Loader2, Sparkles, BookOpen, Bot,
  Instagram, Facebook, Linkedin, Twitter, Music2, Copy, CheckCheck,
  Hash, MessageSquare, AlignLeft, Target, ChevronDown, ChevronUp,
  Layers, Eye, EyeOff, RefreshCw, LayoutGrid, ImageIcon,
  AlertCircle, Info, Library, ThumbsUp, X, Maximize2, Download, Pencil, Send
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/auth/context';
import type { ContentBrand, ContentRobot } from '@/lib/supabase/types';
import type { ContentGenerationResult, GeneratedSlide } from '@/lib/ai/content-piece-prompts';
import type { GeneratedContentAsset } from '@/app/api/ai/generate-content-images/route';

const supabase = createClient();

const NETWORKS = [
  { id: 'instagram', label: 'Instagram', Icon: Instagram, color: '#E1306C', bg: '#fdf2f8' },
  { id: 'facebook', label: 'Facebook', Icon: Facebook, color: '#1877F2', bg: '#eff6ff' },
  { id: 'linkedin', label: 'LinkedIn', Icon: Linkedin, color: '#0A66C2', bg: '#eff6ff' },
  { id: 'tiktok', label: 'TikTok', Icon: Music2, color: '#010101', bg: '#f8f8f8' },
  { id: 'x', label: 'X / Twitter', Icon: Twitter, color: '#000000', bg: '#f8f8f8' },
];

// Networks that support carousel and the format eligible for it
const CAROUSEL_NETWORKS = new Set(['instagram', 'facebook', 'linkedin']);
const CAROUSEL_ELIGIBLE_FORMAT = (fid: string) => ['square', 'portrait', 'landscape'].includes(fid);

// Instagram carousels are always 4:5 (1080x1350) per platform best practice
const CAROUSEL_DIMENSION_OVERRIDE: Record<string, string> = {
  instagram: '1080x1350',
};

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

const STEPS = [
  { label: 'Elegir Marca', short: 'Marca' },
  { label: 'Elegir Robot', short: 'Robot' },
  { label: 'Ejecutar', short: 'Ejecutar' },
];

function StepHeader({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2">
      {STEPS.map((s, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all"
            style={{
              backgroundColor: i < step ? '#ecfdf5' : i === step ? '#10b981' : '#f3f4f6',
              color: i < step ? '#059669' : i === step ? 'white' : '#9ca3af',
            }}
          >
            {i < step ? <Check className="w-3 h-3" strokeWidth={3} /> : <span>{i + 1}</span>}
            <span className="hidden sm:inline">{s.short}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="w-6 h-px" style={{ backgroundColor: i < step ? '#10b981' : '#e5e7eb' }} />
          )}
        </div>
      ))}
    </div>
  );
}

function GeneratePageInner() {
  const searchParams = useSearchParams();
  const preselectedBrandId = searchParams.get('brandId');
  const preselectedRobotId = searchParams.get('robotId');
  const { session } = useAuth();

  const [step, setStep] = useState(0);

  const [brands, setBrands] = useState<ContentBrand[]>([]);
  const [primaryBrand, setPrimaryBrand] = useState<ContentBrand | null>(null);
  // Enriched version of primaryBrand with design_documents loaded (set during generation)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [brandWithDocs, setBrandWithDocs] = useState<any>(null);
  const [loadingBrands, setLoadingBrands] = useState(true);

  const [robots, setRobots] = useState<ContentRobot[]>([]);
  const [selectedRobot, setSelectedRobot] = useState<ContentRobot | null>(null);
  const [loadingRobots, setLoadingRobots] = useState(false);

  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<FormatSelection[]>([]);
  const [expandFullConfig, setExpandFullConfig] = useState(false);

  const [topic, setTopic] = useState('');
  const [objective, setObjective] = useState('');
  const [extraInstructions, setExtraInstructions] = useState('');

  const [loading, setLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState<'copy' | 'images' | null>(null);
  const [imgSeconds, setImgSeconds] = useState(0);
  const imgTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const [result, setResult] = useState<ContentGenerationResult | null>(null);
  const [assets, setAssets] = useState<GeneratedContentAsset[]>([]);
  const [savedContentId, setSavedContentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [expandedSlide, setExpandedSlide] = useState<number | null>(null);
  const [showAiDetails, setShowAiDetails] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [approvedStyles, setApprovedStyles] = useState<Set<number>>(new Set());
  const [editTarget, setEditTarget] = useState<{ asset: GeneratedContentAsset; index: number } | null>(null);
  const [editInstruction, setEditInstruction] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  const loadBrands = useCallback(async () => {
    setLoadingBrands(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoadingBrands(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_brands').select('*').eq('user_id', user.id).eq('status', 'active').order('name');
    const list: ContentBrand[] = data ?? [];
    setBrands(list);
    if (preselectedBrandId) {
      const found = list.find(b => b.id === preselectedBrandId);
      if (found) { setPrimaryBrand(found); setStep(1); }
    }
    setLoadingBrands(false);
  }, [preselectedBrandId]);

  const loadRobots = useCallback(async () => {
    setLoadingRobots(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoadingRobots(false); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('content_robots').select('*').eq('user_id', user.id).eq('status', 'active').order('name');
    const list: ContentRobot[] = data ?? [];
    setRobots(list);
    if (preselectedRobotId) {
      const found = list.find(r => r.id === preselectedRobotId);
      if (found) applyRobotDefaults(found);
    }
    setLoadingRobots(false);
  }, [preselectedRobotId]);

  useEffect(() => { loadBrands(); }, [loadBrands]);
  useEffect(() => { if (step >= 1) loadRobots(); }, [step, loadRobots]);

  function applyRobotDefaults(robot: ContentRobot) {
    setSelectedRobot(robot);
    setExpandFullConfig(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const savedSelections = (robot as any).default_format_selections as FormatSelection[] | undefined;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const savedObjective = (robot as any).default_objective as string | undefined;

    if (savedSelections?.length) {
      const nets = Array.from(new Set(savedSelections.map(s => s.network)));
      setSelectedNetworks(nets);
      setSelectedFormats(savedSelections);
    } else if (robot.default_platforms?.length) {
      setSelectedNetworks(robot.default_platforms);
      const fmts: FormatSelection[] = [];
      for (const net of robot.default_platforms) {
        const opts = FORMAT_OPTIONS[net];
        if (opts?.[0]) fmts.push({ network: net, format: opts[0].id, dimensions: opts[0].dimensions });
      }
      setSelectedFormats(fmts);
    }

    if (savedObjective) setObjective(savedObjective);

    // Always skip the config step — configuration is done in the robot settings
    setStep(2);
  }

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
    setSelectedFormats(prev => {
      const has = prev.some(f => f.network === network && f.format === format);
      if (has) return prev.filter(f => !(f.network === network && f.format === format));
      return [...prev, { network, format, dimensions }];
    });
  }

  function toggleCarousel(network: string) {
    setSelectedFormats(prev => {
      const networkFormats = prev.filter(f => f.network === network);
      const eligibleFormats = networkFormats.filter(f => CAROUSEL_ELIGIBLE_FORMAT(f.format));
      const currentlyOn = eligibleFormats.some(f => f.isCarousel);

      if (currentlyOn) {
        // Turn off carousel on all eligible formats
        return prev.map(f =>
          f.network === network && CAROUSEL_ELIGIBLE_FORMAT(f.format) ? { ...f, isCarousel: false } : f,
        );
      }

      if (eligibleFormats.length > 0) {
        // Turn on carousel for existing eligible formats
        return prev.map(f =>
          f.network === network && CAROUSEL_ELIGIBLE_FORMAT(f.format) ? { ...f, isCarousel: true } : f,
        );
      }

      // No eligible formats selected — auto-add square as carousel format
      const squareOption = FORMAT_OPTIONS[network]?.find(f => f.id === 'square')
        ?? FORMAT_OPTIONS[network]?.find(f => CAROUSEL_ELIGIBLE_FORMAT(f.id));
      if (!squareOption) return prev;
      return [...prev, { network, format: squareOption.id, dimensions: squareOption.dimensions, isCarousel: true }];
    });
  }

  // Returns true if carousel is active for at least one eligible format in this network
  function isCarouselActive(network: string): boolean {
    return selectedFormats.some(f => f.network === network && f.isCarousel);
  }

  // Build image prompts from formats when AI didn't return them (e.g. all-carousel config)
  function buildFallbackImagePrompts(
    formats: Array<{ network: string; format: string; dimensions: string; isCarousel?: boolean }>,
    topicText: string,
    brand: ContentBrand,
  ) {
    return formats.map(f => ({
      network: f.network,
      format: f.format,
      dimensions: f.dimensions,
      prompt: `DISEÑO SPLIT-LAYOUT: Mitad izquierda fondo sólido ${brand.primary_color || '#cc0000'} con texto bold blanco en español sobre "${topicText}". Mitad derecha con imagen profesional relevante al tema. Estilo ${brand.visual_style || 'profesional, moderno, limpio'}. Colores: ${brand.primary_color || '#cc0000'}${brand.secondary_color ? ' y ' + brand.secondary_color : ''}.`,
    }));
  }

  async function handleGenerate() {
    if (!primaryBrand || !selectedRobot || !selectedNetworks.length || !selectedFormats.length || !topic.trim()) return;

    // Fall back to the topic itself when no objective is configured on the robot
    const effectiveObjective = objective.trim() || topic.trim();
    if (!objective.trim()) setObjective(effectiveObjective);

    setLoading(true);
    setLoadingPhase('copy');
    setError(null);
    setResult(null);
    setAssets([]);
    setSavedContentId(null);

    // Use fresh auth to avoid stale session state
    const { data: { user } } = await supabase.auth.getUser();
    const memory = user ? await (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any).from('content_brand_memory')
        .select('*')
        .or(`brand_id.eq.${primaryBrand.id},robot_id.eq.${selectedRobot.id}`)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30);
      return data ?? [];
    })() : [];

    // Load design documents for this brand to inform image generation style
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: designDocs } = await (supabase as any).from('brand_design_documents')
      .select('name, description, public_url, mime_type')
      .eq('brand_id', primaryBrand.id)
      .order('created_at', { ascending: false })
      .limit(10);
    const brandWithDocsLocal = { ...primaryBrand, design_documents: designDocs ?? [] };
    setBrandWithDocs(brandWithDocsLocal);

    try {
      // Call server-side route (avoids CORS issues with direct OpenAI calls from browser)
      const contentPieceRes = await fetch('/api/ai/generate-content-piece', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          objective: effectiveObjective,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          primaryBrand: brandWithDocsLocal as any,
          robot: selectedRobot,
          networks: selectedNetworks,
          formats: selectedFormats,
          memory,
          extraInstructions: extraInstructions || undefined,
        }),
      });
      if (!contentPieceRes.ok) {
        const errBody = await contentPieceRes.json().catch(() => ({})) as { error?: string };
        throw new Error(errBody.error ?? `Error del servidor (${contentPieceRes.status})`);
      }
      const { result: copyResult } = await contentPieceRes.json() as { result: ContentGenerationResult };
      setResult(copyResult);

      let contentId: string | null = null;
      if (user) {
        try {
          // Call SECURITY DEFINER RPC directly from client — bypasses RLS, works with anon key
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: newId, error: saveErr } = await (supabase as any).rpc('save_content_item', {
            p_user_id: user.id,
            p_primary_brand_id: primaryBrand.id,
            p_secondary_brands: [] as string[],
            p_title: topic.trim().substring(0, 100),
            p_topic: topic.trim(),
            p_objective: effectiveObjective,
            p_networks: selectedNetworks,
            p_formats: selectedFormats,
            p_final_copy: copyResult.copyMain ?? '',
            p_short_copy: copyResult.copyShort ?? '',
            p_linkedin_copy: copyResult.copyLinkedin ?? '',
            p_hashtags: copyResult.hashtags ?? [],
            p_cta: copyResult.cta ?? '',
            p_alt_text: copyResult.altText ?? '',
            p_carousel_slides: copyResult.slides ?? [],
            p_robot_id: selectedRobot.id,
            p_robot_used: selectedRobot.name ?? '',
            p_output: copyResult,
            p_approval_status: 'draft',
          });
          if (saveErr) {
            console.error('[generate] save_content_item RPC error:', saveErr.code, saveErr.message, saveErr.details);
          } else if (newId) {
            contentId = newId as string;
            setSavedContentId(contentId);
          }
        } catch (saveEx) {
          console.error('[generate] save_content_item exception:', saveEx);
        }
      }

      setShowResult(true);

      // Helper to persist images via client-side SECURITY DEFINER RPC
      const persistImages = async (imageRecords: object[], id: string) => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error: patchErr } = await (supabase as any).rpc('update_content_item_images', {
            p_id: id,
            p_user_id: user!.id,
            p_generated_images: imageRecords,
            p_approval_status: 'draft',
          });
          if (patchErr) console.error('[generate] update_content_item_images error:', patchErr.code, patchErr.message);
        } catch (e) {
          console.error('[generate] update_content_item_images exception:', e);
        }
      };

      // Mark item as 'generated' even when no images were requested
      if (contentId && !copyResult.imagePrompts?.length) {
        await persistImages([], contentId);
      }

      if (user && selectedFormats.length > 0) {
        const imagePromptsToUse = (copyResult.imagePrompts?.length)
          ? copyResult.imagePrompts
          : buildFallbackImagePrompts(selectedFormats, topic.trim(), primaryBrand);

        setLoadingPhase('images');
        setImgSeconds(0);
        imgTimerRef.current = setInterval(() => setImgSeconds(s => s + 1), 1000);

        // Separate carousel vs non-carousel formats
        const nonCarouselFormats = selectedFormats.filter(f => !f.isCarousel);
        const carouselFormatRaw = selectedFormats.find(f => f.isCarousel);
        // Apply platform-specific dimension override for carousels (e.g. Instagram 4:5)
        const carouselFormat = carouselFormatRaw
          ? { ...carouselFormatRaw, dimensions: CAROUSEL_DIMENSION_OVERRIDE[carouselFormatRaw.network] ?? carouselFormatRaw.dimensions }
          : undefined;
        const allCollected: GeneratedContentAsset[] = [];

        try {
          // Generate one image per non-carousel format in parallel — UI updates as each resolves
          const formatJobs = nonCarouselFormats.map(async (fmt) => {
            const promptForFmt = imagePromptsToUse.find(p => p.network === fmt.network && p.format === fmt.format)
              ?? imagePromptsToUse[0];
            if (!promptForFmt) return;
            try {
              const res = await fetch('/api/ai/generate-content-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  formats: [fmt],
                  imagePrompts: [promptForFmt],
                  slides: [],
                  primaryBrand: brandWithDocsLocal as any,
                  contentId: contentId ?? undefined,
                  userId: user.id,
                }),
              });
              if (!res.ok) return;
              const data = await res.json();
              if (data.modelUsed) console.info('[image-gen] model used:', data.modelUsed);
              if (data.assets?.length) {
                setAssets(prev => [...prev, ...data.assets]);
                allCollected.push(...data.assets);
              }
            } catch {/* ignore per-format errors */}
          });

          // Also generate carousel slides if applicable
          const slideJob = carouselFormat && copyResult.slides?.length
            ? (async () => {
                const promptForCarousel = imagePromptsToUse.find(p => p.network === carouselFormat.network && p.format === carouselFormat.format)
                  ?? imagePromptsToUse[0];
                if (!promptForCarousel) return;
                try {
                  const res = await fetch('/api/ai/generate-content-images', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      formats: [carouselFormat],
                      imagePrompts: [promptForCarousel],
                      slides: copyResult.slides ?? [],
                      primaryBrand: brandWithDocsLocal as any,
                      contentId: contentId ?? undefined,
                      userId: user.id,
                    }),
                  });
                  if (!res.ok) return;
                  const data = await res.json();
                  if (data.assets?.length) {
                    setAssets(prev => [...prev, ...data.assets]);
                    allCollected.push(...data.assets);
                  }
                } catch {/* ignore */}
              })()
            : Promise.resolve();

          await Promise.all([...formatJobs, slideJob]);

          // Persist all images at once after all are collected
          if (contentId && allCollected.length > 0) {
            const imageRecords = allCollected
              .filter(a => a.fileUrl)
              .map(a => ({
                network: a.network,
                format: a.format,
                dimensions: a.dimensions,
                fileUrl: a.fileUrl,
                storagePath: a.storagePath ?? null,
                isCarousel: a.isCarousel ?? false,
                slideIndex: a.slideIndex ?? null,
              }));
            await persistImages(imageRecords, contentId);
          }
        } finally {
          if (imgTimerRef.current) { clearInterval(imgTimerRef.current); imgTimerRef.current = null; }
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
    if (!primaryBrand || selectedFormats.length === 0) {
      setError('Recarga la página y genera contenido nuevamente para poder generar imágenes.');
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const imagePromptsToUse = (result?.imagePrompts?.length)
      ? result.imagePrompts
      : buildFallbackImagePrompts(selectedFormats, topic.trim() || result?.brandContextUsed || 'contenido de marca', primaryBrand);

    setLoadingPhase('images');
    setImgSeconds(0);
    imgTimerRef.current = setInterval(() => setImgSeconds(s => s + 1), 1000);
    setAssets([]);
    const allCollectedRgn: GeneratedContentAsset[] = [];

    try {
      const nonCarouselFmts = selectedFormats.filter(f => !f.isCarousel);
      const carouselFmtRaw = selectedFormats.find(f => f.isCarousel);
      const carouselFmt = carouselFmtRaw
        ? { ...carouselFmtRaw, dimensions: CAROUSEL_DIMENSION_OVERRIDE[carouselFmtRaw.network] ?? carouselFmtRaw.dimensions }
        : undefined;
      const brandToUse = brandWithDocs ?? primaryBrand;

      const fmtJobs = nonCarouselFmts.map(async (fmt) => {
        const promptForFmt = imagePromptsToUse.find(p => p.network === fmt.network && p.format === fmt.format) ?? imagePromptsToUse[0];
        if (!promptForFmt) return;
        try {
          const res = await fetch('/api/ai/generate-content-images', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ formats: [fmt], imagePrompts: [promptForFmt], slides: [], primaryBrand: brandToUse, contentId: savedContentId ?? undefined, userId: user.id }),
          });
          if (!res.ok) return;
          const data = await res.json();
          if (data.assets?.length) { setAssets(prev => [...prev, ...data.assets]); allCollectedRgn.push(...data.assets); }
        } catch {/* ignore */}
      });

      const slideJobRgn = carouselFmt && result?.slides?.length
        ? (async () => {
            const promptForCarousel = imagePromptsToUse.find(p => p.network === carouselFmt.network && p.format === carouselFmt.format) ?? imagePromptsToUse[0];
            if (!promptForCarousel) return;
            try {
              const res = await fetch('/api/ai/generate-content-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ formats: [carouselFmt], imagePrompts: [promptForCarousel], slides: result.slides ?? [], primaryBrand: brandToUse, contentId: savedContentId ?? undefined, userId: user.id }),
              });
              if (!res.ok) return;
              const data = await res.json();
              if (data.assets?.length) { setAssets(prev => [...prev, ...data.assets]); allCollectedRgn.push(...data.assets); }
            } catch {/* ignore */}
          })()
        : Promise.resolve();

      await Promise.all([...fmtJobs, slideJobRgn]);

      if (savedContentId && allCollectedRgn.length > 0) {
        const imageRecords = allCollectedRgn.filter(a => a.fileUrl).map(a => ({
          network: a.network, format: a.format, dimensions: a.dimensions,
          fileUrl: a.fileUrl, storagePath: a.storagePath ?? null,
          isCarousel: a.isCarousel ?? false, slideIndex: a.slideIndex ?? null,
        }));
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (supabase as any).rpc('update_content_item_images', {
            p_id: savedContentId, p_user_id: user.id,
            p_generated_images: imageRecords, p_approval_status: 'draft',
          });
        } catch {/* ignore */}
      }
    } finally {
      setLoadingPhase(null);
      if (imgTimerRef.current) { clearInterval(imgTimerRef.current); imgTimerRef.current = null; }
    }
  }

  async function approveStyle(asset: GeneratedContentAsset, index: number) {
    if (!primaryBrand) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('content_brand_memory').insert({
        brand_id: primaryBrand.id,
        user_id: user.id,
        type: 'approved_design',
        title: `${asset.network} ${asset.format} — ${new Date().toLocaleDateString('es-MX')}`,
        content: asset.promptUsed
          ? `Prompt aprobado: ${asset.promptUsed.substring(0, 400)}`
          : `Diseño aprobado para ${asset.network} ${asset.format} (${asset.dimensions}).`,
        metadata: { network: asset.network, format: asset.format, dimensions: asset.dimensions },
      });
      setApprovedStyles(prev => { const next = new Set(prev); next.add(index); return next; });
    } catch {
      // Silently fail — approve is non-critical
    }
  }

  async function handleEditImage() {
    if (!editTarget || !editInstruction.trim() || !primaryBrand) return;
    const { asset, index } = editTarget;
    setEditLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const basePrompt = asset.promptUsed
        ? `Basado en este prompt anterior: "${asset.promptUsed.substring(0, 500)}". Modifica la imagen según: ${editInstruction.trim()}`
        : editInstruction.trim();
      const resp = await fetch('/api/ai/generate-content-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formats: [{ network: asset.network, format: asset.format, dimensions: asset.dimensions, isCarousel: asset.isCarousel }],
          imagePrompts: [{ network: asset.network, format: asset.format, dimensions: asset.dimensions, prompt: basePrompt }],
          primaryBrand,
          userId: user.id,
          contentId: savedContentId ?? undefined,
        }),
      });
      if (!resp.ok) throw new Error('Error al regenerar imagen');
      const data = await resp.json();
      const newAsset: GeneratedContentAsset = data.assets?.[0];
      if (newAsset?.status === 'ready') {
        setAssets(prev => prev.map((a, i) => i === index ? { ...newAsset } : a));
        setEditTarget(null);
        setEditInstruction('');
      }
    } catch (e) {
      console.error('[edit-image]', e);
    } finally {
      setEditLoading(false);
    }
  }

  async function copyText(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  }

  function startOver() {
    setShowResult(false);
    setStep(0);
    setPrimaryBrand(null);
    setSelectedRobot(null);
    setSelectedNetworks([]);
    setSelectedFormats([]);
    setTopic('');
    setObjective('');
    setExtraInstructions('');
    setResult(null);
    setAssets([]);
    setError(null);
    setSavedContentId(null);
    setApprovedStyles(new Set<number>());
  }

  // ── RESULT VIEW ────────────────────────────────────────────────────────────
  if (showResult && result) {
    return (
      <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
        <div className="bg-white border-b border-gray-100 px-8 py-4 sticky top-0 z-10">
          <div className="flex items-center gap-4 max-w-4xl">
            <button onClick={() => setShowResult(false)} className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-3 flex-1">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <h1 className="text-base font-bold text-gray-900">Contenido Generado</h1>
                <p className="text-xs text-gray-400">{primaryBrand?.name} · {selectedRobot?.name}</p>
              </div>
            </div>

            {/* Edit image modal */}
            {editTarget && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => !editLoading && setEditTarget(null)}>
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
                        <Pencil className="w-4 h-4 text-blue-500" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">Modificar imagen</h3>
                        <p className="text-xs text-gray-400 capitalize">{editTarget.asset.network} · {editTarget.asset.format}</p>
                      </div>
                    </div>
                    <button onClick={() => setEditTarget(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X className="w-4 h-4" /></button>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">Describe los cambios que quieres hacer en la imagen. Sé específico: colores, composición, elementos, texto, etc.</p>
                  <textarea
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-200 text-gray-800 placeholder:text-gray-400"
                    rows={4}
                    placeholder="Ej: Cambia el fondo a blanco, quita la ilustración del carro y pon solo íconos, usa colores más brillantes..."
                    value={editInstruction}
                    onChange={e => setEditInstruction(e.target.value)}
                    disabled={editLoading}
                    autoFocus
                  />
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => setEditTarget(null)} disabled={editLoading} className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-500 border border-gray-200 hover:bg-gray-50 transition-colors">
                      Cancelar
                    </button>
                    <button
                      onClick={handleEditImage}
                      disabled={!editInstruction.trim() || editLoading}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', boxShadow: '0 4px 14px rgba(59,130,246,0.4)' }}
                    >
                      {editLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {editLoading ? 'Generando...' : 'Aplicar cambios'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAiDetails(!showAiDetails)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-100 border border-gray-200 transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                {showAiDetails ? 'Ocultar' : 'Detalles IA'}
              </button>
              <button
                onClick={() => { setShowResult(false); setResult(null); setAssets([]); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-100 border border-gray-200 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Regenerar
              </button>
            </div>
          </div>
        </div>

        <div className="px-8 py-8 max-w-4xl space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 text-sm text-red-600 flex items-start justify-between gap-3">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600 shrink-0 text-lg leading-none">&times;</button>
            </div>
          )}
          {showAiDetails && (
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-xs space-y-1.5">
              <p className="font-bold text-gray-500 uppercase tracking-widest text-[10px] mb-2">Detalles IA</p>
              <p className="text-gray-500"><span className="font-semibold">Marca:</span> {primaryBrand?.name}</p>
              <p className="text-gray-500"><span className="font-semibold">Robot:</span> {selectedRobot?.name}</p>
              {result.brandContextUsed && <p className="text-gray-500"><span className="font-semibold">Contexto:</span> {result.brandContextUsed}</p>}
            </div>
          )}

          {/* Images */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <ImageIcon className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold text-gray-800">Imagenes Generadas</span>
              {loadingPhase === 'images' && (
                <span className="flex items-center gap-1.5 text-xs text-amber-500 ml-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Generando... {imgSeconds > 0 && `(${imgSeconds}s)`}
                  {imgSeconds < 15 && <span className="text-gray-400 ml-1">~20-30 seg</span>}
                </span>
              )}
              {assets.length > 0 && !loadingPhase && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-semibold ml-1">{assets.filter(a => a.status === 'ready').length} listas</span>
              )}
              {!loadingPhase && (
                <button onClick={handleRegenerateImages} className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 border border-gray-200 transition-colors">
                  <RefreshCw className="w-3 h-3" /> Regenerar
                </button>
              )}
            </div>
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
              <div className="space-y-4">
                {/* Format-level images */}
                {assets.filter(a => a.slideIndex === undefined).length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {assets.filter(a => a.slideIndex === undefined).map((asset, i) => (
                      <AssetCard key={i} asset={asset} index={i} approvedStyles={approvedStyles} onApprove={approveStyle} onEdit={(a, idx) => { setEditTarget({ asset: a, index: idx }); setEditInstruction(''); }} />
                    ))}
                  </div>
                )}
                {/* Carousel slide images */}
                {assets.filter(a => a.slideIndex !== undefined).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Layers className="w-4 h-4 text-amber-500" />
                      <span className="text-sm font-bold text-gray-700">Slides del Carrusel</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-semibold">{assets.filter(a => a.slideIndex !== undefined).length} slides</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {assets.filter(a => a.slideIndex !== undefined).sort((a, b) => (a.slideIndex ?? 0) - (b.slideIndex ?? 0)).map((asset, i) => (
                        <AssetCard key={`slide-${i}`} asset={asset} index={assets.indexOf(asset)} approvedStyles={approvedStyles} onApprove={approveStyle} onEdit={(a, idx) => { setEditTarget({ asset: a, index: idx }); setEditInstruction(''); }} showSlideLabel />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-xl p-8 text-center">
                <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Las imagenes apareceran aqui</p>
                <button onClick={handleRegenerateImages} className="mt-3 text-xs text-emerald-500 font-semibold hover:text-emerald-700">Generar imagenes</button>
              </div>
            )}
          </div>

          <CopyBlock icon={<AlignLeft className="w-4 h-4 text-blue-500" />} title="Copy Principal" badge="Principal" badgeColor="#3b82f6" content={result.copyMain} field="copyMain" copiedField={copiedField} onCopy={copyText} />
          <CopyBlock icon={<MessageSquare className="w-4 h-4 text-emerald-500" />} title="Caption Corto" badge={`${result.copyShort?.length ?? 0} chars`} badgeColor="#10b981" content={result.copyShort} field="copyShort" copiedField={copiedField} onCopy={copyText} />
          {result.copyLinkedin && (
            <CopyBlock icon={<Linkedin className="w-4 h-4 text-[#0A66C2]" />} title="Copy LinkedIn" badge="LinkedIn" badgeColor="#0A66C2" content={result.copyLinkedin} field="copyLinkedin" copiedField={copiedField} onCopy={copyText} />
          )}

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
                {result.hashtags.map(h => <span key={h} className="text-xs px-2 py-1 rounded-full bg-pink-50 text-pink-600 font-medium">#{h}</span>)}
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
                    <button type="button" onClick={() => setExpandedSlide(expandedSlide === i ? null : i)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors">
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

          <div className="flex items-center justify-between">
            <Link href="/dashboard/content/library" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors border border-gray-200">
              <Library className="w-3.5 h-3.5" /> Ver biblioteca
            </Link>
            <button
              onClick={startOver}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors"
            >
              <Sparkles className="w-4 h-4" /> Generar otro
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── WIZARD ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background: '#f5f5f5' }}>
      <div className="bg-white border-b border-gray-100 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center gap-4 max-w-4xl">
          <Link href="/dashboard/content" className="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-400 hover:text-gray-700">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-emerald-500" />
            </div>
            <h1 className="text-base font-bold text-gray-900">Generar Contenido</h1>
          </div>
          <StepHeader step={step} />
        </div>
      </div>

      <div className="px-8 py-8 max-w-4xl">

        {/* ── STEP 0: Marca ─────────────────────────────────── */}
        {step === 0 && (
          <div>
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Elige una marca</h2>
              <p className="text-sm text-gray-400">La IA usara toda la identidad de marca para generar contenido coherente.</p>
            </div>

            {loadingBrands ? (
              <div className="flex items-center gap-2 text-gray-400 py-8"><Loader2 className="w-4 h-4 animate-spin" /> Cargando marcas...</div>
            ) : brands.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-bold text-gray-700 mb-1">No tienes marcas configuradas</p>
                <p className="text-sm text-gray-400 mb-5">Debes crear una marca antes de generar contenido.</p>
                <Link href="/dashboard/content/brands" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-500 hover:bg-blue-600 transition-colors">
                  Crear primera marca
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {brands.map(brand => {
                  const active = primaryBrand?.id === brand.id;
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => setPrimaryBrand(brand)}
                      className="text-left rounded-2xl border-2 p-4 transition-all duration-150 flex items-start gap-3"
                      style={{ borderColor: active ? (brand.primary_color || '#10b981') : '#e5e7eb', backgroundColor: active ? `${brand.primary_color || '#10b981'}10` : 'white' }}
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-100" style={{ backgroundColor: brand.primary_color ? `${brand.primary_color}20` : '#f0fdf4' }}>
                        {brand.logo_url ? <img src={brand.logo_url} alt={brand.name} className="w-8 h-8 object-contain" /> : <BookOpen className="w-5 h-5" style={{ color: brand.primary_color || '#10b981' }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-gray-900 text-sm">{brand.name}</p>
                          {active && <Check className="w-4 h-4" style={{ color: brand.primary_color || '#10b981' }} />}
                        </div>
                        {brand.tagline && <p className="text-xs text-gray-400 mt-0.5 truncate italic">"{brand.tagline}"</p>}
                        {brand.tone && <p className="text-xs text-gray-500 mt-1">Tono: {brand.tone}</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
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
              <h2 className="text-xl font-bold text-gray-900 mb-1">Elige un robot</h2>
              <p className="text-sm text-gray-400">El robot define el estilo, rol y prompt maestro de generacion.</p>
            </div>

            {loadingRobots ? (
              <div className="flex items-center gap-2 text-gray-400 py-8"><Loader2 className="w-4 h-4 animate-spin" /> Cargando robots...</div>
            ) : robots.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 text-center">
                <Bot className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="font-bold text-gray-700 mb-1">No tienes robots configurados</p>
                <p className="text-sm text-gray-400 mb-5">Crea un robot con su prompt maestro para guiar la generacion.</p>
                <Link href="/dashboard/content/robots" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-amber-500 hover:bg-amber-600 transition-colors">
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
                      onClick={() => applyRobotDefaults(robot)}
                      className="text-left rounded-2xl border-2 p-4 transition-all duration-150"
                      style={{ borderColor: active ? '#f59e0b' : '#e5e7eb', backgroundColor: active ? '#fffbeb' : 'white' }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center"><Bot className="w-5 h-5 text-amber-500" /></div>
                        {active && <span className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center"><Check className="w-3 h-3 text-white" strokeWidth={3} /></span>}
                      </div>
                      <p className="font-bold text-gray-900 text-sm mb-1">{robot.name}</p>
                      {robot.description && <p className="text-xs text-gray-400 line-clamp-2">{robot.description}</p>}
                      {robot.robot_type && <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 font-semibold">{robot.robot_type}</span>}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button onClick={() => setStep(0)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Atras
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Execute ───────────────────────────────── */}
        {step === 2 && (
          <div>
            {!expandFullConfig ? (
              <div>
                {/* Brand + Robot compact header */}
                <div className="bg-white border border-gray-100 rounded-2xl px-5 py-4 mb-4 shadow-sm">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden border border-gray-100" style={{ backgroundColor: primaryBrand?.primary_color ? `${primaryBrand.primary_color}20` : '#f0fdf4' }}>
                        {primaryBrand?.logo_url ? <img src={primaryBrand.logo_url} alt="" className="w-6 h-6 object-contain" /> : <BookOpen className="w-4 h-4 text-blue-500" />}
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{primaryBrand?.name}</span>
                    </div>
                    <span className="text-gray-200">+</span>
                    <div className="flex items-center gap-2 flex-1">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center"><Bot className="w-4 h-4 text-amber-500" /></div>
                      <span className="text-sm font-semibold text-gray-800">{selectedRobot?.name}</span>
                    </div>
                    <button onClick={() => setStep(1)} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">Cambiar</button>
                  </div>

                  {/* Configured formats summary — or notice to configure robot */}
                  <div className="mt-3 pt-3 border-t border-gray-50">
                    {selectedFormats.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {selectedFormats.map((f, i) => (
                          <span key={i} className="text-xs px-2 py-1 rounded-full bg-gray-50 text-gray-500 border border-gray-100 font-medium">
                            {f.network} · {f.format}{f.isCarousel ? ' + carrusel' : ''}
                          </span>
                        ))}
                        <button onClick={() => setExpandFullConfig(true)} className="text-xs text-emerald-500 hover:text-emerald-700 font-semibold ml-auto transition-colors">
                          Editar
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-amber-600 font-medium">Este robot no tiene redes ni formatos configurados.</p>
                        <Link href="/dashboard/content/robots" className="text-xs text-emerald-600 font-bold hover:text-emerald-800 whitespace-nowrap transition-colors">
                          Configurar robot →
                        </Link>
                      </div>
                    )}
                    {objective && (
                      <div className="mt-2 text-xs text-gray-400 flex items-start gap-1.5">
                        <Target className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="truncate">{objective}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Minimal execute form */}
                <div className="space-y-3 mt-4">
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Tema del contenido <span className="text-red-400">*</span></label>
                    <input
                      autoFocus
                      value={topic}
                      onChange={e => setTopic(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && topic.trim() && objective.trim()) handleGenerate(); }}
                      placeholder="Ej: Los 5 beneficios del seguro de vida para familias jovenes"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800"
                    />
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Instrucciones adicionales <span className="text-xs font-normal text-gray-400">(opcional)</span></label>
                    <textarea
                      value={extraInstructions}
                      onChange={e => setExtraInstructions(e.target.value)}
                      placeholder="Ej: Menciona la promocion de verano, incluye precio..."
                      rows={2}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800"
                    />
                  </div>
                </div>

                {error && <div className="mt-3 bg-red-50 border border-red-100 rounded-2xl p-4 text-sm text-red-600">{error}</div>}

                <div className="mt-5 flex items-center justify-between">
                  <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Atras
                  </button>
                  <button
                    onClick={handleGenerate}
                    disabled={!selectedFormats.length || !topic.trim() || loading}
                    className="flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 18px rgba(16,185,129,0.4)' }}
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {loading ? 'Generando...' : 'Ejecutar'}
                  </button>
                </div>
              </div>
            ) : (
            /* ── Full config mode ── */
            <div>
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Configurar y ejecutar</h2>
                  <p className="text-sm text-gray-400">Define el tema, redes, formatos y objetivo del contenido.</p>
                </div>
                <button onClick={() => setExpandFullConfig(false)} className="text-xs text-emerald-600 font-semibold hover:text-emerald-800 transition-colors flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Modo rapido
                </button>
              </div>
            </div>
            {/* Summary banner */}
            <div className="bg-white border border-gray-100 rounded-2xl px-5 py-4 mb-5 flex items-center gap-4 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center overflow-hidden border border-gray-100" style={{ backgroundColor: primaryBrand?.primary_color ? `${primaryBrand.primary_color}20` : '#f0fdf4' }}>
                  {primaryBrand?.logo_url ? <img src={primaryBrand.logo_url} alt="" className="w-6 h-6 object-contain" /> : <BookOpen className="w-4 h-4 text-blue-500" />}
                </div>
                <span className="text-sm font-semibold text-gray-800">{primaryBrand?.name}</span>
              </div>
              <span className="text-gray-200">+</span>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-amber-500" />
                </div>
                <span className="text-sm font-semibold text-gray-800">{selectedRobot?.name}</span>
              </div>
              <button onClick={() => setStep(1)} className="ml-auto text-xs text-gray-400 hover:text-gray-600 transition-colors">Cambiar</button>
            </div>

            {/* Networks */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Redes y Formatos</p>
              <div className="space-y-3">
                {NETWORKS.map(({ id, label, Icon, color, bg }) => {
                  const active = selectedNetworks.includes(id);
                  return (
                    <div key={id} className="border border-gray-100 rounded-xl overflow-hidden">
                      <button type="button" onClick={() => toggleNetwork(id)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: bg }}><Icon className="w-4 h-4" style={{ color }} /></div>
                        <span className="font-semibold text-gray-800 text-sm flex-1">{label}</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${active ? 'border-emerald-500 bg-emerald-500' : 'border-gray-300'}`}>
                          {active && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                        </div>
                      </button>
                      {active && (
                        <div className="px-4 pb-3 border-t border-gray-50 pt-2.5">
                          <div className="flex flex-wrap gap-2">
                            {FORMAT_OPTIONS[id]?.map(({ id: fid, label: flabel, dimensions }) => {
                              const sel = selectedFormats.some(f => f.network === id && f.format === fid);
                              return (
                                <button key={fid} type="button" onClick={() => toggleFormat(id, fid, dimensions)}
                                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                                  style={{ borderColor: sel ? color : '#e5e7eb', backgroundColor: sel ? `${color}15` : 'white', color: sel ? color : '#6b7280' }}
                                >
                                  <LayoutGrid className="w-3 h-3" />{flabel} <span className="text-gray-400 font-normal">{dimensions}</span>
                                </button>
                              );
                            })}
                          </div>
                          {/* Single carousel toggle per network — show whenever the network is selected */}
                          {CAROUSEL_NETWORKS.has(id) && (
                            <div className="mt-2">
                              <button type="button" onClick={() => toggleCarousel(id)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold transition-all"
                                style={{ borderColor: isCarouselActive(id) ? '#f59e0b' : '#e5e7eb', backgroundColor: isCarouselActive(id) ? '#fffbeb' : 'white', color: isCarouselActive(id) ? '#d97706' : '#9ca3af' }}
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
            </div>

            {/* Topic & objective */}
            <div className="space-y-3 mb-4">
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-2">Tema del contenido <span className="text-red-400">*</span></label>
                <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="Ej: Los 5 beneficios del seguro de vida para familias jovenes" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-2">Objetivo del contenido <span className="text-red-400">*</span></label>
                <input value={objective} onChange={e => setObjective(e.target.value)} placeholder="Ej: Generar leads de padres de familia de 30-45 anos" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 text-gray-800" />
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-2">Instrucciones adicionales <span className="text-xs font-normal text-gray-400">(opcional)</span></label>
                <textarea value={extraInstructions} onChange={e => setExtraInstructions(e.target.value)} placeholder="Ej: Menciona la promocion de verano, usa emojis moderados, incluye precio..." rows={2} className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/30 resize-none text-gray-800" />
              </div>
            </div>

            {error && <div className="mb-4 bg-red-50 border border-red-100 rounded-2xl p-4 text-sm text-red-600">{error}</div>}

            <div className="flex items-center justify-between">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-500 hover:bg-gray-100 transition-colors">
                <ArrowLeft className="w-4 h-4" /> Atras
              </button>
              <button
                onClick={handleGenerate}
                disabled={!selectedNetworks.length || !selectedFormats.length || !topic.trim() || !objective.trim() || loading}
                className="flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 14px rgba(16,185,129,0.35)' }}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loading ? 'Generando...' : 'Generar Contenido'}
              </button>
            </div>
            </div>
            )}
          </div>
        )}
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 text-center max-w-xs mx-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7 text-emerald-500 animate-pulse" />
            </div>
            <p className="font-bold text-gray-900 mb-1">
              {loadingPhase === 'images' ? 'Generando imagenes...' : 'Generando contenido...'}
            </p>
            <p className="text-sm text-gray-400">
              {loadingPhase === 'images'
                ? `Creando ${selectedFormats.length} imagen${selectedFormats.length > 1 ? 'es' : ''} con IA`
                : `La IA esta construyendo todas las piezas para ${primaryBrand?.name}`}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}



function ImagePreviewModal({ url, filename, onClose }: { url: string; filename: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />
      <div className="relative max-w-5xl w-full max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 bg-black/70 rounded-t-2xl border border-white/10 shrink-0">
          <span className="text-sm font-medium text-white/80 truncate">{filename}</span>
          <div className="flex items-center gap-2 ml-4 shrink-0">
            <a
              href={url}
              download={filename}
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Descargar
            </a>
            <button type="button" onClick={onClose} className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="bg-black/40 rounded-b-2xl overflow-hidden border border-t-0 border-white/10 flex items-center justify-center" style={{ maxHeight: 'calc(90vh - 52px)' }}>
          <img src={url} alt={filename} className="max-w-full max-h-full object-contain" style={{ maxHeight: 'calc(90vh - 52px)' }} />
        </div>
      </div>
    </div>
  );
}

function AssetCard({ asset, index, approvedStyles, onApprove, onEdit, showSlideLabel }: {
  asset: GeneratedContentAsset;
  index: number;
  approvedStyles: Set<number>;
  onApprove: (asset: GeneratedContentAsset, index: number) => void;
  onEdit: (asset: GeneratedContentAsset, index: number) => void;
  showSlideLabel?: boolean;
}) {
  const [aw, ah] = asset.dimensions.split('x').map(Number);
  const ratio = aw && ah ? aw / ah : 1;
  const paddingTop = `${(1 / ratio) * 100}%`;
  const [previewOpen, setPreviewOpen] = useState(false);

  // Logo is composited server-side — display the final image directly
  const displayUrl = asset.fileUrl;

  return (
    <div className="rounded-xl overflow-hidden border border-gray-100 shadow-sm">
      {previewOpen && displayUrl && (
        <ImagePreviewModal
          url={displayUrl}
          filename={`${asset.network}-${asset.format}${asset.slideIndex !== undefined ? `-slide${asset.slideIndex + 1}` : ''}.png`}
          onClose={() => setPreviewOpen(false)}
        />
      )}
      {asset.status === 'ready' && displayUrl ? (
        <div className="relative group" style={{ paddingTop }}>
          <img
            src={displayUrl}
            alt={`${asset.network} ${asset.format}`}
            className="absolute inset-0 w-full h-full object-cover cursor-zoom-in"
            onClick={() => setPreviewOpen(true)}
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              title="Ver imagen completa"
              className="p-2 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(asset, index); }}
              title="Editar con instrucciones"
              className="p-2 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-colors"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <a href={displayUrl} download={`${asset.network}-${asset.format}${asset.slideIndex !== undefined ? `-slide${asset.slideIndex + 1}` : ''}.png`} className="px-3 py-1.5 bg-white rounded-lg text-xs font-bold text-gray-800 hover:bg-gray-100">Descargar</a>
            <button
              type="button"
              onClick={() => onApprove({ ...asset, fileUrl: displayUrl }, index)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
              style={{ backgroundColor: approvedStyles.has(index) ? '#10b981' : 'white', color: approvedStyles.has(index) ? 'white' : '#374151' }}
            >
              <ThumbsUp className="w-3 h-3" />
              {approvedStyles.has(index) ? 'Aprobado' : 'Aprobar'}
            </button>
          </div>
        </div>
      ) : (
        <div className="aspect-square bg-red-50 flex flex-col items-center justify-center gap-2 p-3 text-center">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <span className="text-xs text-red-500 font-medium">Error</span>
          {asset.error && <span className="text-[10px] text-red-400 leading-tight">{asset.error.substring(0, 100)}</span>}
        </div>
      )}
      <div className="px-2.5 py-2 bg-gray-50 border-t border-gray-100">
        {showSlideLabel && asset.slideIndex !== undefined ? (
          <>
            <p className="text-xs font-semibold text-amber-600">Slide {asset.slideIndex + 1}</p>
            {asset.slideCopy && <p className="text-[10px] text-gray-400 truncate">{asset.slideCopy}</p>}
          </>
        ) : (
          <>
            <p className="text-xs font-semibold text-gray-600 capitalize">{asset.network}</p>
            <p className="text-[10px] text-gray-400">{asset.format} · {asset.dimensions}</p>
          </>
        )}
      </div>
    </div>
  );
}

function CopyBlock({ icon, title, badge, badgeColor, content, field, copiedField, onCopy }: {
  icon: React.ReactNode; title: string; badge: string; badgeColor: string;
  content: string; field: string; copiedField: string | null; onCopy: (text: string, field: string) => void;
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
          {isLong && <button onClick={() => setExpanded(!expanded)} className="p-1 rounded-lg hover:bg-gray-50 text-gray-400">{expanded ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>}
          <button onClick={() => onCopy(content, field)} className="p-1 rounded-lg hover:bg-gray-50 text-gray-400">
            {copiedField === field ? <CheckCheck className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      <p className={`text-sm text-gray-700 leading-relaxed whitespace-pre-wrap ${isLong && !expanded ? 'line-clamp-4' : ''}`}>{content}</p>
      {isLong && !expanded && <button onClick={() => setExpanded(true)} className="mt-2 text-xs text-emerald-500 font-semibold hover:text-emerald-700">Ver completo</button>}
    </div>
  );
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="w-6 h-6 animate-spin text-emerald-500" /></div>}>
      <GeneratePageInner />
    </Suspense>
  );
}
