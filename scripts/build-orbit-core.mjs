// build-orbit-core.mjs
// Generates the "Glass Orbit Core" portfolio hero model as a .glb (glTF 2.0, PBR).
// Run: node build-orbit-core.mjs   ->  writes HD + LITE models into ../out
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import sharp from 'sharp';
import { Document, NodeIO, TextureInfo } from '@gltf-transform/core';
import {
  ALL_EXTENSIONS,
  KHRMaterialsTransmission,
  KHRMaterialsVolume,
  KHRMaterialsIOR,
  KHRMaterialsClearcoat,
  KHRMaterialsAnisotropy,
  KHRMaterialsSpecular,
} from '@gltf-transform/extensions';
import { dedup, prune, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import validator from 'gltf-validator';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '../out');

// ---------------------------------------------------------------- palette
// Human, calm colours. No purple / pink / orange.
const PALETTE = {
  ivory: '#FAF8F5',
  sand: '#E3DACB',
  stone: '#B9B2A5',
  sage: '#8FA89A',
  teal: '#0F3D3E',
  ink: '#14130F',
  titanium: '#CFC9BE', // pale brushed metal (replaces brass: nothing here reads orange)
};

// ---------------------------------------------------------------- quality presets
const QUALITY = {
  HD: {
    shellW: 192, shellH: 128, orbW: 128, orbH: 96,
    ringSeg: 360, profArc: 8, ticks: 1.0,
    ico: 2, strutRad: 10, nodeW: 20, nodeH: 14,
    satW: 64, satH: 48, rampH: 2048, brushed: 512,
  },
  LITE: {
    shellW: 80, shellH: 56, orbW: 56, orbH: 40,
    ringSeg: 144, profArc: 3, ticks: 0.4,
    ico: 1, strutRad: 6, nodeW: 10, nodeH: 7,
    satW: 28, satH: 20, rampH: 512, brushed: 256,
  },
};

// ---------------------------------------------------------------- small helpers
const lin = (hex) => {
  const c = new THREE.Color(hex); // working space is linear, hex is read as sRGB
  return [c.r, c.g, c.b];
};
const rgba = (hex, a = 1) => [...lin(hex), a];

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toSRGB8 = (c) => {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return v * 255;
};

// ---------------------------------------------------------------- textures
// Seamless gradient ramp (sand -> sage -> teal -> ink -> back).
// Mapped on the inner orb; scroll animation just moves texture.offset.y.
async function makeRamp(height) {
  const width = 16;
  // sand -> sage -> teal -> ink -> teal -> sage -> sand (symmetric, so it loops with no seam)
  const stops = [
    [0.0, PALETTE.sand], [0.16, PALETTE.sage], [0.34, PALETTE.teal],
    [0.5, PALETTE.ink], [0.66, PALETTE.teal], [0.84, PALETTE.sage], [1.0, PALETTE.sand],
  ].map(([t, h]) => [t, lin(h)]);
  const rand = mulberry32(7);
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    let k = (t - t0) / (t1 - t0);
    k = k * k * (3 - 2 * k); // smoothstep: soft, no visible band edges
    const c = [0, 1, 2].map((n) => c0[n] + (c1[n] - c0[n]) * k); // blend in linear light
    for (let x = 0; x < width; x++) {
      for (let n = 0; n < 3; n++) {
        const dither = rand() + rand() - 1; // triangular noise, removes banding
        const v = Math.max(0, Math.min(255, Math.round(toSRGB8(c[n]) + dither)));
        raw[(y * width + x) * 3 + n] = v;
      }
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).png({ compressionLevel: 9 }).toBuffer();
}

// Brushed-metal map: G = roughness variation, B = metalness (glTF packing).
// Streaks run around the ring (u direction) like turned/brushed metal.
async function makeBrushed(size) {
  const rand = mulberry32(21);
  const n = new Float32Array(size * size);
  for (let i = 0; i < n.length; i++) n[i] = rand() * 2 - 1;
  // blur along x (around the ring) with wrap -> long streaks, seamless
  const blurX = (src, r) => {
    const dst = new Float32Array(src.length);
    for (let y = 0; y < size; y++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += src[y * size + ((k + size) % size)];
      for (let x = 0; x < size; x++) {
        dst[y * size + x] = sum / (2 * r + 1);
        sum += src[y * size + ((x + r + 1) % size)] - src[y * size + ((x - r + size) % size)];
      }
    }
    return dst;
  };
  const a = blurX(n, Math.round(size * 0.09));
  const b = blurX(n, Math.round(size * 0.02));
  let mean = 0, varr = 0;
  const m = new Float32Array(size * size);
  for (let i = 0; i < m.length; i++) m[i] = a[i] * 1.0 + b[i] * 0.5;
  for (const v of m) mean += v;
  mean /= m.length;
  for (const v of m) varr += (v - mean) ** 2;
  const std = Math.sqrt(varr / m.length) || 1;
  const raw = Buffer.alloc(size * size * 3);
  for (let i = 0; i < m.length; i++) {
    const z = (m[i] - mean) / std;
    raw[i * 3] = 255; // R: unused (occlusion slot)
    raw[i * 3 + 1] = Math.max(0, Math.min(255, Math.round(128 + 34 * z))); // G roughness
    raw[i * 3 + 2] = 255; // B metalness
  }
  return sharp(raw, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 9 }).toBuffer();
}

// ---------------------------------------------------------------- geometry helpers
// Rounded-rectangle ring profile with correct smooth/flat normals.
function roundedProfile(cx, w, h, r, n) {
  const hw = w / 2, hh = h / 2;
  r = Math.min(r, hw, hh);
  const corners = [
    { c: [cx + hw - r, -hh + r], a0: -90 },
    { c: [cx + hw - r, hh - r], a0: 0 },
    { c: [cx - hw + r, hh - r], a0: 90 },
    { c: [cx - hw + r, -hh + r], a0: 180 },
  ];
  const pts = [];
  for (const { c, a0 } of corners) {
    for (let k = 0; k <= n; k++) {
      const a = ((a0 + (90 * k) / n) * Math.PI) / 180;
      pts.push({ x: c[0] + r * Math.cos(a), y: c[1] + r * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
    }
  }
  pts.push({ ...pts[0] });
  return pts;
}

// Sweep a profile around the Y axis. UV: u around the ring, v along the profile.
function sweep(profile, segments, vTile = 1) {
  const P = profile.length, N = segments;
  const pos = new Float32Array(P * (N + 1) * 3);
  const nor = new Float32Array(P * (N + 1) * 3);
  const uv = new Float32Array(P * (N + 1) * 2);
  const lens = [0];
  for (let i = 1; i < P; i++) {
    lens.push(lens[i - 1] + Math.hypot(profile[i].x - profile[i - 1].x, profile[i].y - profile[i - 1].y));
  }
  const total = lens[P - 1];
  for (let i = 0; i < P; i++) {
    for (let j = 0; j <= N; j++) {
      const phi = (j / N) * Math.PI * 2;
      const s = Math.sin(phi), c = Math.cos(phi);
      const k = i * (N + 1) + j;
      pos.set([profile[i].x * s, profile[i].y, profile[i].x * c], k * 3);
      nor.set([profile[i].nx * s, profile[i].ny, profile[i].nx * c], k * 3);
      uv.set([j / N, (lens[i] / total) * vTile], k * 2);
    }
  }
  const idx = [];
  for (let i = 0; i < P - 1; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j, b = a + 1, c = (i + 1) * (N + 1) + j, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  // make winding agree with normals
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const fi = (Math.floor(P / 2) - 1) * N * 6; // a face on a flat-ish side
  const ia = idx[fi], ib = idx[fi + 1], ic = idx[fi + 2];
  A.fromArray(pos, ia * 3); B.fromArray(pos, ib * 3); C.fromArray(pos, ic * 3);
  const face = B.sub(A).cross(C.sub(A));
  const vn = new THREE.Vector3().fromArray(nor, ia * 3);
  if (face.dot(vn) < 0) {
    const flipped = [];
    for (let i = 0; i < idx.length; i += 3) flipped.push(idx[i], idx[i + 2], idx[i + 1]);
    g.setIndex(flipped);
  }
  return g;
}

function tickMarks({ radialStart, count, longEvery, shortLen, longLen, wid, hgt, y0 }) {
  const parts = [];
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2;
    const len = k % longEvery === 0 ? longLen : shortLen;
    const g = new THREE.BoxGeometry(len, hgt, wid);
    const rc = radialStart + len / 2;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(rc * Math.sin(a), y0, rc * Math.cos(a)),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a - Math.PI / 2),
      new THREE.Vector3(1, 1, 1),
    );
    g.applyMatrix4(m);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

function geodesic(detail, radius) {
  const ico = new THREE.IcosahedronGeometry(radius, detail);
  const p = ico.attributes.position;
  const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round((v / radius) * 1e4)).join(',');
  const vmap = new Map();
  const verts = [];
  const vid = (i) => {
    const k = key(i);
    if (!vmap.has(k)) { vmap.set(k, verts.length); verts.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i))); }
    return vmap.get(k);
  };
  const edges = new Set();
  for (let i = 0; i < p.count; i += 3) {
    const t = [vid(i), vid(i + 1), vid(i + 2)];
    for (let e = 0; e < 3; e++) {
      const a = t[e], b = t[(e + 1) % 3];
      edges.add(a < b ? `${a}-${b}` : `${b}-${a}`);
    }
  }
  return { verts, edges: [...edges].map((s) => s.split('-').map(Number)) };
}

function lattice(Q) {
  const { verts, edges } = geodesic(Q.ico, 0.8);
  const struts = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const [a, b] of edges) {
    const A = verts[a], B = verts[b];
    const dir = B.clone().sub(A);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(0.0032, 0.0032, 1, Q.strutRad, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(
      A.clone().add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()),
      new THREE.Vector3(1, len, 1),
    ));
    struts.push(g);
  }
  const nodes = verts.map((v) => {
    const g = new THREE.SphereGeometry(0.017, Q.nodeW, Q.nodeH);
    g.translate(v.x, v.y, v.z);
    return g;
  });
  return { struts: mergeGeometries(struts), nodes: mergeGeometries(nodes), nodeCount: verts.length, strutCount: edges.length };
}

// ---------------------------------------------------------------- the model
async function build(name, Q) {
  const doc = new Document();
  doc.getRoot().getAsset().generator = 'Glass Orbit Core builder (three.js + glTF-Transform)';
  doc.getRoot().getAsset().copyright = 'Generated for Mikul Jain portfolio';
  const buffer = doc.createBuffer();

  const exTransmission = doc.createExtension(KHRMaterialsTransmission);
  const exVolume = doc.createExtension(KHRMaterialsVolume);
  const exIor = doc.createExtension(KHRMaterialsIOR);
  const exClear = doc.createExtension(KHRMaterialsClearcoat);
  const exAniso = doc.createExtension(KHRMaterialsAnisotropy);
  const exSpec = doc.createExtension(KHRMaterialsSpecular);

  // textures -----------------------------------------------------------
  const rampTex = doc.createTexture('orbit_gradient_ramp')
    .setImage(new Uint8Array(await makeRamp(Q.rampH))).setMimeType('image/png');
  const brushTex = doc.createTexture('brushed_metal_rough_metal')
    .setImage(new Uint8Array(await makeBrushed(Q.brushed))).setMimeType('image/png');

  const wrapRepeat = (info) => info.setWrapS(TextureInfo.WrapMode.REPEAT).setWrapT(TextureInfo.WrapMode.REPEAT)
    .setMagFilter(TextureInfo.MagFilter.LINEAR).setMinFilter(TextureInfo.MinFilter.LINEAR_MIPMAP_LINEAR);

  // materials ----------------------------------------------------------
  const glass = (nm, { thickness, attDist, attColor, ior = 1.5, rough = 0.03, spec = 2.4 }) => {
    const m = doc.createMaterial(nm)
      .setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(rough);
    m.setExtension('KHR_materials_transmission', exTransmission.createTransmission().setTransmissionFactor(1));
    m.setExtension('KHR_materials_volume', exVolume.createVolume()
      .setThicknessFactor(thickness).setAttenuationDistance(attDist).setAttenuationColor(lin(attColor)));
    m.setExtension('KHR_materials_ior', exIor.createIOR().setIOR(ior));
    // stronger edge reflections = the "real glass" look (specular colour may be > 1)
    m.setExtension('KHR_materials_specular', exSpec.createSpecular().setSpecularFactor(1).setSpecularColorFactor([spec, spec, spec]));
    return m;
  };
  const lacquer = (nm, hex, rough, coat = 1) => {
    const m = doc.createMaterial(nm).setBaseColorFactor(rgba(hex)).setMetallicFactor(0).setRoughnessFactor(rough);
    m.setExtension('KHR_materials_clearcoat', exClear.createClearcoat().setClearcoatFactor(coat).setClearcoatRoughnessFactor(0.04));
    return m;
  };
  const metal = (nm, hex, rough, { brushed = false, metallic = 1, aniso = 0 } = {}) => {
    const m = doc.createMaterial(nm).setBaseColorFactor(rgba(hex)).setMetallicFactor(metallic).setRoughnessFactor(rough);
    if (brushed) {
      m.setMetallicRoughnessTexture(brushTex);
      wrapRepeat(m.getMetallicRoughnessTextureInfo());
    }
    if (aniso > 0) {
      m.setExtension('KHR_materials_anisotropy', exAniso.createAnisotropy().setAnisotropyStrength(aniso).setAnisotropyRotation(0));
    }
    return m;
  };

  const M = {
    shell: glass('M_GlassShell', { thickness: 0.2, attDist: 4.0, attColor: '#C6DAD2', ior: 1.5, rough: 0.0 }),
    bead: glass('M_GlassBead_Teal', { thickness: 0.12, attDist: 0.16, attColor: PALETTE.teal, ior: 1.5, rough: 0.02 }),
    orb: (() => {
      const m = doc.createMaterial('M_InnerOrb_Gradient')
        .setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.3)
        .setBaseColorTexture(rampTex).setEmissiveTexture(rampTex).setEmissiveFactor([0.2, 0.2, 0.2]);
      wrapRepeat(m.getBaseColorTextureInfo());
      wrapRepeat(m.getEmissiveTextureInfo());
      m.setExtension('KHR_materials_clearcoat', exClear.createClearcoat().setClearcoatFactor(0.7).setClearcoatRoughnessFactor(0.08));
      return m;
    })(),
    strut: metal('M_LatticeStrut', '#D9D3C7', 0.22, { metallic: 0.9 }),
    latticeNode: metal('M_LatticeNode_Titanium', '#EFEAE0', 0.2),
    titanium: metal('M_Ring_Titanium', PALETTE.titanium, 0.62, { brushed: true, aniso: 0.55 }),
    sageRing: metal('M_Ring_SageAnodized', PALETTE.sage, 0.55, { brushed: true, metallic: 0.85, aniso: 0.45 }),
    tealMetal: metal('M_Ring_TealAnodized', '#1F4D4A', 0.5, { brushed: true, metallic: 0.9, aniso: 0.45 }),
    equator: metal('M_EquatorBand', '#D9D3C7', 0.55, { brushed: true, aniso: 0.5 }),
    tickIvory: lacquer('M_Tick_Ivory', PALETTE.ivory, 0.45, 0.3),
    tickInk: lacquer('M_Tick_Ink', PALETTE.ink, 0.35, 0.3),
    ceramic: lacquer('M_Sat_CeramicIvory', '#EAE5DA', 0.34, 0.6),
    ink: lacquer('M_Sat_InkGloss', PALETTE.ink, 0.18, 1),
    teal: lacquer('M_Sat_TealGloss', PALETTE.teal, 0.14, 1),
    sage: lacquer('M_Sat_SageSatin', PALETTE.sage, 0.4, 0.5),
    metalSat: metal('M_Sat_Titanium', '#E2DDD2', 0.2),
  };

  // geometry -> mesh ---------------------------------------------------
  const accessor = (arr, type) => doc.createAccessor().setArray(arr).setType(type).setBuffer(buffer);
  const toMesh = (nm, geom, material) => {
    const vcount = geom.attributes.position.count;
    const uv = Float32Array.from(geom.attributes.uv.array);
    for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i]; // glTF UV origin is top-left
    const src = geom.index.array;
    const index = vcount > 65535 ? Uint32Array.from(src) : Uint16Array.from(src);
    const prim = doc.createPrimitive()
      .setAttribute('POSITION', accessor(Float32Array.from(geom.attributes.position.array), 'VEC3'))
      .setAttribute('NORMAL', accessor(Float32Array.from(geom.attributes.normal.array), 'VEC3'))
      .setAttribute('TEXCOORD_0', accessor(uv, 'VEC2'))
      .setIndices(accessor(index, 'SCALAR'))
      .setMaterial(material);
    return doc.createMesh(nm).addPrimitive(prim);
  };
  const addNode = (parent, nm, mesh, t) => {
    const n = doc.createNode(nm);
    if (mesh) n.setMesh(mesh);
    if (t) n.setTranslation(t);
    parent.addChild(n);
    return n;
  };

  const scene = doc.createScene('OrbitCoreScene');
  const root = doc.createNode('OrbitCore');
  scene.addChild(root);

  // 1. glass shell (radius 1.0)
  const shellGeo = new THREE.SphereGeometry(1, Q.shellW, Q.shellH);
  addNode(root, 'GlassShell', toMesh('GlassShell', shellGeo, M.shell));

  // 2. inner gradient orb (radius 0.56) with a gently waved gradient mapping
  const orbGeo = new THREE.SphereGeometry(0.56, Q.orbW, Q.orbH);
  {
    const uv = orbGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      const wave = 0.1 * Math.sin(Math.PI * v) * Math.sin(Math.PI * 4 * u + 2 * Math.PI * v);
      uv.setY(i, 0.8 * v + wave); // shows ~80% of the looping ramp, so every scroll state has several colours
    }
  }
  addNode(root, 'InnerOrb_Gradient', toMesh('InnerOrb_Gradient', orbGeo, M.orb));

  // 3. equator band on the glass
  {
    const prof = roundedProfile(1.012, 0.05, 0.016, 0.007, Q.profArc);
    addNode(root, 'EquatorBand', toMesh('EquatorBand', sweep(prof, Q.ringSeg, 1), M.equator));
  }

  // 4. geodesic lattice (struts + titanium nodes) = "distributed system"
  const lat = lattice(Q);
  const latNode = addNode(root, 'Lattice', null);
  addNode(latNode, 'Lattice_Struts', toMesh('Lattice_Struts', lat.struts, M.strut));
  addNode(latNode, 'Lattice_Nodes', toMesh('Lattice_Nodes', lat.nodes, M.latticeNode));

  // 5. three machined rings, each: Tilt (static) -> Spin (animate this) -> band, ticks, satellites
  const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(
    THREE.MathUtils.degToRad(x), THREE.MathUtils.degToRad(y), THREE.MathUtils.degToRad(z), 'XYZ')).toArray();
  const rings = [
    {
      id: 'RingA', R: 1.32, w: 0.075, h: 0.038, r: 0.012, mat: M.titanium, tilt: E(24, 0, 6), revs: 3, dir: 1,
      ticks: { count: Math.round(180 * Q.ticks), longEvery: 5, shortLen: 0.03, longLen: 0.052, wid: 0.0055, hgt: 0.007, mat: M.tickInk },
      sats: [
        { a: 25, r: 0.075, mat: M.ceramic }, { a: 140, r: 0.05, mat: M.ink }, { a: 255, r: 0.062, mat: M.bead },
      ],
    },
    {
      id: 'RingB', R: 1.6, w: 0.036, h: 0.036, r: 0.008, mat: M.sageRing, tilt: E(-38, 0, 14), revs: 2, dir: -1,
      ticks: { count: Math.round(96 * Q.ticks), longEvery: 4, shortLen: 0.012, longLen: 0.02, wid: 0.0055, hgt: 0.004, mat: M.tickIvory },
      sats: [
        { a: 10, r: 0.046, mat: M.metalSat }, { a: 100, r: 0.06, mat: M.ceramic },
        { a: 190, r: 0.05, mat: M.teal }, { a: 290, r: 0.036, mat: M.ink },
      ],
    },
    {
      id: 'RingC', R: 1.9, w: 0.12, h: 0.022, r: 0.008, mat: M.tealMetal, tilt: E(68, 0, -18), revs: 1, dir: 1,
      ticks: { count: Math.round(240 * Q.ticks), longEvery: 10, shortLen: 0.04, longLen: 0.082, wid: 0.0045, hgt: 0.005, mat: M.tickIvory },
      sats: [
        { a: 60, r: 0.04, mat: M.sage }, { a: 130, r: 0.058, mat: M.ceramic }, { a: 205, r: 0.034, mat: M.metalSat },
        { a: 270, r: 0.048, mat: M.teal }, { a: 330, r: 0.03, mat: M.ink },
      ],
    },
  ];

  const spinNodes = [];
  for (const rg of rings) {
    const tilt = doc.createNode(`${rg.id}_Tilt`).setRotation(rg.tilt);
    root.addChild(tilt);
    const spin = doc.createNode(`${rg.id}_Spin`);
    tilt.addChild(spin);
    spinNodes.push({ node: spin, revs: rg.revs, dir: rg.dir });

    const prof = roundedProfile(rg.R, rg.w, rg.h, rg.r, Q.profArc);
    addNode(spin, `${rg.id}_Band`, toMesh(`${rg.id}_Band`, sweep(prof, Q.ringSeg, 2), rg.mat));

    const t = rg.ticks;
    const radialStart = t.outward ? rg.R + rg.w / 2 : rg.R - t.longLen / 2;
    const tg = tickMarks({
      radialStart: t.outward ? radialStart : rg.R - rg.w / 2 + 0.006,
      count: t.count, longEvery: t.longEvery,
      shortLen: t.shortLen, longLen: t.longLen, wid: t.wid, hgt: t.hgt || rg.h * 0.9,
      y0: t.hgt ? rg.h / 2 + t.hgt / 2 - 0.0005 : 0,
    });
    addNode(spin, `${rg.id}_Ticks`, toMesh(`${rg.id}_Ticks`, tg, t.mat));

    rg.sats.forEach((s, i) => {
      const a = (s.a * Math.PI) / 180;
      const sg = new THREE.SphereGeometry(s.r, Q.satW, Q.satH);
      addNode(spin, `${rg.id}_Sat${i + 1}`, toMesh(`${rg.id}_Sat${i + 1}`, sg, s.mat),
        [rg.R * Math.sin(a), 0, rg.R * Math.cos(a)]);
    });
  }

  // 6. idle animation clip: every ring spins around its own axis, loops seamlessly in 120 s
  {
    const DUR = 120;
    const anim = doc.createAnimation('IdleOrbit');
    for (const { node, revs, dir } of spinNodes) {
      const steps = 4 * revs; // a key every 90 degrees keeps quaternion interpolation exact
      const times = new Float32Array(steps + 1);
      const quats = new Float32Array((steps + 1) * 4);
      for (let k = 0; k <= steps; k++) {
        times[k] = (k / steps) * DUR;
        const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir * (k / steps) * revs * Math.PI * 2);
        quats.set(q.toArray(), k * 4);
      }
      const sampler = doc.createAnimationSampler()
        .setInput(accessor(times, 'SCALAR')).setOutput(accessor(quats, 'VEC4')).setInterpolation('LINEAR');
      const channel = doc.createAnimationChannel().setTargetNode(node).setTargetPath('rotation').setSampler(sampler);
      anim.addSampler(sampler).addChannel(channel);
    }
  }

  root.setExtras({
    name: `Glass Orbit Core (${name})`,
    unit: 'Glass shell radius = 1.0. Whole model fits in a sphere of radius ~2.0.',
    palette: PALETTE,
    scrollGradient: {
      material: 'M_InnerOrb_Gradient',
      textures: ['baseColorTexture', 'emissiveTexture'],
      how: 'Texture wraps (REPEAT) and the ramp loops seamlessly. Animate texture.offset.y from 0 to 1 across the page.',
    },
    animateByScroll: ['RingA_Spin', 'RingB_Spin', 'RingC_Spin'],
    suggestedCamera: { fov: 35, position: [0, 0.35, 7.0] },
  });

  return { doc, stats: { nodes: lat.nodeCount, struts: lat.strutCount } };
}

// ---------------------------------------------------------------- write + optimize + validate
function countTris(doc) {
  let tris = 0, verts = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      verts += prim.getAttribute('POSITION').getCount();
      tris += prim.getIndices().getCount() / 3;
    }
  }
  return { tris, verts };
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

  const report = [];
  const jobs = [
    { name: 'HD', q: QUALITY.HD, file: 'orbit-core-hd.glb', compress: true, quantBits: { normal: 12 } },
    { name: 'HD-raw', q: QUALITY.HD, file: 'orbit-core-hd-uncompressed.glb', compress: false },
    { name: 'LITE', q: QUALITY.LITE, file: 'orbit-core-lite.glb', compress: true, quantBits: { normal: 10 } },
  ];

  for (const job of jobs) {
    const { doc } = await build(job.name, job.q);
    const counts = countTris(doc);
    if (job.compress) {
      await doc.transform(
        dedup(), prune(),
        quantize({ quantizePosition: 14, quantizeNormal: job.quantBits.normal, quantizeTexcoord: 14 }),
        meshopt({ encoder: MeshoptEncoder, level: 'high' }),
      );
    } else {
      await doc.transform(dedup(), prune());
    }
    const glb = await io.writeBinary(doc);
    await fs.writeFile(path.join(OUT, job.file), glb);

    const v = await validator.validateBytes(new Uint8Array(glb), { uri: job.file });
    report.push({
      file: job.file,
      sizeMB: +(glb.byteLength / 1048576).toFixed(2),
      triangles: counts.tris, vertices: counts.verts,
      validator: { errors: v.issues.numErrors, warnings: v.issues.numWarnings, infos: v.issues.numInfos },
      messages: v.issues.messages.filter((m) => m.severity <= 1).slice(0, 8).map((m) => `${m.code}: ${m.message} @ ${m.pointer}`),
    });
  }
  await fs.writeFile(path.join(OUT, 'build-report.json'), JSON.stringify(report, null, 2));
  console.info(JSON.stringify(report, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); });
