'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Page, PageInsert, PageUpdate } from '@/lib/supabase/types';

export function usePages(siteId: string) {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchPages = useCallback(async () => {
    if (!siteId) return;
    setLoading(true);
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('pages')
      .select('*')
      .eq('site_id', siteId)
      .order('sort_order', { ascending: true });
    if (error) setError(error.message);
    else setPages((data ?? []) as Page[]);
    setLoading(false);
  }, [supabase, siteId]);

  useEffect(() => { fetchPages(); }, [fetchPages]);

  const createPage = useCallback(async (page: Omit<PageInsert, 'site_id'>) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('pages')
      .insert({ ...page, site_id: siteId })
      .select()
      .single();
    if (error) throw error;
    setPages(prev => [...prev, data as Page].sort((a, b) => a.sort_order - b.sort_order));
    return data as Page;
  }, [supabase, siteId]);

  const updatePage = useCallback(async (id: string, updates: PageUpdate) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('pages')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    setPages(prev => prev.map(p => p.id === id ? (data as Page) : p));
    return data as Page;
  }, [supabase]);

  const deletePage = useCallback(async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from('pages').delete().eq('id', id);
    if (error) throw error;
    setPages(prev => prev.filter(p => p.id !== id));
  }, [supabase]);

  return { pages, loading, error, fetchPages, createPage, updatePage, deletePage };
}
