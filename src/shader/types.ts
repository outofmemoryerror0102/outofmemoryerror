export type QualityMode = 'auto' | 'low' | 'medium' | 'high';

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
  setPaused: (paused: boolean) => void;
}
