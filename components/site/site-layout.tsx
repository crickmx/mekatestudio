'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Site, Page } from '@/lib/supabase/types';
import { pageNavHref } from '@/lib/domain/urls';
import { isLightColor } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
}

interface FooterColumn {
  title: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  links: Array<{ label: string; slug: string }>;
}

interface NavMetadata {
  mainMenu?: Array<{ label: string; slug: string; children?: Array<{ label: string; slug: string }> }>;
  footerColumns?: FooterColumn[];
}

interface SiteLayoutProps {
  site: Site;
  pages: Page[];
  currentSlug: string;
  children: React.ReactNode;
  onCustomDomain?: boolean;
  isPreview?: boolean;
  hideHeader?: boolean;
  hideFooter?: boolean;
}

// ── Nav builder — uses parent_slug hierarchy ──────────────────────────────────

function buildNav(site: Site, pages: Page[], onCustomDomain: boolean): NavItem[] {
  const published = pages.filter(p => p.status === 'published');

  // Prefer AI-generated mainMenu from nav_metadata when available
  const navMeta = site.nav_metadata as NavMetadata | null;
  if (navMeta?.mainMenu?.length) {
    const pageBySlug = new Map(published.map(p => [p.slug, p]));
    return navMeta.mainMenu
      .filter(item => item.slug !== 'home' && item.slug !== 'inicio')
      .slice(0, 8)
      .map(item => {
        const page = pageBySlug.get(item.slug);
        const href = page
          ? pageNavHref(site, page, onCustomDomain)
          : (onCustomDomain ? `/${item.slug}` : `/site/${site.slug}/${item.slug}`);
        return {
          label: item.label,
          href,
          children: item.children?.length ? item.children.map(c => {
            const cp = pageBySlug.get(c.slug);
            return {
              label: c.label,
              href: cp
                ? pageNavHref(site, cp, onCustomDomain)
                : (onCustomDomain ? `/${c.slug}` : `/site/${site.slug}/${c.slug}`),
            };
          }) : undefined,
        };
      });
  }

  // Fallback: build from parent_slug relationships + smart grouping
  const nonHome = published.filter(p => p.slug !== 'home' && p.slug !== 'inicio');
  const rootPages: Page[] = [];
  const childrenByParent = new Map<string, Page[]>();

  // Hub slugs that can have children under them
  const hubSlugs = new Set(['servicios', 'services', 'productos', 'recursos', 'resources', 'blog', 'soluciones']);
  // Patterns that indicate a page is a child of a services hub
  const servicePatterns = ['seguro', 'service', 'producto', 'cobertura', 'plan', 'poliza', 'solucion', 'pack', 'licencia'];
  // Pages to hide from the header nav
  const hiddenSlugs = new Set(['aviso-privacidad', 'terminos-condiciones', 'privacidad', 'terminos', 'cookies', 'legal', 'sitemap']);

  for (const p of nonHome) {
    if (hiddenSlugs.has(p.slug)) continue;
    const parentSlug = (p as Page & { parent_slug?: string | null }).parent_slug;
    if (parentSlug && !hiddenSlugs.has(parentSlug)) {
      const arr = childrenByParent.get(parentSlug) ?? [];
      arr.push(p);
      childrenByParent.set(parentSlug, arr);
    } else {
      rootPages.push(p);
    }
  }

  // For pages without parent_slug data, auto-group service-pattern pages under a hub
  const hasParentData = nonHome.some(p => (p as Page & { parent_slug?: string | null }).parent_slug != null);
  if (!hasParentData) {
    // Auto-group: find hub pages and group children under them
    const hubs = rootPages.filter(p => hubSlugs.has(p.slug));
    const serviceHub = hubs.find(p => ['servicios', 'services', 'productos', 'soluciones'].includes(p.slug));

    if (serviceHub) {
      const newRoot: Page[] = [];
      const serviceChildren: Page[] = [];
      for (const p of rootPages) {
        if (p.slug === serviceHub.slug) { newRoot.push(p); continue; }
        if (servicePatterns.some(pat => p.slug.includes(pat))) {
          serviceChildren.push(p);
        } else {
          newRoot.push(p);
        }
      }
      if (serviceChildren.length > 0) {
        childrenByParent.set(serviceHub.slug, serviceChildren);
      }
      rootPages.length = 0;
      rootPages.push(...newRoot);
    }
  }

  const nav: NavItem[] = [];
  for (const p of rootPages) {
    const children = childrenByParent.get(p.slug);
    nav.push({
      label: p.title,
      href: pageNavHref(site, p, onCustomDomain),
      children: children?.length ? children.map(c => ({
        label: c.title,
        href: pageNavHref(site, c, onCustomDomain),
      })) : undefined,
    });
  }

  // Hard cap at 8 first-level items
  return nav.slice(0, 8);
}

function buildFooterColumns(site: Site, pages: Page[], onCustomDomain: boolean): FooterColumn[] {
  const navMeta = site.nav_metadata as NavMetadata | null;

  // Use AI-generated footer columns if available
  if (navMeta?.footerColumns?.length) {
    return navMeta.footerColumns;
  }

  // Fallback: derive columns from page hierarchy
  const published = pages.filter(p => p.status === 'published' && p.slug !== 'home' && p.slug !== 'inicio');
  const pageBySlug = new Map(published.map(p => [p.slug, p]));

  const servicePages = published.filter(p => {
    const ps = (p as Page & { parent_slug?: string | null }).parent_slug;
    return ps === 'servicios' || ps === 'services' || ps === 'productos' ||
      ['seguro', 'service', 'producto', 'cobertura', 'plan', 'poliza'].some(pat => p.slug.includes(pat));
  });

  const legalPages = published.filter(p =>
    ['aviso-privacidad', 'terminos-condiciones', 'privacidad', 'terminos', 'cookies'].includes(p.slug)
  );

  const empresaPages = published.filter(p =>
    ['nosotros', 'about', 'equipo', 'team', 'casos-de-exito', 'blog', 'noticias'].includes(p.slug)
  );

  const cols: FooterColumn[] = [];

  if (empresaPages.length > 0) {
    cols.push({
      title: 'Empresa',
      links: empresaPages.slice(0, 6).map(p => ({ label: p.title, slug: p.slug })),
    });
  }

  if (servicePages.length > 0) {
    cols.push({
      title: 'Servicios',
      links: servicePages.slice(0, 8).map(p => ({ label: p.title, slug: p.slug })),
    });
  } else if (pageBySlug.get('servicios') || pageBySlug.get('services')) {
    const hubPage = pageBySlug.get('servicios') ?? pageBySlug.get('services');
    if (hubPage) {
      cols.push({
        title: 'Servicios',
        links: [{ label: hubPage.title, slug: hubPage.slug }],
      });
    }
  }

  if (legalPages.length > 0) {
    cols.push({
      title: 'Legal',
      links: legalPages.map(p => ({ label: p.title, slug: p.slug })),
    });
  } else {
    cols.push({
      title: 'Legal',
      links: [
        { label: 'Aviso de Privacidad', slug: 'aviso-privacidad' },
        { label: 'Términos y Condiciones', slug: 'terminos-condiciones' },
      ],
    });
  }

  // Contact column — use real data from site
  const hasContact = site.phone || site.whatsapp || site.email || site.address;
  if (hasContact) {
    cols.push({
      title: 'Contacto',
      phone: site.phone || undefined,
      whatsapp: site.whatsapp || undefined,
      email: site.email || undefined,
      address: site.address || undefined,
      links: [],
    });
  }

  return cols;
}

// ── Dropdown ──────────────────────────────────────────────────────────────────

function NavDropdown({ item, primary, headerOnLight }: { item: NavItem; primary: string; headerOnLight: boolean }) {
  const [open, setOpen] = useState(false);
  const linkClass = headerOnLight
    ? 'px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition-colors'
    : 'px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors';
  const btnClass = headerOnLight
    ? 'flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition-colors'
    : 'flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-white/85 hover:text-white hover:bg-white/10 transition-colors';

  if (!item.children?.length) {
    return <Link href={item.href} className={linkClass}>{item.label}</Link>;
  }

  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className={btnClass}>
        {item.label}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}><path d="M6 9l6 6 6-6" /></svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 min-w-[220px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 py-2">
          {item.children.map(child => (
            <Link
              key={child.href}
              href={child.href}
              className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: primary }} />
              {child.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Footer column renderer ────────────────────────────────────────────────────

function FooterColumnBlock({
  col, site, pages, onCustomDomain, primary,
}: {
  col: FooterColumn;
  site: Site;
  pages: Page[];
  onCustomDomain: boolean;
  primary: string;
}) {
  const pageBySlug = new Map(pages.map(p => [p.slug, p]));
  const isContactCol = col.phone || col.whatsapp || col.email || col.address;

  return (
    <div>
      <h4 className="text-sm font-bold text-white mb-5 tracking-wide uppercase">{col.title}</h4>

      {isContactCol ? (
        <ul className="space-y-3.5">
          {col.phone && (
            <li className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${primary}25` }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.86 12 19.79 19.79 0 0 1 1.72 3.46 2 2 0 0 1 3.71 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.69a16 16 0 0 0 6.29 6.29l1.1-1.1a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-0.5">Teléfono</p>
                <a href={`tel:${col.phone}`} className="text-sm text-white hover:opacity-80 transition-opacity font-medium">{col.phone}</a>
              </div>
            </li>
          )}
          {col.whatsapp && (
            <li className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${primary}25` }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-0.5">WhatsApp</p>
                <a href={`https://wa.me/${col.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="text-sm text-white hover:opacity-80 transition-opacity font-medium">{col.whatsapp}</a>
              </div>
            </li>
          )}
          {col.email && (
            <li className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${primary}25` }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-0.5">Email</p>
                <a href={`mailto:${col.email}`} className="text-sm text-white hover:opacity-80 transition-opacity font-medium">{col.email}</a>
              </div>
            </li>
          )}
          {col.address && (
            <li className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${primary}25` }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-0.5">Dirección</p>
                <p className="text-sm text-white font-medium leading-snug">{col.address}</p>
              </div>
            </li>
          )}
        </ul>
      ) : (
        <ul className="space-y-2.5">
          {col.links.map(link => {
            const page = pageBySlug.get(link.slug);
            const href = page
              ? pageNavHref(site, page, onCustomDomain)
              : (onCustomDomain ? `/${link.slug}` : `#`);
            return (
              <li key={link.slug}>
                <Link
                  href={href}
                  className="text-sm text-slate-400 hover:text-white transition-colors flex items-center gap-2"
                >
                  <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: `${primary}80` }} />
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Layout ────────────────────────────────────────────────────────────────────

export function SiteLayout({
  site,
  pages,
  currentSlug,
  children,
  onCustomDomain = false,
  isPreview = false,
  hideHeader = false,
  hideFooter = false,
}: SiteLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const primary = site.primary_color || '#1e40af';
  const navItems = buildNav(site, pages, onCustomDomain);
  const footerColumns = buildFooterColumns(site, pages, onCustomDomain);
  const homeHref = onCustomDomain ? '/' : `/site/${site.slug}`;

  // Pick the right logo variant based on background lightness
  const brandAssets = (site.brand_assets ?? {}) as { logoDarkUrl?: string };
  const logoDarkUrl = brandAssets.logoDarkUrl ?? null;

  // Determine header text color based on primary background luminance
  const headerOnLight = isLightColor(primary);
  const headerText = headerOnLight ? 'text-gray-900' : 'text-white';
  const headerTextMuted = headerOnLight ? 'text-gray-600' : 'text-white/85';
  const headerHover = headerOnLight ? 'hover:text-gray-900 hover:bg-gray-100' : 'hover:text-white hover:bg-white/10';
  const headerBorder = headerOnLight ? 'border-gray-200' : 'border-white/20';
  const headerBg = headerOnLight ? 'bg-white shadow-sm border-b border-gray-100' : '';

  // Derive CTA phone/whatsapp from site contact data
  const ctaPhone = site.phone || site.whatsapp || '';
  const ctaPhoneHref = site.whatsapp
    ? `https://wa.me/${site.whatsapp.replace(/\D/g, '')}`
    : site.phone ? `tel:${site.phone}` : 'tel:';

  // Footer column grid class
  const colCount = Math.min(footerColumns.length, 5);
  const gridClass = colCount <= 2 ? 'md:grid-cols-2' : colCount === 3 ? 'md:grid-cols-3' : colCount === 4 ? 'lg:grid-cols-4 md:grid-cols-2' : 'lg:grid-cols-5 md:grid-cols-2';

  // Suppress unused currentSlug lint warning
  void currentSlug;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ '--site-primary': primary, '--site-secondary': site.secondary_color } as React.CSSProperties}
    >
      {isPreview && (
        <div className="bg-amber-500 text-white text-xs font-semibold text-center py-2 px-4 relative z-50">
          Modo vista previa — esta página puede contener contenido en borrador no visible al público
        </div>
      )}

      {/* ── HEADER ───────────────────────────────────────────── */}
      {!hideHeader && (
        <header
          className={`sticky top-0 z-40 ${headerBg}`}
          style={headerOnLight ? { minHeight: '72px' } : { backgroundColor: primary, minHeight: '72px' }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4 sm:gap-6">
            {/* Logo */}
            <Link href={homeHref} className="flex items-center gap-3 shrink-0">
              {site.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={!headerOnLight && logoDarkUrl ? logoDarkUrl : site.logo_url}
                  alt={site.name}
                  className="h-9 w-auto object-contain"
                  style={!headerOnLight && !logoDarkUrl ? { filter: 'brightness(0) invert(1)' } : {}}
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-base"
                  style={headerOnLight ? { backgroundColor: primary } : { backgroundColor: 'rgba(255,255,255,0.2)' }}
                >
                  {site.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className={`font-bold text-base leading-tight max-w-[160px] ${headerText}`}>{site.name}</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center">
              {navItems.map(item => (
                <NavDropdown key={item.href + item.label} item={item} primary={primary} headerOnLight={headerOnLight} />
              ))}
            </nav>

            {/* CTA */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              {ctaPhone && (
                <a
                  href={ctaPhoneHref}
                  target={site.whatsapp ? '_blank' : undefined}
                  rel={site.whatsapp ? 'noopener noreferrer' : undefined}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${headerTextMuted} ${headerHover} ${headerBorder}`}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.86 12 19.79 19.79 0 0 1 1.72 3.46 2 2 0 0 1 3.71 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.69a16 16 0 0 0 6.29 6.29l1.1-1.1a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  {ctaPhone}
                </a>
              )}
              <Link
                href={`${homeHref}#contacto`}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all hover:opacity-90 shadow-sm"
                style={headerOnLight
                  ? { backgroundColor: primary, color: '#fff' }
                  : { backgroundColor: '#fff', color: primary }
                }
              >
                Cotizar Ahora
              </Link>
            </div>

            {/* Mobile hamburger */}
            <button
              type="button"
              className={`md:hidden p-2 rounded-lg transition-colors ${headerTextMuted} ${headerHover}`}
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Menú"
            >
              {mobileOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
              )}
            </button>
          </div>

          {/* Mobile menu */}
          {mobileOpen && (
            <div
              className={`md:hidden border-t px-4 pb-4 pt-2 space-y-0.5 ${headerOnLight ? 'bg-white border-gray-100' : 'border-white/10'}`}
              style={headerOnLight ? {} : { backgroundColor: primary }}
            >
              {navItems.map(item => (
                <div key={item.href + item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${headerOnLight ? 'text-gray-800 hover:bg-gray-50' : 'text-white hover:bg-white/10'}`}
                  >
                    {item.label}
                  </Link>
                  {item.children?.map(c => (
                    <Link
                      key={c.href}
                      href={c.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 px-7 py-2 text-sm transition-colors ${headerOnLight ? 'text-gray-500 hover:text-gray-800' : 'text-white/70 hover:text-white'}`}
                    >
                      <span className={`w-1 h-1 rounded-full ${headerOnLight ? 'bg-gray-300' : 'bg-white/40'}`} />
                      {c.label}
                    </Link>
                  ))}
                </div>
              ))}
              <div className="pt-2 border-t border-gray-100/20">
                <Link
                  href={`${homeHref}#contacto`}
                  onClick={() => setMobileOpen(false)}
                  className="block w-full text-center py-3 rounded-xl text-sm font-bold"
                  style={headerOnLight
                    ? { backgroundColor: primary, color: '#fff' }
                    : { backgroundColor: '#fff', color: primary }
                  }
                >
                  Cotizar Ahora
                </Link>
              </div>
            </div>
          )}
        </header>
      )}

      {/* ── MAIN ─────────────────────────────────────────────── */}
      <main className="flex-1">{children}</main>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      {!hideFooter && (
        <footer style={{ backgroundColor: '#0f172a' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
            <div className={`grid grid-cols-1 ${gridClass} gap-8 md:gap-10`}>
              {/* Brand column always first */}
              <div>
                <div className="flex items-center gap-3 mb-5">
                  {site.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoDarkUrl ?? site.logo_url}
                      alt={site.name}
                      className={`h-9 w-auto object-contain${logoDarkUrl ? '' : ' brightness-0 invert'}`}
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white text-sm" style={{ backgroundColor: primary }}>
                      {site.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-bold text-white text-base">{site.name}</span>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">{site.description || 'Especialistas comprometidos con tu tranquilidad y protección.'}</p>
                {/* Social links */}
                {site.social_networks?.length > 0 && (
                  <div className="flex items-center gap-2">
                    {site.social_networks.slice(0, 5).map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors text-white/60 hover:text-white text-xs font-bold">
                        {url.includes('facebook') ? 'f' : url.includes('instagram') ? 'ig' : url.includes('twitter') || url.includes('x.com') ? 'x' : url.includes('linkedin') ? 'in' : url.includes('tiktok') ? 'tt' : '↗'}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Dynamic footer columns */}
              {footerColumns.map((col, i) => (
                <FooterColumnBlock
                  key={i}
                  col={col}
                  site={site}
                  pages={pages}
                  onCustomDomain={onCustomDomain}
                  primary={primary}
                />
              ))}
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/[0.07]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                &copy; {new Date().getFullYear()} {site.name}. Todos los derechos reservados.
              </p>
              <div className="flex items-center gap-4">
                <a href="#" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Aviso de Privacidad</a>
                <a href="#" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Términos y Condiciones</a>
              </div>
              <p className="text-xs text-slate-600">Desarrollado por <a href="https://mekate.mx" target="_blank" rel="noopener noreferrer" className="text-slate-400 font-medium hover:text-white transition-colors">Mekate Studio</a></p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
