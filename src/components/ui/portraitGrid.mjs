// The generator and the browser use the same jittered lattice. Keep the two
// rotations as constants so trigonometry differences cannot change a point.
const first = [0.9492354180824408, 0.31456656061611776];
const second = [0.9780309147241483, -0.20845989984609956];

export const outside = 0,
  clipped = 1,
  regular = 2,
  displaced = 3;

/**
 * @param {boolean} hero
 * @param {(x:number, y:number, random:()=>number, scale:number)=>void} visit
 */
export function portraitGrid(hero, visit) {
  function layer(resolution, weight, [cos, sin]) {
    let seed = resolution;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
    const pitch = 1 / resolution;
    for (let row = 0; row * pitch * 0.866 < 1.42; row++) {
      for (let col = 0; col * pitch < 1.42; col++) {
        const a = (col + (row % 2) * 0.5 + random() * 0.54) * pitch - 0.71;
        const b = (row + random() * 0.54) * pitch * 0.866 - 0.71;
        const x = 0.5 + cos * a - sin * b;
        const y = 0.5 + sin * a + cos * b;
        if (x >= 0 && x < 1 && y >= 0 && y < 1) visit(x, y, random, pitch * weight);
      }
    }
  }
  if (hero) {
    layer(340, 0.91, first);
    layer(396, 0.59, second);
  } else layer(404, 1, first);
}
