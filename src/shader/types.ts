export type QualityMode = 'auto' | 'hd' | 'fullhd' | '2k' | '4k' | '8k';
export type FrameMode = 'screen' | 'hd' | 'fullhd' | '2k' | '4k' | '8k';

export interface QualityTier {
  name: string;
  longEdge: number;
  octaves: number;
  dprCap: number;
}

export interface RendererStats {
  renderer: 'Three.js WebGL 2.0' | 'Canvas 2D';
  width: number;
  height: number;
  fps: number;
  frameMs: number;
  tierName: string;
  wasmLoaded: boolean;
}

export interface ShaderMath {
  loaded: boolean;
  chooseTier: (avgFrameMs: number, currentTier: number, maxTier: number) => number;
  hashSeed: (seed: number, index: number) => number;
}

export interface ShaderRenderer {
  start: () => void;
  stop: () => void;
  setMode: (mode: QualityMode) => void;
  setFrameMode: (mode: FrameMode) => void;
  setPaused: (paused: boolean) => void;
}
