import * as THREE from 'three';
import { initialTier, maxTierForViewport, qualityTiers, reducedMotion, tierForMode } from './quality';
import { fragmentShader, vertexShader } from './shaders';
import type { FrameMode, QualityMode, RendererStats, ShaderMath, ShaderRenderer } from './types';

export class ThreeShaderRenderer implements ShaderRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly math: ShaderMath;
  private readonly onStats: (stats: RendererStats) => void;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly context: WebGL2RenderingContext;
  private readonly backgroundScene: THREE.Scene;
  private readonly backgroundCamera: THREE.OrthographicCamera;
  private readonly objectScene: THREE.Scene;
  private readonly objectCamera: THREE.PerspectiveCamera;
  private readonly objectGroup: THREE.Group;
  private readonly orbitGroup: THREE.Group;
  private earthMesh: THREE.Mesh | null = null;
  private atmosphereMesh: THREE.Mesh | null = null;
  private earthMaterial: THREE.MeshStandardMaterial | null = null;
  private earthTexture: THREE.Texture | null = null;
  private objectQuality: Exclude<QualityMode, 'auto'> = 'fullhd';
  private cameraDistance = 4.6;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;
  private angle = 0;
  private manualX = 0;
  private manualY = 0;
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private readonly backgroundGeometry: THREE.PlaneGeometry;
  private readonly backgroundMaterial: THREE.RawShaderMaterial;
  private readonly disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
  private readonly maxViewport: Int32Array;
  private readonly maxTier: number;
  private mode: QualityMode = 'auto';
  private frameMode: FrameMode = 'screen';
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
    this.context = context;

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
    this.objectCamera.position.set(0, 0.15, this.cameraDistance);
    this.objectGroup = new THREE.Group();
    this.objectGroup.scale.setScalar(1);
    this.orbitGroup = new THREE.Group();
    this.objectScene.add(this.objectGroup);
    this.objectGroup.add(this.orbitGroup);
    this.addLights();
    this.addObjects();
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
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
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.backgroundGeometry.dispose();
    this.backgroundMaterial.dispose();
    for (const disposable of this.disposables) disposable.dispose();
    this.renderer.dispose();
  }

  setMode(mode: QualityMode): void {
    this.mode = mode;
    this.applyObjectQuality();
  }

  setFrameMode(mode: FrameMode): void {
    this.frameMode = mode;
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
    this.earthMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.82,
    });
    this.disposables.push(this.earthMaterial);
    this.earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1.18, 96, 64), this.earthMaterial);
    this.objectGroup.add(this.earthMesh);

    const atmosphereGeometry = new THREE.SphereGeometry(1.24, 64, 48);
    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    this.objectGroup.add(this.atmosphereMesh);
    this.disposables.push(atmosphereGeometry, atmosphereMaterial);

    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index++) {
      const radius = 7 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[index * 3 + 1] = radius * Math.cos(phi);
      starPositions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 64;
    starCanvas.height = 64;
    const starContext = starCanvas.getContext('2d');
    if (starContext) {
      const gradient = starContext.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.35, 'rgba(224,242,254,0.9)');
      gradient.addColorStop(1, 'rgba(224,242,254,0)');
      starContext.fillStyle = gradient;
      starContext.fillRect(0, 0, 64, 64);
    }
    const starTexture = new THREE.CanvasTexture(starCanvas);
    const starMaterial = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.055, map: starTexture, transparent: true, opacity: 0.85, depthWrite: false });
    const stars = new THREE.Points(starGeometry, starMaterial);
    this.objectScene.add(stars);
    this.disposables.push(starGeometry, starMaterial, starTexture);
    this.applyObjectQuality();
  }

  private objectQualityForMode(): Exclude<QualityMode, 'auto'> {
    if (this.mode !== 'auto') return this.mode;
    const autoQualities: Array<Exclude<QualityMode, 'auto'>> = ['hd', 'fullhd', '2k', '4k'];
    return autoQualities[Math.min(this.autoTier, autoQualities.length - 1)];
  }

  private applyObjectQuality(): void {
    const quality = this.objectQualityForMode();
    if (!this.earthMesh || !this.earthMaterial || quality === this.objectQuality && this.earthTexture) return;
    this.objectQuality = quality;
    const segments: Record<Exclude<QualityMode, 'auto'>, [number, number]> = {
      hd: [64, 48],
      fullhd: [96, 64],
      '2k': [128, 96],
      '4k': [192, 128],
      '8k': [256, 192],
    };
    const [widthSegments, heightSegments] = segments[quality];
    this.earthMesh.geometry.dispose();
    this.earthMesh.geometry = new THREE.SphereGeometry(1.18, widthSegments, heightSegments);
    const loader = new THREE.TextureLoader();
    const textureWidths: Record<Exclude<QualityMode, 'auto'>, number> = { hd: 1280, fullhd: 1920, '2k': 2560, '4k': 3840, '8k': 8192 };
    const textureUrl = quality === '8k'
      ? 'https://upload.wikimedia.org/wikipedia/commons/6/6b/Land_ocean_ice_cloud_hires.jpg'
      : `https://upload.wikimedia.org/wikipedia/commons/thumb/6/6b/Land_ocean_ice_cloud_hires.jpg/${textureWidths[quality]}px-Land_ocean_ice_cloud_hires.jpg`;
    loader.setCrossOrigin('anonymous');
    loader.load(textureUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      this.earthTexture?.dispose();
      this.earthTexture = texture;
      if (this.earthMaterial) {
        this.earthMaterial.map = texture;
        this.earthMaterial.needsUpdate = true;
      }
    });
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.dragging = this.pointers.size === 1;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    if (this.pointers.size === 2) {
      const [first, second] = [...this.pointers.values()];
      this.pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
    }
    this.canvas.setPointerCapture(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 2) {
      const [first, second] = [...this.pointers.values()];
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      if (this.pinchDistance > 0) this.cameraDistance = Math.min(9, Math.max(2.1, this.cameraDistance * (this.pinchDistance / distance)));
      this.pinchDistance = distance;
      return;
    }
    if (!this.dragging) return;
    const dx = event.clientX - this.lastPointerX;
    const dy = event.clientY - this.lastPointerY;
    this.lastPointerX = event.clientX;
    this.lastPointerY = event.clientY;
    this.manualY += dx * 0.012;
    this.manualX = Math.min(1.2, Math.max(-1.2, this.manualX + dy * 0.012));
  };

  private onPointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    this.dragging = this.pointers.size === 1;
    this.pinchDistance = 0;
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
  };

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.cameraDistance = Math.min(9, Math.max(2.1, this.cameraDistance + event.deltaY * 0.004));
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
    const frameLongEdges: Record<Exclude<FrameMode, 'screen'>, number> = { hd: 1280, fullhd: 1920, '2k': 2560, '4k': 3840, '8k': 7680 };
    const longEdge = this.frameMode === 'screen' ? Math.min(tier.longEdge, Math.max(640, cssLongEdge)) : frameLongEdges[this.frameMode];
    let width = aspect >= 1 ? longEdge : Math.round(longEdge * aspect);
    let height = aspect >= 1 ? Math.round(longEdge / aspect) : longEdge;
    const viewportScale = Math.min(1, this.maxViewport[0] / Math.max(width, 1), this.maxViewport[1] / Math.max(height, 1));
    width = Math.max(1, Math.floor(width * viewportScale));
    height = Math.max(1, Math.floor(height * viewportScale));
    this.renderer.setSize(width, height, false);

    // Some Android browsers keep canvas.width at the requested value while the
    // WebGL drawing buffer is clamped. Read drawingBufferWidth/Height directly
    // and rescale proportionally so the rendered buffer keeps the CSS aspect.
    for (let attempt = 0; attempt < 3; attempt++) {
      const actualWidth = this.context.drawingBufferWidth;
      const actualHeight = this.context.drawingBufferHeight;
      if (actualWidth <= 0 || actualHeight <= 0 || actualWidth === width && actualHeight === height) break;
      const clampScale = Math.min(actualWidth / width, actualHeight / height);
      if (clampScale >= 1) break;
      width = Math.max(1, Math.floor(width * clampScale));
      height = Math.max(1, Math.floor(height * clampScale));
      this.renderer.setSize(width, height, false);
    }

    width = this.context.drawingBufferWidth || this.canvas.width || width;
    height = this.context.drawingBufferHeight || this.canvas.height || height;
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
    this.objectGroup.rotation.x = this.manualX;
    this.objectGroup.rotation.y = 0;
    this.objectGroup.position.y = Math.sin(seconds * 0.6 * speed) * 0.04;
    if (this.earthMesh) this.earthMesh.rotation.y = this.angle * 0.28 + this.manualY;
    if (this.atmosphereMesh) this.atmosphereMesh.rotation.y = this.angle * 0.28 + this.manualY;
    this.objectCamera.position.z = this.cameraDistance;

    this.renderer.clear();
    this.renderer.render(this.backgroundScene, this.backgroundCamera);
    this.renderer.clearDepth();
    this.renderer.render(this.objectScene, this.objectCamera);

    if (now - this.lastStatsAt > 300) {
      this.lastStatsAt = now;
      this.onStats({
        renderer: 'Three.js WebGL 2.0',
        width: this.context.drawingBufferWidth || this.canvas.width,
        height: this.context.drawingBufferHeight || this.canvas.height,
        fps: delta > 0 ? 1000 / delta : 0,
        frameMs: delta,
        tierName: tier.name,
        wasmLoaded: this.math.loaded,
      });
    }
  };
}
