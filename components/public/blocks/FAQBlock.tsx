'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { FAQData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  data: FAQData;
  site: Site;
}

export function FAQBlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const [open, setOpen] = useState<number | null>(null);
  const items = data.items ?? [];

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {(data.eyebrow || data.title) && (
          <div className="text-center mb-12">
            {data.eyebrow && (
              <AnimatedSection delay={0}>
                <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: primary }}>
                  {data.eyebrow}
                </p>
              </AnimatedSection>
            )}
            {data.title && (
              <AnimatedSection delay={0.08}>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight" style={{ letterSpacing: '-0.01em' }}>
                  {data.title}
                </h2>
              </AnimatedSection>
            )}
          </div>
        )}

        <div className="space-y-3">
          {items.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: defaultConfig.distance }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: defaultConfig.duration, ease: defaultConfig.ease, delay: i * 0.07 }}
              className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm"
              style={{ boxShadow: open === i ? `0 4px 24px ${primary}15` : undefined, borderColor: open === i ? `${primary}30` : undefined }}
            >
              <motion.button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between px-6 py-5 text-left focus:outline-none"
                whileHover={{ backgroundColor: `${primary}05` }}
                transition={{ duration: 0.15 }}
              >
                <span className="font-semibold text-gray-900 text-base pr-4">{item.question}</span>
                <motion.span
                  className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold"
                  style={{
                    backgroundColor: open === i ? primary : `${primary}15`,
                    color: open === i ? '#fff' : primary,
                  }}
                  animate={{ rotate: open === i ? 45 : 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                >
                  +
                </motion.span>
              </motion.button>

              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <div className="px-6 pb-6 text-gray-500 text-sm leading-relaxed border-t border-gray-100 pt-4">
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
