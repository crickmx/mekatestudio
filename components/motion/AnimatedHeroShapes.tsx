'use client';

import { motion } from 'framer-motion';

interface FloatingShape {
  size: number;
  x: string;
  y: string;
  color: string;
  duration: number;
  delay: number;
  blur: number;
  opacity: number;
}

interface Props {
  primary?: string;
  secondary?: string;
  count?: number;
}

export function AnimatedHeroShapes({ primary = '#3b82f6', secondary = '#8b5cf6', count = 4 }: Props) {
  const shapes: FloatingShape[] = [
    { size: 320, x: '-8%', y: '-20%', color: primary, duration: 18, delay: 0, blur: 80, opacity: 0.12 },
    { size: 240, x: '75%', y: '-10%', color: secondary, duration: 22, delay: -5, blur: 100, opacity: 0.1 },
    { size: 180, x: '85%', y: '60%', color: primary, duration: 15, delay: -8, blur: 60, opacity: 0.08 },
    { size: 200, x: '-5%', y: '70%', color: secondary, duration: 20, delay: -3, blur: 80, opacity: 0.07 },
    { size: 120, x: '45%', y: '30%', color: primary, duration: 12, delay: -10, blur: 50, opacity: 0.06 },
  ].slice(0, count);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {shapes.map((s, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: s.size,
            height: s.size,
            left: s.x,
            top: s.y,
            backgroundColor: s.color,
            filter: `blur(${s.blur}px)`,
            opacity: s.opacity,
            willChange: 'transform',
          }}
          animate={{
            y: [0, -30, 0],
            x: [0, 15, 0],
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: s.duration,
            repeat: Infinity,
            repeatType: 'mirror',
            ease: 'easeInOut',
            delay: s.delay,
          }}
        />
      ))}
    </div>
  );
}
