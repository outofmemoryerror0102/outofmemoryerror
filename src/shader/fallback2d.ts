import { initialTier, qualityTiers, reducedMotion, tierForMode } from './quality';
import type { FrameMode, QualityMode, RendererStats, ShaderMath, ShaderRenderer } from './types';

interface Particle {
  x: number;
  y: number;
  radius: number;
  speed: number;
  phase: number;
}

export class CanvasFallbackRenderer implements ShaderRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly math: ShaderMath;
  private readonly onStats: (stats: RendererStats) => void;
  private readonly particles: Particle[];
  private mode: QualityMode = 'auto';
  private autoTier = initialTier(1);
  private paused = false;
  private running = false;
  private frameId = 0;
  private lastFrame = 0;
  private frameCount = 0;
  private frameTimeTotal = 0;
  private lastStatsAt = 0;

  constructor(canvas: HTMLCanvasElement, math: ShaderMath, onStats: (stats: RendererStats) => void) {
    this.canvas = canvas;
    this.math = math;
    this.onStats = onStats;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D không khả dụng.');
    this.context = context;
    this.particles = Array.from({ length: 140 }, (_, index) => {
      const seed = math.hashSeed(0x51ab, index);
      return {
        x: seed % 100,
        y: (seed >> 7) % 100,
        radius: 1 + (seed % 3),
        speed: 0.008 + (seed % 10) / 900,
        phase: index * 0.37,
      };
    });
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = 0;
    this.frameId = requestAnimationFrame(this.draw);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  setFrameMode(_mode: FrameMode): void {}

  setMode(mode: QualityMode): void {
    this.mode = mode;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  private currentTier(): number {
    return tierForMode(this.mode, this.autoTier, 1);
  }

  private resize(): void {
    const tier = qualityTiers[this.currentTier()];
    const rect = this.canvas.getBoundingClientRect();
    const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
    const longEdge = Math.min(1600, tier.longEdge);
    this.canvas.width = aspect >= 1 ? longEdge : Math.round(longEdge * aspect);
    this.canvas.height = aspect >= 1 ? Math.round(longEdge / aspect) : longEdge;
  }

  private draw = (now: number): void => {
    if (!this.running) return;
    this.frameId = requestAnimationFrame(this.draw);
    if (this.paused || document.hidden) return;

    const delta = this.lastFrame > 0 ? now - this.lastFrame : 16.7;
    this.lastFrame = now;
    if (delta > 0 && delta < 1000) {
      this.frameTimeTotal += delta;
      this.frameCount += 1;
    }
    if (this.mode === 'auto' && this.frameCount >= 60) {
      this.autoTier = this.math.chooseTier(this.frameTimeTotal / this.frameCount, this.autoTier, 1);
      this.frameCount = 0;
      this.frameTimeTotal = 0;
    }

    this.resize();
    const { width, height } = this.canvas;
    const time = now / 1000 * (reducedMotion() ? 0.25 : 1);
    const gradient = this.context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#05070d');
    gradient.addColorStop(0.55, '#071426');
    gradient.addColorStop(1, '#12071f');
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, width, height);

    for (let wave = 0; wave < 3; wave++) {
      this.context.beginPath();
      for (let x = 0; x <= width; x += 18) {
        const y = height * (0.42 + wave * 0.12) + Math.sin(x * 0.012 + time * (0.7 + wave * 0.18)) * (18 + wave * 8);
        if (x === 0) this.context.moveTo(x, y);
        else this.context.lineTo(x, y);
      }
      this.context.strokeStyle = wave === 1 ? 'rgba(56,189,248,0.35)' : 'rgba(168,85,247,0.22)';
      this.context.lineWidth = 2;
      this.context.stroke();
    }

    for (const particle of this.particles) {
      const x = ((particle.x + time * particle.speed * 100) % 100) / 100 * width;
      const y = (particle.y / 100) * height + Math.sin(time + particle.phase) * 10;
      this.context.beginPath();
      this.context.arc(x, y, particle.radius, 0, Math.PI * 2);
      this.context.fillStyle = `hsla(${(particle.phase * 90 + time * 24) % 360}, 95%, 72%, 0.8)`;
      this.context.fill();
    }

    if (now - this.lastStatsAt > 300) {
      this.lastStatsAt = now;
      this.onStats({
        renderer: 'Canvas 2D',
        width,
        height,
        fps: delta > 0 ? 1000 / delta : 0,
        frameMs: delta,
        tierName: qualityTiers[this.currentTier()].name,
        wasmLoaded: this.math.loaded,
      });
    }
  };
}
