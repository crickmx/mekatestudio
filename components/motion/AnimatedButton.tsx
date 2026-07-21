'use client';

import { motion, type Transition } from 'framer-motion';
import { defaultConfig } from '@/lib/motion/config';
import React from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  href?: string;
}

const revealTransition: Transition = { duration: 0.4, ease: 'easeOut' };
const hoverTransition: Transition = { duration: 0.2 };
const tapTransition: Transition = { duration: 0.1 };

export function AnimatedButton({ children, className, style, onClick, type = 'button', disabled, href }: Props) {
  const shared = {
    whileHover: disabled ? undefined : { scale: defaultConfig.buttonHoverScale, transition: hoverTransition },
    whileTap: disabled ? undefined : { scale: 0.97, transition: tapTransition },
    initial: { opacity: 0, y: 12 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: revealTransition,
    className,
    style,
  };

  if (href) {
    return (
      <motion.a href={href} {...shared}>
        {children}
      </motion.a>
    );
  }

  return (
    <motion.button type={type} onClick={onClick} disabled={disabled} {...shared}>
      {children}
    </motion.button>
  );
}
