'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { usePages } from '@/lib/hooks/use-pages';
import { PageEditor } from '@/components/editor/page-editor';
import type { Site, Page } from '@/lib/supabase/types';

export default function EditPagePage() {
  const { siteId, pageId } = useParams<{ siteId: string; pageId: string }>();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { updatePage } = usePages(siteId);

  useEffect(() => {
    const load = async () => {
      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [{ data: siteData }, { data: pageData }] = await Promise.all([
        (sb.from('sites') as any).select('*').eq('id', siteId).maybeSingle(),
        (sb.from('pages') as any).select('*').eq('id', pageId).maybeSingle(),
      ]);
      if (!siteData || !pageData) { router.replace(`/dashboard/sites/${siteId}`); return; }
      setSite(siteData as Site);
      setPage(pageData as Page);
      setLoading(false);
    };
    load();
  }, [siteId, pageId, supabase, router]);

  if (loading || !site || !page) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <PageEditor
      siteId={siteId}
      siteSlug={site.slug}
      page={page}
      onSave={data => updatePage(pageId, data)}
      backHref={`/dashboard/sites/${siteId}`}
    />
  );
}
