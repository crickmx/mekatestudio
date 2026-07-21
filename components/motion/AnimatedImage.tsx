'use client';

import { motion } from 'framer-motion';
import { defaultConfig } from '@/lib/motion/config';

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function AnimatedImage({ children, className, delay = 0 }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: defaultConfig.imageScale }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease: defaultConfig.ease, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
