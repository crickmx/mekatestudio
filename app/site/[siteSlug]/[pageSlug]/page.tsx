import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { resolveSiteBySlug } from '@/lib/domain/resolve';
import { buildPageMetadata, buildNotFoundMetadata } from '@/lib/domain/seo';
import { generatePageStructuredData } from '@/lib/domain/structured-data';
import { SiteLayout } from '@/components/site/site-layout';
import { PageContent, parseBlocks, detectImportedLayout } from '@/components/site/page-content';
import { SiteNotPublished } from '@/components/site/site-not-published';
import { JsonLd } from '@/components/site/JsonLd';

interface Props {
  params: { siteSlug: string; pageSlug: string };
}

async function getData(siteSlug: string, pageSlug: string) {
  const result = await resolveSiteBySlug(siteSlug);
  if (!result) return null;

  const page = result.pages.find(p => p.slug === pageSlug) ?? null;
  return { ...result, page };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getData(params.siteSlug, params.pageSlug);
  if (!result || !result.page) return buildNotFoundMetadata();
  return buildPageMetadata(result.site, result.page);
}

export default async function SiteInternalPage({ params }: Props) {
  const result = await getData(params.siteSlug, params.pageSlug);
  if (!result) notFound();

  const { site, pages, page } = result;

  if (site.status !== 'published') {
    return <SiteNotPublished site={site} />;
  }

  if (!page) notFound();

  const { schemas } = generatePageStructuredData(site, page, pages);
  const pageBlocks = parseBlocks(page.blocks);
  const { hasNav, hasFooter } = detectImportedLayout(pageBlocks);

  return (
    <>
      {schemas.map((schema, i) => (
        <JsonLd key={i} schema={schema} />
      ))}
      <SiteLayout site={site} pages={pages} currentSlug={page.slug} hideHeader={hasNav} hideFooter={hasFooter}>
        <PageContent page={page} site={site} />
      </SiteLayout>
    </>
  );
}
