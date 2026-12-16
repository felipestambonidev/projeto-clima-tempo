export const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uLit;
uniform vec3 uShade;
uniform float uCover;
uniform float uSoft;
uniform float uSun;
uniform float uMoon;
uniform float uStars;
uniform float uRain;
uniform float uSnow;
uniform float uFog;
uniform float uSpeed;
uniform float uFlash;
uniform vec2 uSunPos;
uniform vec2 uFlashPos;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = ROT * p;
    a *= 0.5;
  }
  return v;
}

float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = ROT * p;
    a *= 0.5;
  }
  return v;
}

float stars(vec2 p) {
  vec2 g = p * 70.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id);
  vec2 offset = (vec2(hash(id + 1.7), hash(id + 5.3)) - 0.5) * 0.5;
  float core = smoothstep(0.22, 0.0, length(f - offset));
  float twinkle = 0.55 + 0.45 * sin(uTime * 1.8 + h * 40.0);
  return step(0.97, h) * core * twinkle;
}

float rainLayer(vec2 uv, float aspect, float cols, float speed, float len) {
  float x = (uv.x + uv.y * 0.16) * aspect * cols;
  float column = floor(x);
  float r = hash(vec2(column, 7.0));
  float y = fract(uv.y * 1.6 + uTime * speed * (0.75 + r * 0.5) + r * 9.0);
  float tail = smoothstep(len, 0.0, y);
  float width = smoothstep(0.2, 0.03, abs(fract(x) - 0.5));
  return tail * tail * width * step(0.55, hash(vec2(column, 3.0)));
}

float snowLayer(vec2 uv, float aspect, float scale, float speed) {
  vec2 p = uv * vec2(aspect, 1.0) * scale;
  p.y += uTime * speed;
  p.x += sin(p.y * 0.8 + uTime * 0.5) * 0.3;
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash(id);
  vec2 offset = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6;
  return smoothstep(0.12 + 0.1 * h, 0.0, length(f - offset)) * step(0.45, h);
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 uv = vUv;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 sp = vec2(uSunPos.x * aspect, uSunPos.y + uScroll * 0.12);
  float d = distance(p, sp);

  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y));

  col += vec3(0.85, 0.9, 1.0) * stars(p) * uStars * smoothstep(0.3, 0.8, uv.y);

  vec3 warm = vec3(1.0, 0.9, 0.7);
  col += warm * uSun * (exp(-d * 5.0) * 0.85 + exp(-d * 1.5) * 0.3);
  col += vec3(1.0) * uSun * smoothstep(0.05, 0.028, d);
  float ring = smoothstep(0.025, 0.0, abs(d - 0.34));
  col += ring * uSun * 0.06 * (0.6 + 0.4 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + d * 5.0)));

  float moonDisc = smoothstep(0.062, 0.056, d);
  float craters = fbm3((p - sp) * 26.0);
  col += vec3(0.45, 0.55, 0.85) * uMoon * exp(-d * 7.0) * 0.3;
  col = mix(col, vec3(0.9, 0.93, 1.0) * (0.78 + 0.22 * craters), moonDisc * uMoon);

  float cirrus = fbm3(vec2(p.x * 0.7 + uTime * 0.006 * uSpeed, p.y * 5.5 - uScroll * 0.2));
  col = mix(col, uLit, smoothstep(0.5, 0.85, cirrus) * (1.0 - uCover * 0.8) * 0.65 * smoothstep(0.25, 0.9, uv.y));

  vec2 cp = vec2(p.x * 1.1 + uTime * 0.018 * uSpeed, p.y * 1.7 - uScroll * 0.35);
  vec2 q = vec2(
    fbm3(cp + vec2(0.0, uTime * 0.01)),
    fbm3(cp + vec2(5.2, 1.3) - uTime * 0.008)
  );
  float n = fbm(cp + 1.6 * q);
  float threshold = mix(0.78, 0.3, uCover);
  float density = smoothstep(threshold, threshold + uSoft, n);

  vec2 toSun = normalize(sp - p + 0.0001);
  float n2 = fbm3(cp + 1.6 * q + toSun * vec2(0.12, 0.07));
  float light = clamp(0.5 + (n - n2) * 4.5, 0.0, 1.0);
  float thin = 1.0 - smoothstep(threshold, threshold + uSoft * 1.6, n);

  vec3 cloud = mix(uShade, uLit, light);
  cloud = mix(cloud, uLit, thin * 0.35);
  cloud += warm * uSun * exp(-d * 3.0) * (0.35 + thin * 0.6);
  cloud = mix(cloud, vec3(0.8, 0.85, 1.0), uFlash * 0.55 * exp(-distance(p, vec2(uFlashPos.x * aspect, uFlashPos.y)) * 1.1));

  col = mix(col, cloud, density * 0.94);
  col += warm * uSun * exp(-d * 4.0) * 0.22;
  col += vec3(0.75, 0.8, 1.0) * uFlash * exp(-distance(p, vec2(uFlashPos.x * aspect, uFlashPos.y)) * 1.2) * (0.25 + density * 0.6);

  float mist = fbm3(p * 1.2 + vec2(uTime * 0.02, 0.0));
  col = mix(col, uLit, uFog * smoothstep(0.3, 0.8, mist) * 0.55);

  float rain = rainLayer(uv, aspect, 60.0, 1.6, 0.16) * 0.34
    + rainLayer(uv, aspect, 100.0, 2.1, 0.13) * 0.26
    + rainLayer(uv, aspect, 150.0, 2.8, 0.1) * 0.2;
  col += vec3(0.75, 0.85, 1.0) * rain * uRain;

  float snow = snowLayer(uv, aspect, 9.0, 0.35) * 0.55
    + snowLayer(uv, aspect, 16.0, 0.55) * 0.45
    + snowLayer(uv, aspect, 26.0, 0.8) * 0.35;
  col += vec3(1.0) * snow * uSnow;

  col *= 1.0 - 0.28 * distance(uv, vec2(0.5, 0.55));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
