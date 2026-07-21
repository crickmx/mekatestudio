'use client';

import { motion } from 'framer-motion';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  hoverShadow?: string;
}

export function AnimatedCard({ children, className, delay = 0, hoverShadow }: Props) {
  const shadow = hoverShadow ?? defaultConfig.cardHoverShadow;
  return (
    <motion.div
      initial={{ opacity: 0, y: defaultConfig.distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: defaultConfig.duration, ease: defaultConfig.ease, delay }}
      whileHover={{
        y: -4,
        scale: defaultConfig.cardHoverScale,
        boxShadow: shadow,
        transition: { duration: 0.25, ease: 'easeOut' },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
