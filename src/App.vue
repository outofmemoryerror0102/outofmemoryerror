<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CanvasFallbackRenderer } from './shader/fallback2d';
import { ThreeShaderRenderer } from './shader/renderer';
import type { FrameMode, QualityMode, RendererStats, ShaderRenderer } from './shader/types';
import { loadShaderMath } from './shader/wasm';
import { detectLocale, getText, localizeTierName } from './i18n';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const quality = ref<QualityMode>('auto');
const frameMode = ref<FrameMode>('screen');
const paused = ref(false);
const locale = detectLocale();
const text = getText(locale);
const statsText = ref(text.starting);
const panelOpen = ref(false);
const deviceInfo = ref<Array<{ label: string; value: string }>>([]);
let renderer: ShaderRenderer | null = null;

function formatStats(stats: RendererStats): string {
  return `${stats.renderer} · ${stats.width}×${stats.height} · ${stats.fps.toFixed(1)} FPS · ${stats.frameMs.toFixed(1)} ms · ${localizeTierName(stats.tierName, text)} · WASM ${stats.wasmLoaded ? text.wasmLoaded : 'fallback'}`;
}


function collectDeviceInfo(): Array<{ label: string; value: string }> {
  const navigatorWithMemory = navigator as Navigator & { deviceMemory?: number };
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
  let gpu = text.unknown;
  let webgl = text.noWebgl;
  if (gl) {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : text.unknown;
    const vendor = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)) : text.unknown;
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    gpu = renderer;
    webgl = `WebGL 2.0 · ${vendor} · ${text.maxTexture} ${maxTexture} · viewport ${maxViewport[0]}×${maxViewport[1]}`;
  }
  return [
    { label: 'GPU', value: gpu },
    { label: 'WebGL', value: webgl },
    { label: text.screen, value: `${window.screen.width}×${window.screen.height}` },
    { label: text.viewport, value: `${window.innerWidth}×${window.innerHeight}` },
    { label: text.pixelRatio, value: String(window.devicePixelRatio || 1) },
    { label: text.cpuThreads, value: String(navigator.hardwareConcurrency || text.unknown) },
    { label: text.estimatedRam, value: navigatorWithMemory.deviceMemory ? `${navigatorWithMemory.deviceMemory} GB` : text.unknown },
    { label: text.touch, value: `${navigator.maxTouchPoints} ${text.touchPoints}` },
    { label: text.platform, value: navigator.platform || text.unknown },
    { label: text.language, value: navigator.language || text.unknown },
  ];
}

onMounted(async () => {
  deviceInfo.value = collectDeviceInfo();
  if (!canvasRef.value) return;
  const math = await loadShaderMath();
  const onStats = (stats: RendererStats) => {
    statsText.value = formatStats(stats);
  };
  try {
    renderer = new ThreeShaderRenderer(canvasRef.value, math, onStats);
  } catch {
    renderer = new CanvasFallbackRenderer(canvasRef.value, math, onStats);
  }
  renderer.setMode(quality.value);
  renderer.setFrameMode(frameMode.value);
  renderer.start();
});

watch(quality, (mode) => {
  renderer?.setMode(mode);
});

watch(frameMode, (mode) => {
  renderer?.setFrameMode(mode);
});

watch(paused, (value) => {
  renderer?.setPaused(value);
});

onBeforeUnmount(() => {
  renderer?.stop();
});
</script>

<template>
  <main class="stage">
    <canvas ref="canvasRef" id="scene" aria-label="WebGL shader animation"></canvas>
    <a class="source-credit" href="https://commons.wikimedia.org/wiki/File:Land_ocean_ice_cloud_hires.jpg" target="_blank" rel="noopener noreferrer">Earth texture: NASA Blue Marble</a>
    <button v-if="!panelOpen" class="open-panel" type="button" @click="panelOpen = true">webgl-shader</button>
    <section v-if="panelOpen" class="panel" :aria-label="text.controls">
      <div class="panel-header">
        <div>
          <p class="eyebrow">WebGL shader</p>
          <h1>webgl-shader</h1>
        </div>
        <button class="close-button" type="button" :aria-label="text.closePanel" @click="panelOpen = false">×</button>
      </div>
      <label class="field">
        <span>{{ text.quality }}</span>
        <select v-model="quality">
          <option value="auto">{{ text.auto }}</option>
          <option value="hd">HD</option>
          <option value="fullhd">Full HD</option>
          <option value="2k">2K</option>
          <option value="4k">4K</option>
          <option value="8k">8K</option>
        </select>
      </label>
      <label class="field">
        <span>{{ text.frameQuality }}</span>
        <select v-model="frameMode">
          <option value="screen">{{ text.byScreen }}</option>
          <option value="hd">HD</option>
          <option value="fullhd">Full HD</option>
          <option value="2k">2K</option>
          <option value="4k">4K</option>
          <option value="8k">8K</option>
        </select>
      </label>
      <button type="button" @click="paused = !paused">{{ paused ? text.resume : text.pause }}</button>
      <p class="stats">{{ statsText }}</p>
      <section class="device-info" :aria-label="text.deviceInfo">
        <h2>{{ text.deviceInfo }}</h2>
        <dl>
          <div v-for="item in deviceInfo" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </section>
    </section>
  </main>
</template>
