'use client';

import { useRef } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { Trash2, Copy, ChevronUp, ChevronDown, GripVertical, Plus } from 'lucide-react';
import type { Block, BlockType } from '@/lib/blocks/types';
import { BLOCK_TYPE_LABELS } from '@/lib/blocks/types';
import type { Site, Page } from '@/lib/supabase/types';
import type { DeviceMode } from './use-builder';

// We render a mini live preview of each block inline on the canvas
// This is a lightweight summary card — NOT the full block renderer (to avoid hydration issues with motion)
function BlockPreviewCard({ block, index, isSelected, onSelect, onDelete, onDuplicate, onMove, total, site }: {
  block: Block;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (dir: -1 | 1) => void;
  total: number;
  site: Site;
}) {
  const primary = site.primary_color || '#2563eb';

  const renderPreviewContent = () => {
    if (block.type === 'hero') {
      const d = block.data;
      return (
        <div className="py-8 px-6 text-center" style={{ background: `linear-gradient(135deg, ${primary}10, ${primary}05)` }}>
          {d.eyebrow && <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: primary }}>{d.eyebrow}</p>}
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2 leading-tight" style={{ letterSpacing: '-0.02em' }}>{d.title || 'Título principal'}</h2>
          {d.subtitle && <p className="text-sm text-gray-500 mb-4 max-w-md mx-auto">{d.subtitle}</p>}
          <div className="flex gap-2 justify-center flex-wrap">
            {d.primaryButtonText && <span className="px-4 py-2 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: primary }}>{d.primaryButtonText}</span>}
            {d.secondaryButtonText && <span className="px-4 py-2 rounded-xl text-sm font-semibold border-2" style={{ borderColor: primary, color: primary }}>{d.secondaryButtonText}</span>}
          </div>
        </div>
      );
    }
    if (block.type === 'text_section') {
      const d = block.data;
      return (
        <div className={`py-6 px-6 ${d.align === 'center' ? 'text-center' : ''}`}>
          {d.eyebrow && <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: primary }}>{d.eyebrow}</p>}
          {d.title && <h3 className="text-xl font-bold text-gray-900 mb-2">{d.title}</h3>}
          <div className="text-sm text-gray-500 line-clamp-3" dangerouslySetInnerHTML={{ __html: d.body }} />
        </div>
      );
    }
    if (block.type === 'feature_grid') {
      const d = block.data;
      return (
        <div className="py-6 px-6">
          {d.title && <h3 className="text-lg font-bold text-gray-900 mb-4 text-center">{d.title}</h3>}
          <div className="grid grid-cols-3 gap-3">
            {d.items.slice(0, 3).map((item, i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                {item.icon && <div className="text-xl mb-1">{item.icon}</div>}
                <p className="text-xs font-bold text-gray-800">{item.title}</p>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{item.description}</p>
              </div>
            ))}
          </div>
          {d.items.length > 3 && <p className="text-xs text-gray-400 text-center mt-2">+{d.items.length - 3} más</p>}
        </div>
      );
    }
    if (block.type === 'cta') {
      const d = block.data;
      const bg = d.background ?? 'brand';
      const style = bg === 'brand' ? { background: `linear-gradient(135deg, ${primary}, ${primary}cc)` } : bg === 'dark' ? { background: '#111' } : { background: '#f9fafb', border: '1px solid #e5e7eb' };
      const textCls = bg === 'light' ? 'text-gray-900' : 'text-white';
      return (
        <div className="py-6 px-6 rounded-xl mx-3 my-3 text-center" style={style}>
          <h3 className={`text-lg font-extrabold mb-1 ${textCls}`}>{d.title}</h3>
          {d.subtitle && <p className={`text-sm mb-3 ${bg === 'light' ? 'text-gray-500' : 'text-white/70'}`}>{d.subtitle}</p>}
          <span className="px-5 py-2 rounded-xl text-sm font-semibold" style={bg === 'light' ? { backgroundColor: primary, color: '#fff' } : { backgroundColor: '#fff', color: primary }}>
            {d.primaryButtonText}
          </span>
        </div>
      );
    }
    if (block.type === 'faq') {
      const d = block.data;
      return (
        <div className="py-6 px-6">
          {d.title && <h3 className="text-lg font-bold text-gray-900 mb-3">{d.title}</h3>}
          <div className="space-y-2">
            {d.items.slice(0, 3).map((item, i) => (
              <div key={i} className="border border-gray-200 rounded-xl px-4 py-3 bg-white flex justify-between items-center">
                <p className="text-sm text-gray-700 font-medium pr-4 truncate">{item.question}</p>
                <span className="text-gray-400 flex-shrink-0 text-sm">+</span>
              </div>
            ))}
            {d.items.length > 3 && <p className="text-xs text-gray-400 text-center">+{d.items.length - 3} más</p>}
          </div>
        </div>
      );
    }
    if (block.type === 'testimonials') {
      const d = block.data;
      return (
        <div className="py-6 px-6">
          {d.title && <h3 className="text-lg font-bold text-gray-900 mb-3 text-center">{d.title}</h3>}
          <div className="grid grid-cols-2 gap-3">
            {d.items.slice(0, 2).map((item, i) => (
              <div key={i} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                <p className="text-xs text-gray-600 italic mb-2 line-clamp-2">"{item.quote}"</p>
                <p className="text-xs font-semibold text-gray-800">{item.author}</p>
                {item.role && <p className="text-xs text-gray-400">{item.role}</p>}
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (block.type === 'image_text') {
      const d = block.data;
      const imgRight = (d.imagePosition ?? 'right') === 'right';
      return (
        <div className={`py-4 px-6 grid grid-cols-2 gap-4 items-center ${imgRight ? '' : 'flex-row-reverse'}`}>
          <div>
            {d.eyebrow && <p className="text-xs font-semibold mb-1" style={{ color: primary }}>{d.eyebrow}</p>}
            <h3 className="text-base font-bold text-gray-900 mb-1">{d.title}</h3>
            <div className="text-xs text-gray-500 line-clamp-3" dangerouslySetInnerHTML={{ __html: d.body }} />
          </div>
          <div className="rounded-xl overflow-hidden aspect-[4/3] bg-gray-100">
            {d.imageUrl && <img src={d.imageUrl} alt={d.imageAlt || ''} className="w-full h-full object-cover" />}
          </div>
        </div>
      );
    }
    if (block.type === 'contact_form') {
      const d = block.data;
      return (
        <div className="py-6 px-6 bg-gray-50">
          {d.title && <h3 className="text-lg font-bold text-gray-900 mb-1 text-center">{d.title}</h3>}
          <div className="max-w-xs mx-auto space-y-2 mt-3">
            {d.fields.slice(0, 3).map((f, i) => (
              <div key={i} className="h-9 bg-white border border-gray-200 rounded-lg flex items-center px-3">
                <span className="text-xs text-gray-400">{f.placeholder ?? f.label}</span>
              </div>
            ))}
            <div className="h-9 rounded-xl flex items-center justify-center text-xs font-semibold text-white" style={{ backgroundColor: primary }}>
              {d.submitLabel ?? 'Enviar'}
            </div>
          </div>
        </div>
      );
    }
    if (block.type === 'visual_clone_section') {
      const d = block.data;
      return (
        <div className="py-6 px-6 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 min-h-[80px]">
          <div className="text-center">
            <div className="w-8 h-8 rounded-xl bg-gray-200 flex items-center justify-center mx-auto mb-2">
              <span className="text-gray-500 text-xs">{'</>'}</span>
            </div>
            <p className="text-sm font-semibold text-gray-700">{d.label || 'Bloque importado'}</p>
            <p className="text-xs text-gray-400">Sección clonada visualmente</p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <Reorder.Item value={block} id={String(index)}>
      <motion.div
        layout
        className="relative group"
        onClick={onSelect}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ duration: 0.25 }}
      >
        {/* Selection border */}
        <div
          className="absolute inset-0 pointer-events-none rounded-xl z-10 transition-all duration-200"
          style={{
            border: isSelected ? `2px solid ${primary}` : '2px solid transparent',
            boxShadow: isSelected ? `0 0 0 4px ${primary}18` : 'none',
          }}
        />

        {/* Block label badge */}
        <AnimatePresence>
          {isSelected && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="absolute -top-5 left-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-t-lg text-xs font-semibold text-white"
              style={{ backgroundColor: primary }}
            >
              <GripVertical className="w-3 h-3" />
              {BLOCK_TYPE_LABELS[block.type]}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating toolbar */}
        <AnimatePresence>
          {isSelected && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.15 }}
              className="absolute top-2 right-2 z-30 flex items-center gap-1 bg-white rounded-xl shadow-lg border border-gray-200 p-1"
              onClick={e => e.stopPropagation()}
            >
              <button type="button" onClick={() => onMove(-1)} disabled={index === 0}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition-colors" title="Subir">
                <ChevronUp className="w-3.5 h-3.5 text-gray-600" />
              </button>
              <button type="button" onClick={() => onMove(1)} disabled={index === total - 1}
                className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition-colors" title="Bajar">
                <ChevronDown className="w-3.5 h-3.5 text-gray-600" />
              </button>
              <div className="w-px h-4 bg-gray-200 mx-0.5" />
              <button type="button" onClick={onDuplicate}
                className="p-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition-colors" title="Duplicar">
                <Copy className="w-3.5 h-3.5 text-gray-600" />
              </button>
              <button type="button" onClick={onDelete}
                className="p-1.5 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors" title="Eliminar">
                <Trash2 className="w-3.5 h-3.5 text-gray-600" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Block content preview */}
        <div className="cursor-pointer bg-white overflow-hidden">
          {renderPreviewContent()}
        </div>

        {/* Drag handle — only show on hover */}
        <div className="absolute left-0 top-0 bottom-0 w-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing z-20">
          <div className="bg-white/80 backdrop-blur-sm rounded-lg py-2 px-1 shadow-sm border border-gray-200">
            <GripVertical className="w-3.5 h-3.5 text-gray-400" />
          </div>
        </div>
      </motion.div>
    </Reorder.Item>
  );
}

const deviceWidths: Record<DeviceMode, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

interface CanvasProps {
  blocks: Block[];
  selectedIndex: number | null;
  deviceMode: DeviceMode;
  site: Site;
  page: Page;
  onSelectBlock: (index: number | null) => void;
  onDeleteBlock: (index: number) => void;
  onDuplicateBlock: (index: number) => void;
  onMoveBlock: (index: number, dir: -1 | 1) => void;
  onReorder: (newBlocks: Block[]) => void;
  onAddBlock: (type: BlockType, atIndex?: number) => void;
}

export function BuilderCanvas({ blocks, selectedIndex, deviceMode, site, page, onSelectBlock, onDeleteBlock, onDuplicateBlock, onMoveBlock, onReorder, onAddBlock }: CanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) onSelectBlock(null);
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-100 flex flex-col items-center py-6 px-4">
      {/* Canvas viewport */}
      <motion.div
        layout
        className="bg-white shadow-2xl rounded-2xl overflow-hidden min-h-[600px] relative"
        style={{ width: deviceWidths[deviceMode], maxWidth: '100%', transition: 'width 0.3s ease' }}
        animate={{ width: deviceWidths[deviceMode] }}
      >
        {/* Ruler / indicator */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between px-4 py-2 border-b border-gray-100"
          style={{ background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(8px)' }}
        >
          <span className="text-xs text-gray-400 font-medium">{page.title}</span>
          <span className="text-xs text-gray-300">{deviceWidths[deviceMode]}</span>
        </div>

        {/* Page content */}
        <div ref={canvasRef} onClick={handleCanvasClick} className="relative">
          <AnimatePresence>
            {blocks.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-24 px-6 text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                  <Plus className="w-7 h-7 text-gray-400" />
                </div>
                <h3 className="font-semibold text-gray-700 mb-2">Página vacía</h3>
                <p className="text-sm text-gray-400 mb-6">Agrega tu primer bloque desde la biblioteca de la izquierda.</p>
              </motion.div>
            )}
          </AnimatePresence>

          <Reorder.Group
            axis="y"
            values={blocks}
            onReorder={onReorder}
            className="divide-y divide-gray-100/50"
          >
            {blocks.map((block, index) => (
              <BlockPreviewCard
                key={`${block.type}-${index}`}
                block={block}
                index={index}
                isSelected={selectedIndex === index}
                onSelect={() => onSelectBlock(selectedIndex === index ? null : index)}
                onDelete={() => onDeleteBlock(index)}
                onDuplicate={() => onDuplicateBlock(index)}
                onMove={dir => onMoveBlock(index, dir)}
                total={blocks.length}
                site={site}
              />
            ))}
          </Reorder.Group>

          {/* Add block at end */}
          {blocks.length > 0 && (
            <div className="flex justify-center py-4">
              <motion.button
                type="button"
                onClick={() => onAddBlock('hero')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed border-gray-200 text-sm text-gray-400 hover:border-orange-300 hover:text-orange-500 hover:bg-orange-50 transition-all"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Plus className="w-4 h-4" />
                Agregar bloque desde biblioteca
              </motion.button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
