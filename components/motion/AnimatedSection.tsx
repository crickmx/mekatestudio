'use client';

import { motion } from 'framer-motion';
import { fadeUp, fadeLeft, fadeRight, zoomIn, scaleIn, defaultConfig } from '@/lib/motion/config';

type Variant = 'fadeUp' | 'fadeLeft' | 'fadeRight' | 'zoomIn' | 'scaleIn';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: Variant;
  as?: keyof JSX.IntrinsicElements;
}

const variantMap = { fadeUp, fadeLeft, fadeRight, zoomIn, scaleIn };

export function AnimatedSection({ children, className, delay = 0, variant = 'fadeUp', as = 'div' }: Props) {
  const Tag = motion[as as 'div'] ?? motion.div;
  const props = variantMap[variant](delay, defaultConfig);
  return (
    <Tag {...props} className={className}>
      {children}
    </Tag>
  );
}
