"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { initGSAP, ScrollTrigger } from "@/lib/animations/gsap";
import styles from "./ParticlePhoto.module.css";

// This silhouette follows Mikul's 800 × 800 portrait in public/mikul-jain.jpg.
const silhouette = `M114 800 Q106 735 126 690 Q132 658 172 632 L261 578
  Q272 570 277 547 Q284 529 307 515 L307 504 Q295 472 306 450
  Q309 443 317 448 Q304 416 319 389 Q325 369 344 366 L336 362
  L351 362 L343 356 L359 361 L354 353 L370 357 Q389 337 423 348
  Q458 355 476 384 Q493 403 470 444 L463 470 L476 479 L475 489
  L465 492 Q457 520 445 513 Q443 542 424 562 Q450 569 485 594
  Q512 606 515 639 L552 740 L624 800 Z`;

interface ParticlePhotoProps {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  position?: string;
  zoom?: number;
  cutout?: boolean;
  priority?: boolean;
}

// A single draw call samples the image directly. Each point has a stable seed
// so its shape, direction and spring travel never flicker between frames.
const vertex = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 grid;
uniform vec2 pixelSize;
uniform vec2 crop;
uniform vec2 anchor;
uniform vec3 brush;
uniform vec2 trail;
uniform float formation;
uniform float departure;
uniform bool portrait;
out vec3 ink;

vec3 hash(vec2 p) {
  vec3 h = fract(p.xyx * vec3(.1031, .11369, .13787));
  h += dot(h, h.yzx + 19.19);
  return fract((h.xxy + h.yzz) * h.zyx);
}

void main() {
  float i = float(gl_VertexID);
  vec2 cell = vec2(mod(i,grid.x), floor(i/grid.x));
  vec3 seed = hash(cell);
  vec3 noise = hash(cell + 18.19);
  vec2 pos = (cell + .5 + (noise.xy - .5)*.77) / grid;
  vec2 uv = (pos - anchor)*crop + anchor;
  vec4 sampleColor = textureLod(photo, uv, 0.);
  if (sampleColor.a < .5) {
    gl_Position = vec4(2., 2., 0., 1.);
    gl_PointSize = 1.;
    return;
  }
  // Work in source coordinates so the denser ink stays on the face in both crops.
  float face = 1. - smoothstep(.85, 1.12, length((uv - vec2(.49,.593)) / vec2(.119,.166)));
  float light = dot(sampleColor.rgb, vec3(.299,.587,.114));
  float value = smoothstep(.035, 1., light);
  float density = pow(1. - value * (portrait ? .84 : .97), 1.22);
  float alpha = 1.;
  float fleck = 0.;
  if (portrait) {
    // Keep the eyes and expression sharp as the right edge breaks apart.
    float shirt = smoothstep(.665,.785,uv.y);
    float glasses = smoothstep(.52,.56,uv.y) * (1.-smoothstep(.635,.69,uv.y));
    float edge = smoothstep(.56 + .034*glasses - .03*shirt, .608 + .022*glasses + .08*shirt, uv.x);
    float hem = smoothstep(.87,1.,uv.y);
    float left = 1. - smoothstep(.17,.25,uv.x);
    float split = max(edge, max(hem,left));
    fleck = split * pow(seed.y, 2.35);
    pos += vec2((.065 + .45*seed.x)*(1.-2.*left), (noise.z-.5)*.48) * fleck;
    alpha *= (1. - .42*split) * (1.- .7 * shirt * smoothstep(.64,.70,uv.x)) * (1. - smoothstep(.95,1.,uv.y)) * (1.-left);
    density += .30 * fleck;
    // A diagonal wave carries the existing flecks away first. Derive the
    // entire path from scroll position so reversing restores each point.
    if (departure > 0.) {
      float curl = sin(10.*pos.y + 3.*pos.x);
      float delay = max(0., .59 - .84*pos.x + .12*pos.y + .04*curl
        + .16*(noise.z-.5) - .15*fleck);
      float flight = smoothstep(delay, delay + .49, departure * (1. - .72*face*(1.-departure)));
      vec2 wind = vec2(.28 + .09*curl, .14 - .085*curl) + (seed.xy-.5)*vec2(.68,.48);
      pos += wind*flight;
      pos.y += .15*departure;
      alpha *= 1. - flight*(.38 + .62*noise.x);
      fleck = max(fleck, flight);
    }
  }
  vec2 aspect = pixelSize / min(pixelSize.x, pixelSize.y);
  vec2 path = (trail - brush.xy) * aspect;
  vec2 delta = (pos - brush.xy) * aspect;
  float t = clamp(dot(delta,path) / max(.0001,dot(path,path)), 0.,1.);
  vec2 offset = delta - path*t;
  float force = (1.-smoothstep(.01,.225,length(offset))) * brush.z * (1.-.55*t);
  vec2 wind = seed.xy-.5;
  // Let the brush lift individual grains, keeping the expression legible.
  force *= mix(1., smoothstep(.88,1.,noise.z), face);
  pos += (offset*1.58 + wind*.42) * force / aspect;
  pos += vec2(.27*seed.y, .22*wind.x) * formation * (.16 + noise.z);
  float scattered = max(fleck,abs(force));
  alpha *= 1.-.48*formation;
  if (portrait) {
    alpha *= smoothstep(0.,.07,pos.x) * (1.-smoothstep(.92,1.,pos.x))
       * (1.-smoothstep(.93,1.,pos.y));
  }
  float pitch = pixelSize.x / grid.x;
  float weight = 1. + 1.65*scattered*noise.z;
  // More overlap and lighter ink resolve skin tones without a photographic layer.
  float fine = face * (1. - min(1.,scattered));
  float radius = mix(1.55*sqrt(density) + .04, 1.93 - .41*value, fine);
  gl_PointSize = pitch * radius * weight;
  ink = vec3(.035 + mix(.46*value*value, .89*value, fine), seed.z, alpha);
  gl_Position = vec4(pos * vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 ink;
out vec4 color;
void main() {
  vec2 p = abs(gl_PointCoord*2.-1.);
  float d = length(p);
  if (ink.y > .72) d = max(p.x,p.y);
  if (ink.y > .88) d = max(d, min(p.x,p.y)*2.25);
  float a = ink.z * (1. - smoothstep(.68, 1., d));
  color = vec4(vec3(ink.x) * a, a);
}`;

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function maskedPortrait(image: HTMLImageElement) {
  const mask = document.createElement("canvas");
  mask.width = mask.height = 800;
  const ctx = mask.getContext("2d");
  if (!ctx) return null;
  ctx.clip(new Path2D(silhouette));
  ctx.drawImage(image, 0, 0, 800, 800);
  return mask;
}

export function ParticlePhoto({
  src,
  poster,
  alt,
  className = "",
  priority = false,
  cutout = false,
  zoom = cutout ? 1.55 : 1,
  position = cutout ? "49% 100%" : "50% 50%",
}: ParticlePhotoProps) {
  const container = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const [x = "50%", y = "50%"] = position.split(" ");

  useEffect(() => {
    const root = container.current;
    const canvas = surface.current;
    if (!root || !canvas) return;
    // The photograph is only a texture. Show a still rendered by the same
    // particle shader during loading and on devices without WebGL.
    const image = new window.Image();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let dispose: (() => void) | undefined;
    let wake: (() => void) | undefined;

    function start() {
      if (!root || !canvas || !visible || !image.complete || !image.naturalWidth) return;
      if (dispose) {
        wake?.();
        return;
      }
      const gl = canvas.getContext("webgl2", {
        antialias: false,
        depth: false,
        powerPreference: "low-power",
      });
      if (!gl) return;
      const source = cutout ? maskedPortrait(image) : image;
      if (!source) return;
      const program = createProgram(gl);
      if (!program) return;
      gl.useProgram(program);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (!cutout) gl.clearColor(0.97, 0.97, 0.97, 1);
      const at = (key: string) => gl.getUniformLocation(program, key);
      gl.uniform1i(at("portrait"), Number(cutout));
      gl.uniform2f(at("anchor"), parseFloat(x) / 100, parseFloat(y) / 100);
      const brush = at("brush");
      const trail = at("trail");
      const formation = at("formation");
      const departure = at("departure");
      let exit: ScrollTrigger | undefined;
      let frame = 0;
      let count = 0;
      let mx = 0,
        my = 0,
        tx = 0,
        ty = 0;
      let lastInput = -Infinity;
      let pressedAt = -Infinity;
      let lastFrame = 0;
      let press = false;
      const entered = performance.now();

      const paint = (now: number) => {
        frame = 0;
        if (!visible || count === 0) return;
        const age = (now - lastInput) / 1000;
        const dt = Math.max(0, now - lastFrame) / 1000;
        lastFrame = now;
        const intro = reduced.matches ? 0 : Math.max(0, 1 - (now - entered) / 840);
        // Let the brush rebound and settle even if the cursor stays on the face.
        const release = Math.max(0, age - 0.09);
        const onset = 1 - Math.exp(-Math.max(0, now - pressedAt) * 0.039);
        const strength =
          reduced.matches || age >= 1
            ? 0
            : onset * (press ? 1.25 : 0.86) * Math.exp(-5.6 * release) * Math.cos(8 * release);
        tx += (mx - tx) * (1 - Math.exp(-dt * 10));
        ty += (my - ty) * (1 - Math.exp(-dt * 10));
        gl.uniform3f(brush, mx, my, strength);
        gl.uniform2f(trail, tx, ty);
        gl.uniform1f(formation, intro ** 3);
        if (cutout) {
          const progress = exit?.progress ?? 0;
          gl.uniform1f(departure, progress * (0.55 + 0.45 * progress));
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS, 0, count);
        if (!root.hasAttribute("data-painted")) root.dataset.painted = "";
        if (!reduced.matches && (intro > 0 || age < 1)) frame = requestAnimationFrame(paint);
      };
      const request = () => {
        if (!frame && visible) frame = requestAnimationFrame(paint);
      };
      wake = request;
      const syncMotion = () => {
        exit?.kill();
        exit = undefined;
        if (cutout && !reduced.matches) {
          initGSAP();
          // Let narrow layouts scroll the portrait into view before it breaks up.
          exit = ScrollTrigger.create({
            trigger: root,
            start: "clamp(top 40%)",
            end: "bottom 7%",
            onUpdate: request,
          });
        }
        request();
      };
      const resize = () => {
        const w = root.clientWidth,
          h = root.clientHeight;
        if (!w || !h) return;
        // Resolve subpixel grains even on low-DPI displays. Limit large canvases
        // and keep the same grid through each gesture so no particles pop in.
        const longest = Math.max(w, h);
        const scale = Math.min(2 * Math.max(window.devicePixelRatio, 1), 3840 / longest);
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const ratio = image.naturalWidth / image.naturalHeight;
        const pitch = Math.max(window.devicePixelRatio > 1 ? 0.82 : 0.94, longest / 800);
        const cols = Math.ceil(w / pitch),
          rows = Math.ceil(h / pitch);
        count = cols * rows;
        gl.uniform2f(at("pixelSize"), canvas.width, canvas.height);
        gl.uniform2f(at("grid"), cols, rows);
        gl.uniform2f(
          at("crop"),
          Math.min(1, w / h / ratio) / zoom,
          Math.min(1, (h / w) * ratio) / zoom,
        );
        request();
      };
      const point = (event: PointerEvent) => {
        if (!event.isPrimary || reduced.matches) return;
        const now = performance.now();
        const rect = root.getBoundingClientRect();
        mx = (event.clientX - rect.left) / rect.width;
        my = (event.clientY - rect.top) / rect.height;
        if (now - lastInput > 240) {
          pressedAt = now;
          tx = mx;
          ty = my;
        }
        press = event.buttons !== 0;
        lastInput = now;
        request();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(root);
      syncMotion();
      reduced.addEventListener("change", syncMotion);
      root.addEventListener("pointermove", point, { passive: true });
      root.addEventListener("pointerdown", point, { passive: true });
      dispose = () => {
        observer.disconnect();
        exit?.kill();
        reduced.removeEventListener("change", syncMotion);
        root.removeEventListener("pointermove", point);
        root.removeEventListener("pointerdown", point);
        cancelAnimationFrame(frame);
        gl.deleteTexture(texture);
        gl.deleteProgram(program);
        delete root.dataset.painted;
      };
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (!visible) return;
      if (!image.src) image.src = src;
      else start();
    });
    const lost = (event: Event) => {
      event.preventDefault();
      dispose?.();
      dispose = undefined;
    };
    observer.observe(root);
    image.addEventListener("load", start);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    return () => {
      observer.disconnect();
      image.removeEventListener("load", start);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", start);
      dispose?.();
    };
  }, [src, x, y, zoom, cutout]);

  return (
    <div className={`${styles.photo} ${className}`} ref={container} data-haptic="light">
      <Image
        className={styles.fallback}
        alt={alt}
        src={poster}
        width={960}
        height={960}
        unoptimized
        draggable={false}
        priority={priority}
      />
      <canvas ref={surface} aria-hidden="true" />
    </div>
  );
}
