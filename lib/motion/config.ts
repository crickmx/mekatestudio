import type { Easing } from 'framer-motion';

export type MotionPreset = 'minimal' | 'modern' | 'premium' | 'luxury';

export interface MotionConfig {
  duration: number;
  ease: Easing | Easing[];
  stagger: number;
  distance: number;
  scale: number;
  heroDelay: number;
  cardHoverScale: number;
  cardHoverShadow: string;
  buttonHoverScale: number;
  imageScale: number;
  reducedMotion: boolean;
}

const easeOut: Easing = 'easeOut';
const easePremium: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];
const easeLuxury: [number, number, number, number] = [0.16, 1, 0.3, 1];

const presets: Record<MotionPreset, Omit<MotionConfig, 'reducedMotion'>> = {
  minimal: {
    duration: 0.35,
    ease: easeOut,
    stagger: 0.06,
    distance: 16,
    scale: 1.01,
    heroDelay: 0,
    cardHoverScale: 1.01,
    cardHoverShadow: '0 8px 24px rgba(0,0,0,0.08)',
    buttonHoverScale: 1.01,
    imageScale: 1.03,
  },
  modern: {
    duration: 0.5,
    ease: easeOut,
    stagger: 0.08,
    distance: 28,
    scale: 1.02,
    heroDelay: 0.1,
    cardHoverScale: 1.02,
    cardHoverShadow: '0 16px 40px rgba(0,0,0,0.1)',
    buttonHoverScale: 1.02,
    imageScale: 1.04,
  },
  premium: {
    duration: 0.65,
    ease: easePremium,
    stagger: 0.1,
    distance: 40,
    scale: 1.03,
    heroDelay: 0.15,
    cardHoverScale: 1.03,
    cardHoverShadow: '0 20px 60px rgba(0,0,0,0.12)',
    buttonHoverScale: 1.03,
    imageScale: 1.05,
  },
  luxury: {
    duration: 0.9,
    ease: easeLuxury,
    stagger: 0.12,
    distance: 56,
    scale: 1.04,
    heroDelay: 0.2,
    cardHoverScale: 1.04,
    cardHoverShadow: '0 32px 80px rgba(0,0,0,0.14)',
    buttonHoverScale: 1.04,
    imageScale: 1.06,
  },
};

export const DEFAULT_PRESET: MotionPreset = 'premium';

export function getMotionConfig(preset: MotionPreset = DEFAULT_PRESET, reducedMotion = false): MotionConfig {
  return { ...presets[preset], reducedMotion };
}

export const defaultConfig = getMotionConfig(DEFAULT_PRESET);

export const fadeUp = (delay = 0, config = defaultConfig) => ({
  initial: { opacity: 0, y: config.reducedMotion ? 0 : config.distance },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: {
    duration: config.duration,
    ease: config.ease,
    delay,
  },
});

export const fadeLeft = (delay = 0, config = defaultConfig) => ({
  initial: { opacity: 0, x: config.reducedMotion ? 0 : -config.distance },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: config.duration, ease: config.ease, delay },
});

export const fadeRight = (delay = 0, config = defaultConfig) => ({
  initial: { opacity: 0, x: config.reducedMotion ? 0 : config.distance },
  whileInView: { opacity: 1, x: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: config.duration, ease: config.ease, delay },
});

export const zoomIn = (delay = 0, config = defaultConfig) => ({
  initial: { opacity: 0, scale: config.reducedMotion ? 1 : 0.92 },
  whileInView: { opacity: 1, scale: 1 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: config.duration, ease: config.ease, delay },
});

export const scaleIn = (delay = 0, config = defaultConfig) => ({
  initial: { opacity: 0, scale: config.reducedMotion ? 1 : 0.85 },
  whileInView: { opacity: 1, scale: 1 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: config.duration, ease: config.ease, delay },
});

export const staggerContainer = (stagger = 0.1) => ({
  initial: {},
  whileInView: {},
  viewport: { once: true, margin: '-60px' },
  transition: { staggerChildren: stagger },
});
