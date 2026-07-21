'use client';

import { useState, useCallback, useRef } from 'react';
import type { Block, BlockType } from '@/lib/blocks/types';
import { BLOCK_DEFAULTS } from '@/lib/blocks/types';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface PageSeoData {
  meta_title: string;
  meta_description: string;
  og_title: string;
  og_description: string;
  og_image_url: string;
  canonical_url: string;
}

export interface PageGeoData {
  semantic_keywords: string[];
  topical_entities: string[];
  ai_summary: string;
  ai_context: string;
  content_topics: string[];
}

export interface SiteDesignTokens {
  primary_color: string;
  secondary_color: string;
  font_family: string;
  border_radius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  button_style: 'filled' | 'outlined' | 'ghost';
  shadow_style: 'none' | 'sm' | 'md' | 'lg';
}

export function useBuilder(
  pageId: string,
  siteId: string,
  userId: string,
  initialBlocks: Block[],
  initialTitle: string,
  initialSlug: string,
  initialStatus: 'draft' | 'published',
  initialSeo: Partial<PageSeoData>,
  initialGeo: Partial<PageGeoData>,
) {
  const supabase = createClient();

  const [blocks, setBlocksRaw] = useState<Block[]>(initialBlocks);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  // Page meta
  const [pageTitle, setPageTitle] = useState(initialTitle);
  const [pageSlug, setPageSlug] = useState(initialSlug);
  const [pageStatus, setPageStatus] = useState<'draft' | 'published'>(initialStatus);

  // SEO
  const [seo, setSeoRaw] = useState<PageSeoData>({
    meta_title: initialSeo.meta_title ?? '',
    meta_description: initialSeo.meta_description ?? '',
    og_title: initialSeo.og_title ?? '',
    og_description: initialSeo.og_description ?? '',
    og_image_url: initialSeo.og_image_url ?? '',
    canonical_url: initialSeo.canonical_url ?? '',
  });

  // GEO
  const [geo, setGeoRaw] = useState<PageGeoData>({
    semantic_keywords: initialGeo.semantic_keywords ?? [],
    topical_entities: initialGeo.topical_entities ?? [],
    ai_summary: initialGeo.ai_summary ?? '',
    ai_context: initialGeo.ai_context ?? '',
    content_topics: initialGeo.content_topics ?? [],
  });

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback(async (
    nextBlocks: Block[],
    title: string,
    slug: string,
    status: 'draft' | 'published',
    seoData: PageSeoData,
    geoData: PageGeoData,
  ) => {
    setSaveStatus('saving');
    try {
      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (sb.from('pages') as any).update({
        blocks: nextBlocks as unknown as object,
        title,
        slug,
        status,
        updated_at: new Date().toISOString(),
        ...seoData,
        ...geoData,
      }).eq('id', pageId);
      if (error) throw error;
      setSaveStatus('saved');
      // Save version snapshot
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (sb.from('page_versions') as any).insert({
        page_id: pageId,
        site_id: siteId,
        user_id: userId,
        blocks_snapshot: nextBlocks as unknown as object,
        seo_snapshot: seoData as unknown as object,
        geo_snapshot: geoData as unknown as object,
        label: '',
      });
    } catch {
      setSaveStatus('error');
    }
  }, [pageId, siteId, userId, supabase]);

  const scheduleSave = useCallback((
    nextBlocks: Block[],
    title: string,
    slug: string,
    status: 'draft' | 'published',
    seoData: PageSeoData,
    geoData: PageGeoData,
  ) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveStatus('saving');
    debounceRef.current = setTimeout(() => {
      persist(nextBlocks, title, slug, status, seoData, geoData);
    }, 2000);
  }, [persist]);

  // Unified trigger — all state changes flow through here
  const triggerSave = useCallback((overrides: {
    blocks?: Block[];
    title?: string;
    slug?: string;
    status?: 'draft' | 'published';
    seo?: PageSeoData;
    geo?: PageGeoData;
  }) => {
    setBlocksRaw(prev => {
      const b = overrides.blocks ?? prev;
      // We read the other state by closing over the setState fns, so we use functional updates
      setPageTitle(prevTitle => {
        const t = overrides.title ?? prevTitle;
        setPageSlug(prevSlug => {
          const s = overrides.slug ?? prevSlug;
          setPageStatus(prevStatus => {
            const st = overrides.status ?? prevStatus;
            setSeoRaw(prevSeo => {
              const seoD = overrides.seo ?? prevSeo;
              setGeoRaw(prevGeo => {
                const geoD = overrides.geo ?? prevGeo;
                scheduleSave(b, t, s, st, seoD, geoD);
                return geoD;
              });
              return seoD;
            });
            return st;
          });
          return s;
        });
        return t;
      });
      return b;
    });
  }, [scheduleSave]);

  const setBlocks = useCallback((next: Block[] | ((prev: Block[]) => Block[])) => {
    setBlocksRaw(prev => {
      const resolved = typeof next === 'function' ? next(prev) : next;
      triggerSave({ blocks: resolved });
      return resolved;
    });
  }, [triggerSave]);

  const setSeo = useCallback((next: Partial<PageSeoData>) => {
    setSeoRaw(prev => {
      const merged = { ...prev, ...next };
      triggerSave({ seo: merged });
      return merged;
    });
  }, [triggerSave]);

  const setGeo = useCallback((next: Partial<PageGeoData>) => {
    setGeoRaw(prev => {
      const merged = { ...prev, ...next };
      triggerSave({ geo: merged });
      return merged;
    });
  }, [triggerSave]);

  const updatePageMeta = useCallback((title: string, slug: string, status: 'draft' | 'published') => {
    setPageTitle(title);
    setPageSlug(slug);
    setPageStatus(status);
    triggerSave({ title, slug, status });
  }, [triggerSave]);

  const addBlock = useCallback((type: BlockType, atIndex?: number) => {
    const newBlock = { type, data: JSON.parse(JSON.stringify(BLOCK_DEFAULTS[type])) } as Block;
    setBlocksRaw(prev => {
      const next = [...prev];
      const insertAt = atIndex !== undefined ? atIndex + 1 : next.length;
      next.splice(insertAt, 0, newBlock);
      setSelectedIndex(insertAt);
      triggerSave({ blocks: next });
      return next;
    });
  }, [triggerSave]);

  const removeBlock = useCallback((index: number) => {
    setBlocksRaw(prev => {
      const next = prev.filter((_, i) => i !== index);
      setSelectedIndex(null);
      triggerSave({ blocks: next });
      return next;
    });
  }, [triggerSave]);

  const duplicateBlock = useCallback((index: number) => {
    setBlocksRaw(prev => {
      const copy = JSON.parse(JSON.stringify(prev[index])) as Block;
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      setSelectedIndex(index + 1);
      triggerSave({ blocks: next });
      return next;
    });
  }, [triggerSave]);

  const moveBlock = useCallback((index: number, dir: -1 | 1) => {
    setBlocksRaw(prev => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      setSelectedIndex(target);
      triggerSave({ blocks: next });
      return next;
    });
  }, [triggerSave]);

  const updateBlockData = useCallback((index: number, data: Block['data']) => {
    setBlocksRaw(prev => {
      const next = prev.map((b, i) => i === index ? { ...b, data } as Block : b);
      triggerSave({ blocks: next });
      return next;
    });
  }, [triggerSave]);

  const saveVersion = useCallback(async (label: string) => {
    try {
      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (sb.from('page_versions') as any).insert({
        page_id: pageId,
        site_id: siteId,
        user_id: userId,
        blocks_snapshot: blocks as unknown as object,
        label,
      });
      toast.success('Versión guardada');
    } catch {
      toast.error('Error al guardar versión');
    }
  }, [pageId, siteId, userId, blocks, supabase]);

  const restoreVersion = useCallback((snapshot: Block[]) => {
    setBlocksRaw(snapshot);
    setSelectedIndex(null);
    triggerSave({ blocks: snapshot });
    toast.success('Versión restaurada');
  }, [triggerSave]);

  return {
    // Blocks
    blocks, setBlocks,
    // Selection
    selectedIndex, setSelectedIndex,
    // Device
    deviceMode, setDeviceMode,
    // Save
    saveStatus,
    // Page meta
    pageTitle, pageSlug, pageStatus,
    updatePageMeta,
    // SEO
    seo, setSeo,
    // GEO
    geo, setGeo,
    // Block operations
    addBlock, removeBlock, duplicateBlock, moveBlock, updateBlockData,
    // Versions
    saveVersion, restoreVersion,
  };
}
