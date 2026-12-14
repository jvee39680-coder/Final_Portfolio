"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
} from "react";

type ShadowPlayProps = {
  text: string;
  className?: string;
  style?: CSSProperties;
};

const VERT = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 resolution;
uniform vec2 mouse;
uniform sampler2D src;
uniform vec3 textColor;
uniform vec3 bgColor;
uniform vec3 shadowColor;
uniform float lightSize;
uniform float lightFalloff;
uniform float shadowStrength;
uniform float rainbow;
uniform float dither;
uniform float lightActive;

#define PI 3.141593
#define SAMPLES 64.0

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(489.0, 589.0))) * 492.0) * 2.0 - 1.0;
}

float hash3(vec3 p) {
  return fract(sin(dot(p, vec3(489.0, 589.0, 58.0))) * 492.0) * 2.0 - 1.0;
}

vec2 hash2(vec3 p) {
  return vec2(hash3(p), hash3(p + 1.0));
}

vec4 readTex(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture2D(src, uv);
}

vec3 spectrum(float x) {
  return cos((x - vec3(0.0, 0.5, 1.0)) * vec3(0.6, 1.0, 0.5) * PI);
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float mask = readTex(uv).r;

  if (mask > 0.995) {
    gl_FragColor = vec4(textColor, 1.0);
    return;
  }

  vec2 p = uv * 2.0 - 1.0;
  p.x *= resolution.x / resolution.y;

  vec2 mp = mouse / resolution;
  mp = mp * 2.0 - 1.0;
  mp.x *= resolution.x / resolution.y;

  vec2 rp = p;
  vec2 direction = (mp - p) / SAMPLES;
  float occlusion = 0.0;

  for (float i = 0.0; i < SAMPLES; i++) {
    rp += direction;
    rp += hash2(vec3(rp, i)) * 0.5 / SAMPLES;

    vec2 rayUv = rp;
    rayUv.x /= resolution.x / resolution.y;
    rayUv = rayUv * 0.5 + 0.5;
    occlusion += readTex(rayUv).r / SAMPLES;
  }

  float distanceToLight = length(p - mp);
  float falloff = smoothstep(0.0, 1.0, pow(lightSize / distanceToLight, lightFalloff));
  float shade = occlusion * shadowStrength * falloff * lightActive;
  vec3 rainbowColor =
    spectrum(cos(occlusion * 3.5)) * occlusion * rainbow * falloff * lightActive;

  vec3 color = shadowColor * shade + rainbowColor;
  color -= hash(gl_FragCoord.xy) * dither;

  float alpha = clamp(
    shade + occlusion * rainbow * falloff * lightActive,
    0.0,
    1.0
  );
  vec3 composited = mix(bgColor, clamp(color, 0.0, 1.0), alpha);
  gl_FragColor = vec4(mix(composited, textColor, mask), 1.0);
}
`;

let colorProbe: CanvasRenderingContext2D | null = null;

function parseColor(css: string, fallback: [number, number, number]) {
  if (typeof document === "undefined") return fallback;
  if (!colorProbe) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    colorProbe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!colorProbe) return fallback;

  try {
    colorProbe.clearRect(0, 0, 1, 1);
    colorProbe.fillStyle = "#000";
    colorProbe.fillStyle = css;
    colorProbe.fillRect(0, 0, 1, 1);
    const data = colorProbe.getImageData(0, 0, 1, 1).data;
    return [data[0] / 255, data[1] / 255, data[2] / 255] as [
      number,
      number,
      number,
    ];
  } catch {
    return fallback;
  }
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function ShadowPlay({
  text,
  className,
  style,
}: ShadowPlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<WebGLRenderingContext | null>(null);
  const programRef = useRef<WebGLProgram | null>(null);
  const textureRef = useRef<WebGLTexture | null>(null);
  const bufferRef = useRef<WebGLBuffer | null>(null);
  const rafRef = useRef<number | null>(null);
  const pointerSeenRef = useRef(false);
  const visibleRef = useRef(true);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const lightRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });

  const drawMask = useCallback(() => {
    const { width, height, dpr } = sizeRef.current;
    if (width <= 0 || height <= 0) return;

    let mask = maskRef.current;
    if (!mask) {
      mask = document.createElement("canvas");
      maskRef.current = mask;
    }

    mask.width = Math.max(1, Math.round(width * dpr));
    mask.height = Math.max(1, Math.round(height * dpr));
    const context = mask.getContext("2d");
    if (!context) return;

    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.fillStyle = "#000";
    context.fillRect(0, 0, width, height);

    const fontSize = Math.max(14, Math.min(height * 0.64, width * 0.115));
    context.font = `900 ${fontSize}px Arial, sans-serif`;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillStyle = "#fff";
    context.fillText(text, 0, height / 2 + fontSize * 0.02);

    const gl = glRef.current;
    const texture = textureRef.current;
    if (gl && texture) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        mask,
      );
    }
  }, [text]);

  const resize = useCallback(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const gl = glRef.current;
    if (!root || !canvas || !gl) return;

    const rect = root.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr =
      Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2) *
      0.9;

    sizeRef.current = { width, height, dpr };
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    drawMask();
  }, [drawMask]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      (canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
      }) as WebGLRenderingContext | null) ??
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!gl) return;

    glRef.current = gl;
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERT);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    programRef.current = program;

    const buffer = gl.createBuffer();
    bufferRef.current = buffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );

    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    textureRef.current = texture;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    return () => {
      gl.deleteProgram(programRef.current);
      gl.deleteBuffer(bufferRef.current);
      gl.deleteTexture(textureRef.current);
      programRef.current = null;
      bufferRef.current = null;
      textureRef.current = null;
      glRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    resize();
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    return () => observer.disconnect();
  }, [resize]);

  useEffect(() => {
    drawMask();
  }, [drawMask]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      pointerSeenRef.current = true;
      targetRef.current = {
        x: event.clientX - rect.left,
        y: rect.height - (event.clientY - rect.top),
      };
    };
    const onLeave = () => {
      pointerSeenRef.current = false;
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const { width, height } = sizeRef.current;
    lightRef.current = { x: width * 0.5, y: height * 0.7 };
    targetRef.current = { ...lightRef.current };

    let active = true;
    const tick = (now: number) => {
      if (!active) return;
      const gl = glRef.current;
      const program = programRef.current;
      const canvas = canvasRef.current;
      if (gl && program && canvas) {
        if (!pointerSeenRef.current) {
          const { width, height } = sizeRef.current;
          targetRef.current = {
            x: width * (0.5 + Math.sin(now * 0.0012) * 0.32),
            y: height * (0.68 + Math.sin(now * 0.0018 + 1.2) * 0.18),
          };
        }

        const light = lightRef.current;
        const target = targetRef.current;
        light.x += (target.x - light.x) * 0.12;
        light.y += (target.y - light.y) * 0.12;

        gl.useProgram(program);
        const uniform = (name: string) => gl.getUniformLocation(program, name);
        const textColor = parseColor("#171717", [23 / 255, 23 / 255, 23 / 255]);
        const backgroundColor = parseColor("#ffffff", [1, 1, 1]);
        const shadowColor = parseColor("#171717", [23 / 255, 23 / 255, 23 / 255]);

        gl.uniform2f(uniform("resolution"), canvas.width, canvas.height);
        gl.uniform2f(
          uniform("mouse"),
          light.x * (canvas.width / Math.max(1, sizeRef.current.width)),
          light.y * (canvas.height / Math.max(1, sizeRef.current.height)),
        );
        gl.uniform3f(uniform("textColor"), textColor[0], textColor[1], textColor[2]);
        gl.uniform3f(uniform("bgColor"), backgroundColor[0], backgroundColor[1], backgroundColor[2]);
        gl.uniform3f(uniform("shadowColor"), shadowColor[0], shadowColor[1], shadowColor[2]);
        gl.uniform1f(uniform("lightActive"), 1);
        gl.uniform1f(uniform("lightSize"), 0.1);
        gl.uniform1f(uniform("lightFalloff"), 0.6);
        gl.uniform1f(uniform("shadowStrength"), 1);
        gl.uniform1f(uniform("rainbow"), 0.25);
        gl.uniform1f(uniform("dither"), 0.01);
        gl.uniform1i(uniform("src"), 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textureRef.current);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      if (visibleRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <span
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        width: "clamp(150px, 18vw, 220px)",
        height: "1.25em",
        overflow: "hidden",
        verticalAlign: "middle",
        ...style,
      }}
    >
      <span ref={rootRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 block h-full w-full"
        />
        <span className="sr-only">{text}</span>
      </span>
    </span>
  );
}
