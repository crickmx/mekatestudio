import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_FILE_RE = /\.(?:ico|png|jpg|jpeg|svg|gif|webp|css|js|woff2?|ttf|eot|otf|map)$/i;

const BYPASS_PREFIXES = [
  '/_next/',
  '/api/',
  '/login',
  '/register',
  '/dashboard',
  '/site/',
  '/domain-site/',
];

const PLATFORM_SUFFIXES = ['.vercel.app', '.netlify.app', '.bolt.host'];

function isPlatformHost(host: string): boolean {
  if (!host || host === 'localhost') return true;
  if (PLATFORM_SUFFIXES.some(s => host.endsWith(s))) return true;

  // Check NEXT_PUBLIC_BASE_URL — supports comma-separated list for multiple domains
  const baseUrls = (process.env.NEXT_PUBLIC_BASE_URL || '').split(',');
  for (const rawUrl of baseUrls) {
    const platformDomain = rawUrl.trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');
    if (platformDomain && (host === platformDomain || host === `www.${platformDomain}`)) return true;
  }

  // Check NEXT_PUBLIC_PLATFORM_DOMAIN — supports comma-separated list
  const envDomains = (process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || '').split(',');
  for (const rawDomain of envDomains) {
    const envPlatformDomain = rawDomain.trim()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');
    if (envPlatformDomain && (host === envPlatformDomain || host === `www.${envPlatformDomain}`)) return true;
  }

  return false;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always pass static files through
  if (PUBLIC_FILE_RE.test(pathname)) {
    return NextResponse.next();
  }

  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const host = rawHost.split(':')[0].toLowerCase();

  // Platform host → normal Next.js routing
  if (isPlatformHost(host)) {
    return NextResponse.next();
  }

  // Custom domain from here on

  // Always pass through internal Next.js infra, API, auth and platform routes
  if (
    BYPASS_PREFIXES.some(prefix => pathname.startsWith(prefix)) ||
    pathname.startsWith('/_next') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  // sitemap.xml and robots.txt → dedicated domain-site handlers
  if (pathname === '/sitemap.xml') {
    const url = request.nextUrl.clone();
    url.pathname = '/domain-site/sitemap.xml';
    const res = NextResponse.rewrite(url);
    res.headers.set('x-site-host', host);
    return res;
  }

  if (pathname === '/robots.txt') {
    const url = request.nextUrl.clone();
    url.pathname = '/domain-site/robots.txt';
    const res = NextResponse.rewrite(url);
    res.headers.set('x-site-host', host);
    return res;
  }

  // All other paths → rewrite to /domain-site/[pageSlug]
  // /          → /domain-site/home
  // /servicios → /domain-site/servicios
  const rawSlug = pathname === '/' ? 'home' : pathname.replace(/^\//, '').split('/')[0];
  const pageSlug = rawSlug || 'home';

  const url = request.nextUrl.clone();
  url.pathname = `/domain-site/${pageSlug}`;
  const res = NextResponse.rewrite(url);
  res.headers.set('x-site-host', host);
  return res;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
