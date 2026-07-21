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
  params: { siteSlug: string };
}

async function getData(siteSlug: string) {
  return resolveSiteBySlug(siteSlug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getData(params.siteSlug);
  if (!result) return buildNotFoundMetadata();

  const { site, pages } = result;
  const homePage = pages.find(p => p.slug === 'inicio' || p.slug === 'home') ?? pages[0] ?? null;
  return buildPageMetadata(site, homePage);
}

export default async function SiteHomePage({ params }: Props) {
  const result = await getData(params.siteSlug);
  if (!result) notFound();

  const { site, pages } = result;

  if (site.status !== 'published') {
    return <SiteNotPublished site={site} />;
  }

  const homePage = pages.find(p => p.slug === 'inicio' || p.slug === 'home') ?? pages[0] ?? null;
  const { schemas } = homePage
    ? generatePageStructuredData(site, homePage, pages)
    : { schemas: [] };

  const homeBlocks = homePage ? parseBlocks(homePage.blocks) : [];
  const { hasNav, hasFooter } = detectImportedLayout(homeBlocks);

  return (
    <>
      {schemas.map((schema, i) => (
        <JsonLd key={i} schema={schema} />
      ))}
      <SiteLayout site={site} pages={pages} currentSlug={homePage?.slug ?? 'inicio'} hideHeader={hasNav} hideFooter={hasFooter}>
        <PageContent page={homePage} site={site} />
      </SiteLayout>
    </>
  );
}
