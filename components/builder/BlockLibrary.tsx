'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown, Sparkles, LayoutTemplate, MessageSquare, Star, HelpCircle,
  Mail, Image, Type, Zap, Grid, Users, BarChart2, X,
} from 'lucide-react';
import type { BlockType } from '@/lib/blocks/types';

interface BlockLibraryProps {
  onAdd: (type: BlockType) => void;
  onClose: () => void;
}

interface BlockDef {
  type: BlockType;
  label: string;
  description: string;
  icon: React.ElementType;
  color: string;
}

const CATEGORIES: { label: string; icon: React.ElementType; blocks: BlockDef[] }[] = [
  {
    label: 'Hero',
    icon: Sparkles,
    blocks: [
      { type: 'hero', label: 'Hero Principal', description: 'Encabezado con título, subtítulo y botones', icon: Sparkles, color: '#F97316' },
    ],
  },
  {
    label: 'Contenido',
    icon: Type,
    blocks: [
      { type: 'text_section', label: 'Sección de Texto', description: 'Título, subtítulo y texto enriquecido', icon: Type, color: '#3b82f6' },
      { type: 'image_text', label: 'Imagen + Texto', description: 'Layout de imagen con texto lateral', icon: Image, color: '#06b6d4' },
    ],
  },
  {
    label: 'Features',
    icon: Grid,
    blocks: [
      { type: 'feature_grid', label: 'Cuadrícula de Características', description: 'Grid de cards con íconos y descripciones', icon: Grid, color: '#8b5cf6' },
    ],
  },
  {
    label: 'Conversión',
    icon: Zap,
    blocks: [
      { type: 'cta', label: 'Call to Action', description: 'Banner de llamada a la acción', icon: Zap, color: '#ef4444' },
      { type: 'contact_form', label: 'Formulario de Contacto', description: 'Formulario con campos configurables', icon: Mail, color: '#10b981' },
    ],
  },
  {
    label: 'Social Proof',
    icon: Star,
    blocks: [
      { type: 'testimonials', label: 'Testimonios', description: 'Grid de testimonios de clientes', icon: Star, color: '#f59e0b' },
    ],
  },
  {
    label: 'FAQ',
    icon: HelpCircle,
    blocks: [
      { type: 'faq', label: 'Preguntas Frecuentes', description: 'Acordeón de preguntas y respuestas', icon: HelpCircle, color: '#6366f1' },
    ],
  },
];

export function BlockLibrary({ onAdd, onClose }: BlockLibraryProps) {
  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set(CATEGORIES.map(c => c.label)));

  const toggleCategory = (label: string) => {
    setOpenCategories(prev => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4 text-orange-500" />
          <span className="font-semibold text-gray-900 text-sm">Biblioteca de Bloques</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Categories */}
      <div className="flex-1 overflow-y-auto py-2">
        {CATEGORIES.map(cat => {
          const Icon = cat.icon;
          const isOpen = openCategories.has(cat.label);
          return (
            <div key={cat.label} className="mb-1">
              <button
                type="button"
                onClick={() => toggleCategory(cat.label)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wider">{cat.label}</span>
                </div>
                <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </motion.div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div className="px-3 pb-2 space-y-1">
                      {cat.blocks.map(block => {
                        const BIcon = block.icon;
                        return (
                          <motion.button
                            key={block.type}
                            type="button"
                            onClick={() => onAdd(block.type)}
                            className="w-full flex items-start gap-3 p-3 rounded-xl text-left border border-transparent hover:border-orange-200 hover:bg-orange-50 transition-all group"
                            whileHover={{ x: 2 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                          >
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                              style={{ backgroundColor: `${block.color}15` }}
                            >
                              <BIcon className="w-4 h-4" style={{ color: block.color }} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-800 group-hover:text-orange-700 transition-colors leading-tight">{block.label}</p>
                              <p className="text-xs text-gray-400 mt-0.5 leading-tight">{block.description}</p>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Tip */}
      <div className="px-4 py-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">Haz clic en un bloque para agregarlo al final de la página</p>
      </div>
    </div>
  );
}
