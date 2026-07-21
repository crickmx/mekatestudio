'use client';

import type { TextSectionData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';

interface Props {
  data: TextSectionData;
  site: Site;
}

export function TextSectionBlock({ data, site }: Props) {
  const align = data.align ?? 'left';
  const primary = site.primary_color || '#2563eb';

  return (
    <section className="py-16 md:py-20">
      <div className={`max-w-3xl mx-auto px-4 sm:px-6 ${align === 'center' ? 'text-center' : ''}`}>
        {data.eyebrow && (
          <AnimatedSection delay={0}>
            <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: primary }}>
              {data.eyebrow}
            </p>
          </AnimatedSection>
        )}
        {data.title && (
          <AnimatedSection delay={0.08}>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight" style={{ letterSpacing: '-0.01em' }}>
              {data.title}
            </h2>
          </AnimatedSection>
        )}
        <AnimatedSection delay={0.16}>
          <div
            className="prose prose-gray max-w-none text-gray-600 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: data.body }}
          />
        </AnimatedSection>
      </div>
    </section>
  );
}
