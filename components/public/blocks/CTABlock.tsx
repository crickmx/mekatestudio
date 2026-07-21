'use client';

import { motion } from 'framer-motion';
import type { CTAData } from '@/lib/blocks/types';
import type { Site } from '@/lib/supabase/types';
import { AnimatedSection } from '@/components/motion/AnimatedSection';
import { defaultConfig } from '@/lib/motion/config';
import { isLightColor, darkenColor } from '@/lib/utils';

interface Props {
  data: CTAData;
  site: Site;
}

export function CTABlock({ data, site }: Props) {
  const primary = site.primary_color || '#2563eb';
  const rawSecondary = site.secondary_color || '#1e3a8a';
  // Ensure gradient end color is never too light — if it is, darken it
  const secondary = isLightColor(rawSecondary) ? darkenColor(rawSecondary, 0.45) : rawSecondary;
  const bg = data.background ?? 'brand';

  const isDarkBg = bg === 'brand' || bg === 'dark';

  const sectionStyle =
    bg === 'brand'
      ? { background: `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)` }
      : bg === 'dark'
      ? { background: '#0f172a' }
      : { background: '#f8fafc', border: '1px solid #e2e8f0' };

  const textColor = isDarkBg ? 'text-white' : 'text-gray-900';
  const subtitleColor = isDarkBg ? 'text-white/80' : 'text-gray-600';

  return (
    <section className="py-16 md:py-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <AnimatedSection variant="scaleIn">
          <div
            className="relative rounded-3xl px-5 sm:px-8 py-12 sm:py-16 md:py-20 text-center shadow-2xl overflow-hidden"
            style={sectionStyle}
          >
            {isDarkBg && (
              <>
                <div className="absolute top-0 left-1/4 w-64 h-64 rounded-full opacity-20 blur-3xl pointer-events-none" style={{ backgroundColor: '#fff' }} />
                <div className="absolute bottom-0 right-1/4 w-48 h-48 rounded-full opacity-10 blur-3xl pointer-events-none" style={{ backgroundColor: '#fff' }} />
              </>
            )}

            <div className="relative z-10">
              <AnimatedSection delay={0.1}>
                <h2 className={`text-3xl md:text-4xl font-extrabold mb-4 leading-tight ${textColor}`} style={{ letterSpacing: '-0.02em' }}>
                  {data.title}
                </h2>
              </AnimatedSection>

              {data.subtitle && (
                <AnimatedSection delay={0.2}>
                  <p className={`text-lg mb-10 max-w-xl mx-auto ${subtitleColor}`}>{data.subtitle}</p>
                </AnimatedSection>
              )}

              <motion.div
                initial={{ opacity: 0, y: defaultConfig.distance }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: defaultConfig.duration, ease: defaultConfig.ease, delay: 0.3 }}
                className="flex flex-wrap gap-4 justify-center"
              >
                <motion.a
                  href={data.primaryButtonUrl}
                  className="inline-flex items-center gap-2 font-bold px-8 py-4 rounded-xl text-base shadow-lg"
                  style={
                    isDarkBg
                      ? { backgroundColor: '#fff', color: primary }
                      : { backgroundColor: primary, color: '#fff', boxShadow: `0 8px 30px ${primary}40` }
                  }
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                >
                  {data.primaryButtonText}
                </motion.a>
                {data.secondaryButtonText && data.secondaryButtonUrl && (
                  <motion.a
                    href={data.secondaryButtonUrl}
                    className={`inline-flex items-center gap-2 font-semibold px-8 py-4 rounded-xl text-base border-2 transition-all ${
                      isDarkBg
                        ? 'border-white/40 text-white hover:bg-white/10'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                  >
                    {data.secondaryButtonText}
                  </motion.a>
                )}
              </motion.div>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
