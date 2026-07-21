'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { usePages } from '@/lib/hooks/use-pages';
import { PageEditor } from '@/components/editor/page-editor';
import type { Site } from '@/lib/supabase/types';

export default function NewPagePage() {
  const { siteId } = useParams<{ siteId: string }>();
  const supabase = createClient();
  const [site, setSite] = useState<Site | null>(null);
  const router = useRouter();
  const { createPage } = usePages(siteId);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from('sites').select('*').eq('id', siteId).maybeSingle().then(({ data }: { data: Site | null }) => {
      if (!data) router.replace('/dashboard/sites');
      else setSite(data);
    });
  }, [siteId, supabase, router]);

  if (!site) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <PageEditor
      siteId={siteId}
      siteSlug={site.slug}
      onSave={data => createPage(data as Parameters<typeof createPage>[0])}
      backHref={`/dashboard/sites/${siteId}`}
    />
  );
}
