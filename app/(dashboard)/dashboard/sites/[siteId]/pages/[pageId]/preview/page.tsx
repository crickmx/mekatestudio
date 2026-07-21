'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SiteLayout } from '@/components/site/site-layout';
import { PageContent } from '@/components/site/page-content';
import type { Site, Page } from '@/lib/supabase/types';

export default function PagePreviewPage() {
  const { siteId, pageId } = useParams<{ siteId: string; pageId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const [pages, setPages] = useState<Page[]>([]);
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/login'); return; }

      const sb = supabase as unknown as { from: (t: string) => unknown };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [{ data: siteRaw }, { data: pageRaw }, { data: pagesRaw }] = await Promise.all([
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (sb.from('sites') as any).select('*').eq('id', siteId).eq('user_id', user.id).maybeSingle(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (sb.from('pages') as any).select('*').eq('id', pageId).eq('site_id', siteId).maybeSingle(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (sb.from('pages') as any).select('*').eq('site_id', siteId).order('sort_order', { ascending: true }),
      ]);

      if (!siteRaw || !pageRaw) { router.replace(`/dashboard/sites/${siteId}`); return; }

      setSite(siteRaw as Site);
      setPage(pageRaw as Page);
      setPages((pagesRaw ?? []) as Page[]);
      setLoading(false);
    };
    load();
  }, [siteId, pageId, supabase, router]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!site || !page) return null;

  return (
    <>
      {/* Minimal preview toolbar — doesn't interfere with content */}
      <div
        className="fixed top-0 left-0 right-0 z-[10000] flex items-center gap-3 px-4 py-2 bg-gray-900/90 backdrop-blur-sm text-white text-sm"
        style={{ height: '40px' }}
      >
        <Link
          href={`/dashboard/sites/${siteId}`}
          className="flex items-center gap-1.5 text-gray-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver al editor
        </Link>
        <span className="text-gray-600">|</span>
        <span className="text-gray-300 truncate flex-1">{page.title}</span>
        <a
          href={`/site/${site.slug}/${page.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-gray-300 hover:text-white transition-colors flex-shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Abrir
        </a>
      </div>

      {/* Public site content offset by toolbar height */}
      <div style={{ paddingTop: '40px' }}>
        <SiteLayout
          site={site}
          pages={pages.filter(p => p.status === 'published')}
          currentSlug={page.slug}
          isPreview
        >
          <PageContent page={page} site={site} />
        </SiteLayout>
      </div>
    </>
  );
}
