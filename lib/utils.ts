import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Returns luminance 0–1 for a hex color
function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const toLinear = (c: number) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

// Returns '#fff' or '#111' whichever has better contrast against the given bg hex
export function contrastColor(bgHex: string): '#fff' | '#111' {
  try {
    const lum = hexLuminance(bgHex);
    return lum > 0.35 ? '#111' : '#fff';
  } catch {
    return '#fff';
  }
}

// Returns true if the color is light (luminance > 0.35)
export function isLightColor(hex: string): boolean {
  try {
    return hexLuminance(hex) > 0.35;
  } catch {
    return false;
  }
}

// Darkens a hex color by mixing it with black by `amount` (0–1)
export function darkenColor(hex: string, amount = 0.3): string {
  try {
    const clean = hex.replace('#', '');
    const r = Math.round(parseInt(clean.substring(0, 2), 16) * (1 - amount));
    const g = Math.round(parseInt(clean.substring(2, 4), 16) * (1 - amount));
    const b = Math.round(parseInt(clean.substring(4, 6), 16) * (1 - amount));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  } catch {
    return hex;
  }
}
