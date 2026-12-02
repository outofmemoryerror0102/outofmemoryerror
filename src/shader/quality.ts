import type { QualityMode, QualityTier } from './types';

export const qualityTiers: QualityTier[] = [
  { name: 'Nhẹ', longEdge: 1280, octaves: 4, dprCap: 1 },
  { name: 'Chuẩn', longEdge: 1920, octaves: 6, dprCap: 1.5 },
  { name: 'Cao', longEdge: 2560, octaves: 7, dprCap: 2 },
  { name: 'Rất cao', longEdge: 3840, octaves: 8, dprCap: 2 },
];

export function clampTier(tier: number, maxTier: number): number {
  return Math.min(maxTier, Math.max(0, tier));
}

export function tierForMode(mode: QualityMode, autoTier: number, maxTier: number): number {
  if (mode === 'hd') return 0;
  if (mode === 'fullhd') return Math.min(1, maxTier);
  if (mode === '2k') return Math.min(2, maxTier);
  if (mode === '4k' || mode === '8k') return Math.min(3, maxTier);
  return clampTier(autoTier, maxTier);
}

export function initialTier(maxTier: number): number {
  const navigatorWithMemory = navigator as Navigator & { deviceMemory?: number };
  const memory = navigatorWithMemory.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency || 4;
  const smallScreen = window.innerWidth < 760;
  if (memory <= 2 || cores <= 2) return 0;
  if (smallScreen || memory <= 4 || cores <= 4) return Math.min(1, maxTier);
  return Math.min(2, maxTier);
}

export function maxTierForViewport(maxLongEdge: number): number {
  if (maxLongEdge < 1600) return 0;
  if (maxLongEdge < 2200) return 1;
  if (maxLongEdge < 3200) return 2;
  return 3;
}

export function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
