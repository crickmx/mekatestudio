'use client';

import { motion } from 'framer-motion';
import type { ImageTextData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { AnimatedImage } from '@/components/motion/AnimatedImage';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  data: ImageTextData;
  site: Site;
}

export function ImageTextBlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const imgRight = (data.imagePosition ?? 'right') === 'right';

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className={`grid md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 items-center ${imgRight ? '' : 'md:[&>*:first-child]:order-2'}`}>
          {/* Text */}
          <div>
            {data.eyebrow && (
              <AnimatedSection variant={imgRight ? 'fadeLeft' : 'fadeRight'} delay={0}>
                <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: primary }}>
                  {data.eyebrow}
                </p>
              </AnimatedSection>
            )}
            <AnimatedSection variant={imgRight ? 'fadeLeft' : 'fadeRight'} delay={0.08}>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-5 leading-tight" style={{ letterSpacing: '-0.01em' }}>
                {data.title}
              </h2>
            </AnimatedSection>
            <AnimatedSection variant={imgRight ? 'fadeLeft' : 'fadeRight'} delay={0.16}>
              <div
                className="prose prose-gray max-w-none text-gray-500 leading-relaxed text-base"
                dangerouslySetInnerHTML={{ __html: data.body }}
              />
            </AnimatedSection>
            {data.buttonText && data.buttonUrl && (
              <AnimatedSection variant={imgRight ? 'fadeLeft' : 'fadeRight'} delay={0.26}>
                <motion.a
                  href={data.buttonUrl}
                  className="inline-flex items-center gap-2 text-white font-semibold px-6 py-3 rounded-xl mt-8 text-sm"
                  style={{ backgroundColor: primary, boxShadow: `0 6px 24px ${primary}35` }}
                  whileHover={{ scale: 1.03, y: -2, boxShadow: `0 10px 32px ${primary}45` }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                >
                  {data.buttonText}
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </motion.a>
              </AnimatedSection>
            )}
          </div>

          {/* Image */}
          <AnimatedImage
            delay={0.12}
            className="rounded-2xl overflow-hidden shadow-2xl aspect-[4/3] bg-gray-100"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.imageUrl}
              alt={data.imageAlt ?? data.title}
              className="w-full h-full object-cover"
            />
          </AnimatedImage>
        </div>
      </div>
    </section>
  );
}
