'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Monitor, Tablet, Smartphone, Eye, Clock,
  LayoutTemplate, CheckCircle2, Loader2, AlertCircle, Plus,
  ChevronDown,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Site, Page } from '@/lib/supabase/types';
import type { Block, BlockType } from '@/lib/blocks/types';
import { normalizeBlocks } from '@/lib/blocks/types';
import { useBuilder } from '@/components/builder/use-builder';
import { BlockLibrary } from '@/components/builder/BlockLibrary';
import { BuilderCanvas } from '@/components/builder/BuilderCanvas';
import { PropertiesPanel } from '@/components/builder/PropertiesPanel';
import { VersionsPanel } from '@/components/builder/VersionsPanel';
import { useAuth } from '@/lib/auth/context';

type Panel = 'library' | 'versions' | null;

function SaveBadge({ status }: { status: 'idle' | 'saving' | 'saved' | 'error' }) {
  if (status === 'idle') return null;
  const map = {
    saving: { icon: Loader2, label: 'Guardando...', cls: 'text-gray-400', spin: true },
    saved: { icon: CheckCircle2, label: 'Guardado', cls: 'text-green-600', spin: false },
    error: { icon: AlertCircle, label: 'Error al guardar', cls: 'text-red-500', spin: false },
  } as const;
  const { icon: Icon, label, cls, spin } = map[status];
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-1.5 text-xs font-medium ${cls}`}
    >
      <Icon className={`w-3.5 h-3.5 ${spin ? 'animate-spin' : ''}`} />
      {label}
    </motion.div>
  );
}

export default function BuilderPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const searchParams = useSearchParams();
  const pageId = searchParams.get('pageId') ?? '';
  const { user } = useAuth();
  const supabase = createClient();
  const router = useRouter();

  const [site, setSite] = useState<Site | null>(null);
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!siteId || !pageId) return;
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

  if (loading || !site || !page) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-950">
        <div className="flex items-center gap-3 text-white">
          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          <span className="text-sm font-medium opacity-60">Cargando builder...</span>
        </div>
      </div>
    );
  }

  return <BuilderInner site={site} page={page} pageId={pageId} siteId={siteId} userId={user?.id ?? ''} />;
}

function BuilderInner({
  site, page, pageId, siteId, userId,
}: {
  site: Site;
  page: Page;
  pageId: string;
  siteId: string;
  userId: string;
}) {
  const router = useRouter();
  const [leftPanel, setLeftPanel] = useState<Panel>('library');
  const [pageMenuOpen, setPageMenuOpen] = useState(false);

  const builder = useBuilder(
    pageId,
    siteId,
    userId,
    Array.isArray(page.blocks) ? normalizeBlocks(page.blocks) : [],
    page.title,
    page.slug,
    page.status,
    {
      meta_title: page.meta_title ?? '',
      meta_description: page.meta_description ?? '',
      og_title: page.og_title ?? '',
      og_description: page.og_description ?? '',
      og_image_url: page.og_image_url ?? '',
      canonical_url: page.canonical_url ?? '',
    },
    {
      semantic_keywords: page.semantic_keywords ?? [],
      topical_entities: page.topical_entities ?? [],
      ai_summary: page.ai_summary ?? '',
      ai_context: page.ai_context ?? '',
      content_topics: page.content_topics ?? [],
    },
  );

  const primary = site.primary_color || '#F97316';
  const previewUrl = page.slug === 'home' ? `/site/${site.slug}` : `/site/${site.slug}/${page.slug}`;

  const handleAddBlock = (type: BlockType) => {
    builder.addBlock(type, builder.selectedIndex ?? undefined);
    setLeftPanel(null);
  };

  const handleTogglePanel = (panel: Panel) => {
    setLeftPanel(prev => prev === panel ? null : panel);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden select-none" style={{ background: '#0f0f0f' }}>
      {/* ─── TOP BAR ──────────────────────────────────────────────── */}
      <div
        className="h-14 flex items-center gap-3 px-4 flex-shrink-0 border-b"
        style={{ background: '#1a1a1a', borderColor: 'rgba(255,255,255,0.06)' }}
      >
        {/* Back */}
        <Link
          href={`/dashboard/sites/${siteId}`}
          className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver
        </Link>

        <div className="w-px h-5 bg-white/10" />

        {/* Page selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setPageMenuOpen(v => !v)}
            className="flex items-center gap-1.5 text-sm font-semibold text-white hover:text-zinc-200 transition-colors"
          >
            {builder.pageTitle || page.title}
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
          </button>
          <AnimatePresence>
            {pageMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 mt-2 w-64 rounded-xl border py-1 z-50"
                style={{ background: '#242424', borderColor: 'rgba(255,255,255,0.1)' }}
              >
                <div className="px-3 py-2 border-b mb-1" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                  <input
                    className="w-full bg-transparent text-sm text-white placeholder-zinc-600 focus:outline-none"
                    value={builder.pageTitle}
                    onChange={e => builder.updatePageMeta(e.target.value, builder.pageSlug, builder.pageStatus)}
                    placeholder="Título de la página"
                    onClick={e => e.stopPropagation()}
                  />
                </div>
                <div className="px-3 py-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-zinc-500">/</span>
                    <input
                      className="flex-1 bg-transparent text-sm text-zinc-300 placeholder-zinc-600 focus:outline-none"
                      value={builder.pageSlug}
                      onChange={e => builder.updatePageMeta(builder.pageTitle, e.target.value, builder.pageStatus)}
                      placeholder="slug"
                      onClick={e => e.stopPropagation()}
                    />
                  </div>
                  <div className="flex gap-2 mt-2">
                    {(['draft', 'published'] as const).map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => { builder.updatePageMeta(builder.pageTitle, builder.pageSlug, s); setPageMenuOpen(false); }}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all ${builder.pageStatus === s ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                        style={builder.pageStatus === s ? { backgroundColor: primary } : { background: 'rgba(255,255,255,0.05)' }}
                      >
                        {s === 'draft' ? 'Borrador' : 'Publicado'}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Save status */}
        <div className="ml-2">
          <SaveBadge status={builder.saveStatus} />
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Device switcher */}
        <div
          className="flex items-center rounded-xl p-1 gap-0.5"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          {([
            { mode: 'desktop' as const, icon: Monitor, label: 'Desktop' },
            { mode: 'tablet' as const, icon: Tablet, label: 'Tablet' },
            { mode: 'mobile' as const, icon: Smartphone, label: 'Mobile' },
          ]).map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              type="button"
              title={label}
              onClick={() => builder.setDeviceMode(mode)}
              className="p-2 rounded-lg transition-all"
              style={builder.deviceMode === mode
                ? { backgroundColor: primary, color: '#fff' }
                : { color: 'rgba(255,255,255,0.4)' }
              }
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-white/10" />

        {/* Preview + Publish */}
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/[0.06]"
        >
          <Eye className="w-3.5 h-3.5" />
          Vista previa
        </a>

        <motion.button
          type="button"
          onClick={() => builder.updatePageMeta(builder.pageTitle, builder.pageSlug, 'published')}
          className="flex items-center gap-1.5 text-xs font-semibold text-white px-4 py-2 rounded-xl"
          style={{ background: builder.pageStatus === 'published' ? '#22c55e' : `linear-gradient(135deg, ${primary}, #7E3AF2)` }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.15 }}
        >
          {builder.pageStatus === 'published' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
          {builder.pageStatus === 'published' ? 'Publicado' : 'Publicar'}
        </motion.button>
      </div>

      {/* ─── MAIN LAYOUT ─────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ─── LEFT: ICON RAIL + PANEL ─────────────────────────────── */}
        <div className="flex flex-shrink-0">
          {/* Icon rail */}
          <div
            className="w-12 flex flex-col items-center gap-1 pt-3 border-r"
            style={{ background: '#161616', borderColor: 'rgba(255,255,255,0.05)' }}
          >
            <button
              type="button"
              onClick={() => handleTogglePanel('library')}
              title="Biblioteca de bloques"
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
              style={leftPanel === 'library'
                ? { backgroundColor: primary, color: '#fff' }
                : { color: 'rgba(255,255,255,0.35)', background: 'transparent' }}
            >
              <LayoutTemplate className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleTogglePanel('versions')}
              title="Historial de versiones"
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
              style={leftPanel === 'versions'
                ? { backgroundColor: primary, color: '#fff' }
                : { color: 'rgba(255,255,255,0.35)', background: 'transparent' }}
            >
              <Clock className="w-4 h-4" />
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => { builder.addBlock('hero'); setLeftPanel(null); }}
              title="Agregar bloque rápido"
              className="w-9 h-9 rounded-xl flex items-center justify-center mb-3 transition-all"
              style={{ color: 'rgba(255,255,255,0.35)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Expandable panel */}
          <AnimatePresence>
            {leftPanel !== null && (
              <motion.div
                key={leftPanel}
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 280, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="overflow-hidden flex-shrink-0 border-r"
                style={{ background: '#ffffff', borderColor: 'rgba(0,0,0,0.08)' }}
              >
                <div className="w-[280px] h-full flex flex-col">
                  {leftPanel === 'library' && (
                    <BlockLibrary
                      onAdd={handleAddBlock}
                      onClose={() => setLeftPanel(null)}
                    />
                  )}
                  {leftPanel === 'versions' && (
                    <VersionsPanel
                      pageId={pageId ?? ''}
                      onRestore={builder.restoreVersion}
                      onClose={() => setLeftPanel(null)}
                    />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── CENTER: CANVAS ─────────────────────────────────────── */}
        <BuilderCanvas
          blocks={builder.blocks}
          selectedIndex={builder.selectedIndex}
          deviceMode={builder.deviceMode}
          site={site}
          page={page}
          onSelectBlock={builder.setSelectedIndex}
          onDeleteBlock={builder.removeBlock}
          onDuplicateBlock={builder.duplicateBlock}
          onMoveBlock={builder.moveBlock}
          onReorder={blocks => builder.setBlocks(blocks)}
          onAddBlock={handleAddBlock}
        />

        {/* ─── RIGHT: PROPERTIES ──────────────────────────────────── */}
        <AnimatePresence>
          {builder.selectedIndex !== null && builder.blocks[builder.selectedIndex] && (
            <motion.div
              key={builder.selectedIndex}
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="flex-shrink-0 overflow-hidden border-l"
              style={{ background: '#ffffff', borderColor: 'rgba(0,0,0,0.08)' }}
            >
              <div className="w-[280px] h-full flex flex-col">
                <PropertiesPanel
                  block={builder.blocks[builder.selectedIndex]}
                  index={builder.selectedIndex}
                  total={builder.blocks.length}
                  seo={builder.seo}
                  geo={builder.geo}
                  site={site ?? undefined}
                  onUpdate={data => builder.updateBlockData(builder.selectedIndex!, data)}
                  onUpdateSeo={builder.setSeo}
                  onUpdateGeo={builder.setGeo}
                  onDelete={() => builder.removeBlock(builder.selectedIndex!)}
                  onDuplicate={() => builder.duplicateBlock(builder.selectedIndex!)}
                  onMove={dir => builder.moveBlock(builder.selectedIndex!, dir)}
                  onClose={() => builder.setSelectedIndex(null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
