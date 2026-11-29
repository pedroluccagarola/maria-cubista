// Bairros de Santos para a corrida: Saboó, Av. Martins Fontes, Gonzaga, Canal 4, Embaré/Aparecida,
// Praiamar e Ponta da Praia, mais a praça do Rebouças montada como na vista de satélite.
// Cada pedaço ("chunk") preenche z de 0 a -40 e recebe (b = Builder, rnd, g = grupo).
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, mulberry, canvasTex, signTex, roundRect, lerp } from './util.js';
import { CHUNK, STAR, LIGHTS, plane, building, lamp, palm, roundTree, xmasTree, giftDeco, busStop, banca, car, containers, crane, ship, lightArch, addStreetSign, THEMES as OLD, SPECIAL as OLDS, posterTex } from './props.js';

const Z0 = 0, Z1 = -CHUNK;
const PI = Math.PI;
const pickR = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const ROOF4 = new THREE.ConeGeometry(0.5, 1, 4);
const WALLS = ['#f2c6a0', '#ffe0a3', '#b8e0d2', '#f7b2bd', '#d6c8ff', '#fff3d6', '#cde7b0', '#f4d0a8', '#c9dcf2'];
const ROOFS = ['#b5482e', '#a3402a', '#c2603e', '#9a3a24', '#b85a3a'];
const CARS = ['#e0202a', '#3fb8ff', '#f2f2f2', '#ffd34d', '#2f2f2f', '#9b59d0', '#1f9e4a', '#c9ccd3', '#1d3f7a'];

// ---------- Chão texturizado (asfalto, calçada, pedra portuguesa, grama) ----------
const MATS = {};
const TILE = { asfalto: 7, cimento: 3, pedra: 4, grama: 5, terra: 4 };
function groundMat(kind) {
  if (MATS[kind]) return MATS[kind];
  const r = mulberry(kind.length * 31);
  const t = canvasTex(256, 256, (c, w, h) => {
    if (kind === 'asfalto') {
      c.fillStyle = '#5b5f66'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) { const v = 70 + r() * 50; c.fillStyle = `rgb(${v},${v + 2},${v + 6})`; c.fillRect(r() * w, r() * h, 2, 2); }
    } else if (kind === 'cimento') {
      c.fillStyle = '#d6cfc2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.08)'; c.fillRect(r() * w, r() * h, 3, 3); }
      c.strokeStyle = 'rgba(120,110,100,.45)'; c.lineWidth = 3; for (let k = 0; k <= 2; k++) { c.beginPath(); c.moveTo(k * 128, 0); c.lineTo(k * 128, h); c.moveTo(0, k * 128); c.lineTo(w, k * 128); c.stroke(); }
    } else if (kind === 'pedra') { // pedra portuguesa com ondas
      c.fillStyle = '#e9e4da'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2e2e33';
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
        const wv = Math.sin((x / w) * PI * 4) * 22;
        const band = ((y + wv + 512) % 64) < 18;
        if (band) c.fillRect(x, y, 3.4, 3.4);
      }
      c.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 900; i++) c.fillRect(r() * w, r() * h, 1, 1);
    } else if (kind === 'grama') {
      c.fillStyle = '#4aa14f'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) { c.fillStyle = r() < 0.5 ? '#3d8f44' : '#5cb85e'; c.fillRect(r() * w, r() * h, 2, 4); }
      for (let i = 0; i < 26; i++) { c.fillStyle = ['#ffd34d', '#ffffff', '#ff7fb0'][i % 3]; c.beginPath(); c.arc(r() * w, r() * h, 2.5, 0, 7); c.fill(); }
    } else if (kind === 'terra') {
      c.fillStyle = '#c9b48a'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? '#b9a27a' : '#d8c59c'; c.fillRect(r() * w, r() * h, 3, 3); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (MATS[kind] = new THREE.MeshLambertMaterial({ map: t }));
}
export function tplane(g, kind, x0, x1, z0, z1, y = 0) {
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), k = TILE[kind];
  const geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / k, uv.getY(i) * d / k);
  const m = new THREE.Mesh(geo, groundMat(kind));
  m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true;
  g.add(m); return m;
}

// ---------- Água do canal (com brilho/reflexo que se move) ----------
const waterTex = canvasTex(128, 256, (c, w, h) => {
  c.fillStyle = "#4fb8d4"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const y = (i * 37) % h, x = (i * 53) % w; c.fillStyle = i % 3 ? "rgba(255,255,255,.18)" : "rgba(255,240,200,.35)"; c.fillRect(x, y, 10 + (i % 5) * 6, 2); }
});
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
export const WATER = new THREE.MeshPhongMaterial({ map: waterTex, color: "#d8f6ff", specular: "#ffffff", shininess: 70, emissive: "#1a6a88", emissiveMap: waterTex });
export function tickWater(t) { waterTex.offset.set(Math.sin(t * 0.7) * 0.02, -t * 0.08); }
function water(g, x0, x1, z0, z1, y) {
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0), geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 6, uv.getY(i) * d / 12);
  const m = new THREE.Mesh(geo, WATER); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; g.add(m);
}

// ---------- Letreiros ----------
const SIGNS = new Map();
function signMesh(name, bg = '#e0202a', fg = '#ffffff', w = 3.6) {
  const key = name + bg + fg;
  if (!SIGNS.has(key)) SIGNS.set(key, new THREE.MeshBasicMaterial({ map: signTex([name], { w: 512, h: 128, bg, fg, size: 58, border: '#ffffff', radius: 18 }) }));
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), SIGNS.get(key));
}
function faceSign(g, m, x, y, z, face) { m.position.set(x, y, z); m.rotation.y = face < 0 ? -PI / 2 : PI / 2; g.add(m); return m; }
const SHOPS_BAIRRO = [['Padaria Pão Quente', '#c0702a'], ['Mercadinho do Bairro', '#1f9e4a'], ['Farmácia', '#2a6fd1'], ['Açaí da Praia', '#6b2a8a'], ['Lanchonete', '#e0202a'], ['Pet Shop', '#ff7a2a'], ['Salão Beleza', '#ff4fa3'], ['Bazar 1,99', '#e0a020'], ['Barbearia', '#2f2f2f'], ['Papelaria', '#3fb8ff']];
const SHOPS_CENTRO = [['Calçados', '#e0202a'], ['Óculos', '#1d5fa8'], ['Moda Praia', '#ff4fa3'], ['Sorveteria', '#3fb8ff'], ['Livraria', '#7a3dd1'], ['Celulares', '#2f2f2f'], ['Brinquedos', '#ff8a2a'], ['Doceria', '#e05a8a'], ['Perfumaria', '#b0306a'], ['Joalheria', '#c9a030'], ['Esportes', '#1f9e4a'], ['Cafeteria', '#6b3a1a']];

// ---------- Peças do bairro ----------
export function house(b, g, x, z, w, d, h, face, rnd, { shopName = null } = {}) {
  const col = pickR(rnd, WALLS), roof = pickR(rnd, ROOFS);
  b.add(G.box, col, { x, y: h / 2, z, sx: w, sy: h, sz: d });
  b.add(ROOF4, roof, { x, y: h + 0.7, z, sx: w * 1.52, sy: 1.4, sz: d * 1.52, ry: PI / 4 });
  const fx = x + face * (w / 2 + 0.02);
  b.add(G.box, '#7a4a2a', { x: fx, y: 1.05, z: z + d * 0.28, sx: 0.06, sy: 2.1, sz: 1.0 });
  for (const zz of [z - d * 0.18]) {
    b.add(G.box, '#ffffff', { x: fx, y: 1.6, z: zz, sx: 0.08, sy: 1.15, sz: 1.5 });
    b.add(G.box, rnd() < 0.5 ? '#ffe6a3' : '#4a5a78', { x: fx + face * 0.02, y: 1.6, z: zz, sx: 0.06, sy: 0.95, sz: 1.3 }, rnd() < 0.5 ? 1 : 0);
  }
  if (h > 4.5) for (const zz of [z - d * 0.2, z + d * 0.22]) b.add(G.box, '#ffe6a3', { x: fx, y: h - 1.3, z: zz, sx: 0.06, sy: 0.9, sz: 1.0 }, 1);
  // muro e portão na calçada
  const wx = x + face * (w / 2 + 1.6), wc = pickR(rnd, ['#f4efe6', '#e8d5c0', '#ffffff', '#d9e6d0']);
  b.add(G.box, wc, { x: wx, y: 0.6, z, sx: 0.2, sy: 1.2, sz: d + 1.2 });
  b.add(G.box, '#4a4f58', { x: wx, y: 0.85, z: z + d * 0.28, sx: 0.22, sy: 1.7, sz: 1.3 });
  if (rnd() < 0.5) roundTreeSmall(b, x + face * (w / 2 + 0.8), z - d * 0.3, rnd);
  // pisca-pisca no beiral
  if (rnd() < 0.65) for (let i = 0; i <= 8; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: fx + face * 0.35, y: h + 0.05, z: z - d / 2 + i * d / 8, s: 0.16 });
  if (shopName) {
    const [n, c] = shopName;
    b.add(G.box, c, { x: fx + face * 0.6, y: 2.35, z, sx: 1.2, sy: 0.12, sz: d * 0.8, rz: -face * 0.25 });
    faceSign(g, signMesh(n, c, '#ffffff', Math.min(3.6, d * 0.85)), fx + face * 0.05, 2.95, z, face);
  }
}
function roundTreeSmall(b, x, z, rnd) {
  b.add(G.cylLo, '#6e4a2c', { x, y: 0.9, z, sx: 0.22, sy: 1.8, sz: 0.22 });
  for (let i = 0; i < 3; i++) b.add(G.ico1, ['#2f8f3a', '#38a047', '#2a7f33'][i], { x: x + (rnd() - 0.5) * 0.6, y: 2.2 + rnd() * 0.6, z: z + (rnd() - 0.5) * 0.6, s: 1.2 + rnd() * 0.5 });
}
function shopBuilding(b, g, x, z, w, d, h, face, rnd, list) {
  const [n, c] = pickR(rnd, list);
  building(b, x, z, w, d, h, pickR(rnd, WALLS), rnd, { face, awning: c, lit: 0.55 });
  faceSign(g, signMesh(n, c, '#ffffff', Math.min(4, d * 0.8)), x + face * (w / 2 + 0.06), 3.0, z, face);
  if (rnd() < 0.5) for (let i = 0; i < 10; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x + face * (w / 2 + 0.75), y: 2.55, z: z - d * 0.4 + i * d * 0.08, s: 0.14 });
}
// poste de concreto com fiação (os fios continuam de um pedaço para o outro)
function poles(b, x, face = 1) {
  const ys = [7.1, 6.7, 6.3, 5.2];
  for (const z of [-6.67, -20, -33.33]) {
    b.add(G.cylLo, '#b8b4ac', { x, y: 4.2, z, sx: 0.28, sy: 8.4, sz: 0.28 });
    b.add(G.box, '#8f8b84', { x, y: 7.2, z, sx: 1.5, sy: 0.12, sz: 0.14 });
    if (z === -20) b.add(G.cyl, '#7d8794', { x: x + face * 0.35, y: 6.0, z, sx: 0.5, sy: 0.9, sz: 0.5 }); // transformador
  }
  const spans = [[6.67, -6.67], [-6.67, -20], [-20, -33.33], [-33.33, -46.67]];
  for (const y of ys) for (const [za, zb] of spans) wire(b, x + (y === 5.2 ? 0 : (y - 6.7) * 0.9), y, za, zb);
}
function wire(b, x, y, za, zb) {
  const n = 5;
  for (let i = 0; i < n; i++) {
    let t0 = i / n, t1 = (i + 1) / n;
    let z0 = lerp(za, zb, t0), z1 = lerp(za, zb, t1);
    if (z0 > 0) { if (z1 >= 0) continue; t0 = t0 + (t1 - t0) * (z0 / (z0 - z1)); z0 = 0; }
    if (z1 < -CHUNK) { if (z0 <= -CHUNK) continue; t1 = t0 + (t1 - t0) * ((z0 + CHUNK) / (z0 - z1)); z1 = -CHUNK; }
    const y0 = y - Math.sin(t0 * PI) * 0.55, y1 = y - Math.sin(t1 * PI) * 0.55;
    const dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dy, dz);
    b.add(G.box, '#2a2a2e', { x, y: (y0 + y1) / 2, z: (z0 + z1) / 2, sx: 0.035, sy: 0.035, sz: L, rx: Math.atan2(-dy, dz) - PI });
  }
}
function parked(b, x, rnd, z0 = -2, z1 = Z1 + 2) {
  for (let z = z0; z > z1; z -= 5.5 + rnd() * 3) if (rnd() < 0.55) car(b, x, z - 2, pickR(rnd, CARS), rnd() < 0.5 ? 0 : PI);
}
function farHills(b, rnd, side, { houses = true, color = '#3f7f45' } = {}) {
  const x = side * (85 + rnd() * 25);
  b.add(G.ico1, color, { x, y: -6, z: -20, sx: 70, sy: 34 + rnd() * 16, sz: 60 });
  if (houses) for (let i = 0; i < 22; i++) {
    const a = rnd() * PI * 0.9 + 0.05, rr = 0.42 + rnd() * 0.08;
    const hx = x - side * Math.cos(a) * 30 * rr * 2.2, hy = Math.sin(a) * 15 * rr * 2.6 - 2, hz = -20 + (rnd() - 0.5) * 40;
    if (hy < 1) continue;
    b.add(G.box, pickR(rnd, WALLS), { x: hx, y: hy, z: hz, sx: 2.2, sy: 1.8, sz: 2.2 });
    b.add(G.box, pickR(rnd, ROOFS), { x: hx, y: hy + 1.0, z: hz, sx: 2.4, sy: 0.3, sz: 2.4 });
  }
}
function farCity(b, rnd, side, x0 = 30, hMax = 30) {
  for (let i = 0; i < 6; i++) {
    const x = side * (x0 + rnd() * 30), z = -3 - i * 6.5, w = 8 + rnd() * 6, h = 8 + rnd() * hMax;
    b.add(G.box, pickR(rnd, ['#d9d2c6', '#cfc6d8', '#c6d3dc', '#e2d4c0', '#d6dccb']), { x, y: h / 2, z, sx: w, sy: h, sz: 6 });
    for (let k = 0; k < 6; k++) if (rnd() < 0.6) b.glow(G.box, '#ffe6a3', { x: x - side * (w / 2 + 0.05), y: 2 + rnd() * (h - 3), z: z + (rnd() - 0.5) * 4, sx: 0.06, sy: 0.7, sz: 0.9 });
  }
}
function portFar(b, rnd, x = -80) {
  for (let i = 0; i < 2; i++) { const cx = x - rnd() * 20, cz = -8 - i * 20; for (const dz of [-2, 2]) for (const dx of [-2, 2]) b.add(G.box, '#d9402b', { x: cx + dx, y: 9, z: cz + dz, sx: 0.5, sy: 18, sz: 0.5 }); b.add(G.box, '#d9402b', { x: cx, y: 18, z: cz, sx: 5, sy: 1, sz: 5 }); b.add(G.box, '#f2f2f2', { x: cx + 9, y: 20.5, z: cz, sx: 26, sy: 0.8, sz: 1 }); b.glow(G.sphLo, '#ff3030', { x: cx, y: 19, z: cz, s: 0.8 }); }
  for (let i = 0; i < 6; i++) b.add(G.box, pickR(rnd, ['#d9402b', '#2a6fd1', '#f2b632', '#2f9e5a']), { x: x + 18 + rnd() * 10, y: 1.3 + (i % 2) * 2.6, z: -4 - i * 6, sx: 2.5, sy: 2.5, sz: 6 });
}

// chão de fundo (nada de mar aparecendo no meio do bairro)
function baseGround(b, color = "#8f897c", hole = null) { // hole = [x0, x1] (canal ao longo) ou {z0, z1} (canal cruzando)
  if (Array.isArray(hole)) { plane(b, -130, hole[0], Z0, Z1, color, -0.04); plane(b, hole[1], 130, Z0, Z1, color, -0.04); }
  else if (hole) { plane(b, -130, 130, Z0, hole.z0, color, -0.04); plane(b, -130, 130, hole.z1, Z1, color, -0.04); plane(b, -6.9, 6.9, hole.z0, hole.z1, color, -0.04); }
  else plane(b, -130, 130, Z0, Z1, color, -0.04);
}
// pedestres estáticos (baratos: entram no mesmo mesh do pedaço)
const SKINS = ["#f1c7a8", "#c98a62", "#8d5a3b", "#e8b48f", "#5a3a28"], CLOTH = ["#e0202a", "#3fb8ff", "#ffd34d", "#9b59d0", "#1f9e4a", "#ff7fb0", "#2f2f2f", "#ffffff", "#ff8a2a", "#1d3f7a"];
export function peds(b, rnd, x0, x1, n, face = 0) {
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, rnd()), z = -1 - rnd() * 38, kid = rnd() < 0.25, k = kid ? 0.68 : 1, ry = face ? (face > 0 ? PI / 2 : -PI / 2) + (rnd() - 0.5) : (rnd() < 0.5 ? 0 : PI);
    const M = new THREE.Matrix4().makeTranslation(x, 0.18, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(k, k, k));
    const pc = pickR(rnd, CLOTH), sk = pickR(rnd, SKINS);
    for (const sx of [-0.11, 0.11]) b.add(G.cylLo, rnd() < 0.5 ? "#2a3a5a" : "#3a3a3a", { matrix: M, x: sx, y: 0.42, sx: 0.15, sy: 0.84, sz: 0.15 });
    b.add(G.cylLo, pc, { matrix: M, y: 1.12, sx: 0.44, sy: 0.62, sz: 0.3 });
    const wave = rnd() < 0.3;
    b.add(G.cylLo, pc, { matrix: M, x: -0.28, y: 1.12, sx: 0.11, sy: 0.55, sz: 0.11 });
    b.add(G.cylLo, pc, { matrix: M, x: wave ? 0.36 : 0.28, y: wave ? 1.55 : 1.12, sx: 0.11, sy: 0.55, sz: 0.11, rz: wave ? 0.5 : 0 });
    b.add(G.sphLo, sk, { matrix: M, y: 1.62, s: 0.34 });
    b.add(G.sphLo, rnd() < 0.5 ? "#1a1210" : "#5a3a22", { matrix: M, y: 1.72, z: -0.03, sx: 0.36, sy: 0.22, sz: 0.36 });
    if (rnd() < 0.25) b.add(G.cone, "#d9232e", { matrix: M, y: 1.92, s: 0.3, sy: 0.35 }); // gorrinho de Natal
    else if (rnd() < 0.3) b.add(G.box, pickR(rnd, ["#e0202a", "#ffd34d", "#3fb8ff"]), { matrix: M, x: 0.34, y: 0.8, sx: 0.28, sy: 0.32, sz: 0.14 }); // sacola
  }
}

// ---------- Rua de bairro (3 faixas + estacionamento dos dois lados) ----------
function bairroStreet(b, g, rnd, { parkL = true, parkR = true, swL = 'cimento', swR = 'cimento', hole = null } = {}) {
  const xl = parkL ? -6.6 : -4.4, xr = parkR ? 6.6 : 4.4;
  baseGround(b, undefined, hole);
  tplane(g, 'asfalto', xl, xr, Z0, Z1, 0);
  peds(b, rnd, xr + 0.6, xr + 3.2, 3); peds(b, rnd, xl - 3.2, xl - 0.6, 3);
  for (let z = -2; z > Z1; z -= 6) for (const x of [-1.1, 1.1]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  for (const x of [-4.3, 4.3]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z: -20, sx: 0.1, sy: 0.02, sz: 40 });
  for (const [x, s] of [[xl, -1], [xr, 1]]) b.add(G.box, '#c9c3bb', { x: x + s * 0.15, y: 0.1, z: -20, sx: 0.3, sy: 0.2, sz: 40 });
  tplane(g, swR, xr + 0.3, xr + 3.6, Z0, Z1, 0.18);
  tplane(g, swL, xl - 3.6, xl - 0.3, Z0, Z1, 0.18);
  return { xl, xr, lineR: xr + 3.6, lineL: xl - 3.6 };
}
// fileira de lotes de um lado da rua
function lots(b, g, rnd, side, line, { houseP = 0.5, shopP = 0.25, tall = [10, 14], shops = SHOPS_BAIRRO } = {}) {
  let z = -0.5;
  while (z > Z1 + 4) {
    const r = rnd(), face = -side;
    if (r < houseP) {
      const w = 6 + rnd() * 2.5, d = 6.5 + rnd() * 3, h = rnd() < 0.35 ? 5.6 : 3.2;
      house(b, g, side * (line + 1.6 + w / 2), z - d / 2, w, d, h, face, rnd, { shopName: rnd() < 0.3 ? pickR(rnd, shops) : null });
      z -= d + 0.7;
    } else if (r < houseP + shopP) {
      const w = 7 + rnd() * 3, d = 7 + rnd() * 4, h = 4.5 + rnd() * 6;
      shopBuilding(b, g, side * (line + 0.3 + w / 2), z - d / 2, w, d, h, face, rnd, shops);
      z -= d + 0.5;
    } else {
      const w = 9 + rnd() * 3, d = 8 + rnd() * 5, h = tall[0] + rnd() * (tall[1] - tall[0]);
      building(b, side * (line + 2 + w / 2), z - d / 2, w, d, h, pickR(rnd, WALLS), rnd, { face, lit: 0.5 });
      b.add(G.box, '#9aa3ad', { x: side * (line + 0.6), y: 0.9, z: z - d / 2, sx: 0.1, sy: 1.8, sz: d }); // grade
      z -= d + 0.8;
    }
  }
}

export const THEMES = {};
export const SPECIAL = {};
// T1 — Saboó: bairro residencial perto do porto e dos morros
THEMES.saboo = (b, rnd, g) => {
  const S = bairroStreet(b, g, rnd);
  poles(b, S.xr + 0.6, 1); poles(b, S.xl - 0.6, -1);
  parked(b, 5.4, rnd); parked(b, -5.4, rnd);
  lots(b, g, rnd, 1, S.lineR, { houseP: 0.55, shopP: 0.25 });
  lots(b, g, rnd, -1, -S.lineL, { houseP: 0.35, shopP: 0.2, tall: [9, 12] }); // conjuntos em blocos
  if (rnd() < 0.5) busStop(b, S.xr + 1.6, -26, -1); else banca(b, S.xr + 1.8, -28, 1);
  for (let z = -13; z > Z1; z -= 26) lamp(b, S.xl - 0.9, z, rnd, true, -1);
  farHills(b, rnd, 1);
  portFar(b, rnd, -95);
};
// T1 — Av. Martins Fontes: avenida larga com o porto do outro lado
THEMES.martins = (b, rnd, g) => {
  baseGround(b); peds(b, rnd, 4.9, 8, 3);
  tplane(g, 'asfalto', -14, 4.4, Z0, Z1, 0);
  for (let z = -2; z > Z1; z -= 6) for (const x of [-1.1, 1.1, -9.3, -12.3]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  b.add(G.box, '#c9c3bb', { x: -6.2, y: 0.15, z: -20, sx: 2.6, sy: 0.3, sz: 40 }); // canteiro central
  tplane(g, 'grama', -7.3, -5.1, Z0, Z1, 0.31);
  for (let z = -8; z > Z1; z -= 16) palm(b, -6.2, z, rnd, rnd() < 0.5);
  tplane(g, 'cimento', 4.7, 8.2, Z0, Z1, 0.18);
  b.add(G.box, '#c9c3bb', { x: 4.55, y: 0.1, z: -20, sx: 0.3, sy: 0.2, sz: 40 });
  poles(b, 5.2, 1);
  lots(b, g, rnd, 1, 8.2, { houseP: 0.3, shopP: 0.45 });
  // lado do porto: grade, armazéns, contêineres e guindastes
  tplane(g, 'cimento', -60, -14, Z0, Z1, 0.02);
  b.add(G.box, '#9aa3ad', { x: -14.6, y: 1.2, z: -20, sx: 0.08, sy: 2.4, sz: 40 });
  for (let z = -2; z > Z1; z -= 2.5) b.add(G.box, '#9aa3ad', { x: -14.6, y: 1.2, z, sx: 0.1, sy: 2.4, sz: 0.1 });
  b.add(G.box, '#e7e1d4', { x: -24, y: 3.5, z: -14, sx: 12, sy: 7, sz: 24 });
  b.add(G.box, '#c9c3b5', { x: -24, y: 7.2, z: -14, sx: 12.4, sy: 0.4, sz: 24.4 });
  for (let i = 0; i < 4; i++) b.add(G.box, '#3a6fb0', { x: -17.95, y: 2, z: -4 - i * 6, sx: 0.06, sy: 3.4, sz: 3 });
  faceSign(g, signMesh(`ARMAZÉM ${(1 + Math.floor(rnd() * 30))}`, '#1d3f7a', '#ffffff', 5), -17.9, 5.6, -14, 1);
  containers(b, -34, -30, rnd);
  if (rnd() < 0.8) crane(b, -44, -20, rnd() < 0.5 ? '#d9402b' : '#2a6fd1');
  if (rnd() < 0.5) ship(b, -78, -20, 70 + rnd() * 20, pickR(rnd, ['#1e2a3a', '#7a1f1f', '#1f3f7a']), rnd);
  for (let z = -6; z > Z1; z -= 20) lamp(b, -6.2, z, rnd, true, 1);
  farHills(b, rnd, 1);
};
// T2 — Gonzaga: comércio, calçadão de pedra portuguesa, luzes atravessando a avenida
THEMES.comercio = (b, rnd, g) => {
  baseGround(b); peds(b, rnd, 5, 9.6, 12); peds(b, rnd, -24.6, -19.4, 8); // muita gente no Gonzaga
  tplane(g, 'asfalto', -4.4, 4.4, Z0, Z1, 0);
  for (let z = -2; z > Z1; z -= 6) for (const x of [-1.1, 1.1]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  for (const s of [-1, 1]) b.add(G.box, '#c9c3bb', { x: s * 4.55, y: 0.1, z: -20, sx: 0.3, sy: 0.2, sz: 40 });
  tplane(g, 'pedra', 4.7, 10, Z0, Z1, 0.18);
  tplane(g, 'grama', -11, -4.7, Z0, Z1, 0.2); // canteiro central da Ana Costa
  for (let z = -6; z > Z1; z -= 13) palm(b, -7.8, z, rnd, true);
  tplane(g, 'asfalto', -19, -11, Z0, Z1, 0);
  tplane(g, 'pedra', -25, -19, Z0, Z1, 0.18);
  for (let z = -3; z > Z1; z -= 13) lamp(b, 5.3, z, rnd, true, 1);
  lots(b, g, rnd, 1, 10, { houseP: 0, shopP: 0.75, tall: [14, 30], shops: SHOPS_CENTRO });
  lots(b, g, rnd, -1, 25, { houseP: 0, shopP: 0.6, tall: [16, 34], shops: SHOPS_CENTRO });
  if (rnd() < 0.7) lightArch(b, -20, 9.6, 6.8);
  if (rnd() < 0.5) banca(b, 8.4, -30, 1); else { xmasTree(b, 8.6, -30, 0.55, 0.18); }
  for (let i = 0; i < 3; i++) b.add(G.cylLo, '#e0202a', { x: 9.2, y: 0.5, z: -8 - i * 1.2, sx: 0.4, sy: 1.0, sz: 0.4 }); // vasos/balizadores
  farCity(b, rnd, 1, 34, 34); farCity(b, rnd, -1, 40, 30);
};
// T3 — Canal 4 (Av. Siqueira Campos): o canal corre ao lado da pista, com muretas e pontes
THEMES.canalAv = (b, rnd, g, { bridge = true } = {}) => {
  baseGround(b, undefined, [-13.6, -6.0]); peds(b, rnd, 7.2, 9.8, 4); peds(b, rnd, -24.6, -21.8, 3);
  tplane(g, 'asfalto', -4.4, 6.6, Z0, Z1, 0);
  for (let z = -2; z > Z1; z -= 6) for (const x of [-1.1, 1.1]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  for (const x of [-4.55, 6.75]) b.add(G.box, '#c9c3bb', { x, y: 0.1, z: -20, sx: 0.3, sy: 0.2, sz: 40 });
  parked(b, 5.4, rnd);
  tplane(g, 'cimento', 6.9, 10.2, Z0, Z1, 0.18);
  lots(b, g, rnd, 1, 10.2, { houseP: 0.05, shopP: 0.3, tall: [16, 34] });
  // canteiro + canal + canteiro + pista do outro lado
  tplane(g, 'grama', -6.2, -4.7, Z0, Z1, 0.2);
  const W0 = -6.4, W1 = -13.2;
  water(g, W1, W0, Z0, Z1, -0.35);
  for (const x of [W0, W1]) { b.add(G.box, '#ece6da', { x, y: 0.35, z: -20, sx: 0.4, sy: 0.7, sz: 40 }); b.add(G.box, '#b9b2a5', { x: x + (x === W0 ? -0.35 : 0.35), y: -0.4, z: -20, sx: 0.3, sy: 1.0, sz: 40 }); }
  for (let z = -1; z > Z1; z -= 2) for (const x of [W0, W1]) b.add(G.box, '#d9d2c4', { x, y: 0.72, z, sx: 0.44, sy: 0.04, sz: 0.3 }); // juntas da mureta
  tplane(g, 'grama', -14.9, -13.4, Z0, Z1, 0.2);
  for (let z = -10; z > Z1; z -= 20) { roundTree(b, -14.2, z, rnd, rnd() < 0.5, 0.8); roundTree(b, -5.5, z - 10, rnd, rnd() < 0.5, 0.75); }
  tplane(g, 'asfalto', -21.5, -14.9, Z0, Z1, 0);
  for (let z = -4; z > Z1; z -= 9) b.add(G.box, '#f4f4f4', { x: -18.2, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 3 });
  tplane(g, 'cimento', -25, -21.5, Z0, Z1, 0.18);
  lots(b, g, rnd, -1, 25, { houseP: 0.05, shopP: 0.25, tall: [14, 30] });
  if (bridge) { // ponte cruzando o canal
    const zb = -20;
    b.add(G.box, '#bdb6aa', { x: (W0 + W1) / 2, y: 0.3, z: zb, sx: W0 - W1, sy: 0.6, sz: 7 });
    tplane(g, 'asfalto', W1, W0, zb + 3.2, zb - 3.2, 0.62);
    for (const s of [-1, 1]) {
      b.add(G.box, '#ffffff', { x: (W0 + W1) / 2, y: 1.4, z: zb + s * 3.4, sx: W0 - W1, sy: 0.12, sz: 0.15 });
      for (let i = 0; i <= 6; i++) b.add(G.box, '#ffffff', { x: W1 + i * (W0 - W1) / 6, y: 1.0, z: zb + s * 3.4, sx: 0.14, sy: 0.8, sz: 0.14 });
      for (let i = 0; i < 9; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: W1 + 0.3 + i * (W0 - W1 - 0.6) / 8, y: 1.55, z: zb + s * 3.4, s: 0.18 });
    }
  }
  for (let z = -13; z > Z1; z -= 26) lamp(b, -5.4, z, rnd, true, -1);
  farCity(b, rnd, 1, 36, 34); farCity(b, rnd, -1, 42, 30);
};
// T4/T5 — Embaré e Aparecida: prédios altos, ruas arborizadas
THEMES.bairroAlto = (b, rnd, g, hole = null) => {
  const S = bairroStreet(b, g, rnd, { hole });
  parked(b, 5.4, rnd); parked(b, -5.4, rnd);
  lots(b, g, rnd, 1, S.lineR, { houseP: 0.15, shopP: 0.25, tall: [14, 36] });
  lots(b, g, rnd, -1, -S.lineL, { houseP: 0.15, shopP: 0.2, tall: [14, 36] });
  for (let z = -7; z > Z1; z -= 14) { roundTree(b, S.xr + 1.2, z, rnd, rnd() < 0.4, 0.8); roundTree(b, S.xl - 1.2, z - 7, rnd, rnd() < 0.4, 0.8); }
  for (let z = -3; z > Z1; z -= 20) lamp(b, S.xr + 0.7, z, rnd, true, 1);
  if (rnd() < 0.4) busStop(b, S.xr + 1.6, -30, -1);
  farCity(b, rnd, 1, 34, 30); farCity(b, rnd, -1, 34, 30);
};
// T5 — Ponta da Praia por dentro do bairro: casas de telhado de cerâmica vermelha (como no satélite)
THEMES.pontaRes = (b, rnd, g) => {
  const S = bairroStreet(b, g, rnd);
  poles(b, S.xr + 0.6, 1); poles(b, S.xl - 0.6, -1);
  parked(b, 5.4, rnd); parked(b, -5.4, rnd);
  lots(b, g, rnd, 1, S.lineR, { houseP: 0.75, shopP: 0.12, tall: [8, 12] });
  lots(b, g, rnd, -1, -S.lineL, { houseP: 0.75, shopP: 0.12, tall: [8, 12] });
  for (let z = -13; z > Z1; z -= 26) lamp(b, S.xl - 0.9, z, rnd, true, -1);
  farCity(b, rnd, 1, 40, 22); farCity(b, rnd, -1, 40, 22);
};

// ---------- Marcos ----------
// Porta do prédio da Maria — Rua Flamínio Levy, 333 (Saboó)
SPECIAL.casa = (b, rnd, g) => {
  const r = mulberry(7);
  const S = bairroStreet(b, g, r);
  poles(b, S.xr + 0.6, 1); poles(b, S.xl - 0.6, -1);
  parked(b, -5.4, r);
  car(b, 5.4, -36, '#e0202a', 0);
  lots(b, g, r, -1, -S.lineL, { houseP: 0.5, shopP: 0.25, tall: [9, 12] });
  // o prédio dela, com a porta logo à frente do início
  const dz = -24, x = 15.2;
  b.add(G.box, '#f2e2c4', { x, y: 8, z: dz, sx: 9, sy: 16, sz: 13 });
  b.add(G.box, '#c9a57a', { x, y: 16.2, z: dz, sx: 9.3, sy: 0.4, sz: 13.3 });
  b.add(G.box, '#a8643a', { x: x - 4.55, y: 1.3, z: dz, sx: 0.12, sy: 2.6, sz: 2.4 });
  b.glow(G.box, '#ffe6a3', { x: x - 4.57, y: 1.3, z: dz, sx: 0.06, sy: 2.2, sz: 0.5 });
  b.add(G.box, '#7a4a2a', { x: x - 4.9, y: 2.8, z: dz, sx: 0.9, sy: 0.15, sz: 3.4 });
  for (let i = 0; i < 10; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x - 5.35, y: 2.95, z: dz - 1.6 + i * 0.35, s: 0.15 });
  for (let f = 0; f < 6; f++) for (let c = 0; c < 4; c++) { const on = (f + c) % 3 === 0; b.add(G.box, on ? '#ffe6a3' : '#4a5a78', { x: x - 4.55, y: 4 + f * 2.1, z: dz - 4.5 + c * 3, sx: 0.06, sy: 1.1, sz: 1.2 }, on ? 1 : 0); }
  xmasTree(b, x - 6.1, dz + 3.4, 0.42, 0.18);
  giftDeco(b, x - 6.3, dz - 2.6, 0.5, '#e0202a', 0.18);
  b.add(G.box, '#f4efe6', { x: x - 5.4, y: 0.6, z: dz - 6.4, sx: 0.2, sy: 1.2, sz: 3 });
  for (const [z, w, d, h] of [[-5, 7, 8, 3.2], [-36.5, 7, 6, 5.6]]) house(b, g, x - 1.4, z, w, d, h, -1, r);
  const t = signTex(['Rua Flamínio Levy, 333'], { w: 512, h: 128, bg: '#1d5fa8', size: 48 });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(x - 4.65, 3.6, dz); s.rotation.y = -PI / 2; g.add(s);
  addStreetSign(g, 'Saboó · Santos', -8.4, -10, '#1f7a3c');
  farHills(b, r, 1); portFar(b, r, -95);
};
// Morros do Saboó bem perto e o Monte Serrat com a capela
SPECIAL.serrat = (b, rnd, g) => {
  THEMES.saboo(b, rnd, g);
  b.add(G.ico1, '#3f7f3f', { x: 70, y: 2, z: -20, sx: 80, sy: 56, sz: 70 });
  b.add(G.box, '#ffffff', { x: 52, y: 27, z: -22, sx: 6, sy: 4, sz: 9 });
  b.add(G.cone, '#d9d9d9', { x: 52, y: 30.5, z: -22, sx: 5, sy: 3, sz: 9 });
  b.add(G.box, '#ffffff', { x: 52, y: 31, z: -17, sx: 1.6, sy: 7, sz: 1.6 });
  b.glow(G.box, '#ffe6a3', { x: 48.9, y: 27, z: -22, sx: 0.1, sy: 1.5, sz: 1.2 });
  for (let i = 0; i < 10; i++) b.add(G.box, '#7a5a3a', { x: 18 + i * 3.4, y: 2 + i * 2.4, z: -24, sx: 3.6, sy: 0.3, sz: 0.6, rz: 0.6 });
  b.add(G.box, '#e0202a', { x: 32, y: 12, z: -24, sx: 3, sy: 1.8, sz: 1.4, rz: 0.6 });
  addStreetSign(g, 'Monte Serrat ↗', 8.6, -6, '#1f7a3c');
};
SPECIAL.martinsSign = (b, rnd, g) => { THEMES.martins(b, rnd, g); addStreetSign(g, 'Av. Martins Fontes', 6.8, -4, '#1f7a3c'); };
SPECIAL.anacostaIn = (b, rnd, g) => { baseGround(b); peds(b, rnd, 4.8, 8.8, 5); OLD.avenida(b, rnd, {}); addStreetSign(g, 'Av. Ana Costa', 5.6, -4, '#1f7a3c'); farCity(b, rnd, 1, 34, 30); farCity(b, rnd, -1, 34, 30); };
SPECIAL.gonzagaSign = (b, rnd, g) => { THEMES.comercio(b, rnd, g); addStreetSign(g, 'Gonzaga', 7, -4, '#1f7a3c'); };
SPECIAL.orlaGonzaga = (b, rnd, g) => { OLD.orla(b, rnd, { kiosk: false }); addStreetSign(g, 'Orla do Gonzaga', 5.4, -4, '#1d5fa8'); };
SPECIAL.canal4Entrada = (b, rnd, g) => { THEMES.canalAv(b, rnd, g, { bridge: false }); addStreetSign(g, 'Canal 4', 8.4, -4, '#1d5fa8', 'Av. Siqueira Campos'); };
SPECIAL.canalPonte = (b, rnd, g) => { THEMES.canalAv(b, rnd, g); addStreetSign(g, 'Canal 4 · Ponte', 8.4, -12, '#1d5fa8'); xmasTree(b, -14.2, -28, 0.7, 0.2); };
// Canal 5 atravessando a rua (Av. Almirante Cochrane)
SPECIAL.canal5Cross = (b, rnd, g) => {
  const zc = -20, hw = 4.2;
  THEMES.bairroAlto(b, rnd, g, { z0: zc + hw + 0.4, z1: zc - hw - 0.4 });
  for (const [x0, x1] of [[-60, -6.9], [6.9, 60]]) {
    plane(b, x0, x1, zc + hw + 1.2, zc + hw, '#b9b2a5', 0.2); plane(b, x0, x1, zc - hw, zc - hw - 1.2, '#b9b2a5', 0.2);
    water(g, x0, x1, zc + hw, zc - hw, -0.35);
    for (const s of [1, -1]) b.add(G.box, '#ece6da', { x: (x0 + x1) / 2, y: 0.35, z: zc + s * (hw + 0.25), sx: Math.abs(x1 - x0), sy: 0.7, sz: 0.4 });
  }
  for (const s of [-1, 1]) {
    b.add(G.box, '#ffffff', { x: s * 6.9, y: 1.2, z: zc, sx: 0.2, sy: 0.12, sz: hw * 2 + 1.6 });
    for (let k = -2; k <= 2; k++) b.add(G.box, '#ffffff', { x: s * 6.9, y: 0.75, z: zc + k * 2.1, sx: 0.16, sy: 0.9, sz: 0.16 });
  }
  addStreetSign(g, 'Canal 5', 8.6, zc + hw + 2, '#1d5fa8', 'Av. Almirante Cochrane');
};
// Praiamar Shopping (Aparecida): fachada, estacionamento cheio e árvore gigante
SPECIAL.praiamar = (b, rnd, g) => {
  const r = mulberry(91);
  const S = bairroStreet(b, g, r, { parkR: false });
  parked(b, -5.4, r);
  lots(b, g, r, -1, -S.lineL, { houseP: 0.1, shopP: 0.3, tall: [14, 30] });
  // estacionamento
  tplane(g, 'asfalto', 8, 26, Z0, Z1, 0.05);
  for (let z = -3; z > Z1; z -= 3) for (const x of [12, 20]) b.add(G.box, '#ffffff', { x, y: 0.07, z, sx: 4.6, sy: 0.02, sz: 0.1 });
  for (let z = -4.5; z > Z1 + 1; z -= 3) for (const x of [12, 20]) if (r() < 0.75) car(b, x + (r() - 0.5) * 0.4, z, pickR(r, CARS), PI / 2 * (r() < 0.5 ? 1 : -1));
  for (const z of [-8, -30]) { b.add(G.cylLo, '#6b7380', { x: 16, y: 4, z, sx: 0.25, sy: 8, sz: 0.25 }); b.glow(G.box, '#fff2c0', { x: 16, y: 8, z, sx: 2.4, sy: 0.2, sz: 0.6 }); }
  // prédio do shopping
  const X = 27, Z = -20;
  b.add(G.box, '#f3efe8', { x: X + 12, y: 8, z: Z, sx: 24, sy: 16, sz: 40 });
  b.add(G.box, '#2e9fc9', { x: X - 0.1, y: 9, z: Z, sx: 0.25, sy: 2.6, sz: 38 });
  b.add(G.box, '#bfe6ff', { x: X + 0.02, y: 3, z: Z, sx: 0.12, sy: 5, sz: 14 }, 1);
  b.add(G.box, '#ffffff', { x: X - 2, y: 5.8, z: Z, sx: 4, sy: 0.35, sz: 18 });
  for (let i = 0; i < 36; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: X - 0.2, y: 15.6, z: Z - 19 + i * 1.08, s: 0.28 });
  for (let i = 0; i < 18; i++) b.twinkle(G.sphLo, LIGHTS[(i + 3) % 6], { x: X - 3.9, y: 5.6, z: Z - 9 + i * 1.06, s: 0.2 });
  xmasTree(b, X - 7, Z, 1.9, 0.06);
  for (let i = 0; i < 4; i++) palm(b, X - 3, Z - 15 + i * 10, r, true);
  for (let i = 0; i < 4; i++) giftDeco(b, X - 9.5 + (i % 2) * 5, Z - 4 + (i >> 1) * 8, 0.9, LIGHTS[i]);
  const t = signTex(['PRAIAMAR'], { w: 1024, h: 192, bg: '#ffffff', fg: '#1d7fb0', border: '#1d7fb0', size: 120, sub: 'SHOPPING' });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshBasicMaterial({ map: t }));
  s.position.set(X - 0.35, 12, Z); s.rotation.y = -PI / 2; g.add(s);
  addStreetSign(g, 'Praiamar Shopping', 6.9, -2, '#1d5fa8', 'R. Alexandre Martins');
  farCity(b, r, -1, 40, 30);
};
SPECIAL.praiamarAprox = (b, rnd, g) => { THEMES.bairroAlto(b, rnd, g); addStreetSign(g, 'Aparecida', 8.6, -4, '#1f7a3c'); };
SPECIAL.pontaSign = (b, rnd, g) => { THEMES.pontaRes(b, rnd, g); addStreetSign(g, 'Ponta da Praia', 8.6, -4, '#1f7a3c'); };
SPECIAL.dinoBueno = (b, rnd, g) => { THEMES.pontaRes(b, rnd, g); addStreetSign(g, 'Av. Dino Bueno', 8.6, -4, '#1f7a3c'); };
// Último pedaço: a rua termina na praça do Rebouças (o resto é o próprio complexo)
SPECIAL.reboucasRua = (b, rnd, g) => {
  baseGround(b); peds(b, rnd, 7, 10, 5);
  tplane(g, 'asfalto', -6.6, 6.6, Z0, -21, 0);
  for (let z = -2; z > -20; z -= 6) for (const x of [-1.1, 1.1]) b.add(G.box, '#f4f4f4', { x, y: 0.012, z, sx: 0.12, sy: 0.02, sz: 2.4 });
  for (const s of [-1, 1]) { tplane(g, 'cimento', s * 6.9, s * 10.2, Z0, -19, 0.18); }
  const r = mulberry(55);
  for (const s of [-1, 1]) for (const [z, d] of [[-4, 7], [-12.5, 7.5]]) house(b, g, s * (10.2 + 1.6 + 3.5), z, 7, d, 3.2, -s, r);
  addStreetSign(g, 'Rebouças →', 8.6, -6, '#c41c26');
};

// ---------- Complexo Esportivo Rebouças (Praça Eng. José Rebouças) ----------
// Coordenadas como no satélite: x = leste (direita), z = sul (para baixo). 1 px da foto ≈ 0,22 m.
export const RB = {
  entrance: new THREE.Vector3(-2.2, 0, -42.2), // portão principal, no gradil (praça ampliada: o ginásio e a fila ficam bem para dentro)
  gym: { x0: 9.9, x1: 26.4, z0: -27.5, z1: -5.5 },
  door: new THREE.Vector3(23.2, 0, -27.5), // entrada do show: à esquerda da frente do ginásio (olhando da entrada do Rebouças)
  muralZ: -17, // mural dos shows anteriores, ao lado da fila na lateral oeste do ginásio
  queueX: 7.4,
};
// Gradil da praça (grade metálica verde de ~1,9 m sobre mureta, como a do Rebouças)
let FENCE_MAT = null;
function fenceMat() {
  if (FENCE_MAT) return FENCE_MAT;
  const t = canvasTex(128, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#1d5a36';
    c.fillRect(0, 34, w, 10); c.fillRect(0, h - 26, w, 10); // travessas
    for (let i = 0; i < 6; i++) { const x = 6 + i * 21; c.fillRect(x, 20, 6, h - 20); c.beginPath(); c.moveTo(x - 3, 22); c.lineTo(x + 3, 4); c.lineTo(x + 9, 22); c.fill(); } // barras com ponta de lança
    c.fillStyle = 'rgba(255,255,255,0.18)'; for (let i = 0; i < 6; i++) c.fillRect(7 + i * 21, 24, 2, h - 30); // brilho da tinta
  });
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  FENCE_MAT = new THREE.MeshLambertMaterial({ map: t, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide });
  return FENCE_MAT;
}
// fita vertical seguindo a elipse (pula os vãos dos portões); u = metros/1.3
function ellipseRibbon(rx, rz, y0, y1, gap, seg = 160) {
  const pos = [], uv = [], idx = []; let u = 0, prev = null;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * PI * 2, x = Math.cos(a) * rx, z = Math.sin(a) * rz;
    if (prev) u += Math.hypot(x - prev[0], z - prev[1]) / 1.3;
    const open = gap(x, z);
    const n = pos.length / 3;
    pos.push(x, y0, z, x, y1, z); uv.push(u, 0, u, 1);
    if (prev && !open && !prev[2]) idx.push(n - 2, n, n - 1, n - 1, n, n + 1);
    prev = [x, z, open];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
function ellipseRing(b, rx, rz, w, color, y, seg = 72) {
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * PI * 2, a1 = (i + 1) / seg * PI * 2;
    const p0 = [Math.cos(a0) * rx, Math.sin(a0) * rz], p1 = [Math.cos(a1) * rx, Math.sin(a1) * rz];
    const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    b.add(G.box, color, { x: mx * (1 + w / 2 / rx), y, z: mz * (1 + w / 2 / rz), sx: L * 1.08 * (1 + w / rx / 2), sy: 0.02, sz: w, ry: -ang });
  }
}
export function buildReboucasComplex({ skipNorth = false } = {}) {
  const g = new THREE.Group();
  const b = new Builder(), r = mulberry(2024);
  const RX = 48, RZ = 44; // praça oval maior: folga de ~10 m entre a porta do ginásio e o gradil
  // chão: praça oval, anel de rua e calçada
  const oval = new THREE.Mesh(new THREE.CircleGeometry(1, 64), groundMat('cimento'));
  oval.scale.set(RX, RZ, 1); oval.rotation.x = -PI / 2; oval.position.y = 0.06; oval.receiveShadow = true;
  const uv = oval.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 22, uv.getY(i) * 20);
  g.add(oval);
  ellipseRing(b, RX, RZ, 8, '#5b5f66', 0.02);
  ellipseRing(b, RX + 8, RZ + 8, 3, '#d6cfc2', 0.12);
  ellipseRing(b, RX - 0.2, RZ - 0.2, 0.5, '#c9c3bb', 0.12);
  const grass = (x0, x1, z0, z1) => tplane(g, 'grama', x0, x1, z0, z1, 0.08);
  grass(-36, -15, -20, 6); grass(-14, -1, -2, 8); grass(28, 36, -26, -4);
  // GRADIL em volta da praça: mureta + grade verde, pilares, portões e luzinhas de Natal
  const FX = RX - 0.6, FZ = RZ - 0.6, E0 = RB.entrance;
  // side: n/s (posição em x) ou e/w (posição em z)
  const gates = [{ x: E0.x, w: 3.4, open: true, side: 'n' }, { x: 4, w: 2.2, side: 's' }];
  const along = q => (q.side === 'e' || q.side === 'w') ? 'z' : 'x';
  const gatePos = (q, t) => { // ponto do gradil na coordenada t (x para n/s, z para e/w)
    if (along(q) === 'x') return [t, (q.side === 's' ? 1 : -1) * FZ * Math.sqrt(Math.max(0, 1 - (t / FX) ** 2))];
    return [(q.side === 'e' ? 1 : -1) * FX * Math.sqrt(Math.max(0, 1 - (t / FZ) ** 2)), t];
  };
  const onSide = (q, x, z) => q.side === 'n' ? z < 0 : q.side === 's' ? z > 0 : q.side === 'e' ? x > 0 : x < 0;
  const inGap = (x, z, pad = 0) => gates.some(q => onSide(q, x, z) && Math.abs((along(q) === 'x' ? x : z) - (along(q) === 'x' ? q.x : q.z)) < q.w + pad);
  const fence = new THREE.Mesh(ellipseRibbon(FX, FZ, 0.55, 2.05, inGap), fenceMat());
  fence.castShadow = true; g.add(fence);
  const mureta = new THREE.Mesh(ellipseRibbon(FX, FZ, 0, 0.55, inGap), new THREE.MeshLambertMaterial({ color: '#d9d3c7', side: THREE.DoubleSide }));
  mureta.receiveShadow = true; g.add(mureta);
  ellipseRing(b, FX - 0.15, FZ - 0.15, 0.3, '#cfc8bb', 0.58); // capa da mureta
  for (let i = 0; i < 96; i++) { // pilares a cada ~2,5 m
    const a = i / 96 * PI * 2, x = Math.cos(a) * FX, z = Math.sin(a) * FZ;
    if (inGap(x, z)) continue;
    b.add(G.box, '#1d5a36', { x, y: 1.1, z, sx: 0.16, sy: 2.2, sz: 0.16 });
    b.add(G.box, '#1d5a36', { x, y: 2.25, z, sx: 0.24, sy: 0.1, sz: 0.24 });
    if (i % 2 === 0) for (let k = 0; k < 2; k++) { const a2 = (i + k) / 96 * PI * 2; b.twinkle(G.sphLo, LIGHTS[(i + k) % 6], { x: Math.cos(a2 + 0.03) * FX, y: 2.0 - k * 0.12, z: Math.sin(a2 + 0.03) * FZ, s: 0.15 }); }
    if (i % 12 === 6) { b.add(new THREE.TorusGeometry(0.34, 0.11, 6, 14), '#1f8a3e', { x: x * 1.004, y: 1.55, z: z * 1.004, ry: -a + PI / 2 }); b.add(G.box, '#e0202a', { x: x * 1.006, y: 1.22, z: z * 1.006, s: 0.16 }); } // guirlandas
  }
  // portões: pilares de alvenaria + folhas de grade (o da entrada fica aberto)
  for (const q of gates) {
    const c0 = along(q) === 'x' ? q.x : q.z, [xc, zc] = gatePos(q, c0);
    const inward = new THREE.Vector2(-xc, -zc).normalize();
    for (const sd of [-1, 1]) {
      const [px, pz] = gatePos(q, c0 + sd * q.w);
      b.add(G.box, '#e9e4da', { x: px, y: 1.3, z: pz, sx: 0.55, sy: 2.6, sz: 0.55 });
      b.add(G.box, '#c41c26', { x: px, y: 2.68, z: pz, sx: 0.7, sy: 0.16, sz: 0.7 });
      b.glow(G.sphLo, '#ffe6a3', { x: px, y: 2.95, z: pz, s: 0.34 });
      if (q.open) { // folha aberta, girada para dentro da praça
        const tx = (xc - px), tz = (zc - pz), tl = Math.hypot(tx, tz) || 1, ox = px + tx / tl * 0.35, oz = pz + tz / tl * 0.35;
        for (let k = 0; k < 7; k++) b.add(G.box, '#1d5a36', { x: ox + inward.x * (0.3 + k * 0.4), y: 1.15, z: oz + inward.y * (0.3 + k * 0.4), sx: 0.06, sy: 1.9, sz: 0.06 });
        for (const yy of [0.35, 1.9]) for (let k = 0; k < 7; k++) b.add(G.box, '#1d5a36', { x: ox + inward.x * (0.3 + k * 0.4), y: yy, z: oz + inward.y * (0.3 + k * 0.4), s: 0.1 });
      }
    }
    if (!q.open) { // portão fechado (grade inteira entre os pilares)
      const [ax, az] = gatePos(q, c0 - q.w + 0.3), [bx, bz] = gatePos(q, c0 + q.w - 0.3), L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax);
      const n = Math.round(L / 0.22);
      for (let k = 0; k <= n; k++) b.add(G.box, '#1d5a36', { x: ax + (bx - ax) * k / n, y: 1.05, z: az + (bz - az) * k / n, sx: 0.06, sy: 1.9, sz: 0.06 });
      for (const yy of [0.25, 1.15, 1.95]) b.add(G.box, '#1d5a36', { x: (ax + bx) / 2, y: yy, z: (az + bz) / 2, sx: L, sy: 0.08, sz: 0.08, ry });
      if (q.lock) { // trancado: corrente + cadeado no meio
        for (let k = -3; k <= 3; k++) b.add(new THREE.TorusGeometry(0.07, 0.02, 4, 8), '#c8ccd2', { x: xc + Math.sin(ry) * 0 + k * 0.1 * Math.cos(ry), y: 1.15 + Math.abs(k) * 0.03, z: zc - k * 0.1 * Math.sin(ry), ry: k % 2 ? ry : ry + PI / 2 });
        b.add(G.box, '#d8a830', { x: xc - inward.x * 0.08, y: 0.98, z: zc - inward.y * 0.08, sx: 0.2, sy: 0.24, sz: 0.1, ry });
        b.add(new THREE.TorusGeometry(0.07, 0.02, 4, 10, PI), '#c8ccd2', { x: xc - inward.x * 0.08, y: 1.1, z: zc - inward.y * 0.08, ry });
      }
    }
  }
  // borda arborizada por dentro do gradil (canteiros, árvores, palmeiras e bancos) — livre na fila, na porta e nos portões
  for (let i = 0; i < 44; i++) {
    const a = (i + 0.3) / 44 * PI * 2, k = 0.885 + (i % 2) * 0.03, x = Math.cos(a) * FX * k, z = Math.sin(a) * FZ * k;
    if (inGap(x / k, z / k, 2.6)) continue;
    if (x > 4 && x < 28 && z > -36 && z < -25) continue; // praça da porta do ginásio e a fila
    if (x > 8 && x < 28 && z > -27.6 && z < -4) continue; // ginásio
    if (x > -36 && x < -21 && z > 9 && z < 24) continue; // piscina de raias
    if (x > 16 && x < 31 && z > -1 && z < 17) continue; // piscina irregular
    if (x > -20 && x < 17 && z > 12 && z < 36) continue; // ginásio branco
    b.add(G.cyl, "#6fbf4a", { x, y: 0.1, z, sx: 3.2, sy: 0.06, sz: 3.2 }); // canteiro
    b.add(G.cyl, "#cfc8bb", { x, y: 0.07, z, sx: 3.5, sy: 0.08, sz: 3.5 }); // meio-fio do canteiro
    if (i % 3 === 0) palm(b, x, z, r, true); else roundTree(b, x, z, r, i % 2 === 0, 0.95);
    if (i % 4 === 1) { const bx = x * 0.955, bz = z * 0.955, ry = -a + PI / 2; const M = new THREE.Matrix4().makeTranslation(bx, 0, bz).multiply(new THREE.Matrix4().makeRotationY(ry)); b.add(G.box, "#8a5a32", { matrix: M, y: 0.45, sx: 1.6, sy: 0.08, sz: 0.45 }); b.add(G.box, "#8a5a32", { matrix: M, y: 0.75, z: 0.2, sx: 1.6, sy: 0.4, sz: 0.06 }); for (const s of [-0.65, 0.65]) b.add(G.box, "#3d4250", { matrix: M, x: s, y: 0.22, sx: 0.08, sy: 0.45, sz: 0.4 }); } // banco
  }
  // calçada externa com árvores e postes entre a grade e a rua
  ellipseRing(b, RX - 0.45, RZ - 0.45, 0.45, '#d6cfc2', 0.11);
  for (let i = 0; i < 18; i++) { // postes na calçada da praça
    const a = (i + 0.5) / 18 * PI * 2, x = Math.cos(a) * (RX - 0.2), z = Math.sin(a) * (RZ - 0.2);
    if (!inGap(x * 0.98, z * 0.98)) lamp(b, x, z, r);
  }
  // casas de telhado de cerâmica do outro lado da rua (a praça em si é cercada por grade)
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * PI * 2, cx = Math.cos(a), cz = Math.sin(a);
    if (skipNorth && cz < -0.82) continue; // abre espaço para a rua de chegada
    const R2 = 1 + 13 / RX + r() * 0.05, x = cx * RX * R2, z = cz * RZ * (1 + 13 / RZ);
    const w = 6 + r() * 2, d = 7 + r() * 2, h = r() < 0.3 ? 5.6 : 3.2;
    const ry = -a + PI / 2;
    const M = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(ry));
    b.add(G.box, pickR(r, WALLS), { matrix: M, y: h / 2, sx: w, sy: h, sz: d });
    b.add(ROOF4, pickR(r, ROOFS), { matrix: M, y: h + 0.7, sx: w * 1.52, sy: 1.4, sz: d * 1.52, ry: PI / 4 });
    b.add(G.box, '#7a4a2a', { matrix: M, y: 1.05, z: -d / 2 - 0.02, sx: 1.0, sy: 2.1, sz: 0.06 });
    b.glow(G.box, '#ffe6a3', { matrix: M, y: 1.6, x: 1.6, z: -d / 2 - 0.03, sx: 1.2, sy: 0.9, sz: 0.06 });
    if (r() < 0.6) for (let k = 0; k <= 6; k++) b.twinkle(G.sphLo, LIGHTS[k % 6], { matrix: M, x: -w / 2 + k * w / 6, y: h + 0.05, z: -d / 2 - 0.35, s: 0.16 });
  }
  // ginásio do show: telhado marrom escuro de duas águas
  const { x0, x1, z0, z1 } = RB.gym, gx = (x0 + x1) / 2, gz = (z0 + z1) / 2, GW = x1 - x0, GD = z1 - z0, GH = 8;
  b.add(G.box, '#f1eee6', { x: gx, y: GH / 2 + 1.2, z: gz, sx: GW, sy: GH - 2.4, sz: GD });
  b.add(G.box, '#2f7d4a', { x: gx, y: 1.2, z: gz, sx: GW + 0.04, sy: 2.4, sz: GD + 0.04 }); // barra verde
  for (let i = 0; i < 6; i++) b.add(G.box, '#9fc3d8', { x: x0 + 1.5 + i * (GW - 3) / 5, y: GH - 1.2, z: z0 - 0.03, sx: 1.8, sy: 1.1, sz: 0.06 });
  for (const s of [-1, 1]) b.add(G.box, '#4a3328', { x: gx + s * GW / 4, y: GH + 1.3, z: gz, sx: GW / 2 + 0.8, sy: 0.3, sz: GD + 1.2, rz: -s * 0.3 });
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) b.add(G.box, '#3a271e', { x: gx + s * GW / 4, y: GH + 1.48, z: z0 + 0.4 + i * GD / 11.5, sx: GW / 2 + 0.6, sy: 0.08, sz: 0.12, rz: -s * 0.3 });
  b.add(G.box, '#3a271e', { x: gx, y: GH + 2.6, z: gz, sx: 0.6, sy: 0.3, sz: GD + 1.2 });
  // entrada do show (marquise + portas iluminadas)
  const D = RB.door;
  b.add(G.box, '#c41c26', { x: D.x, y: 3.1, z: D.z - 1.2, sx: 5, sy: 0.25, sz: 2.6 });
  for (const s of [-1, 1]) b.add(G.cylLo, '#e8e2d6', { x: D.x + s * 2.3, y: 1.5, z: D.z - 2.3, sx: 0.2, sy: 3, sz: 0.2 });
  b.glow(G.box, '#ffe6a3', { x: D.x, y: 1.3, z: D.z - 0.04, sx: 3.2, sy: 2.6, sz: 0.06 });
  for (let i = 0; i < 40; i++) { const t = i / 39; b.twinkle(G.sphLo, LIGHTS[i % 6], { x: x0 + t * GW, y: GH - 0.1 - Math.sin(t * PI * 6) * 0.35, z: z0 - 0.15, s: 0.22 }); }
  for (let i = 0; i < 16; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: D.x - 2.4 + i * 0.32, y: 3.3, z: D.z - 2.45, s: 0.16 });
  // piscina de raias (esquerda) e piscina de formato irregular (embaixo à direita)
  b.add(G.box, '#e6e2d8', { x: -29, y: 0.1, z: 16.5, sx: 12, sy: 0.12, sz: 13 });
  b.glow(G.box, '#3fb8e8', { x: -29, y: 0.17, z: 16.5, sx: 9.6, sy: 0.02, sz: 11 });
  for (let i = 1; i < 6; i++) b.add(G.box, '#ffffff', { x: -33.8 + i * 1.6, y: 0.19, z: 16.5, sx: 0.06, sy: 0.02, sz: 10.6 });
  const sh = new THREE.Shape(); sh.moveTo(0, -6); sh.bezierCurveTo(4, -7, 6, -3, 4, 0); sh.bezierCurveTo(3, 2, 5, 5, 2, 7); sh.bezierCurveTo(-1, 9, -4, 6, -3, 3); sh.bezierCurveTo(-2, 1, -5, -1, -4, -4); sh.bezierCurveTo(-3, -6, -2, -6, 0, -6);
  const pg = new THREE.ShapeGeometry(sh, 10); pg.rotateX(-PI / 2);
  b.add(G.box, '#e6e2d8', { x: 23.5, y: 0.1, z: 7.5, sx: 13, sy: 0.12, sz: 17 });
  b.glow(pg, '#38c8f0', { x: 23.5, y: 0.18, z: 7.5, sx: 1.25, sz: 1.1 });
  // ginásio branco de três abóbadas (embaixo)
  const vx0 = -18.7, vx1 = 15.4, vz0 = 13, vz1 = 34, VW = (vx1 - vx0) / 3;
  b.add(G.box, '#dcd8cf', { x: (vx0 + vx1) / 2, y: 2, z: (vz0 + vz1) / 2, sx: vx1 - vx0, sy: 4, sz: vz1 - vz0 });
  const vault = new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1, false, -PI / 2, PI);
  for (let i = 0; i < 3; i++) b.add(vault, i === 1 ? '#f4f4f2' : '#ebebe8', { x: vx0 + VW * (i + 0.5), y: 4, z: (vz0 + vz1) / 2, sx: VW, sy: vz1 - vz0, sz: VW * 0.55, rx: -PI / 2 });
  // prédio baixo de telhado escuro entre o centro e o ginásio branco
  b.add(G.box, '#e2ddd2', { x: -2.2, y: 1.6, z: 10.4, sx: 19.7, sy: 3.2, sz: 5.3 });
  b.add(G.box, '#4a4440', { x: -2.2, y: 3.3, z: 10.4, sx: 20.2, sy: 0.3, sz: 5.8 });
  // centro: caminhos, árvores, parquinho e a estrutura circular
  b.add(G.box, '#bdb5a6', { x: 5.4, y: 0.09, z: 10, sx: 2.4, sy: 0.02, sz: 8 }); // caminho entre o parquinho e o ginásio branco
  b.add(G.box, '#bdb5a6', { x: 12.5, y: 0.09, z: -30, sx: 29, sy: 0.02, sz: 2.8 }); // caminho de cima (entrada → fila → porta do ginásio)
  b.add(G.box, '#a9a196', { x: RB.queueX, y: 0.08, z: -16.5, sx: 3.4, sy: 0.02, sz: 29 }); // caminho da fila (lateral oeste do ginásio)
  // gramado redondo com árvores e bancos (alto à esquerda)
  const pk = { x: -9, z: -25.5 };
  b.add(G.cyl, '#6fbf4a', { x: pk.x, y: 0.1, z: pk.z, sx: 12, sy: 0.06, sz: 12 });
  b.add(G.cyl, '#d9d3c7', { x: pk.x, y: 0.07, z: pk.z, sx: 12.6, sy: 0.08, sz: 12.6 });
  roundTree(b, pk.x, pk.z, r, true, 1.05);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + 0.4; roundTree(b, pk.x + Math.cos(a) * 3.8, pk.z + Math.sin(a) * 3.8, r, i % 2 === 0, 0.8); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 1.0, M = new THREE.Matrix4().makeTranslation(pk.x + Math.cos(a) * 6.6, 0, pk.z + Math.sin(a) * 6.6).multiply(new THREE.Matrix4().makeRotationY(-a - PI / 2)); b.add(G.box, '#8a5a32', { matrix: M, y: 0.45, sx: 1.6, sy: 0.08, sz: 0.45 }); b.add(G.box, '#8a5a32', { matrix: M, y: 0.75, z: -0.2, sx: 1.6, sy: 0.4, sz: 0.06 }); for (const q of [-0.65, 0.65]) b.add(G.box, '#3d4250', { matrix: M, x: q, y: 0.22, sx: 0.08, sy: 0.45, sz: 0.4 }); }
  // carros estacionados SÓ na rua, junto ao portão de entrada (do lado de fora do gradil)
  for (const ax of [-15, -11.2, -7.4, 3.2, 7, 10.8]) {
    if (skipNorth && Math.abs(ax - E0.x) < 8) continue; // na corrida, deixa a rua de chegada livre
    const A = RX + 1.4, B = RZ + 1.4, zz = -B * Math.sqrt(Math.max(0, 1 - (ax / A) ** 2));
    car(b, ax, zz, CARS[(Math.round(ax * 7) % CARS.length + CARS.length) % CARS.length], Math.atan2(zz / (B * B), -ax / (A * A))); // alinhado com a curva da rua
  }
  // PARQUINHO DE AREIA (retângulo no centro): castelo em cima à esquerda, balanço, gangorra e o LABIRINTO embaixo
  tplane(g, 'terra', -7.8, 3.9, 8.4, -16.9, 0.1);
  for (const [x0, z0, x1, z1] of [[-7.9, -17, 4, -16.8], [-7.9, 8.3, 4, 8.5], [-7.9, -17, -7.7, 8.5], [3.8, -17, 4, 8.5]]) b.add(G.box, '#d9d3c7', { x: (x0 + x1) / 2, y: 0.18, z: (z0 + z1) / 2, sx: x1 - x0 + 0.1, sy: 0.25, sz: z1 - z0 + 0.1 }); // bordinha
  { // gradinha em volta do parquinho (com duas aberturas: lado do caminho da fila e lado de cima)
    const fx0 = -8.1, fx1 = 4.2, fz0 = -17.2, fz1 = 8.7, H = 1.15;
    const seg = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), geo = new THREE.PlaneGeometry(L, H);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 1.1);
      const m = new THREE.Mesh(geo, fenceMat()); m.position.set((x0 + x1) / 2, H / 2 + 0.05, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = true; g.add(m);
      const n = Math.max(1, Math.round(L / 2.2)); for (let k = 0; k <= n; k++) b.add(G.box, "#1d5a36", { x: x0 + (x1 - x0) * k / n, y: H / 2 + 0.1, z: z0 + (z1 - z0) * k / n, sx: 0.1, sy: H + 0.2, sz: 0.1 });
    };
    seg(fx0, fz0, -2.2, fz0); seg(-0.4, fz0, fx1, fz0); // em cima, com abertura
    seg(fx0, fz1, fx1, fz1); seg(fx0, fz0, fx0, fz1); // embaixo e à esquerda
    seg(fx1, fz0, fx1, 4.0); seg(fx1, 5.8, fx1, fz1); // à direita (lado da fila), com abertura ao sul do mural
    for (const [x, z] of [[-2.2, fz0], [-0.4, fz0], [fx1, 4.0], [fx1, 5.8]]) { b.add(G.box, "#ff4fa3", { x, y: 0.7, z, sx: 0.18, sy: 1.4, sz: 0.18 }); b.add(G.sph, "#ffd34d", { x, y: 1.5, z, s: 0.24 }); } // pilarzinhos coloridos das entradas
  }
  const ca = { x: -5.8, z: -10.4 }; // castelo
  b.add(G.box, '#ffd34d', { x: ca.x, y: 1.1, z: ca.z, sx: 2.6, sy: 2.2, sz: 2.6 });
  for (let k = 0; k < 4; k++) for (const zz of [-1.2, 1.2]) b.add(G.box, ['#ff4fa3', '#3fb8ff', '#9ee21f', '#ff8a00'][k], { x: ca.x - 1.05 + k * 0.7, y: 2.35, z: ca.z + zz, sx: 0.36, sy: 0.3, sz: 0.25 }); // ameias coloridas
  for (const [dx, dz, tc, rc] of [[-1.3, -1.3, '#ff7ab8', '#7a3fd1'], [1.3, -1.3, '#5cc8ff', '#ff4fa3'], [-1.3, 1.3, '#a8e05a', '#3f6fe0'], [1.3, 1.3, '#ffa94d', '#e0202a']]) { b.add(G.cyl, tc, { x: ca.x + dx, y: 1.5, z: ca.z + dz, sx: 0.9, sy: 3, sz: 0.9 }); b.add(G.cone, rc, { x: ca.x + dx, y: 3.45, z: ca.z + dz, sx: 1.1, sy: 0.9, sz: 1.1 }); b.add(G.box, '#ffd34d', { x: ca.x + dx, y: 4.15, z: ca.z + dz, sx: 0.04, sy: 0.5, sz: 0.04 }); b.add(G.box, '#ff4fa3', { x: ca.x + dx + 0.15, y: 4.3, z: ca.z + dz, sx: 0.3, sy: 0.18, sz: 0.02 }); }
  b.add(G.box, '#7a4a2a', { x: ca.x, y: 0.7, z: ca.z + 1.32, sx: 0.8, sy: 1.4, sz: 0.06 }); // portinha
  b.add(G.box, '#3fb8ff', { x: ca.x + 1.9, y: 0.9, z: ca.z + 0.2, sx: 0.9, sy: 0.08, sz: 2.6, rx: 0.6 }); // escorregador
  for (const s of [-1, 1]) b.add(G.box, '#2a6fd1', { x: -1.5, y: 1.2, z: -12 + s * 1.4, sx: 0.12, sy: 2.4, sz: 0.12 }); // balanço
  b.add(G.box, '#2a6fd1', { x: -1.5, y: 2.4, z: -12, sx: 0.12, sy: 0.12, sz: 3 });
  for (const s of [-0.6, 0.6]) b.add(G.box, '#ff4fa3', { x: -1.5, y: 0.6, z: -12 + s, sx: 0.3, sy: 0.06, sz: 0.5 });
  b.add(G.box, '#ffd34d', { x: -4.5, y: 0.45, z: -3, sx: 3, sy: 0.08, sz: 0.3, rz: 0.12 }); b.add(G.box, '#e0202a', { x: -4.5, y: 0.22, z: -3, sx: 0.3, sy: 0.45, sz: 0.3 }); // gangorra
  const lb = { x: 1.0, z: 3.1 }; // LABIRINTO: muretas baixas em anéis, cada anel com uma abertura
  for (let ring = 0; ring < 4; ring++) {
    const R = 0.8 + ring * 0.75, n = 14 + ring * 6, gap = ring * 1.9 + 0.6;
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2; if (Math.abs(((a - gap + PI * 3) % (PI * 2)) - PI) > PI - 0.45) continue; // abertura
      const M = new THREE.Matrix4().makeTranslation(lb.x + Math.cos(a) * R, 0, lb.z + Math.sin(a) * R).multiply(new THREE.Matrix4().makeRotationY(-a + PI / 2));
      b.add(G.box, ring % 2 ? '#3f9a4a' : '#52b35c', { matrix: M, y: 0.32, sx: 2 * PI * R / n * 1.08, sy: 0.55, sz: 0.28 });
    }
  }
  b.add(G.box, '#efe6d6', { x: -24, y: 1.6, z: -10, sx: 6, sy: 3.2, sz: 5 }); b.add(ROOF4, '#b5482e', { x: -24, y: 3.9, z: -10, sx: 9, sy: 1.4, sz: 7.5, ry: PI / 4 });
  for (const [x, z, l] of [[-30, -4, 1], [-20, 0, 1], [-26, -22, 1], [-15, -33, 1], [-12, -16, 0], [-9.5, 2, 0], [-30, 4, 1], [32, -16, 1], [30, -22, 0], [-18, -14, 1], [-16, -26, 0]]) roundTree(b, x, z, r, !!l, 1.05);
  for (let i = 2; i < 6; i++) if (i !== 3) palm(b, -10 + i * 3.4, -33, r, true); // (sem palmeira na rua dos carros nem no caminho da entrada)
  // portão de entrada (em cima) com letreiro
  const E = RB.entrance;
  for (const s of [-1, 1]) b.add(G.box, '#ffffff', { x: E.x + s * 3.2, y: 2, z: E.z, sx: 0.5, sy: 4, sz: 0.5 });
  b.add(G.box, '#ffffff', { x: E.x, y: 4.1, z: E.z, sx: 7, sy: 0.4, sz: 0.5 });
  for (let i = 0; i < 18; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: E.x - 3.2 + i * 0.38, y: 4.38, z: E.z, s: 0.2 });
  const mesh = b.build(); g.add(mesh);
  mesh.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
  // placas
  const mk = (tex, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  mk(signTex(['COMPLEXO ESPORTIVO REBOUÇAS'], { w: 1024, h: 128, bg: '#1f7a3c', size: 64 }), 6.6, 0.82, E.x, 4.9, E.z - 0.3, PI); // virada para quem chega (norte)
  mk(canvasTex(1024, 300, (c, w, h) => {
    c.fillStyle = '#ffffff'; roundRect(c, 0, 0, w, h, 30); c.fill();
    c.fillStyle = '#c41c26'; roundRect(c, 10, 10, w - 20, h - 20, 24); c.fill();
    c.textAlign = 'center'; c.fillStyle = '#ffe14d'; c.font = '800 46px "Baloo 2", sans-serif';
    c.fillText('KINGS PATINAÇÃO ARTÍSTICA apresenta', w / 2, 70);
    c.fillStyle = '#9ee21f'; c.font = '800 92px "Baloo 2", sans-serif'; c.fillText('O Rabugento Verde', w / 2, 165);
    c.fillStyle = '#ffffff'; c.font = '800 72px "Baloo 2", sans-serif'; c.fillText('do Natal', w / 2, 235);
    c.font = '700 34px "Baloo 2", sans-serif'; c.fillText('5 e 6 de dezembro · entrada: 1 kg de alimento 💚', w / 2, 278);
  }), 10, 2.9, gx, 5.4, z0 - 0.12, PI);
  // placas de rua azuis (como as de Santos) junto ao portão
  for (const [txt, sub, dx] of [["Pça. Eng. José Rebouças", "Ponta da Praia", -4.6], ["R. Aristóteles Menezes", "Ponta da Praia", 6.2]]) {
    const px = E.x + dx, pz = -(RZ + 0.1) * Math.sqrt(1 - (px / RX) ** 2);
    mk(signTex([txt], { w: 640, h: 170, bg: "#1d4fa0", size: 50, sub }), 2.6, 0.7, px, 3.0, pz, PI);
    const pole = new THREE.Mesh(G.cylLo, new THREE.MeshLambertMaterial({ color: "#59606b" })); pole.scale.set(0.09, 3.3, 0.09); pole.position.set(px, 1.65, pz + 0.05); g.add(pole);
  }
  mk(signTex(['GINÁSIO'], { w: 512, h: 112, bg: '#2f7d4a', size: 64 }), 4, 0.9, D.x, 3.75, D.z - 2.5, PI);
  // mural dos shows anteriores ao lado do caminho da fila
  const wall = new Builder();
  const MZ = RB.muralZ;
  wall.add(G.box, '#ffffff', { x: 4.4, y: 2.4, z: MZ, sx: 0.3, sy: 4.4, sz: 9.6 });
  wall.add(G.box, '#c41c26', { x: 4.4, y: 4.75, z: MZ, sx: 0.4, sy: 0.4, sz: 9.8 });
  const wm = wall.build(); wm.castShadow = true; g.add(wm);
  mk(signTex(['Shows anteriores'], { w: 512, h: 96, bg: '#c41c26', size: 50, border: '#c41c26' }), 4.4, 0.8, 4.62, 4.75, MZ, PI / 2);
  [posterTex('Piratas', 'do Caribe', '#1a2433', '#ffd34d', 'pirate'), posterTex('Rei do', 'Pop', '#2a1036', '#ffffff', 'glove'), posterTex('Noite do', 'Rock', '#111111', '#ff3b3b', 'guitar'), posterTex('Viva! A vida', 'é uma festa!', '#ff4fa3', '#ffffff', 'party')]
    .forEach((t, i) => mk(t, 2.0, 2.65, 4.6, 2.2, MZ + 3.3 - i * 2.2, PI / 2));
  return g;
}
