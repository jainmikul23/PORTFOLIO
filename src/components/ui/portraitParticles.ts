// Motion runs in normalized coordinates, shared by WebGL and Canvas 2D.
export function createParticles(data: Uint8Array) {
  const count = data.length / 4;
  const vertices = new Float32Array(count * 3);
  const dots = Array.from({ length: count }, (_, index) => {
    const i = index * 4;
    const x = ((data[i]! << 4) | (data[i + 1]! >> 4)) / 4095;
    const y = (((data[i + 1]! & 15) << 8) | data[i + 2]!) / 4095;
    const size = data[i + 3]! / 32768;
    const curl = Math.sin(10 * y + 3 * x);
    const phase = index * 2.39996;
    const windX = Math.cos(phase);
    const windY = Math.sin(phase);
    return {
      x,
      y,
      size,
      windX,
      windY,
      delay: Math.max(0, 0.59 - 0.84 * x + 0.12 * y + 0.04 * curl + 0.09 * windY),
      driftX: 0.28 + 0.09 * curl + 0.32 * windX,
      driftY: 0.14 - 0.085 * curl + 0.22 * windY,
      dx: 0,
      dy: 0,
      vx: 0,
      vy: 0,
    };
  });

  // Repel the whole swept segment, including the space between fast pointer events.
  function scatter(x: number, y: number, fromX: number, fromY: number, radius: number) {
    const sx = x - fromX,
      sy = y - fromY;
    const distanceSq = Math.max(0.000001, sx * sx + sy * sy);
    for (let i = 0; i < count; i++) {
      const dot = dots[i]!;
      const px = vertices[i * 3]! - fromX,
        py = vertices[i * 3 + 1]! - fromY;
      const t = Math.min(1, Math.max(0, (px * sx + py * sy) / distanceSq));
      const ox = px - sx * t,
        oy = py - sy * t;
      const r2 = ox * ox + oy * oy;
      if (r2 >= radius * radius) continue;
      const r = Math.sqrt(r2);
      const power = (1 - r / radius) ** 2;
      // Vary the outward kick so a sweep leaves loose grains in its wake.
      const radial = (radius * (14 + (i % 23))) / Math.max(0.002, r);
      const impulseX = (ox - 0.32 * oy) * radial + dot.windX * radius * 26;
      const impulseY = (oy + 0.32 * ox) * radial + dot.windY * radius * 26;
      dot.vx += (impulseX - dot.vx) * power;
      dot.vy += (impulseY - dot.vy) * power;
    }
  }

  function update(dt: number, intro: number, departure: number, settle: boolean) {
    // Analytic critically damped springs return each dot to its own origin.
    const k = 10;
    const decay = Math.exp(-k * dt);
    for (let i = 0; i < count; i++) {
      const dot = dots[i]!;
      if (settle) {
        dot.vx = dot.vy = dot.dx = dot.dy = 0;
      } else {
        const ax = (dot.vx + k * dot.dx) * dt,
          ay = (dot.vy + k * dot.dy) * dt;
        dot.dx = (dot.dx + ax) * decay;
        dot.dy = (dot.dy + ay) * decay;
        dot.vx = (dot.vx - k * ax) * decay;
        dot.vy = (dot.vy - k * ay) * decay;
      }
      const t = Math.min(1, Math.max(0, (departure - dot.delay) / 0.49));
      const flight = t * t * (3 - 2 * t);
      const free = Math.min(1, (Math.abs(dot.dx) + Math.abs(dot.dy)) * 12);
      vertices[i * 3] = dot.x + dot.dx + dot.driftX * (intro + flight);
      vertices[i * 3 + 1] = dot.y + dot.dy + dot.driftY * (intro + flight) + 0.15 * departure;
      vertices[i * 3 + 2] = dot.size * (1 + 0.45 * free) * (1 - 0.4 * flight);
    }
  }
  return { vertices, update, scatter };
}

const vertex = `#version 300 es
layout(location=0) in vec3 point;
uniform float width;
flat out int shape;
void main(){
  gl_Position=vec4(point.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=point.z*width;
  shape=gl_VertexID%10;
}`;
const fragment = `#version 300 es
precision highp float;
flat in int shape;
out vec4 color;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float d=shape<8 ? length(p) : max(p.x,p.y);
  if(shape==9) d=max(d,min(p.x,p.y)*2.4);
  float a=1.-smoothstep(.84,1.,d);
  color=vec4(vec3(.038)*a,a);
}`;

function webGLRenderer(canvas: HTMLCanvasElement, points: Float32Array) {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const width = gl.getUniformLocation(program, "width");
  return {
    draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(width, canvas.width);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.STREAM_DRAW);
      gl.drawArrays(gl.POINTS, 0, points.length / 3);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}

export function createRenderer(root: HTMLElement, points: Float32Array, software = false) {
  let canvas = document.createElement("canvas");
  const gpu = software ? undefined : webGLRenderer(canvas, points);
  if (!gpu) canvas = document.createElement("canvas");
  root.replaceChildren(canvas);
  if (gpu) return { canvas, ...gpu };

  // Use the same moving points if WebGL is unavailable or the device loses its context.
  const ctx = canvas.getContext("2d")!;
  return {
    canvas,
    draw() {
      const width = canvas.width;
      ctx.clearRect(0, 0, width, canvas.height);
      ctx.fillStyle = "#0a0a0a";
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i]! * width,
          y = points[i + 1]! * width;
        const d = points[i + 2]! * width * 0.84;
        if (i % 30 === 27) {
          ctx.fillRect(x - d / 2, y - d / 5, d, d * 0.4);
          ctx.fillRect(x - d / 5, y - d / 2, d * 0.4, d);
        } else ctx.fillRect(x - d / 2, y - d / 2, d, d);
      }
    },
    dispose() {},
  };
}
