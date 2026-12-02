<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { CanvasFallbackRenderer } from './shader/fallback2d';
import { ThreeShaderRenderer } from './shader/renderer';
import type { QualityMode, RendererStats, ShaderRenderer } from './shader/types';
import { loadShaderMath } from './shader/wasm';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const quality = ref<QualityMode>('auto');
const paused = ref(false);
const statsText = ref('Đang khởi động…');
const panelOpen = ref(true);
const deviceInfo = ref<Array<{ label: string; value: string }>>([]);
let renderer: ShaderRenderer | null = null;

function formatStats(stats: RendererStats): string {
  return `${stats.renderer} · ${stats.width}×${stats.height} · ${stats.fps.toFixed(1)} FPS · ${stats.frameMs.toFixed(1)} ms · ${stats.tierName} · WASM ${stats.wasmLoaded ? 'đã nạp' : 'fallback'}`;
}


function collectDeviceInfo(): Array<{ label: string; value: string }> {
  const navigatorWithMemory = navigator as Navigator & { deviceMemory?: number };
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') as WebGL2RenderingContext | null;
  let gpu = 'Không đọc được';
  let webgl = 'Không hỗ trợ WebGL 2.0';
  if (gl) {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : 'Không đọc được';
    const vendor = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)) : 'Không đọc được';
    const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    gpu = renderer;
    webgl = `WebGL 2.0 · ${vendor} · texture tối đa ${maxTexture} · viewport ${maxViewport[0]}×${maxViewport[1]}`;
  }
  return [
    { label: 'GPU', value: gpu },
    { label: 'WebGL', value: webgl },
    { label: 'Màn hình', value: `${window.screen.width}×${window.screen.height}` },
    { label: 'Vùng xem', value: `${window.innerWidth}×${window.innerHeight}` },
    { label: 'Tỉ lệ điểm ảnh', value: String(window.devicePixelRatio || 1) },
    { label: 'Luồng CPU', value: String(navigator.hardwareConcurrency || 'Không đọc được') },
    { label: 'RAM ước lượng', value: navigatorWithMemory.deviceMemory ? `${navigatorWithMemory.deviceMemory} GB` : 'Không đọc được' },
    { label: 'Cảm ứng', value: `${navigator.maxTouchPoints} điểm` },
    { label: 'Nền tảng', value: navigator.platform || 'Không đọc được' },
    { label: 'Ngôn ngữ', value: navigator.language || 'Không đọc được' },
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
  renderer.start();
});

watch(quality, (mode) => {
  renderer?.setMode(mode);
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
    <button v-if="!panelOpen" class="open-panel" type="button" @click="panelOpen = true">webgl-shader</button>
    <section v-if="panelOpen" class="panel" aria-label="Điều khiển shader">
      <div class="panel-header">
        <div>
          <p class="eyebrow">WebGL shader</p>
          <h1>webgl-shader</h1>
        </div>
        <button class="close-button" type="button" aria-label="Đóng bảng" @click="panelOpen = false">×</button>
      </div>
      <label class="field">
        <span>Chất lượng</span>
        <select v-model="quality">
          <option value="auto">Tự động theo máy</option>
          <option value="low">Nhẹ</option>
          <option value="medium">Chuẩn</option>
          <option value="high">Cao</option>
        </select>
      </label>
      <button type="button" @click="paused = !paused">{{ paused ? 'Tiếp tục' : 'Tạm dừng' }}</button>
      <p class="stats">{{ statsText }}</p>
      <section class="device-info" aria-label="Thông tin thiết bị">
        <h2>Thông tin thiết bị</h2>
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
