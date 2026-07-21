'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { SiteLayout } from '@/components/site/site-layout';
import { PageContent } from '@/components/site/page-content';
import type { Site, Page } from '@/lib/supabase/types';

export default function SitePreviewPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/login'); return; }

      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: siteRaw } = await (sb.from('sites') as any)
        .select('*')
        .eq('id', siteId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!siteRaw) { router.replace('/dashboard/sites'); return; }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: pagesRaw } = await (sb.from('pages') as any)
        .select('*')
        .eq('site_id', siteId)
        .order('sort_order', { ascending: true });

      setSite(siteRaw as Site);
      setPages((pagesRaw ?? []) as Page[]);
      setLoading(false);
    };
    load();
  }, [siteId, supabase, router]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!site) return null;

  const homePage = pages.find(p => p.slug === 'inicio' || p.slug === 'home') ?? pages[0] ?? null;

  return (
    <SiteLayout site={site} pages={pages.filter(p => p.status === 'published')} currentSlug={homePage?.slug ?? 'inicio'} isPreview>
      <PageContent page={homePage} site={site} />
    </SiteLayout>
  );
}
