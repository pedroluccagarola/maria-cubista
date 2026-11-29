// Sala da casa da Maria no Saboó, enfeitada de Natal (tela inicial).
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, canvasTex, roundRect, starShapeGeo, mulberry, glowSprite } from './util.js';
import { giftDeco } from './props.js';

const STAR = starShapeGeo(0.25);
const BULBS = ['#ff4d4d', '#ffd34d', '#4dff88', '#4dc3ff', '#ff7fe0', '#ffffff'];

// ---------- Texturas ----------
const woodTex = () => canvasTex(512, 512, (c, w, h) => {
  const r = mulberry(3);
  for (let i = 0; i < 8; i++) {
    const y = i * 64;
    for (let x = -((i * 173) % 300); x < w; x += 300) {
      const t = 0.85 + r() * 0.2;
      c.fillStyle = `rgb(${(176 * t) | 0},${(118 * t) | 0},${(72 * t) | 0})`; c.fillRect(x, y, 300, 64);
      c.strokeStyle = 'rgba(70,40,20,.55)'; c.lineWidth = 3; c.strokeRect(x, y, 300, 64);
      c.strokeStyle = 'rgba(120,70,35,.25)'; c.lineWidth = 2;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x, y + 10 + k * 13 + r() * 6); c.bezierCurveTo(x + 100, y + 4 + k * 13, x + 200, y + 20 + k * 13, x + 300, y + 10 + k * 13 + r() * 6); c.stroke(); }
    }
  }
});
const rugTex = () => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b8222e'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#f4e6c8'; c.lineWidth = 14; c.strokeRect(30, 30, w - 60, h - 60);
  c.strokeStyle = '#1f7a3c'; c.lineWidth = 10; c.strokeRect(62, 62, w - 124, h - 124);
  c.fillStyle = '#f4e6c8';
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 110 + i * 58, y = 110 + j * 58; c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x + 12, y); c.lineTo(x, y + 16); c.lineTo(x - 12, y); c.fill(); }
});
const plaidTex = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#c8202c'; c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.55; c.fillStyle = '#1a1a1a';
  for (let i = 0; i < 4; i++) { c.fillRect(i * 64 + 20, 0, 22, h); c.fillRect(0, i * 64 + 20, w, 22); }
  c.globalAlpha = 0.6; c.fillStyle = '#f2d16b';
  for (let i = 0; i < 4; i++) { c.fillRect(i * 64 + 50, 0, 4, h); c.fillRect(0, i * 64 + 50, w, 4); }
});
const wallTex = () => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#f6e3c8'; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(214,170,120,.35)'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 10, h);
});
function photoTex(kind) {
  return canvasTex(256, 320, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, 260);
    if (kind === 'skate') {
      g.addColorStop(0, '#ffb6d9'); g.addColorStop(1, '#ff6fb0'); c.fillStyle = g; c.fillRect(14, 14, w - 28, 250);
      // patins quad desenhado
      c.fillStyle = '#ffffff'; roundRect(c, 70, 70, 80, 120, 26); c.fill(); roundRect(c, 70, 150, 140, 50, 22); c.fill();
      c.fillStyle = '#6ee7c5'; for (const x of [95, 175]) { c.beginPath(); c.arc(x, 222, 22, 0, 7); c.fill(); }
      c.fillStyle = '#ff4fa3'; c.fillRect(80, 120, 60, 10);
      c.fillStyle = '#2a1a3a'; c.font = '700 30px Caveat, cursive'; c.textAlign = 'center'; c.fillText('10 anos sobre rodas', w / 2, 298);
    } else if (kind === 'equipe') {
      g.addColorStop(0, '#7ab8ff'); g.addColorStop(1, '#2a5fb0'); c.fillStyle = g; c.fillRect(14, 14, w - 28, 250);
      const cs = ['#ff4fa3', '#ffd34d', '#ffffff', '#9ee21f', '#ff8a4c'];
      for (let i = 0; i < 5; i++) { c.fillStyle = cs[i]; c.beginPath(); c.arc(50 + i * 40, 150, 18, 0, 7); c.fill(); c.fillRect(36 + i * 40, 168, 28, 70); }
      c.fillStyle = '#2a1a3a'; c.font = '700 30px Caveat, cursive'; c.textAlign = 'center'; c.fillText('equipe ♥', w / 2, 298);
    } else {
      g.addColorStop(0, '#ffe7a8'); g.addColorStop(1, '#ff9a5c'); c.fillStyle = g; c.fillRect(14, 14, w - 28, 250);
      c.fillStyle = '#7a4a2a'; c.beginPath(); c.arc(95, 140, 30, 0, 7); c.fill(); c.fillRect(70, 170, 50, 90);
      c.fillStyle = '#3a2a1a'; c.beginPath(); c.arc(165, 150, 26, 0, 7); c.fill(); c.fillRect(143, 176, 44, 84);
      c.fillStyle = '#c8873e'; c.beginPath(); c.ellipse(130, 240, 34, 18, 0, 0, 7); c.fill(); // Caramelo na foto
      c.fillStyle = '#2a1a3a'; c.font = '700 30px Caveat, cursive'; c.textAlign = 'center'; c.fillText('família', w / 2, 298);
    }
  });
}
const outsideTex = () => canvasTex(16, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3a3f96'); g.addColorStop(0.45, '#c86aa8'); g.addColorStop(0.75, '#ff9a6a'); g.addColorStop(1, '#ffd08a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
});

function texturedPlane(tex, w, h, rep = [1, 1]) {
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex }));
  m.receiveShadow = true;
  return m;
}
function shadowed(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }

// ---------- Sala ----------
export function buildLivingRoom() {
  const room = new THREE.Group();
  const W = 10, D0 = -3.6, H = 3.2, XR = 4.6;
  // piso de madeira, tapete, paredes
  const floor = texturedPlane(woodTex(), W, 9, [3, 3]); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.9); room.add(floor);
  const rug = texturedPlane(rugTex(), 3.4, 2.6); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 0.4); room.add(rug);
  const wt = wallTex();
  const wall = (w, h, x, y, z, ry = 0) => { const m = texturedPlane(wt.clone(), w, h, [w / 1.2, h / 1.2]); m.position.set(x, y, z); m.rotation.y = ry; room.add(m); return m; };
  // parede do fundo com vão da janela (janela de x 0.9 a 3.3, y 0.95 a 2.55)
  const WX0 = 0.9, WX1 = 3.3, WY0 = 0.95, WY1 = 2.55;
  wall(WX0 + 5, H, (WX0 - 5) / 2, H / 2, D0);
  wall(5 - WX1, H, (WX1 + 5) / 2, H / 2, D0);
  wall(WX1 - WX0, WY0, (WX0 + WX1) / 2, WY0 / 2, D0);
  wall(WX1 - WX0, H - WY1, (WX0 + WX1) / 2, (WY1 + H) / 2, D0);
  wall(9, H, -5, H / 2, 0.9, Math.PI / 2);
  // parede direita com a porta (porta de z -1.15 a -0.05)
  const DZ0 = -1.15, DZ1 = -0.05, DH = 2.15;
  wall(DZ0 - D0, H, XR, H / 2, (D0 + DZ0) / 2, -Math.PI / 2);
  wall(5.4 - DZ1, H, XR, H / 2, (DZ1 + 5.4) / 2, -Math.PI / 2);
  wall(DZ1 - DZ0, H - DH, XR, (DH + H) / 2, (DZ0 + DZ1) / 2, -Math.PI / 2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, 9), new THREE.MeshLambertMaterial({ color: '#fbf1e2' })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 0.9); room.add(ceil);

  const b = new Builder();
  // rodapé
  b.add(G.box, '#8a5a36', { y: 0.06, z: D0 + 0.02, sx: W, sy: 0.12, sz: 0.04 });
  b.add(G.box, '#8a5a36', { x: -4.98, y: 0.06, z: 0.9, sx: 0.04, sy: 0.12, sz: 9 });
  // janela: moldura, peitoril, cortinas
  b.add(G.box, '#ffffff', { x: (WX0 + WX1) / 2, y: WY0 - 0.04, z: D0 + 0.08, sx: WX1 - WX0 + 0.3, sy: 0.08, sz: 0.25 });
  for (const x of [WX0, (WX0 + WX1) / 2, WX1]) b.add(G.box, '#ffffff', { x, y: (WY0 + WY1) / 2, z: D0, sx: 0.07, sy: WY1 - WY0, sz: 0.1 });
  for (const y of [WY0, WY1]) b.add(G.box, '#ffffff', { x: (WX0 + WX1) / 2, y, z: D0, sx: WX1 - WX0, sy: 0.07, sz: 0.1 });
  for (const s of [-1, 1]) {
    const cx = s < 0 ? WX0 - 0.25 : WX1 + 0.25;
    for (let k = 0; k < 4; k++) b.add(G.cyl, k % 2 ? '#d9c1a0' : '#e8d4b4', { x: cx + (k - 1.5) * 0.09, y: 1.45, z: D0 + 0.15, sx: 0.12, sy: 2.6, sz: 0.1 });
  }
  b.add(G.cyl, '#7a4a2a', { x: (WX0 + WX1) / 2, y: 2.78, z: D0 + 0.15, sx: 0.04, sy: WX1 - WX0 + 1.2, sz: 0.04, rz: Math.PI / 2 });
  // pisca-pisca no teto da parede do fundo
  for (let i = 0; i < 46; i++) { const t = i / 45, x = -4.9 + t * 9.4; b.twinkle(G.sphLo, BULBS[i % 6], { x, y: 3.0 - Math.abs(Math.sin(t * Math.PI * 7)) * 0.18, z: D0 + 0.06, s: 0.07 }); }
  // sofá (embaixo da janela)
  const SX = 2.1, SZ = -2.95;
  for (const [x, z] of [[-1.2, -0.35], [1.2, -0.35], [-1.2, 0.35], [1.2, 0.35]]) b.add(G.cyl, '#5a3a22', { x: SX + x, y: 0.06, z: SZ + z, sx: 0.08, sy: 0.12, sz: 0.08 });
  b.add(G.box, '#4f7fb8', { x: SX, y: 0.3, z: SZ, sx: 2.6, sy: 0.36, sz: 0.95 });
  b.add(G.box, '#5b8cc6', { x: SX, y: 0.53, z: SZ + 0.08, sx: 2.3, sy: 0.14, sz: 0.8 });
  b.add(G.box, '#4f7fb8', { x: SX, y: 0.78, z: SZ - 0.38, sx: 2.6, sy: 0.72, sz: 0.24 });
  for (const s of [-1, 1]) b.add(G.box, '#4a76ad', { x: SX + s * 1.22, y: 0.55, z: SZ, sx: 0.22, sy: 0.55, sz: 0.95 });
  [['#ffd34d', -0.75, 0.2], ['#e0202a', 0, -0.1], ['#ffffff', 0.7, 0.15]].forEach(([c, x, rz]) => b.add(G.sph, c, { x: SX + x, y: 0.85, z: SZ - 0.18, sx: 0.55, sy: 0.45, sz: 0.2, rz }));
  b.glow(STAR, '#ffffff', { x: SX + 0.7, y: 0.86, z: SZ - 0.07, s: 0.4 }); // almofada de estrela
  // mesinha de centro com caneca e biscoitos
  b.add(G.box, '#8a5a36', { x: 1.9, y: 0.4, z: -1.6, sx: 1.1, sy: 0.06, sz: 0.6 });
  for (const [x, z] of [[-0.48, -0.24], [0.48, -0.24], [-0.48, 0.24], [0.48, 0.24]]) b.add(G.box, '#6b4226', { x: 1.9 + x, y: 0.19, z: -1.6 + z, sx: 0.06, sy: 0.38, sz: 0.06 });
  b.add(G.cyl, '#e0202a', { x: 1.65, y: 0.5, z: -1.6, sx: 0.12, sy: 0.14, sz: 0.12 });
  b.add(G.cyl, '#f3e1c4', { x: 2.05, y: 0.44, z: -1.55, sx: 0.32, sy: 0.02, sz: 0.32 });
  for (let i = 0; i < 4; i++) b.add(G.cyl, '#c8873e', { x: 2.0 + (i % 2) * 0.1, y: 0.46, z: -1.6 + (i >> 1) * 0.1, sx: 0.09, sy: 0.02, sz: 0.09 });
  // estante com porta-retratos, medalhas e troféus
  const EX = -1.7, EZ = D0 + 0.22;
  b.add(G.box, '#7a4a2a', { x: EX, y: 1.15, z: EZ, sx: 2.3, sy: 2.3, sz: 0.06 });
  for (const s of [-1, 1]) b.add(G.box, '#6b4226', { x: EX + s * 1.12, y: 1.15, z: EZ + 0.18, sx: 0.07, sy: 2.3, sz: 0.4 });
  for (let k = 0; k < 5; k++) b.add(G.box, '#8a5a36', { x: EX, y: 0.05 + k * 0.56, z: EZ + 0.18, sx: 2.25, sy: 0.05, sz: 0.4 });
  // livros
  const r = mulberry(11);
  for (let i = 0; i < 9; i++) { const h = 0.3 + r() * 0.12; b.add(G.box, ['#e0202a', '#3fb8ff', '#ffd34d', '#1f9e4a', '#ff4fa3', '#7a3dd1'][i % 6], { x: EX - 1.0 + i * 0.075, y: 0.08 + h / 2, z: EZ + 0.18, sx: 0.065, sy: h, sz: 0.28 }); }
  // troféus dourados (prateleira 3)
  for (let i = 0; i < 4; i++) {
    const x = EX - 0.85 + i * 0.32, y0 = 1.2, s = 0.8 + (i % 2) * 0.35;
    b.add(G.box, '#3a2a1a', { x, y: y0 + 0.05 * s, z: EZ + 0.2, sx: 0.16 * s, sy: 0.1 * s, sz: 0.16 * s });
    b.add(G.cyl, '#e8b830', { x, y: y0 + 0.16 * s, z: EZ + 0.2, sx: 0.04 * s, sy: 0.14 * s, sz: 0.04 * s });
    b.add(new THREE.CylinderGeometry(0.5, 0.22, 1, 12), '#ffd34d', { x, y: y0 + 0.3 * s, z: EZ + 0.2, sx: 0.2 * s, sy: 0.18 * s, sz: 0.2 * s });
    for (const sd of [-1, 1]) b.add(G.torus, '#ffd34d', { x: x + sd * 0.11 * s, y: y0 + 0.3 * s, z: EZ + 0.2, s: 0.08 * s, ry: Math.PI / 2 });
  }
  // medalhas penduradas (prateleira 4)
  for (let i = 0; i < 7; i++) {
    const x = EX - 0.9 + i * 0.3, y = 1.88;
    b.add(G.box, ['#2a6fd1', '#e0202a', '#1f9e4a', '#ffd34d'][i % 4], { x: x - 0.03, y: y + 0.13, z: EZ + 0.38, sx: 0.04, sy: 0.22, sz: 0.01, rz: 0.25 });
    b.add(G.box, ['#2a6fd1', '#e0202a', '#1f9e4a', '#ffd34d'][i % 4], { x: x + 0.03, y: y + 0.13, z: EZ + 0.38, sx: 0.04, sy: 0.22, sz: 0.01, rz: -0.25 });
    b.add(G.cyl, i % 3 === 0 ? '#ffd34d' : i % 3 === 1 ? '#d9dde3' : '#d08a4a', { x, y, z: EZ + 0.39, sx: 0.12, sy: 0.02, sz: 0.12, rx: Math.PI / 2 });
  }
  // meias de Natal penduradas na estante
  [['#e0202a', -0.75], ['#1f9e4a', -0.1], ['#e0202a', 0.55]].forEach(([c, dx]) => {
    const x = EX + dx, z = EZ + 0.42;
    b.add(G.box, c, { x, y: 2.15, z, sx: 0.16, sy: 0.34, sz: 0.06 });
    b.add(G.box, c, { x: x + 0.07, y: 1.98, z, sx: 0.3, sy: 0.13, sz: 0.06 });
    b.add(G.box, '#ffffff', { x, y: 2.34, z: z + 0.005, sx: 0.2, sy: 0.08, sz: 0.07 });
  });
  // patins de verdade na estante (lembrança)
  b.add(G.box, '#ffffff', { x: EX + 0.65, y: 2.4, z: EZ + 0.2, sx: 0.14, sy: 0.12, sz: 0.3 });
  b.add(G.cyl, '#ffffff', { x: EX + 0.65, y: 2.52, z: EZ + 0.13, sx: 0.15, sy: 0.18, sz: 0.15 });
  for (const zz of [0.08, 0.32]) b.add(G.cyl, '#ff6fa8', { x: EX + 0.65, y: 2.32, z: EZ + zz, sx: 0.08, sy: 0.16, sz: 0.08, rz: Math.PI / 2 });
  // aparador perto da porta (onde fica o gimbal) + abajur
  const AX = 4.15, AZ = -2.1;
  b.add(G.box, '#8a5a36', { x: AX, y: 0.75, z: AZ, sx: 0.8, sy: 0.06, sz: 0.5 });
  b.add(G.box, '#6b4226', { x: AX, y: 0.37, z: AZ, sx: 0.74, sy: 0.74, sz: 0.44 });
  b.add(G.cyl, '#d9c1a0', { x: AX + 0.2, y: 0.95, z: AZ - 0.1, sx: 0.06, sy: 0.35, sz: 0.06 });
  b.glow(new THREE.CylinderGeometry(0.4, 0.55, 1, 12, 1, true), '#ffe2a8', { x: AX + 0.2, y: 1.22, z: AZ - 0.1, sx: 0.4, sy: 0.3, sz: 0.4 });
  // patins e mochila perto da porta
  for (const s of [0, 1]) {
    const x = 4.05 - s * 0.22, z = 0.35 + s * 0.1;
    b.add(G.box, '#ffffff', { x, y: 0.12, z, sx: 0.18, sy: 0.12, sz: 0.34, ry: 0.3 });
    b.add(G.cyl, '#ffffff', { x, y: 0.25, z: z - 0.05, sx: 0.18, sy: 0.22, sz: 0.18 });
    b.add(G.box, '#ff6fa8', { x, y: 0.2, z, sx: 0.19, sy: 0.03, sz: 0.3, ry: 0.3 });
    for (const zz of [-0.1, 0.12]) b.add(G.cyl, '#6ee7c5', { x, y: 0.05, z: z + zz, sx: 0.1, sy: 0.18, sz: 0.1, rz: Math.PI / 2 });
  }
  b.add(G.box, '#7a3dd1', { x: 4.2, y: 0.32, z: 1.0, sx: 0.32, sy: 0.6, sz: 0.48, rz: 0.08 });
  b.add(G.sph, '#7a3dd1', { x: 4.2, y: 0.62, z: 1.0, sx: 0.33, sy: 0.2, sz: 0.48 });
  b.add(G.box, '#ff4fa3', { x: 4.03, y: 0.25, z: 1.0, sx: 0.05, sy: 0.3, sz: 0.36 });
  // árvore de Natal grande no canto
  const TX = -3.7, TZ = -2.55;
  b.add(G.cyl, '#b8222e', { x: TX, y: 0.2, z: TZ, sx: 0.7, sy: 0.4, sz: 0.7 }); // vaso
  b.add(G.cyl, '#6e4a2c', { x: TX, y: 0.5, z: TZ, sx: 0.18, sy: 0.4, sz: 0.18 });
  for (let i = 0; i < 5; i++) b.add(G.cone, i % 2 ? '#1f8f45' : '#26a653', { x: TX, y: 0.95 + i * 0.42, z: TZ, sx: 2.0 - i * 0.36, sy: 0.9, sz: 2.0 - i * 0.36 });
  b.glow(STAR, '#ffe14d', { x: TX, y: 3.05, z: TZ, s: 0.75, ry: 0.5 });
  for (let i = 0; i < 18; i++) { const h = i / 18, a = i * 2.5, rr = 0.95 - h * 0.75; b.add(G.sph, ['#e0202a', '#ffd34d', '#3fb8ff', '#ffffff'][i % 4], { x: TX + Math.cos(a) * rr, y: 0.85 + h * 1.95, z: TZ + Math.sin(a) * rr, s: 0.12 }); }
  [[-0.9, 0.5, 0.55, '#e0202a'], [0.1, 0.9, 0.42, '#3fb8ff'], [0.85, 0.45, 0.5, '#ffd34d'], [-0.2, 1.15, 0.36, '#ff4fa3'], [0.6, 1.0, 0.3, '#9ee21f'], [-1.0, -0.4, 0.4, '#7a3dd1']].forEach(([dx, dz, s, c]) => giftDeco(b, TX + 0.3 + dx, TZ + dz, s, c));
  // porta: batente
  b.add(G.box, '#ffffff', { x: XR - 0.02, y: DH + 0.05, z: (DZ0 + DZ1) / 2, sx: 0.12, sy: 0.1, sz: DZ1 - DZ0 + 0.2 });
  for (const z of [DZ0 - 0.05, DZ1 + 0.05]) b.add(G.box, '#ffffff', { x: XR - 0.02, y: DH / 2, z, sx: 0.12, sy: DH, sz: 0.1 });
  const mesh = b.build(); shadowed(mesh); room.add(mesh);

  // pisca-pisca da árvore que pisca de verdade (3 grupos alternados)
  const blink = [];
  for (let gi = 0; gi < 3; gi++) {
    const lb = new Builder();
    for (let i = gi; i < 60; i += 3) { const h = i / 60, a = i * 2.2, rr = 1.0 - h * 0.82; lb.glow(G.sphLo, BULBS[i % 6], { x: TX + Math.cos(a) * rr, y: 0.8 + h * 2.1, z: TZ + Math.sin(a) * rr, s: 0.09 }); }
    const m = lb.build(); m.material = new THREE.MeshBasicMaterial({ vertexColors: true }); room.add(m); blink.push(m);
  }
  const treeGlow = glowSprite('#ffd38a', 3.2, 0.35); treeGlow.position.set(TX, 1.8, TZ + 0.3); room.add(treeGlow);
  const treeLight = new THREE.PointLight('#ffb870', 6, 7, 1.6); treeLight.position.set(TX + 0.6, 1.6, TZ + 0.9); room.add(treeLight);
  const lampLight = new THREE.PointLight('#ffd8a0', 3, 5, 1.6); lampLight.position.set(AX + 0.2, 1.3, AZ + 0.3); room.add(lampLight);

  // porta-retratos (texturas)
  [['skate', -0.55, 1.36], ['familia', 0.25, 0.78], ['equipe', 0.65, 1.4]].forEach(([k, dx, y]) => {
    const fr = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.03), new THREE.MeshLambertMaterial({ color: k === 'skate' ? '#ff4fa3' : '#d9b07a' }));
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.35), new THREE.MeshLambertMaterial({ map: photoTex(k) })); ph.position.z = 0.017;
    fr.add(back, ph); fr.position.set(EX + dx, y + 0.24, EZ + 0.28); fr.rotation.x = -0.12; shadowed(fr); room.add(fr);
  });
  // manta xadrez no braço do sofá
  const plaid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.85), new THREE.MeshLambertMaterial({ map: plaidTex() }));
  plaid.position.set(SX - 0.9, 0.63, SZ + 0.05); plaid.rotation.set(0, 0.2, -0.08); shadowed(plaid); room.add(plaid);
  const plaid2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.6, 0.04), plaid.material); plaid2.position.set(SX - 1.36, 0.5, SZ + 0.05); plaid2.rotation.y = Math.PI / 2; shadowed(plaid2); room.add(plaid2);

  // lá fora pela janela: céu de fim de tarde, prédios do bairro e o morro
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ map: outsideTex(), fog: false })); sky.position.set(2, 5, -22); room.add(sky);
  const ob = new Builder(); const r2 = mulberry(5);
  ob.add(G.ico1, '#3f7f4a', { x: -3, y: -1, z: -20, sx: 26, sy: 14, sz: 6 }); // morro
  ob.add(G.box, '#6f6a62', { x: 2, y: -0.05, z: -9, sx: 20, sy: 0.1, sz: 12 });
  for (let i = 0; i < 9; i++) {
    const x = -4 + i * 1.9 + r2(), z = -8 - r2() * 6, w = 1.4 + r2(), h = 2 + r2() * 6;
    ob.add(G.box, ['#f2d0b0', '#d8c6e8', '#f4e6c8', '#c8dcef', '#f7c2b8'][i % 5], { x, y: h / 2, z, sx: w, sy: h, sz: 1.5 });
    for (let f = 0; f < Math.floor(h / 0.8); f++) for (let k = 0; k < 2; k++) if (r2() < 0.55) ob.glow(G.box, r2() < 0.8 ? '#ffe6a3' : '#ffb3d9', { x: x - w / 4 + k * w / 2, y: 0.6 + f * 0.8, z: z + 0.76, sx: w * 0.25, sy: 0.35, sz: 0.02 });
  }
  ob.add(G.cylLo, '#3d4250', { x: 4.2, y: 2, z: -6, sx: 0.12, sy: 4, sz: 0.12 }); // poste
  ob.add(G.box, '#3d4250', { x: 3.6, y: 3.6, z: -6, sx: 1.4, sy: 0.04, sz: 0.04 }); // fio
  ob.glow(G.sphLo, '#fff2c0', { x: 3.4, y: 3.9, z: -6, s: 0.3 });
  const out = ob.build(); room.add(out);
  const sunPatch = glowSprite('#ffb070', 6, 0.5); sunPatch.position.set(2.1, 1.8, D0 - 3); room.add(sunPatch);

  // porta (gira na dobradiça)
  const door = new THREE.Group(); door.position.set(XR, 0, DZ1); room.add(door);
  const db = new Builder();
  db.add(G.box, '#a8643a', { y: DH / 2, z: -(DZ1 - DZ0) / 2, sx: 0.06, sy: DH, sz: DZ1 - DZ0 });
  for (const [y, h] of [[0.6, 0.8], [1.55, 0.8]]) db.add(G.box, '#96552f', { x: -0.035, y, z: -(DZ1 - DZ0) / 2, sx: 0.02, sy: h, sz: (DZ1 - DZ0) * 0.7 });
  db.add(G.sph, '#ffd34d', { x: -0.07, y: 1.05, z: -(DZ1 - DZ0) + 0.12, s: 0.07 });
  // guirlanda na porta
  const gz = -(DZ1 - DZ0) / 2;
  db.add(new THREE.TorusGeometry(0.24, 0.08, 8, 18), '#1f7a3c', { x: -0.09, y: 1.65, z: gz, ry: Math.PI / 2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; db.add(G.sphLo, i % 2 ? '#e0202a' : '#ffd34d', { x: -0.14, y: 1.65 + Math.sin(a) * 0.24, z: gz + Math.cos(a) * 0.24, s: 0.06 }); }
  db.add(G.box, '#e0202a', { x: -0.12, y: 1.42, z: gz, sx: 0.04, sy: 0.08, sz: 0.2 });
  door.add(shadowed(db.build()));
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshBasicMaterial({ color: '#ffe0a8', fog: false })); outside.position.set(XR + 0.6, 1.1, (DZ0 + DZ1) / 2); outside.rotation.y = -Math.PI / 2; room.add(outside);

  // gimbal em cima do aparador
  const gim = new THREE.Group(); gim.position.set(AX - 0.15, 0.78, AZ + 0.05); room.add(gim);
  const gb = new Builder();
  gb.add(G.cyl, '#9aa1a8', { y: 0.13, sx: 0.075, sy: 0.26, sz: 0.075 });
  gb.add(G.box, '#dfe1e6', { y: 0.36, sx: 0.17, sy: 0.33, sz: 0.026, rx: -0.3 });
  gim.add(shadowed(gb.build()));
  gim.rotation.z = Math.PI / 2 - 0.2; gim.position.y = 0.82;

  return { room, door, blink, treeLight, gimbal: gim, spots: { door: new THREE.Vector3(XR - 0.6, 0, (DZ0 + DZ1) / 2), table: new THREE.Vector3(AX - 0.75, 0, AZ + 0.35), out: new THREE.Vector3(XR + 1.6, 0, (DZ0 + DZ1) / 2), grumpWin: new THREE.Vector3(2.6, -0.35, D0 - 1.1) } };
}
