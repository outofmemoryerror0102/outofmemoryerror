import type { ShaderMath } from './types';

type ShaderMathExports = {
  choose_tier: (avgFrameMs: number, currentTier: number, maxTier: number) => number;
  hash_seed: (seed: number, index: number) => number;
};

const fallbackMath: ShaderMath = {
  loaded: false,
  chooseTier: (avgFrameMs, currentTier, maxTier) => {
    const next = avgFrameMs > 42 ? currentTier - 1 : avgFrameMs < 17 ? currentTier + 1 : currentTier;
    return Math.min(maxTier, Math.max(0, next));
  },
  hashSeed: (seed, index) => {
    let x = (seed ^ Math.imul(index, -1640531527)) >>> 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x & 0x7fffffff) >>> 0;
  },
};

export async function loadShaderMath(): Promise<ShaderMath> {
  try {
    const wasmModule = await import('../wasm/shader_math.wasm?init');
    const init = wasmModule.default as (
      imports?: WebAssembly.Imports,
    ) => Promise<WebAssembly.Instance>;
    const instance = await init({});
    const exports = instance.exports as unknown as ShaderMathExports;
    return {
      loaded: true,
      chooseTier: exports.choose_tier,
      hashSeed: exports.hash_seed,
    };
  } catch {
    return fallbackMath;
  }
}
