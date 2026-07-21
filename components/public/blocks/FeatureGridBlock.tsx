'use client';

import { motion } from 'framer-motion';
import type { FeatureGridData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { AnimatedCard } from '@/components/motion/AnimatedCard';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  data: FeatureGridData;
  site: Site;
}

const colClass: Record<number, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
};

export function FeatureGridBlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const cols = data.columns ?? 3;
  const bg = data.background === 'gray' ? 'bg-gray-50' : 'bg-white';
  const items = data.items ?? [];

  return (
    <section className={`py-16 md:py-24 ${bg}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {(data.eyebrow || data.title || data.subtitle) && (
          <div className="text-center mb-14">
            {data.eyebrow && (
              <AnimatedSection delay={0}>
                <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: primary }}>
                  {data.eyebrow}
                </p>
              </AnimatedSection>
            )}
            {data.title && (
              <AnimatedSection delay={0.08}>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 leading-tight" style={{ letterSpacing: '-0.01em' }}>
                  {data.title}
                </h2>
              </AnimatedSection>
            )}
            {data.subtitle && (
              <AnimatedSection delay={0.16}>
                <p className="text-gray-500 text-lg max-w-2xl mx-auto">{data.subtitle}</p>
              </AnimatedSection>
            )}
          </div>
        )}

        <div className={`grid grid-cols-1 gap-4 sm:gap-6 ${colClass[cols] ?? colClass[3]}`}>
          {items.map((item, i) => (
            <AnimatedCard
              key={i}
              delay={i * defaultConfig.stagger}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-7 cursor-default"
            >
              {item.icon && (
                <motion.div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-5"
                  style={{ backgroundColor: `${primary}12` }}
                  whileHover={{ scale: 1.1, backgroundColor: `${primary}20` }}
                  transition={{ duration: 0.2 }}
                >
                  {item.icon}
                </motion.div>
              )}
              <h3 className="font-bold text-gray-900 text-lg mb-2">{item.title}</h3>
              <p className="text-gray-500 leading-relaxed text-sm">{item.description}</p>
            </AnimatedCard>
          ))}
        </div>
      </div>
    </section>
  );
}
