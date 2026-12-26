// A small, continuous field describes the wake of the pointer. Its cost stays
// constant as we add grains, and the graphics card interpolates between cells.
export const resolution = 64;

export interface Stroke {
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  pressed: boolean;
}

export function createTrail() {
  const pixels = new Uint8Array(resolution * resolution * 4);
  const drive = new Float32Array(pixels.length);
  const flow = new Float32Array(pixels.length);

  function clear() {
    drive.fill(0);
    flow.fill(0);
  }

  function update(dt: number, stroke?: Stroke) {
    // Separate the initial push from the slower release, in seconds. A fast
    // pass affects the entire segment even if events arrive between frames.
    const decay = Math.exp(-6.8 * dt);
    const follow = 1 - Math.exp(-24 * dt);
    const { fromX = 0, fromY = 0, x = 0, y = 0, pressed = false } = stroke ?? {};
    const sx = x - fromX,
      sy = y - fromY;
    const length = Math.hypot(sx, sy);
    const inv = 1 / Math.max(0.000001, length * length);
    const speed = Math.min(1, length / Math.max(0.01, dt * 2.5));
    const radius = pressed ? 0.19 : 0.125 + speed * 0.035;
    const radiusSq = radius * radius;
    let i = 0;
    for (let row = 0; row < resolution; row++) {
      const py = (row + 0.5) / resolution - fromY;
      for (let col = 0; col < resolution; col++, i += 4) {
        const px = (col + 0.5) / resolution - fromX;
        const t = Math.max(0, Math.min(1, (px * sx + py * sy) * inv));
        const dx = px - t * sx,
          dy = py - t * sy;
        const dist = dx * dx + dy * dy;
        let pressure = drive[i + 2]! * decay;
        let xForce = drive[i]! * decay,
          yForce = drive[i + 1]! * decay;
        if (stroke && dist < radiusSq) {
          const falloff = 1 - dist / radiusSq;
          const force = falloff * falloff * (pressed ? 1 : 0.8 + 0.2 * speed);
          if (force > pressure) {
            pressure = force;
            // Blend a small curl and the direction of travel with radial lift.
            const drift = 0.45 / Math.max(0.035, length);
            xForce = force * (((dx - 0.45 * dy) * 2) / radius + sx * drift);
            yForce = force * (((dy + 0.45 * dx) * 2) / radius + sy * drift);
          }
        }
        drive[i] = xForce;
        drive[i + 1] = yForce;
        drive[i + 2] = pressure;
        for (let c = i; c < i + 3; c++) flow[c] = flow[c]! + (drive[c]! - flow[c]!) * follow;
        pixels[i] = Math.round(128 + flow[i]! * 100);
        pixels[i + 1] = Math.round(128 + flow[i + 1]! * 100);
        pixels[i + 2] = Math.round(flow[i + 2]! * 255);
        pixels[i + 3] = Math.round(pressure * 255);
      }
    }
  }
  return { pixels, clear, update };
}
