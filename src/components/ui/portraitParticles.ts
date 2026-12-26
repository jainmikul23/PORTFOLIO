import { resolution } from "./portraitTrail";

// The binary point cloud is also the vertex buffer. The GPU decodes each
// anchor once per draw, without building or streaming JS objects per grain.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 point;
layout(location=1) in vec2 origin;
uniform sampler2D trail;
uniform float width;
uniform float arrival;
uniform float exitProgress;
uniform bool hero;
uniform bool activeBrush;
flat out int shape;
out vec2 ink;

vec3 hash(float id){
  vec3 p=fract(vec3(id)*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.xxy+p.yzz)*p.zyx);
}
void main(){
  vec2 home=vec2(point.x*16.+floor(point.y/16.),mod(point.y,16.)*256.+point.z)/4095.;
  vec2 pos=home;
  float diameter=point.w/32768.;
  vec3 seed=hash(float(gl_VertexID));
  vec2 wind=2.*seed.xy-1.;
  float alpha=1.;
  if(arrival<1.){
    // Release the initials in a diagonal wave. The arc narrows as each
    // particle approaches its own final position, reaching zero velocity.
    float delay=.23*(hero?origin.x/255.:home.x)+.12*seed.z;
    float t=smoothstep(delay,delay+.65,arrival);
    vec2 start=hero ? vec2(.266,.368)+origin*.00184 : home+.21*wind;
    float arc=4.*t*(1.-t);
    vec2 bend=vec2(start.y-home.y,home.x-start.x)*.44;
    pos=mix(start,home,t)+arc*(wind*vec2(.086,.12)+bend+vec2(.07,-.08));
    diameter=mix(.0022,diameter,t);
    alpha=mix(.38,1.,t*t);
  }
  if(exitProgress>0.){
    float curl=sin(10.*home.y+3.*home.x);
    float delay=max(0.,.59-.84*home.x+.12*home.y+.04*curl+.09*wind.y);
    float t=smoothstep(delay,delay+.49,exitProgress);
    pos+=vec2(.28+.09*curl+.32*wind.x,.14-.085*curl+.22*wind.y)*t;
    pos.y+=.15*exitProgress;
    alpha*=1.-.74*t;
  }
  if(activeBrush){
    vec4 field=textureLod(trail,pos,0.);
    vec2 push=(field.xy*255.-128.)/100.;
    vec2 turn=vec2(-wind.y,wind.x)*(field.a-field.b);
    pos+=push*.111+(wind*field.b+.27*turn)*(.045+.16*seed.z);
    diameter*=1.+field.b*(.12+.46*seed.z);
    alpha*=1.-field.b*.48;
  }
  float size=diameter*width;
  // One extra pixel cushions the silhouette as each grain crosses a pixel boundary.
  gl_PointSize=max(1.,size)+1.;
  ink=vec2(alpha*min(1.,size*size),gl_PointSize);
  shape=gl_VertexID%10;
  gl_Position=vec4(pos*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
flat in int shape;
in vec2 ink;
out vec4 color;
void main(){
  vec2 p=abs(gl_PointCoord*2.-1.);
  float d=shape<8 ? length(p) : max(p.x,p.y);
  if(shape==9) d=max(d,min(p.x,p.y)*2.4);
  float a=ink.x*(1.-smoothstep(-.95,.95,d*ink.y-.9*(ink.y-1.)));
  color=vec4(vec3(.026)*a,a);
}`;

function webGLRenderer(canvas: HTMLCanvasElement, data: Uint8Array, hero: boolean) {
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
  const stride = hero ? 6 : 4;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, false, stride, 0);
  if (hero) {
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, false, stride, 4);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, resolution, resolution);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(uniform("hero"), Number(hero));
  const width = uniform("width"),
    arrival = uniform("arrival"),
    departure = uniform("exitProgress"),
    brush = uniform("activeBrush");
  return {
    draw(progress: number, exit: number, trail?: Uint8Array) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(width, canvas.width);
      gl.uniform1f(arrival, progress);
      gl.uniform1f(departure, exit);
      gl.uniform1i(brush, Number(!!trail));
      if (trail)
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          resolution,
          resolution,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          trail,
        );
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, data.length / stride);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}

function smooth(start: number, range: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / range));
  return t * t * (3 - 2 * t);
}

// Keep both the entrance and the interactive wake available without WebGL.
function canvasRenderer(canvas: HTMLCanvasElement, data: Uint8Array, hero: boolean) {
  const ctx = canvas.getContext("2d")!;
  const stride = hero ? 6 : 4;
  let frame: ImageData | undefined;
  return {
    draw(arrival: number, exit: number, trail?: Uint8Array) {
      const width = canvas.width;
      // Accumulate subpixel coverage directly into one reusable alpha buffer
      // instead of issuing a separate 2D drawing command for every grain.
      if (!frame || frame.width !== width) frame = ctx.createImageData(width, width);
      const pixels = frame.data;
      pixels.fill(0);
      for (let i = 0; i < data.length; i += stride) {
        const homeX = ((data[i]! << 4) | (data[i + 1]! >> 4)) / 4095;
        const homeY = (((data[i + 1]! & 15) << 8) | data[i + 2]!) / 4095;
        let x = homeX,
          y = homeY,
          d = data[i + 3]! / 32768;
        const wx = ((i * 113) % 257) / 128 - 1,
          wy = ((i * 61) % 251) / 125 - 1;
        if (arrival < 1) {
          const ox = hero ? data[i + 4]! : homeX * 255;
          const t = smooth((0.23 * ox) / 255 + (0.12 * (i % 43)) / 43, 0.65, arrival);
          const arc = 4 * t * (1 - t);
          const dx = hero ? 0.266 + 0.00184 * ox - homeX : 0.21 * wx;
          const dy = hero ? 0.368 + 0.00184 * data[i + 5]! - homeY : 0.21 * wy;
          x += dx * (1 - t) + arc * (0.086 * wx + 0.44 * dy + 0.07);
          y += dy * (1 - t) + arc * (0.12 * wy - 0.44 * dx - 0.08);
          d = (0.0022 * (1 - t) + d * t) * (0.62 + 0.38 * t * t);
        }
        if (exit > 0) {
          const t = smooth(Math.max(0, 0.59 - 0.84 * x + 0.12 * y + 0.09 * wy), 0.49, exit);
          x += (0.28 + 0.32 * wx) * t;
          y += (0.14 + 0.22 * wy) * t + 0.15 * exit;
          d *= 1 - 0.45 * t;
        }
        if (trail && x >= 0 && y >= 0 && x < 1 && y < 1) {
          const j = 4 * (Math.floor(y * resolution) * resolution + Math.floor(x * resolution));
          const force = trail[j + 2]! / 255;
          const distance = force * (0.045 + (0.16 * (i % 41)) / 41);
          x += (trail[j]! - 128) * 0.00111 + wx * distance;
          y += (trail[j + 1]! - 128) * 0.00111 + wy * distance;
        }
        d *= width * 0.84;
        const left = x * width - d / 2,
          top = y * width - d / 2;
        const right = Math.min(width, left + d),
          bottom = Math.min(width, top + d);
        for (let row = Math.max(0, Math.floor(top)); row < bottom; row++) {
          const height = Math.min(row + 1, bottom) - Math.max(row, top);
          for (let col = Math.max(0, Math.floor(left)); col < right; col++) {
            const alpha = (row * width + col) * 4 + 3;
            const cover = height * (Math.min(col + 1, right) - Math.max(col, left));
            pixels[alpha] = pixels[alpha]! + (255 - pixels[alpha]!) * cover;
          }
        }
      }
      ctx.putImageData(frame, 0, 0);
    },
    dispose() {},
  };
}

export function createRenderer(
  root: HTMLElement,
  data: Uint8Array,
  hero: boolean,
  software = false,
) {
  let canvas = document.createElement("canvas");
  const gpu = software ? undefined : webGLRenderer(canvas, data, hero);
  if (!gpu) canvas = document.createElement("canvas");
  // Preserve the server-rendered initials until the first particle frame.
  root.querySelector("canvas")?.remove();
  root.prepend(canvas);
  return { canvas, maxSide: gpu ? 3840 : 1200, ...(gpu ?? canvasRenderer(canvas, data, hero)) };
}
