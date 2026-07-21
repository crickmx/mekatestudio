'use client';

import { motion } from 'framer-motion';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
}

export function AnimatedText({ children, className, delay = 0, as = 'div' }: Props) {
  const Tag = motion[as] ?? motion.div;
  return (
    <Tag
      initial={{ opacity: 0, y: defaultConfig.reducedMotion ? 0 : 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: defaultConfig.duration, ease: defaultConfig.ease, delay }}
      className={className}
    >
      {children}
    </Tag>
  );
}
