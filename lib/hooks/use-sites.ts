'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Site, SiteInsert, SiteUpdate } from '@/lib/supabase/types';

export function useSites() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchSites = useCallback(async () => {
    setLoading(true);
    setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('sites')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setSites((data ?? []) as Site[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchSites(); }, [fetchSites]);

  const createSite = useCallback(async (site: Omit<SiteInsert, 'user_id'>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('sites')
      .insert({ ...site, user_id: user.id })
      .select()
      .single();
    if (error) throw error;
    setSites(prev => [data as Site, ...prev]);
    return data as Site;
  }, [supabase]);

  const updateSite = useCallback(async (id: string, updates: SiteUpdate) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('sites')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    setSites(prev => prev.map(s => s.id === id ? (data as Site) : s));
    return data as Site;
  }, [supabase]);

  const deleteSite = useCallback(async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from('sites').delete().eq('id', id);
    if (error) throw error;
    setSites(prev => prev.filter(s => s.id !== id));
  }, [supabase]);

  return { sites, loading, error, fetchSites, createSite, updateSite, deleteSite };
}
