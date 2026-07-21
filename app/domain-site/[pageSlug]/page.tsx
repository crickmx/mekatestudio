import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { resolveSiteByDomain, getPrimaryDomain } from '@/lib/domain/resolve';
import { buildPageMetadata, buildNotFoundMetadata } from '@/lib/domain/seo';
import { generatePageStructuredData } from '@/lib/domain/structured-data';
import { SiteLayout } from '@/components/site/site-layout';
import { PageContent, parseBlocks, detectImportedLayout } from '@/components/site/page-content';
import { SiteNotPublished } from '@/components/site/site-not-published';
import { JsonLd } from '@/components/site/JsonLd';

interface Props {
  params: { pageSlug: string };
}

async function getData(pageSlug: string) {
  const hdrs = headers();
  const host = hdrs.get('x-site-host') || hdrs.get('host') || '';
  if (!host) return null;

  const result = await resolveSiteByDomain(host);
  if (!result) return null;

  // 'home' is the virtual slug for the root path (/); also accept 'inicio'
  const page = result.pages.find(p =>
    p.slug === pageSlug || (pageSlug === 'home' && p.slug === 'inicio')
  ) ?? null;
  const primaryDomain = await getPrimaryDomain(result.site.id);

  return { ...result, page, primaryDomain };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getData(params.pageSlug);
  if (!result || !result.page) return buildNotFoundMetadata();
  return buildPageMetadata(result.site, result.page, result.primaryDomain);
}

export default async function DomainSitePage({ params }: Props) {
  const result = await getData(params.pageSlug);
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
      <SiteLayout site={site} pages={pages} currentSlug={page.slug} onCustomDomain hideHeader={hasNav} hideFooter={hasFooter}>
        <PageContent page={page} site={site} />
      </SiteLayout>
    </>
  );
}
