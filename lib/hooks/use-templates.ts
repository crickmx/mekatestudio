'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { SiteTemplate, SiteTemplateCategory } from '@/lib/supabase/types';

export function useTemplates() {
  const [templates, setTemplates] = useState<SiteTemplate[]>([]);
  const [categories, setCategories] = useState<SiteTemplateCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [tplRes, catRes] = await Promise.all([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as any)
        .from('site_templates')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: true }),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (supabase as any)
        .from('site_template_categories')
        .select('*')
        .order('sort_order', { ascending: true }),
    ]);
    if (tplRes.error) setError(tplRes.error.message);
    else setTemplates((tplRes.data ?? []) as SiteTemplate[]);
    if (!catRes.error) setCategories((catRes.data ?? []) as SiteTemplateCategory[]);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  return { templates, categories, loading, error, fetchTemplates };
}
