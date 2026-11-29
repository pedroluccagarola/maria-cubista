// Cenário de Santos em código: pedaços ("chunks") de 40m mesclados numa malha só,
// mais marcos especiais (Praça da Independência, canais, Praiamar, Rebouças...).
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, mulberry, signTex, canvasTex, roundRect, starShapeGeo, heartShapeGeo, playShapeGeo, triGeo } from './util.js';

export const CHUNK = 40;
export const STAR = starShapeGeo(0.25);
export const LIGHTS = ['#ff4d4d', '#ffd34d', '#4dff88', '#4dc3ff', '#ff7fe0', '#ffffff'];
export const plane = (b, x0, x1, z0, z1, color, y = 0, layer = 0) => b.add(G.plane, color, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, sx: Math.abs(x1 - x0), sy: Math.abs(z1 - z0), rx: -Math.PI / 2 }, layer);

// ---------- Peças ----------
export function building(b, x, z, w, d, h, color, rnd, { tilt = 0, face = 1, roof = '#8a8f99', lit = 0.45, awning = null } = {}) {
  const M = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationZ(tilt));
  b.add(G.box, color, { matrix: M, y: h / 2, sx: w, sy: h, sz: d });
  b.add(G.box, roof, { matrix: M, y: h + 0.15, sx: w + 0.2, sy: 0.3, sz: d + 0.2 });
  if (rnd() < 0.5) b.add(G.box, '#d9dde3', { matrix: M, y: h + 0.6, x: (rnd() - 0.5) * w * 0.5, sx: 1.2, sy: 0.9, sz: 1.2 }); // caixa d'água
  const floors = Math.floor((h - 1.5) / 2.2), cols = Math.max(1, Math.floor(d / 2.2));
  const fx = face * (w / 2 + 0.03);
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const zz = -d / 2 + (c + 0.5) * d / cols, yy = 2.6 + f * 2.2;
    const on = rnd() < lit;
    b.add(G.box, on ? (rnd() < 0.8 ? '#ffe6a3' : '#ffb3d9') : '#4a5a78', { matrix: M, x: fx, y: yy, z: zz, sx: 0.06, sy: 1.1, sz: 1.0 }, on ? 1 : 0);
    if (f % 2 === 0 && rnd() < 0.5) b.add(G.box, '#ffffff', { matrix: M, x: fx + face * 0.25, y: yy - 0.7, z: zz, sx: 0.5, sy: 0.12, sz: 1.3 }); // sacada
  }
  // térreo / lojinha
  b.add(G.box, awning ? '#fff4e0' : '#cfd3da', { matrix: M, x: fx * 0.98, y: 1.0, sx: 0.08, sy: 2.0, sz: d * 0.9 });
  if (awning) b.add(G.box, awning, { matrix: M, x: fx + face * 0.6, y: 2.2, sx: 1.2, sy: 0.12, sz: d * 0.85, rz: -face * 0.25 });
}
export function lamp(b, x, z, rnd, xmas = true, face = 1) {
  b.add(G.cylLo, '#3d4250', { x, y: 2.5, z, sx: 0.16, sy: 5, sz: 0.16 });
  b.add(G.box, '#3d4250', { x: x - face * 0.6, y: 4.95, z, sx: 1.3, sy: 0.1, sz: 0.1 });
  b.glow(G.sphLo, '#fff2c0', { x: x - face * 1.2, y: 4.8, z, sx: 0.45, sy: 0.25, sz: 0.45 });
  if (xmas) {
    const k = Math.floor(rnd() * 3);
    if (k === 0) b.twinkle(STAR, '#ffe14d', { x, y: 3.6, z, s: 1.3, ry: Math.PI / 2 });
    else if (k === 1) { b.twinkle(G.cone, '#ffd34d', { x, y: 3.5, z, sx: 0.7, sy: 0.8, sz: 0.7 }); b.twinkle(G.sphLo, '#ff4d4d', { x, y: 3.05, z, s: 0.2 }); }
    else { b.twinkle(G.torus, '#4dff88', { x, y: 3.6, z, s: 1.1, ry: Math.PI / 2 }); b.twinkle(G.sphLo, '#ff4d4d', { x, y: 3.25, z, s: 0.22 }); }
  }
}
export function palm(b, x, z, rnd, lights = false) {
  const h = 5 + rnd() * 2.5, lean = (rnd() - 0.5) * 0.5;
  for (let i = 0; i < 6; i++) { const t = i / 6; b.add(G.cylLo, i % 2 ? '#8b6a43' : '#9c7a50', { x: x + lean * t * t * 2, y: t * h + h / 12, z, sx: 0.36 - t * 0.12, sy: h / 6 + 0.05, sz: 0.36 - t * 0.12, rz: -lean * t }); }
  const tx = x + lean * 2, ty = h;
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + rnd();
    b.add(G.cone, i % 2 ? '#2f9e44' : '#3cb553', { x: tx + Math.cos(a) * 1.0, y: ty - 0.25, z: z + Math.sin(a) * 1.0, sx: 0.5, sy: 2.4, sz: 0.12, rz: Math.PI / 2 - 0.35, ry: -a, rx: 0 });
  }
  b.add(G.sph, '#3cb553', { x: tx, y: ty, z, s: 0.6 });
  for (let i = 0; i < 3; i++) b.add(G.sphLo, '#6b4a26', { x: tx + Math.cos(i * 2) * 0.25, y: ty - 0.35, z: z + Math.sin(i * 2) * 0.25, s: 0.28 });
  if (lights) for (let i = 0; i < 9; i++) { const t = i / 9; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + lean * t * t * 2 + Math.cos(i * 1.7) * 0.22, y: 0.6 + t * (h - 1), z: z + Math.sin(i * 1.7) * 0.22, s: 0.16 }); }
}
export function roundTree(b, x, z, rnd, lights = true, s = 1) {
  b.add(G.cylLo, '#6e4a2c', { x, y: 1.2 * s, z, sx: 0.32 * s, sy: 2.4 * s, sz: 0.32 * s });
  const g = ['#2f8f3a', '#38a047', '#2a7f33'];
  for (let i = 0; i < 4; i++) b.add(G.ico1, g[i % 3], { x: x + (rnd() - 0.5) * 1.2 * s, y: (2.8 + rnd() * 1.1) * s, z: z + (rnd() - 0.5) * 1.2 * s, s: (1.6 + rnd() * 0.8) * s });
  if (lights) for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 1.15 * s; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + Math.cos(a) * r, y: (2.4 + (i % 5) * 0.4) * s, z: z + Math.sin(a) * r, s: 0.16 }); }
}
export function xmasTree(b, x, z, s = 1, y = 0) {
  b.add(G.cyl, '#6e4a2c', { x, y: y + 0.4 * s, z, sx: 0.5 * s, sy: 0.8 * s, sz: 0.5 * s });
  for (let i = 0; i < 4; i++) b.add(G.cone, i % 2 ? '#1f9e4a' : '#24b257', { x, y: y + (1.4 + i * 1.0) * s, z, sx: (3.6 - i * 0.75) * s, sy: 1.8 * s, sz: (3.6 - i * 0.75) * s });
  b.glow(STAR, '#ffe14d', { x, y: y + 5.3 * s, z, s: 1.1 * s, ry: Math.PI / 2 });
  for (let i = 0; i < 34; i++) { const h = i / 34, a = i * 2.3, r = (1.7 - h * 1.4) * s; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + Math.cos(a) * r, y: y + (0.9 + h * 3.9) * s, z: z + Math.sin(a) * r, s: 0.2 * s }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.3; giftDeco(b, x + Math.cos(a) * 1.9 * s, z + Math.sin(a) * 1.9 * s, 0.5 + (i % 3) * 0.2, ['#e0202a', '#3fb8ff', '#ffd34d', '#ff4fa3', '#9ee21f'][i], y); }
}
export function giftDeco(b, x, z, s, c, y = 0) {
  b.add(G.box, c, { x, y: y + s / 2, z, s });
  b.add(G.box, '#ffffff', { x, y: y + s / 2, z, sx: s * 1.02, sy: s * 1.02, sz: s * 0.2 });
  b.add(G.box, '#ffffff', { x, y: y + s / 2, z, sx: s * 0.2, sy: s * 1.02, sz: s * 1.02 });
}
export function busStop(b, x, z, face = 1) {
  b.add(G.box, '#c9ced6', { x, y: 2.5, z, sx: 1.6, sy: 0.12, sz: 3.6 });
  b.add(G.box, '#9aa3ad', { x: x + face * 0.7, y: 1.25, z: z - 1.6, sx: 0.12, sy: 2.5, sz: 0.12 });
  b.add(G.box, '#9aa3ad', { x: x + face * 0.7, y: 1.25, z: z + 1.6, sx: 0.12, sy: 2.5, sz: 0.12 });
  b.add(G.box, '#bfe3ff', { x: x + face * 0.72, y: 1.4, z, sx: 0.05, sy: 1.8, sz: 3.2 });
  b.glow(G.box, '#ff8ac4', { x: x + face * 0.68, y: 1.4, z: z - 1.2, sx: 0.04, sy: 1.6, sz: 1.0 });
  b.add(G.box, '#6b7380', { x: x + face * 0.3, y: 0.5, z, sx: 0.5, sy: 0.1, sz: 2.4 });
  b.add(G.cylLo, '#9aa3ad', { x: x - face * 0.7, y: 1.5, z: z + 2.2, sx: 0.08, sy: 3, sz: 0.08 });
  b.add(G.box, '#2a7fe0', { x: x - face * 0.7, y: 2.9, z: z + 2.2, sx: 0.05, sy: 0.5, sz: 0.5 });
  b.add(G.box, '#ffffff', { x: x - face * 0.68, y: 2.95, z: z + 2.2, sx: 0.05, sy: 0.12, sz: 0.3 });
}
export function banca(b, x, z, face = 1) {
  b.add(G.box, '#1e7a3c', { x, y: 1.3, z, sx: 2.2, sy: 2.6, sz: 2.6 });
  b.add(G.box, '#155c2c', { x, y: 2.75, z, sx: 2.6, sy: 0.3, sz: 3.0 });
  b.add(G.box, '#ffd34d', { x: x - face * 1.12, y: 2.45, z, sx: 0.05, sy: 0.35, sz: 2.2 });
  const cs = ['#ff4fa3', '#3fb8ff', '#ffd34d', '#e0202a', '#9ee21f', '#ffffff'];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) b.add(G.box, cs[(r * 4 + c) % 6], { x: x - face * 1.13, y: 0.8 + r * 0.45, z: z - 0.9 + c * 0.6, sx: 0.04, sy: 0.38, sz: 0.48 });
  for (let i = 0; i < 8; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x - face * 1.25, y: 2.6, z: z - 1.4 + i * 0.4, s: 0.13 });
}
export function kiosk(b, x, z) {
  b.add(G.cyl, '#ffffff', { x, y: 0.6, z, sx: 2.6, sy: 1.2, sz: 2.6 });
  b.add(G.cyl, '#3fb8ff', { x, y: 1.15, z, sx: 2.7, sy: 0.12, sz: 2.7 });
  b.add(G.cylLo, '#d9d9d9', { x, y: 1.9, z, sx: 0.15, sy: 1.6, sz: 0.15 });
  b.add(G.cone, '#e8c27a', { x, y: 3.0, z, sx: 4.0, sy: 1.0, sz: 4.0 });
  b.add(G.cone, '#d6a95a', { x, y: 3.45, z, sx: 1.5, sy: 0.5, sz: 1.5 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + Math.cos(a) * 1.95, y: 2.5, z: z + Math.sin(a) * 1.95, s: 0.16 }); }
  b.add(G.cylLo, '#e0202a', { x: x + 2, y: 0.4, z: z + 1, sx: 0.5, sy: 0.8, sz: 0.5 }); // banquinho
}
export function bench(b, x, z) {
  b.add(G.box, '#b07a45', { x, y: 0.5, z, sx: 0.5, sy: 0.08, sz: 1.8 });
  b.add(G.box, '#b07a45', { x: x + 0.22, y: 0.85, z, sx: 0.08, sy: 0.5, sz: 1.8 });
  b.add(G.box, '#555', { x, y: 0.25, z: z - 0.7, sx: 0.4, sy: 0.5, sz: 0.08 });
  b.add(G.box, '#555', { x, y: 0.25, z: z + 0.7, sx: 0.4, sy: 0.5, sz: 0.08 });
}
export function car(b, x, z, c, ry = 0) {
  const M = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(ry));
  b.add(G.box, c, { matrix: M, y: 0.6, sx: 1.7, sy: 0.6, sz: 3.6 });
  b.add(G.box, c, { matrix: M, y: 1.1, z: 0.2, sx: 1.5, sy: 0.55, sz: 1.9 });
  b.add(G.box, '#9fd3ff', { matrix: M, y: 1.1, z: 0.2, sx: 1.52, sy: 0.4, sz: 1.6 });
  for (const [wx, wz] of [[0.8, 1.1], [-0.8, 1.1], [0.8, -1.1], [-0.8, -1.1]]) b.add(G.cylLo, '#222', { matrix: M, x: wx, y: 0.32, z: wz, sx: 0.6, sy: 0.25, sz: 0.6, rz: Math.PI / 2 });
  b.glow(G.box, '#fff6c8', { matrix: M, y: 0.62, z: 1.81, sx: 1.3, sy: 0.16, sz: 0.04 });
  b.glow(G.box, '#ff3030', { matrix: M, y: 0.65, z: -1.81, sx: 1.3, sy: 0.14, sz: 0.04 });
}
export function hedge(b, x, z, len, flowers = true, rnd = Math.random) {
  b.add(G.box, '#2f8a3a', { x, y: 0.4, z, sx: 1.0, sy: 0.8, sz: len });
  b.add(G.box, '#38a047', { x, y: 0.82, z, sx: 0.9, sy: 0.1, sz: len - 0.2 });
  if (flowers) for (let i = 0; i < len * 1.2; i++) b.add(G.sphLo, ['#ff4fa3', '#ffd34d', '#ffffff', '#e0202a', '#b46bff'][i % 5], { x: x + (rnd() - 0.5) * 0.8, y: 0.9, z: z - len / 2 + rnd() * len, s: 0.22 });
}
export function containers(b, x, z, rnd) {
  const cs = ['#d9402b', '#2a6fd1', '#f2b632', '#2f9e5a', '#e8e8e8', '#8a4fd1', '#e86a1f'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 1 + Math.floor(rnd() * 3); j++) {
    const c = cs[Math.floor(rnd() * cs.length)];
    b.add(G.box, c, { x: x + (rnd() - 0.5) * 0.3, y: 1.3 + j * 2.6, z: z + i * 6.2, sx: 2.5, sy: 2.5, sz: 6 });
    b.add(G.box, '#3a3a3a', { x: x + 1.27, y: 1.3 + j * 2.6, z: z + i * 6.2, sx: 0.02, sy: 2.1, sz: 0.1 });
  }
}
export function crane(b, x, z, c = '#d9402b') {
  for (const dz of [-3, 3]) for (const dx of [-3, 3]) b.add(G.box, c, { x: x + dx, y: 8, z: z + dz, sx: 0.6, sy: 16, sz: 0.6 });
  b.add(G.box, c, { x, y: 16, z, sx: 7, sy: 1.2, sz: 7 });
  b.add(G.box, '#f2f2f2', { x: x + 8, y: 19, z, sx: 32, sy: 1.0, sz: 1.4 });
  b.add(G.box, c, { x: x - 2, y: 21, z, sx: 3, sy: 4, sz: 2 });
  b.add(G.box, '#f2f2f2', { x: x + 2, y: 18, z, sx: 2.5, sy: 1.4, sz: 2.4 });
  b.glow(G.sphLo, '#ff3030', { x: x + 23, y: 19.8, z, s: 0.6 });
  b.glow(G.sphLo, '#ff3030', { x: x - 2, y: 23.3, z, s: 0.6 });
}
export function ship(b, x, z, len = 70, hull = '#1e2a3a', rnd = Math.random) {
  b.add(G.box, hull, { x, y: 3, z, sx: 11, sy: 6, sz: len });
  b.add(G.cone, hull, { x, y: 3, z: z - len / 2 - 4, sx: 11, sy: 8, sz: 6, rx: -Math.PI / 2, s: 1 });
  b.add(G.box, '#b52626', { x, y: 0.6, z, sx: 11.2, sy: 1.2, sz: len + 0.2 });
  b.add(G.box, '#f2f2f2', { x, y: 10, z: z + len / 2 - 6, sx: 10, sy: 8, sz: 7 });
  b.add(G.box, '#e0a020', { x, y: 15, z: z + len / 2 - 6, sx: 2, sy: 3, sz: 2 });
  for (let i = 0; i < 10; i++) b.glow(G.box, '#ffe6a3', { x: x - 5.05, y: 8 + (i % 3) * 2, z: z + len / 2 - 9 + Math.floor(i / 3) * 1.8, sx: 0.06, sy: 0.6, sz: 0.9 });
  const cs = ['#d9402b', '#2a6fd1', '#f2b632', '#2f9e5a', '#e86a1f', '#8a4fd1'];
  for (let i = 0; i < Math.floor(len / 7); i++) for (let j = 0; j < 2; j++) b.add(G.box, cs[Math.floor(rnd() * 6)], { x, y: 7.2 + j * 2.5, z: z - len / 2 + 4 + i * 6.3, sx: 9.5, sy: 2.4, sz: 6 });
}
export function fenceLine(b, x, z0, z1, c = '#9aa3ad') {
  b.add(G.box, c, { x, y: 1.1, z: (z0 + z1) / 2, sx: 0.1, sy: 0.1, sz: Math.abs(z1 - z0) });
  b.add(G.box, c, { x, y: 0.5, z: (z0 + z1) / 2, sx: 0.1, sy: 0.1, sz: Math.abs(z1 - z0) });
  for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z += 2.5) b.add(G.box, c, { x, y: 0.6, z, sx: 0.12, sy: 1.2, sz: 0.12 });
}
// guirlanda de luzes atravessando a rua (decorativa, alta)
export function lightArch(b, z, w = 14, y = 6.5) {
  b.add(G.cylLo, '#444', { x: -w / 2, y: y / 2, z, sx: 0.15, sy: y, sz: 0.15 });
  b.add(G.cylLo, '#444', { x: w / 2, y: y / 2, z, sx: 0.15, sy: y, sz: 0.15 });
  for (let i = 0; i <= 22; i++) { const t = i / 22, xx = -w / 2 + t * w, yy = y - Math.sin(t * Math.PI) * 0.9; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: xx, y: yy, z, s: 0.22 }); }
  b.twinkle(STAR, '#ffe14d', { y: y - 0.6, z, s: 2.2 });
}
function sandAndSea(b, z0, z1, xSand = 16, rnd) {
  plane(b, xSand, xSand + 12, z0, z1, '#f0d9a8', -0.02);
  plane(b, xSand + 12, xSand + 13.5, z0, z1, '#e2c792', -0.04);
  for (let i = 0; i < 3; i++) b.add(G.box, '#ffffff', { x: xSand + 13.2 + i * 2.5, y: -0.25, z: (z0 + z1) / 2 + (rnd() - 0.5) * 8, sx: 0.4, sy: 0.05, sz: Math.abs(z1 - z0) * 0.6 }, 1);
}

// ---------- Fundos de trecho (chunks) ----------
// Cada função recebe (b, rnd, extras) e preenche z de 0 a -40.
const Z0 = 0, Z1 = -CHUNK;
export function streetBase(b, rnd, { left = 'sidewalk', right = 'sidewalk', track = '#5a5f6b' } = {}) {
  plane(b, -4.2, 4.2, Z0, Z1, track);
  for (let z = -2; z > Z1; z -= 6) { b.add(G.box, '#f4f4f4', { x: -1.1, y: 0.01, z, sx: 0.12, sy: 0.02, sz: 2.4 }); b.add(G.box, '#f4f4f4', { x: 1.1, y: 0.01, z, sx: 0.12, sy: 0.02, sz: 2.4 }); }
  b.add(G.box, '#ffd34d', { x: -4.1, y: 0.01, z: -20, sx: 0.12, sy: 0.02, sz: 40 });
  b.add(G.box, '#ffffff', { x: 4.1, y: 0.01, z: -20, sx: 0.12, sy: 0.02, sz: 40 });
  for (const s of [-1, 1]) { b.add(G.box, '#c9c3bb', { x: s * 4.35, y: 0.1, z: -20, sx: 0.3, sy: 0.2, sz: 40 }); }
  if (right === 'sidewalk') plane(b, 4.5, 9, Z0, Z1, '#d8d0c4', 0.12);
  if (left === 'sidewalk') plane(b, -9, -4.5, Z0, Z1, '#d8d0c4', 0.12);
}
export const THEMES = {};
// T1a — Saboó / Av. Martins Fontes: porto à esquerda, casinhas e prédios à direita
THEMES.porto = (b, rnd) => {
  streetBase(b, rnd);
  plane(b, -60, -9, Z0, Z1, '#7d8794', 0.02); // cais
  plane(b, -140, -60, Z0, Z1, '#1f5a7a', -0.3); // água do porto
  fenceLine(b, -9.3, Z0, Z1);
  for (let i = 0; i < 2; i++) containers(b, -14 - rnd() * 8, -6 - i * 22 - rnd() * 4, rnd);
  if (rnd() < 0.7) crane(b, -30 - rnd() * 10, -10 - rnd() * 20, rnd() < 0.5 ? '#d9402b' : '#2a6fd1');
  if (rnd() < 0.5) ship(b, -72, -20, 60 + rnd() * 30, ['#1e2a3a', '#7a1f1f', '#1f3f7a'][Math.floor(rnd() * 3)], rnd);
  for (let z = -4; z > Z1; z -= 13) lamp(b, 5.1, z, rnd, true, 1);
  let z = -1;
  while (z > Z1 + 4) {
    const w = 6 + rnd() * 3, d = 5 + rnd() * 5, h = 3 + rnd() * (rnd() < 0.4 ? 14 : 4);
    building(b, 10.5 + w / 2, z - d / 2, w, d, h, ['#f2c6a0', '#ffe0a3', '#b8e0d2', '#f7b2bd', '#d6c8ff', '#fff3d6'][Math.floor(rnd() * 6)], rnd, { face: -1, awning: rnd() < 0.4 ? ['#e0202a', '#1f9e4a', '#3fb8ff'][Math.floor(rnd() * 3)] : null });
    z -= d + 0.6;
  }
  if (rnd() < 0.5) roundTree(b, 7.6, -20 + rnd() * 8, rnd, true, 0.9);
  if (rnd() < 0.4) busStop(b, 7.4, -30, -1); else if (rnd() < 0.5) banca(b, 7.3, -32, 1);
};
// T1b / T2 — Av. Ana Costa e Gonzaga: prédios dos dois lados, canteiro central com palmeiras
THEMES.avenida = (b, rnd, ex = {}) => {
  plane(b, -130, 130, Z0, Z1, '#8f897c', -0.04);
  streetBase(b, rnd);
  plane(b, -11, -9, Z0, Z1, '#3aa047', 0.15); // canteiro central
  plane(b, -20, -11, Z0, Z1, '#5a5f6b', 0.0);
  plane(b, -26, -20, Z0, Z1, '#d8d0c4', 0.12);
  for (let z = -6; z > Z1; z -= 14) palm(b, -10, z, rnd, true);
  for (let z = -3; z > Z1; z -= 13) lamp(b, 5.1, z, rnd, true, 1);
  for (const side of [1, -1]) {
    let z = -0.5; const x0 = side > 0 ? 10 : -27;
    while (z > Z1 + 3) {
      const w = 7 + rnd() * 4, d = 6 + rnd() * 6, h = 6 + rnd() * 22;
      building(b, x0 + side * w / 2, z - d / 2, w, d, h, ['#f4efe6', '#e8d5c0', '#cfe3f2', '#f2d0d8', '#e0e6d2', '#fff7e8', '#d8d2f0'][Math.floor(rnd() * 7)], rnd, { face: -side, awning: ex.shops && rnd() < 0.8 ? ['#e0202a', '#1f9e4a', '#ff4fa3', '#3fb8ff', '#ffd34d'][Math.floor(rnd() * 5)] : null, lit: 0.55 });
      z -= d + 0.5;
    }
  }
  if (ex.arches) lightArch(b, -20, 9.4, 6.8);
  if (rnd() < 0.5) busStop(b, 7.4, -24, -1); else banca(b, 7.3, -26, 1);
  if (rnd() < 0.6) roundTree(b, 7.8, -12, rnd, true, 0.85);
};
// T3/T4 — Orla: avenida e prédios (alguns tortos!) à esquerda, jardim, areia e mar à direita
THEMES.orla = (b, rnd, ex = {}) => {
  // pista = ciclovia/calçadão
  plane(b, -4.2, 4.2, Z0, Z1, '#c7b9b0');
  for (let z = -2; z > Z1; z -= 6) { b.add(G.box, '#ffffff', { x: -1.1, y: 0.01, z, sx: 0.12, sy: 0.02, sz: 2.4 }); b.add(G.box, '#ffffff', { x: 1.1, y: 0.01, z, sx: 0.12, sy: 0.02, sz: 2.4 }); }
  for (const s of [-1, 1]) b.add(G.box, '#e8e2da', { x: s * 4.3, y: 0.08, z: -20, sx: 0.3, sy: 0.16, sz: 40 });
  // jardim da orla (o maior jardim de praia do mundo!)
  plane(b, 4.45, 16, Z0, Z1, '#46a84f', 0.03);
  for (let z = -3; z > Z1; z -= 10) { hedge(b, 7.5, z - 2, 6, true, rnd); hedge(b, 12.5, z - 6, 5, true, rnd); }
  for (let z = -8; z > Z1; z -= 16) palm(b, 10 + rnd() * 2, z, rnd, rnd() < 0.6);
  for (let z = -1; z > Z1; z -= 20) lamp(b, 5.2, z, rnd, true, 1);
  if (rnd() < 0.5) bench(b, 5.3, -14);
  sandAndSea(b, Z0, Z1, 16, rnd);
  // avenida da praia + prédios
  plane(b, -15, -4.45, Z0, Z1, '#5a5f6b', 0.0);
  for (let z = -4; z > Z1; z -= 9) b.add(G.box, '#f4f4f4', { x: -9.7, y: 0.01, z, sx: 0.15, sy: 0.02, sz: 3 });
  plane(b, -19, -15, Z0, Z1, '#d8d0c4', 0.12);
  let z = -0.5;
  while (z > Z1 + 3) {
    const w = 8 + rnd() * 5, d = 8 + rnd() * 6, h = 14 + rnd() * 24;
    const tilt = (ex.tortos || rnd() < 0.18) ? (rnd() < 0.5 ? 1 : -1) * (0.035 + rnd() * 0.04) : 0;
    building(b, -20 - w / 2, z - d / 2, w, d, h, ['#f4efe6', '#e8d5c0', '#cfe3f2', '#f2d0d8', '#e0e6d2', '#fff7e8', '#d8d2f0', '#ffd9b3'][Math.floor(rnd() * 8)], rnd, { face: 1, tilt, lit: 0.55 });
    z -= d + 1.5;
  }
  for (let z2 = -10; z2 > Z1; z2 -= 20) lamp(b, -16, z2, rnd, true, -1);
  if (ex.kiosk !== false && rnd() < 0.45) kiosk(b, 18.5, -20);
};
// T5 — Ponta da Praia: mar do canal do porto bem pertinho, Guarujá do outro lado
THEMES.ponta = (b, rnd) => {
  THEMES.orla(b, rnd, { kiosk: false });
  // margem do Guarujá ao fundo
  plane(b, 120, 220, Z0, Z1, '#2f6b45', 0.5);
  if (rnd() < 0.5) crane(b, 125, -20, '#2a6fd1');
  for (let i = 0; i < 3; i++) b.glow(G.box, '#ffe6a3', { x: 121, y: 1.5 + i * 1.2, z: -6 - i * 12, sx: 0.4, sy: 0.6, sz: 2 });
};

// ---------- Marcos especiais (chunks) ----------
export const SPECIAL = {};
// Porta do prédio da Maria — Rua Flamínio Levy, 333 (Saboó)
SPECIAL.casa = (b, rnd, g) => {
  const r = mulberry(7);
  streetBase(b, r);
  plane(b, -60, -9, Z0, Z1, '#7d8794', 0.02); plane(b, -140, -60, Z0, Z1, '#1f5a7a', -0.3);
  fenceLine(b, -9.3, Z0, Z1);
  containers(b, -15, -8, r); crane(b, -32, -20, '#2a6fd1');
  for (let z = -6; z > Z1; z -= 13) lamp(b, 5.1, z, r, true, 1);
  // prédio da Maria (porta logo à frente do início)
  const dz = -24;
  b.add(G.box, '#f2e2c4', { x: 13.5, y: 8, z: dz, sx: 9, sy: 16, sz: 13 });
  b.add(G.box, '#c9a57a', { x: 13.5, y: 16.2, z: dz, sx: 9.3, sy: 0.4, sz: 13.3 });
  b.add(G.box, '#a8643a', { x: 8.95, y: 1.3, z: dz, sx: 0.12, sy: 2.6, sz: 2.4 });
  b.glow(G.box, '#ffe6a3', { x: 8.93, y: 1.3, z: dz, sx: 0.06, sy: 2.2, sz: 0.5 });
  b.add(G.box, '#7a4a2a', { x: 8.6, y: 2.8, z: dz, sx: 0.9, sy: 0.15, sz: 3.4 });
  b.add(G.box, '#cfc3b0', { x: 8.0, y: 0.2, z: dz, sx: 2, sy: 0.15, sz: 3 });
  for (let i = 0; i < 10; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: 8.15, y: 2.95, z: dz - 1.6 + i * 0.35, s: 0.15 });
  for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) { const on = (f + c) % 3 === 0; b.add(G.box, on ? '#ffe6a3' : '#4a5a78', { x: 8.95, y: 4 + f * 2.1, z: dz - 4.5 + c * 3, sx: 0.06, sy: 1.1, sz: 1.2 }, on ? 1 : 0); }
  xmasTree(b, 7.3, dz + 3.2, 0.42, 0.12);
  giftDeco(b, 7.0, dz - 2.6, 0.5, '#e0202a', 0.12);
  for (const [z, h, c] of [[-6, 7, '#b8e0d2'], [-12, 5, '#f7b2bd'], [-36, 9, '#d6c8ff']]) building(b, 13.5, z, 8, 5, h, c, r, { face: -1 });
  const t = signTex(['Rua Flamínio Levy, 333'], { w: 512, h: 128, bg: '#1d5fa8', size: 48 });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(8.85, 3.6, dz); s.rotation.y = -Math.PI / 2; g.add(s);
  addStreetSign(g, 'Saboó · Santos', -5.6, -10, '#1f7a3c');
};
// Monte Serrat ao fundo (morro com capela e bondinho)
SPECIAL.serrat = (b, rnd, g) => {
  THEMES.porto(b, rnd);
  b.add(G.ico1, '#3f7f3f', { x: 75, y: 4, z: -20, sx: 90, sy: 55, sz: 70 }, 0);
  b.add(G.ico1, '#4c9147', { x: 60, y: 0, z: -40, sx: 50, sy: 28, sz: 40 });
  b.add(G.box, '#ffffff', { x: 62, y: 29, z: -22, sx: 6, sy: 4, sz: 9 });
  b.add(G.cone, '#d9d9d9', { x: 62, y: 32.5, z: -22, sx: 5, sy: 3, sz: 9 });
  b.add(G.box, '#ffffff', { x: 62, y: 33, z: -17, sx: 1.6, sy: 7, sz: 1.6 });
  b.glow(G.box, '#ffe6a3', { x: 58.9, y: 29, z: -22, sx: 0.1, sy: 1.5, sz: 1.2 });
  for (let i = 0; i < 12; i++) b.add(G.box, '#7a5a3a', { x: 20 + i * 3.4, y: 2 + i * 2.2, z: -24, sx: 3.6, sy: 0.3, sz: 0.6, rz: 0.57 });
  b.add(G.box, '#e0202a', { x: 40, y: 15.5, z: -24, sx: 3, sy: 1.8, sz: 1.4, rz: 0.57 });
  addStreetSign(g, 'Monte Serrat ↗', 5.6, -6, '#1f7a3c');
};
// VLT e bonde turístico
SPECIAL.anacosta = (b, rnd, g) => { THEMES.avenida(b, rnd, {}); addStreetSign(g, 'Av. Ana Costa', 5.6, -4, '#1f7a3c'); };
SPECIAL.gonzagaSign = (b, rnd, g) => { THEMES.avenida(b, rnd, { shops: true, arches: true }); addStreetSign(g, 'Gonzaga', 5.6, -4, '#1f7a3c'); };
// Praça da Independência: monumento + casinha do Papai Noel
SPECIAL.praca = (b, rnd, g) => {
  streetBase(b, rnd, { right: 'none' });
  plane(b, 4.5, 40, Z0, Z1, '#d8cbb8', 0.1);
  plane(b, 9, 30, -6, -34, '#4a9e4f', 0.14);
  // monumento à Independência: base, colunas e figura no topo
  const mx = 19, mz = -20;
  b.add(G.box, '#b9b2a6', { x: mx, y: 1, z: mz, sx: 9, sy: 2, sz: 9 });
  b.add(G.box, '#c9c2b6', { x: mx, y: 3.5, z: mz, sx: 6, sy: 3, sz: 6 });
  b.add(G.cyl, '#d8d1c4', { x: mx, y: 10, z: mz, sx: 2.2, sy: 11, sz: 2.2 });
  b.add(G.cyl, '#b9b2a6', { x: mx, y: 15.8, z: mz, sx: 3, sy: 0.8, sz: 3 });
  b.add(G.sph, '#6f7d6a', { x: mx, y: 17.3, z: mz, sx: 1.1, sy: 2.2, sz: 1.1 });
  b.add(G.sph, '#6f7d6a', { x: mx, y: 18.8, z: mz, s: 0.8 });
  b.add(G.box, '#6f7d6a', { x: mx - 0.6, y: 18.6, z: mz, sx: 0.3, sy: 2.2, sz: 0.3, rz: 0.4 });
  for (const [dx, dz] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) b.add(G.sph, '#6f7d6a', { x: mx + dx, y: 2.8, z: mz + dz, sx: 1, sy: 1.6, sz: 1 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: mx + Math.cos(a) * 5, y: 2.2, z: mz + Math.sin(a) * 5, s: 0.22 }); }
  for (let i = 0; i < 24; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: mx + Math.cos(i * 0.9) * 1.2, y: 5 + i * 0.45, z: mz + Math.sin(i * 0.9) * 1.2, s: 0.18 });
  // casinha do Papai Noel
  const hx = 9.5, hz = -32;
  b.add(G.box, '#ffffff', { x: hx, y: 1.6, z: hz, sx: 4.5, sy: 3.2, sz: 4.5 });
  b.add(G.box, '#e0202a', { x: hx, y: 1.6, z: hz, sx: 4.6, sy: 0.4, sz: 4.6 });
  b.add(new THREE.ConeGeometry(0.5, 1, 4), '#c41c26', { x: hx, y: 4.3, z: hz, sx: 6.6, sy: 2.4, sz: 6.6, ry: Math.PI / 4 });
  b.add(G.box, '#7a3a1a', { x: hx - 2.27, y: 1.1, z: hz, sx: 0.08, sy: 2.2, sz: 1.3 });
  for (let i = 0; i < 16; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: hx - 2.35, y: 3.3, z: hz - 2.2 + i * 0.29, s: 0.15 });
  xmasTree(b, 13.5, -8, 0.8, 0.12);
  for (let z = -3; z > Z1; z -= 13) lamp(b, 5.1, z, rnd, true, 1);
  plane(b, -11, -9, Z0, Z1, '#3aa047', 0.15);
  for (let z = -6; z > Z1; z -= 14) palm(b, -10, z, rnd, true);
  plane(b, -26, -11, Z0, Z1, '#5a5f6b', 0.0);
  let z = -0.5;
  while (z > Z1 + 3) { const w = 8, d = 7 + rnd() * 5, h = 8 + rnd() * 18; building(b, -27 - w / 2, z - d / 2, w, d, h, ['#f4efe6', '#f2d0d8', '#cfe3f2', '#fff7e8'][Math.floor(rnd() * 4)], rnd, { face: 1, awning: ['#e0202a', '#1f9e4a', '#ff4fa3'][Math.floor(rnd() * 3)] }); z -= d + 0.5; }
  const t = signTex(['Praça da', 'Independência'], { w: 512, h: 256, bg: '#1f7a3c', size: 64 });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(mx - 4.6, 2.6, mz + 2); s.rotation.y = -Math.PI / 2 + 0.3; g.add(s);
};
// Vilinha de Natal da orla do Gonzaga
SPECIAL.vilinha = (b, rnd, g) => {
  THEMES.orla(b, rnd, { kiosk: false });
  for (let i = 0; i < 5; i++) {
    const x = 8 + (i % 2) * 4.5, z = -5 - i * 7, c = ['#ff4fa3', '#3fb8ff', '#ffd34d', '#9ee21f', '#ffffff'][i];
    b.add(G.box, c, { x, y: 1.2, z, sx: 2.6, sy: 2.4, sz: 2.6 });
    b.add(new THREE.ConeGeometry(0.5, 1, 4), '#e0202a', { x, y: 3.1, z, sx: 3.8, sy: 1.6, sz: 3.8, ry: Math.PI / 4 });
    b.glow(G.box, '#ffe6a3', { x: x - 1.32, y: 1.2, z, sx: 0.04, sy: 1.0, sz: 0.9 });
    for (let k = 0; k < 10; k++) b.twinkle(G.sphLo, LIGHTS[k % 6], { x: x - 1.4, y: 2.45, z: z - 1.3 + k * 0.29, s: 0.13 });
  }
  addStreetSign(g, 'Vilinha de Natal', 5.4, -2, '#c41c26');
};
// Canal com ponte e muretas (Saturnino de Brito)
function canal(n) {
  return (b, rnd, g) => {
    THEMES.orla(b, rnd, { kiosk: false });
    const zc = -20, hw = 4.5;
    // canal atravessando (água + muretas), exceto sob a ponte da pista
    for (const [x0, x1] of [[-40, -4.6], [4.6, 15.8]]) {
      plane(b, x0, x1, zc + hw + 0.6, zc - hw - 0.6, '#7d8794', 0.2);
      plane(b, x0, x1, zc + hw, zc - hw, '#2b7d8f', -0.6, 0);
      for (const s of [1, -1]) b.add(G.box, '#e6e1d8', { x: (x0 + x1) / 2, y: 0.55, z: zc + s * (hw + 0.3), sx: x1 - x0, sy: 0.9, sz: 0.45 }); // mureta
    }
    // ponte
    for (const s of [-1, 1]) {
      b.add(G.box, '#ffffff', { x: s * 4.35, y: 0.6, z: zc, sx: 0.25, sy: 0.1, sz: hw * 2 + 1.2 });
      for (let k = -2; k <= 2; k++) b.add(G.box, '#ffffff', { x: s * 4.35, y: 0.3, z: zc + k * 2.2, sx: 0.18, sy: 0.6, sz: 0.18 });
      b.twinkle(G.sphLo, '#ffd34d', { x: s * 4.35, y: 0.75, z: zc - hw, s: 0.2 }); b.twinkle(G.sphLo, '#ff4d4d', { x: s * 4.35, y: 0.75, z: zc + hw, s: 0.2 });
    }
    // areia por cima (canal desemboca no mar)
    plane(b, 15.8, 28, zc + hw, zc - hw, '#2b7d8f', -0.05);
    addStreetSign(g, `Canal ${n}`, 5.4, zc + hw + 1.5, '#1d5fa8', n === 4 ? 'Av. Siqueira Campos' : n === 3 ? 'Av. Washington Luís' : n === 5 ? 'Av. Almirante Cochrane' : null);
  };
}
SPECIAL.canal3 = canal(3); SPECIAL.canal4 = canal(4); SPECIAL.canal5 = canal(5); SPECIAL.canal6 = canal(6);
SPECIAL.tortos = (b, rnd, g) => { THEMES.orla(b, rnd, { tortos: true, kiosk: false }); addStreetSign(g, 'Prédios tortos ↙', -5.4, -4, '#7a4fd1'); };
SPECIAL.noelPraia = (b, rnd, g) => { THEMES.orla(b, rnd, { kiosk: false }); kiosk(b, 18.5, -8); };
// Praiamar Shopping
SPECIAL.praiamar = (b, rnd, g) => {
  THEMES.orla(b, mulberry(91), { kiosk: false });
  // remove prédios do lado esquerdo cobrindo com a fachada (fica em frente)
  const x = -17, z = -20;
  b.add(G.box, '#f3efe8', { x: x - 10, y: 7, z, sx: 20, sy: 14, sz: 36 });
  b.add(G.box, '#2e9fc9', { x: x - 0.05, y: 7, z, sx: 0.2, sy: 3, sz: 34 });
  b.add(G.box, '#bfe6ff', { x: x + 0.02, y: 2.5, z, sx: 0.1, sy: 4, sz: 14 });
  b.add(G.box, '#ffffff', { x: x + 1.5, y: 5.2, z, sx: 3, sy: 0.3, sz: 16 });
  for (let i = 0; i < 30; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + 0.2, y: 13.6, z: z - 17 + i * 1.17, s: 0.25 });
  xmasTree(b, x + 5.5, z, 1.5, 0.12);
  for (let i = 0; i < 6; i++) palm(b, x + 3, z - 16 + i * 6.4, rnd, true);
  const t = signTex(['PRAIAMAR'], { w: 1024, h: 192, bg: '#ffffff', fg: '#1d7fb0', border: '#1d7fb0', size: 120, sub: 'SHOPPING' });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(x + 0.2, 10.5, z); s.rotation.y = Math.PI / 2; g.add(s);
  addStreetSign(g, 'Praiamar Shopping', -5.4, -2, '#1d5fa8', 'R. Alexandre Martins');
};
SPECIAL.pontaSign = (b, rnd, g) => { THEMES.ponta(b, rnd); addStreetSign(g, 'Ponta da Praia', 5.4, -4, '#1f7a3c'); };
// Ponte Edgard Perdigão (píer iluminado)
SPECIAL.pier = (b, rnd, g) => {
  THEMES.ponta(b, rnd);
  b.add(G.box, '#d9d4cc', { x: 40, y: 0.6, z: -20, sx: 46, sy: 0.6, sz: 4 });
  for (let i = 0; i < 8; i++) b.add(G.cylLo, '#b9b2a6', { x: 20 + i * 6, y: -0.5, z: -20, sx: 0.8, sy: 2.2, sz: 0.8 });
  for (let i = 0; i < 40; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: 18 + i * 1.12, y: 1.5 + Math.sin(i * 0.6) * 0.3, z: -21.9, s: 0.22 });
  for (let i = 0; i < 6; i++) lamp(b, 20 + i * 7.5, -18.3, rnd, true, 1);
  xmasTree(b, 61, -20, 0.9, 0.9);
  addStreetSign(g, 'Ponte Edgard Perdigão', 5.4, -4, '#c41c26');
};
// Chegada: Ginásio do Rebouças no fim da pista
SPECIAL.reboucasFim = (b, rnd, g) => {
  THEMES.ponta(b, rnd);
  addStreetSign(g, 'Rebouças →', 5.4, -6, '#c41c26');
};

export function addStreetSign(g, text, x, z, bg = '#1f7a3c', sub = null) {
  const t = signTex([text], { w: 512, h: sub ? 170 : 128, bg, size: 52, sub });
  const w = 3.6, h = sub ? 1.2 : 0.9;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(x, 4.1, z); s.rotation.y = x > 0 ? -0.35 : 0.35;
  g.add(s);
  const p = new THREE.Mesh(G.cylLo, new THREE.MeshLambertMaterial({ color: '#59606b' }));
  p.scale.set(0.12, 4, 0.12); p.position.set(x, 2, z); g.add(p);
}

// ---------- Ginásio do Rebouças (fachada + entorno) ----------
export const showPosterTex = (title, sub, bg, fg, icon) => signTex([title], { w: 384, h: 512, bg, fg, size: 56, sub, border: '#ffffff' });
export function buildReboucas() {
  const g = new THREE.Group();
  const b = new Builder();
  const W = 34, D = 30, H = 10;
  // praça
  plane(b, -40, 40, 30, -60, '#cfc6b8', 0.02);
  plane(b, -6, 6, 30, 6, '#bdb2a2', 0.03);
  // prédio do ginásio
  b.add(G.box, '#eef1f5', { y: H / 2, z: -D / 2, sx: W, sy: H, sz: D });
  b.add(G.box, '#2a6fd1', { y: 1.4, z: 0.02, sx: W, sy: 2.8, sz: 0.1 });
  // telhado em arco
  const roof = new THREE.CylinderGeometry(D / 2, D / 2, W + 1, 18, 1, false, Math.PI, Math.PI);
  b.add(roof, '#b8c2cf', { y: H, z: -D / 2, rz: -Math.PI / 2, sx: 0.35 });
  // portas de vidro
  for (let i = -2; i <= 2; i++) b.glow(G.box, '#ffe6a3', { x: i * 2.6, y: 1.5, z: 0.08, sx: 2.2, sy: 2.6, sz: 0.05 });
  b.add(G.box, '#ffffff', { y: 3.3, z: 1.2, sx: 16, sy: 0.3, sz: 2.6 });
  // luzinhas na fachada
  for (let i = 0; i < 50; i++) { const t = i / 49; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: -W / 2 + t * W, y: H - 0.3 - Math.sin(t * Math.PI * 6) * 0.4, z: 0.15, s: 0.24 }); }
  for (let i = 0; i < 30; i++) { const t = i / 29; b.twinkle(G.sphLo, LIGHTS[(i + 2) % 6], { x: -W / 2 + t * W, y: 5.8, z: 0.15, s: 0.2 }); }
  xmasTree(b, -12, 5, 1.1, 0.03);
  xmasTree(b, 7.4, 6.5, 0.9, 0.03);
  for (const x of [-20, -16, 16, 20]) palm(b, x, 8, mulberry(x + 50), true);
  for (const lx of [-24, -14.4, 24]) lamp(b, lx, 16, Math.random, true, 1);
  const mesh = b.build(); g.add(mesh);
  const mk = (tex, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  mk(signTex(['GINÁSIO REBOUÇAS'], { w: 1024, h: 160, bg: '#2a6fd1', size: 96, border: '#ffffff' }), 15, 2.3, 0, 8.25, 0.2);
  mk(canvasTex(1024, 300, (c, w, h) => {
    c.fillStyle = '#ffffff'; roundRect(c, 0, 0, w, h, 30); c.fill();
    c.fillStyle = '#c41c26'; roundRect(c, 10, 10, w - 20, h - 20, 24); c.fill();
    c.textAlign = 'center'; c.fillStyle = '#ffe14d'; c.font = '800 46px "Baloo 2", sans-serif';
    c.fillText('KINGS PATINAÇÃO ARTÍSTICA apresenta', w / 2, 70);
    c.fillStyle = '#9ee21f'; c.font = '800 92px "Baloo 2", sans-serif'; c.fillText('O Rabugento Verde', w / 2, 165);
    c.fillStyle = '#ffffff'; c.font = '800 72px "Baloo 2", sans-serif'; c.fillText('do Natal', w / 2, 235);
    c.font = '700 34px "Baloo 2", sans-serif'; c.fillText('5 e 6 de dezembro · entrada: 1 kg de alimento 💚', w / 2, 278);
  }), 11.4, 3.3, 0, 5.2, 1.0);
  // mural de shows anteriores
  const posters = [
    posterTex('Piratas', 'do Caribe', '#1a2433', '#ffd34d', 'pirate'),
    posterTex('Rei do', 'Pop', '#2a1036', '#ffffff', 'glove'),
    posterTex('Noite do', 'Rock', '#111111', '#ff3b3b', 'guitar'),
    posterTex('Viva! A vida', 'é uma festa!', '#ff4fa3', '#ffffff', 'party'),
  ];
  const wall = new Builder();
  wall.add(G.box, '#ffffff', { x: 13.5, y: 2.6, z: 3.5, sx: 9.6, sy: 4.4, sz: 0.3 });
  wall.add(G.box, '#c41c26', { x: 13.5, y: 4.95, z: 3.5, sx: 9.8, sy: 0.4, sz: 0.4 });
  g.add(wall.build());
  mk(signTex(['Shows anteriores'], { w: 512, h: 96, bg: '#c41c26', size: 50, border: '#c41c26' }), 4.4, 0.8, 13.5, 4.95, 3.75);
  posters.forEach((t, i) => mk(t, 2.0, 2.65, 10.2 + i * 2.2, 2.3, 3.7));
  return g;
}
export function posterTex(l1, l2, bg, fg, icon) {
  return canvasTex(384, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    c.fillStyle = bg; c.fillRect(14, 14, w - 28, h - 28);
    c.textAlign = 'center'; c.fillStyle = fg;
    c.font = '800 54px "Baloo 2", sans-serif'; c.fillText(l1, w / 2, 380); c.font = '800 58px "Baloo 2", sans-serif'; c.fillText(l2, w / 2, 440);
    c.save(); c.translate(w / 2, 190);
    drawIcon(c, icon, fg);
    c.restore();
    c.font = '700 24px "Baloo 2", sans-serif'; c.globalAlpha = 0.8; c.fillText('Show de fim de ano', w / 2, 482);
  });
}
export function drawIcon(c, icon, fg) {
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (icon === 'pirate') { // chapéu de pirata + caveirinha fofa
    c.fillStyle = '#111'; c.beginPath(); c.moveTo(-130, 30); c.quadraticCurveTo(0, -170, 130, 30); c.quadraticCurveTo(0, 0, -130, 30); c.fill();
    c.strokeStyle = '#ffd34d'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -40, 26, 0, Math.PI * 2); c.fill(); c.fillRect(-15, -22, 30, 18);
    c.fillStyle = '#111'; c.beginPath(); c.arc(-9, -42, 7, 0, 7); c.arc(9, -42, 7, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.moveTo(-40, 10); c.lineTo(40, -60); c.moveTo(40, 10); c.lineTo(-40, -60); c.stroke();
    c.fillStyle = '#2b5f8a'; c.fillRect(-150, 70, 300, 26);
  } else if (icon === 'glove') { // luva brilhante + chapéu
    c.fillStyle = '#f2f2f2';
    c.beginPath(); c.roundRect ? c.roundRect(-45, -40, 90, 120, 30) : c.rect(-45, -40, 90, 120); c.fill();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.roundRect ? c.roundRect(-44 + i * 23, -110 + Math.abs(i - 1.5) * 12, 20, 80, 10) : c.rect(-44 + i * 23, -110, 20, 80); c.fill(); }
    c.beginPath(); c.roundRect ? c.roundRect(40, -30, 50, 22, 10) : c.rect(40, -30, 50, 22); c.fill();
    c.fillStyle = '#ffd34d'; for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 30 + (i % 4) * 30; c.beginPath(); c.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.6, 4, 0, 7); c.fill(); }
    c.fillStyle = '#111'; c.fillRect(-90, -150, 180, 14); c.fillRect(-55, -200, 110, 55);
  } else if (icon === 'guitar') {
    c.fillStyle = '#e0202a'; c.beginPath(); c.ellipse(-20, 40, 70, 58, -0.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(20, 0, 48, 40, -0.6, 0, 7); c.fill();
    c.strokeStyle = '#8a5a2a'; c.lineWidth = 18; c.beginPath(); c.moveTo(10, 20); c.lineTo(120, -130); c.stroke();
    c.fillStyle = '#111'; c.beginPath(); c.arc(-15, 30, 16, 0, 7); c.fill();
    c.fillStyle = '#ffd34d'; c.font = '800 70px sans-serif'; c.fillText('⚡', -90, -80);
  } else if (icon === 'party') {
    const cs = ['#ffd34d', '#3fb8ff', '#9ee21f', '#ffffff', '#e0202a'];
    for (let i = 0; i < 40; i++) { c.fillStyle = cs[i % 5]; c.save(); c.translate(Math.cos(i * 2.4) * (20 + i * 3), Math.sin(i * 2.4) * (20 + i * 2.5)); c.rotate(i); c.fillRect(-6, -3, 12, 6); c.restore(); }
    c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(0, -120); c.lineTo(-50, 60); c.lineTo(50, 60); c.fill();
  }
}

// ---------- Coletáveis e obstáculos (geometrias compartilhadas) ----------
export const HEART = heartShapeGeo(0.22), STARG = starShapeGeo(0.22), PLAY = playShapeGeo(0.18), TRI = triGeo(0.2);
export function giftMesh(size, colors) {
  const b = new Builder();
  const [w, h, d] = size;
  b.add(G.box, colors[0], { y: h / 2, sx: w, sy: h, sz: d });
  b.add(G.box, colors[1], { y: h / 2, sx: w * 1.02, sy: h * 1.02, sz: Math.min(w, d) * 0.18 });
  b.add(G.box, colors[1], { y: h / 2, sx: Math.min(w, d) * 0.18, sy: h * 1.02, sz: d * 1.02 });
  b.add(G.torus, colors[1], { y: h + 0.12, x: -0.12, s: 0.6, ry: 0.4, rz: 0.5 });
  b.add(G.torus, colors[1], { y: h + 0.12, x: 0.12, s: 0.6, ry: -0.4, rz: -0.5 });
  b.add(G.sph, colors[1], { y: h + 0.05, s: 0.16 });
  return b.build();
}
export function garlandMesh(width) {
  const b = new Builder();
  b.add(G.cylLo, '#444', { x: -width / 2 - 0.2, y: 0.9, sx: 0.12, sy: 1.8, sz: 0.12 });
  b.add(G.cylLo, '#444', { x: width / 2 + 0.2, y: 0.9, sx: 0.12, sy: 1.8, sz: 0.12 });
  b.add(G.box, '#1f9e4a', { y: 1.62, sx: width, sy: 0.32, sz: 0.32 });
  for (let i = 0; i < width * 3; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: -width / 2 + (i + 0.5) / 3, y: 1.42 + (i % 2) * 0.05, z: 0.17, s: 0.16 });
  for (let i = 0; i < Math.floor(width); i++) b.glow(STAR, '#ffe14d', { x: -width / 2 + i + 0.5, y: 1.85, z: 0.0, s: 0.6 });
  return b.build();
}
