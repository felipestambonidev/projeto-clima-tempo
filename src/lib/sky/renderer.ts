import type { SkyParams } from "./params";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shader";

export interface SkyRenderer {
  setParams(params: SkyParams): void;
  setScroll(viewports: number): void;
  resize(cssWidth: number, cssHeight: number, devicePixelRatio: number): void;
  render(seconds: number): void;
  dispose(): void;
}

// o céu é suave, então dá para desenhar em resolução menor que a da tela
const PIXEL_BUDGET = 400_000;

const UNIFORMS = [
  "uRes",
  "uTime",
  "uScroll",
  "uTop",
  "uBottom",
  "uLit",
  "uShade",
  "uCover",
  "uSoft",
  "uSun",
  "uMoon",
  "uStars",
  "uRain",
  "uSnow",
  "uFog",
  "uSpeed",
  "uFlash",
  "uSunPos",
  "uFlashPos",
] as const;

type UniformName = (typeof UNIFORMS)[number];

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Não foi possível criar o shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Falha ao compilar o shader: ${log}`);
  }
  return shader;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);

export function createSkyRenderer(canvas: HTMLCanvasElement): SkyRenderer {
  const context = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!context) throw new Error("WebGL indisponível");
  const gl: WebGLRenderingContext = context;

  let program: WebGLProgram;
  let buffer: WebGLBuffer | null = null;
  let locations = {} as Record<UniformName, WebGLUniformLocation | null>;
  let params: SkyParams | null = null;
  let scroll = 0;
  let contextLost = false;

  const flash = { next: random(1.5, 3), start: -10, x: 0.5, y: 0.8 };

  function setup() {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Falha ao ligar o programa: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);

    // um único triângulo cobre a tela inteira
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    locations = Object.fromEntries(
      UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
    ) as typeof locations;
  }

  function flashLevel(seconds: number, storm: number): number {
    if (storm <= 0) return 0;
    if (seconds >= flash.next) {
      flash.start = seconds;
      flash.next = seconds + random(3, 6.5);
      flash.x = random(0.1, 0.9);
      flash.y = random(0.55, 0.95);
    }
    const age = seconds - flash.start;
    if (age < 0.07) return 1;
    if (age < 0.13) return 0.2;
    if (age < 0.22) return 0.9;
    return Math.max(0, 0.45 - (age - 0.22) * 1.8);
  }

  function onLost(event: Event) {
    event.preventDefault();
    contextLost = true;
  }

  function onRestored() {
    contextLost = false;
    setup();
  }

  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  setup();

  return {
    setParams(next) {
      params = next;
    },

    setScroll(viewports) {
      scroll = viewports;
    },

    resize(cssWidth, cssHeight, devicePixelRatio) {
      const wanted = Math.min(devicePixelRatio, 2) * 0.5;
      const budget = Math.sqrt(PIXEL_BUDGET / (cssWidth * cssHeight));
      const scale = Math.min(Math.max(wanted, 0.35), Math.max(budget, 0.35), 1);
      canvas.width = Math.max(2, Math.round(cssWidth * scale));
      canvas.height = Math.max(2, Math.round(cssHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    render(seconds) {
      if (!params || contextLost) return;
      const u = locations;
      const p = params;

      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, seconds);
      gl.uniform1f(u.uScroll, scroll);
      gl.uniform3fv(u.uTop, p.top);
      gl.uniform3fv(u.uBottom, p.bottom);
      gl.uniform3fv(u.uLit, p.lit);
      gl.uniform3fv(u.uShade, p.shade);
      gl.uniform1f(u.uCover, p.cover);
      gl.uniform1f(u.uSoft, p.softness);
      gl.uniform1f(u.uSun, p.sun);
      gl.uniform1f(u.uMoon, p.moon);
      gl.uniform1f(u.uStars, p.stars);
      gl.uniform1f(u.uRain, p.rain);
      gl.uniform1f(u.uSnow, p.snow);
      gl.uniform1f(u.uFog, p.fog);
      gl.uniform1f(u.uSpeed, p.speed);
      gl.uniform1f(u.uFlash, flashLevel(seconds, p.storm));
      gl.uniform2f(u.uSunPos, p.sunX, p.sunY);
      gl.uniform2f(u.uFlashPos, flash.x, flash.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    dispose() {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (!contextLost) {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
      }
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
