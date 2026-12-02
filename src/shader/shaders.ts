export const vertexShader = `#version 300 es
in vec3 position;
in vec2 uv;
out vec2 v_uv;

void main() {
  v_uv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const fragmentShader = `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_octaves;
uniform float u_speed;
in vec2 v_uv;
out vec4 out_color;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.52;
  mat2 rotation = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 8; i++) {
    if (float(i) >= u_octaves) break;
    value += amplitude * noise(p);
    p = rotation * p;
    amplitude *= 0.58;
  }
  return value;
}

vec3 palette(float t) {
  return 0.5 + 0.5 * cos(6.2831853 * (t * vec3(1.0, 1.0, 1.0) + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec2 uv = v_uv * 2.0 - 1.0;
  uv.x *= u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = uv * 2.3;
  float time = u_time * 0.16 * u_speed;

  vec2 q = vec2(
    fbm(p + vec2(time, -time * 0.7)),
    fbm(p + vec2(5.2, 1.3) - vec2(time * 0.6, time))
  );
  vec2 r = vec2(
    fbm(p + 3.8 * q + vec2(1.7, 9.2) + time * 0.35),
    fbm(p + 3.8 * q + vec2(8.3, 2.8) - time * 0.28)
  );
  float f = fbm(p + 4.2 * r);
  float bands = sin((f + length(q) * 0.45 + time * 0.22) * 18.0) * 0.5 + 0.5;
  vec3 color = palette(f * 0.85 + length(r) * 0.28 + time * 0.08);
  color = mix(color, palette(bands + 0.25), 0.38);
  color += vec3(0.9, 0.35, 1.0) * pow(bands, 5.0) * 0.32;
  color += vec3(0.1, 0.8, 1.0) * pow(f, 4.0) * 0.42;

  vec2 starGrid = floor(v_uv * u_resolution / 7.0);
  float star = step(0.997, hash(starGrid)) * (0.55 + 0.45 * sin(u_time * 3.0 + hash(starGrid + 4.0) * 20.0));
  color += vec3(star);

  float vignette = smoothstep(1.45, 0.25, length(uv));
  out_color = vec4(color * (0.72 + vignette * 0.45), 1.0);
}
`;
