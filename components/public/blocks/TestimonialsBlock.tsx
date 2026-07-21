'use client';

import { motion } from 'framer-motion';
import type { TestimonialsData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { AnimatedCard } from '@/components/motion/AnimatedCard';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  data: TestimonialsData;
  site: Site;
}

export function TestimonialsBlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const bg = data.background === 'white' ? 'bg-white' : 'bg-gray-50';
  const items = data.items ?? [];

  return (
    <section className={`py-16 md:py-24 ${bg}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {(data.eyebrow || data.title) && (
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
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight" style={{ letterSpacing: '-0.01em' }}>
                  {data.title}
                </h2>
              </AnimatedSection>
            )}
          </div>
        )}

        <div className={`grid gap-4 sm:gap-6 ${items.length === 1 ? 'max-w-xl mx-auto' : items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
          {items.map((item, i) => (
            <AnimatedCard
              key={i}
              delay={i * defaultConfig.stagger}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex flex-col"
            >
              <motion.div
                className="text-5xl font-serif leading-none mb-4 opacity-25"
                style={{ color: primary }}
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 0.25, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * defaultConfig.stagger + 0.2 }}
              >
                &ldquo;
              </motion.div>
              <p className="text-gray-700 text-base leading-relaxed flex-1 mb-6 italic">
                {item.quote}
              </p>
              <div className="flex items-center gap-3 pt-5 border-t border-gray-100">
                {item.avatarUrl ? (
                  <motion.img
                    src={item.avatarUrl}
                    alt={item.author}
                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: i * defaultConfig.stagger + 0.15 }}
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                    style={{ backgroundColor: primary }}
                  >
                    {item.author.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{item.author}</p>
                  {item.role && <p className="text-gray-400 text-xs mt-0.5">{item.role}</p>}
                </div>
              </div>
            </AnimatedCard>
          ))}
        </div>
      </div>
    </section>
  );
}
