import * as THREE from 'three';
import { initialTier, maxTierForViewport, qualityTiers, reducedMotion, tierForMode } from './quality';
import { fragmentShader, vertexShader } from './shaders';
import type { QualityMode, RendererStats, ShaderMath, ShaderRenderer } from './types';

export class ThreeShaderRenderer implements ShaderRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly math: ShaderMath;
  private readonly onStats: (stats: RendererStats) => void;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly backgroundScene: THREE.Scene;
  private readonly backgroundCamera: THREE.OrthographicCamera;
  private readonly objectScene: THREE.Scene;
  private readonly objectCamera: THREE.PerspectiveCamera;
  private readonly objectGroup: THREE.Group;
  private readonly orbitGroup: THREE.Group;
  private knotMesh: THREE.Mesh | null = null;
  private coreMesh: THREE.Mesh | null = null;
  private ringMesh: THREE.Mesh | null = null;
  private angle = 0;
  private manualX = 0;
  private manualY = 0;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private readonly backgroundGeometry: THREE.PlaneGeometry;
  private readonly backgroundMaterial: THREE.RawShaderMaterial;
  private readonly disposables: Array<THREE.BufferGeometry | THREE.Material> = [];
  private readonly maxViewport: Int32Array;
  private readonly maxTier: number;
  private mode: QualityMode = 'auto';
  private autoTier: number;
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
    const context = canvas.getContext('webgl2', {
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    }) as WebGL2RenderingContext | null;
    if (!context) throw new Error('WebGL 2.0 không khả dụng.');

    this.maxViewport = context.getParameter(context.MAX_VIEWPORT_DIMS) as Int32Array;
    const maxTexture = context.getParameter(context.MAX_TEXTURE_SIZE) as number;
    const maxLongEdge = Math.min(Math.max(this.maxViewport[0], this.maxViewport[1]), maxTexture);
    this.maxTier = maxTierForViewport(maxLongEdge);
    this.autoTier = initialTier(this.maxTier);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      context,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;

    this.backgroundScene = new THREE.Scene();
    this.backgroundCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.backgroundGeometry = new THREE.PlaneGeometry(2, 2);
    this.backgroundMaterial = new THREE.RawShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        u_time: { value: 0 },
        u_resolution: { value: new THREE.Vector2(1, 1) },
        u_octaves: { value: 6 },
        u_speed: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const backgroundMesh = new THREE.Mesh(this.backgroundGeometry, this.backgroundMaterial);
    backgroundMesh.frustumCulled = false;
    this.backgroundScene.add(backgroundMesh);

    this.objectScene = new THREE.Scene();
    this.objectCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.objectCamera.position.set(0, 0.15, 6.6);
    this.objectGroup = new THREE.Group();
    this.objectGroup.scale.setScalar(0.82);
    this.orbitGroup = new THREE.Group();
    this.objectScene.add(this.objectGroup);
    this.objectGroup.add(this.orbitGroup);
    this.addLights();
    this.addObjects();
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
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
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.backgroundGeometry.dispose();
    this.backgroundMaterial.dispose();
    for (const disposable of this.disposables) disposable.dispose();
    this.renderer.dispose();
  }

  setMode(mode: QualityMode): void {
    this.mode = mode;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  private addLights(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(3, 4, 5);
    const rimLight = new THREE.PointLight(0xa855f7, 18, 12);
    rimLight.position.set(-3, -2, 3);
    this.objectScene.add(ambient, keyLight, rimLight);
  }

  private addObjects(): void {
    const knotGeometry = new THREE.TorusKnotGeometry(0.82, 0.27, 128, 18);
    this.addVertexColors(knotGeometry);
    const knotMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.28,
      roughness: 0.22,
      emissive: 0x111827,
      emissiveIntensity: 0.35,
    });
    const knot = new THREE.Mesh(knotGeometry, knotMaterial);
    this.knotMesh = knot;
    this.objectGroup.add(knot);
    this.disposables.push(knotGeometry, knotMaterial);

    const coreGeometry = new THREE.IcosahedronGeometry(0.52, 2);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    this.coreMesh = core;
    this.objectGroup.add(core);
    this.disposables.push(coreGeometry, coreMaterial);

    const ringGeometry = new THREE.TorusGeometry(1.55, 0.025, 10, 128);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    this.ringMesh = ring;
    ring.rotation.x = Math.PI * 0.42;
    this.objectGroup.add(ring);
    this.disposables.push(ringGeometry, ringMaterial);

    const orbGeometry = new THREE.SphereGeometry(0.09, 16, 12);
    this.disposables.push(orbGeometry);
    for (let index = 0; index < 10; index++) {
      const color = new THREE.Color().setHSL(index / 10, 0.92, 0.62);
      const orbMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.15,
        roughness: 0.2,
        emissive: color,
        emissiveIntensity: 0.55,
      });
      this.disposables.push(orbMaterial);
      const orb = new THREE.Mesh(orbGeometry, orbMaterial);
      const angle = (index / 10) * Math.PI * 2;
      orb.position.set(Math.cos(angle) * 1.85, Math.sin(angle) * 0.55, Math.sin(angle) * 0.45);
      this.orbitGroup.add(orb);
    }

    const tetraGeometry = new THREE.TetrahedronGeometry(0.16);
    this.disposables.push(tetraGeometry);
    for (let index = 0; index < 6; index++) {
      const color = new THREE.Color().setHSL((index / 6 + 0.08) % 1, 0.95, 0.6);
      const tetraMaterial = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.2,
        roughness: 0.28,
        emissive: color,
        emissiveIntensity: 0.35,
      });
      this.disposables.push(tetraMaterial);
      const tetra = new THREE.Mesh(tetraGeometry, tetraMaterial);
      const angle = (index / 6) * Math.PI * 2;
      tetra.position.set(Math.cos(angle) * 1.35, Math.sin(angle) * 1.05, Math.cos(angle) * 0.35);
      tetra.rotation.set(angle, angle * 0.7, angle * 0.3);
      this.orbitGroup.add(tetra);
    }
  }


  private addVertexColors(geometry: THREE.BufferGeometry): void {
    const position = geometry.getAttribute('position');
    const colors = new Float32Array(position.count * 3);
    const color = new THREE.Color();
    for (let index = 0; index < position.count; index++) {
      const x = position.getX(index);
      const y = position.getY(index);
      const z = position.getZ(index);
      const hue = (Math.atan2(y, x) / (Math.PI * 2) + 0.5 + z * 0.08 + 1) % 1;
      color.setHSL(hue, 0.92, 0.58);
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.dragging = true;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.manualY += dx * 0.012;
    this.manualX = Math.min(1.2, Math.max(-1.2, this.manualX + dy * 0.012));
  };

  private onPointerUp = (event: PointerEvent): void => {
    this.dragging = false;
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
  };

  private currentTier(): number {
    return tierForMode(this.mode, this.autoTier, this.maxTier);
  }

  private resize(): void {
    const tier = qualityTiers[this.currentTier()];
    const rect = this.canvas.getBoundingClientRect();
    const aspect = Math.max(rect.width, 1) / Math.max(rect.height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, tier.dprCap);
    const cssLongEdge = Math.max(rect.width, rect.height) * dpr;
    const longEdge = Math.min(tier.longEdge, Math.max(640, cssLongEdge));
    let width = aspect >= 1 ? longEdge : Math.round(longEdge * aspect);
    let height = aspect >= 1 ? Math.round(longEdge / aspect) : longEdge;
    width = Math.min(Math.round(width), this.maxViewport[0]);
    height = Math.min(Math.round(height), this.maxViewport[1]);
    this.renderer.setSize(width, height, false);
    this.backgroundMaterial.uniforms.u_resolution.value.set(width, height);
    this.objectCamera.aspect = width / Math.max(height, 1);
    this.objectCamera.updateProjectionMatrix();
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
      const average = this.frameTimeTotal / this.frameCount;
      this.autoTier = this.math.chooseTier(average, this.autoTier, this.maxTier);
      this.frameCount = 0;
      this.frameTimeTotal = 0;
    }

    this.resize();
    const tier = qualityTiers[this.currentTier()];
    const seconds = now / 1000;
    const speed = reducedMotion() ? 0.25 : 1;
    this.backgroundMaterial.uniforms.u_time.value = seconds;
    this.backgroundMaterial.uniforms.u_octaves.value = tier.octaves;
    this.backgroundMaterial.uniforms.u_speed.value = speed;

    this.angle += (Math.min(delta, 50) / 1000) * speed;
    this.objectGroup.rotation.x = this.angle * 0.55 + this.manualX;
    this.objectGroup.rotation.y = this.angle * 0.85 + this.manualY;
    this.objectGroup.position.y = Math.sin(seconds * 0.9 * speed) * 0.08;
    if (this.knotMesh) this.knotMesh.rotation.z = this.angle * 0.35;
    if (this.coreMesh) {
      this.coreMesh.rotation.x = -this.angle * 0.9;
      this.coreMesh.rotation.y = this.angle * 1.15;
    }
    if (this.ringMesh) this.ringMesh.rotation.z = this.angle * 0.5;
    this.orbitGroup.rotation.y = this.angle * 0.9;
    this.orbitGroup.rotation.z = this.angle * 0.3;

    this.renderer.clear();
    this.renderer.render(this.backgroundScene, this.backgroundCamera);
    this.renderer.clearDepth();
    this.renderer.render(this.objectScene, this.objectCamera);

    if (now - this.lastStatsAt > 300) {
      this.lastStatsAt = now;
      this.onStats({
        renderer: 'Three.js WebGL 2.0',
        width: this.canvas.width,
        height: this.canvas.height,
        fps: delta > 0 ? 1000 / delta : 0,
        frameMs: delta,
        tierName: tier.name,
        wasmLoaded: this.math.loaded,
      });
    }
  };
}
