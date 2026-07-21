export interface ExtractedImage {
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface ExtractedPage {
  url: string;
  slug: string;
  title: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  canonical: string;
  h1: string;
  headings: { level: 1 | 2 | 3; text: string }[];
  paragraphs: string[];
  images: ExtractedImage[];
  links: string[]; // internal links found on this page
  rawHtml: string; // kept for legacy content fallback
}

export interface ImportAnalysisResult {
  rootUrl: string;
  rootPage: ExtractedPage;
  internalPages: ExtractedPage[];
  detectedAssets: ExtractedImage[];
  warnings: string[];
}

export interface ImportSettings {
  url: string;
  siteName: string;
  siteSlug: string;
  maxPages: 1 | 5 | 10 | 25;
  includeInternalPages: boolean;
  permissionConfirmed: boolean;
}

export interface PageImportConfig {
  url: string;
  title: string;
  slug: string;
  include: boolean;
  extractedPage: ExtractedPage;
}
