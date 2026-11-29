// Personagens modelados em código (low-poly fofo). Cada parte rígida é mesclada
// num único mesh com cores de vértice para economizar draw calls.
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, mat, canvasTex, shaggy, blobShadow, damp, lerp, clamp, heartShapeGeo, roundRect, castAll } from './util.js';

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
function segM(a, b, r, rz = null) {
  _a.set(...a); _b.set(...b);
  const d = _b.clone().sub(_a); const len = d.length(); d.normalize();
  _q.setFromUnitVectors(UP, d);
  return new THREE.Matrix4().compose(_a.clone().add(_b).multiplyScalar(0.5), _q, new THREE.Vector3(r * 2, len, (rz ?? r) * 2));
}
const seg = (bld, geo, color, a, b, r, rz) => bld.add(geo, color, { matrix: segM(a, b, r, rz) });

// ---------- Texturas ----------
const shirtTex = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#141414'; c.fillRect(0, 0, w, h);
  const cx = w / 2;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const glow = (fn) => { c.strokeStyle = 'rgba(170,255,180,0.25)'; c.lineWidth = 9; fn(); c.strokeStyle = '#c8f7c5'; c.lineWidth = 3.2; fn(); };
  // clavículas
  glow(() => { c.beginPath(); c.moveTo(cx - 70, 40); c.quadraticCurveTo(cx - 30, 30, cx - 6, 50); c.moveTo(cx + 70, 40); c.quadraticCurveTo(cx + 30, 30, cx + 6, 50); c.stroke(); });
  // esterno
  glow(() => { c.beginPath(); c.moveTo(cx - 8, 48); c.lineTo(cx - 9, 150); c.lineTo(cx, 168); c.lineTo(cx + 9, 150); c.lineTo(cx + 8, 48); c.closePath(); c.stroke(); });
  // costelas
  for (let i = 0; i < 7; i++) {
    const y = 58 + i * 17, sp = 58 + i * 4 - (i > 4 ? (i - 4) * 10 : 0), drop = 22 + i * 3;
    glow(() => {
      c.beginPath(); c.moveTo(cx - 10, y); c.bezierCurveTo(cx - sp * 0.7, y - 10, cx - sp - 8, y + 2, cx - sp + 4, y + drop);
      c.moveTo(cx + 10, y); c.bezierCurveTo(cx + sp * 0.7, y - 10, cx + sp + 8, y + 2, cx + sp - 4, y + drop); c.stroke();
    });
  }
  // coluna embaixo
  c.strokeStyle = 'rgba(160,220,160,0.45)'; c.lineWidth = 3;
  for (let i = 0; i < 4; i++) { c.strokeRect(cx - 9, 178 + i * 16, 18, 11); }
  // coração (lado esquerdo do peito dela = direita da imagem)
  const hx = cx + 36, hy = 82;
  c.fillStyle = 'rgba(190,255,190,0.55)'; c.beginPath(); c.ellipse(hx, hy + 2, 26, 22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e0202a';
  c.beginPath(); c.moveTo(hx, hy + 18); c.bezierCurveTo(hx - 26, hy, hx - 18, hy - 20, hx, hy - 8); c.bezierCurveTo(hx + 18, hy - 20, hx + 26, hy, hx, hy + 18); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx - 9, hy - 6); c.quadraticCurveTo(hx - 3, hy - 10, hx + 2, hy - 3); c.stroke();
  // bainha
  c.fillStyle = '#0c0c0c'; c.fillRect(0, h - 10, w, 10);
});
// Agasalho de competição da Fefe (APT · Associação Patinação para Todos): roxo em degradê
const aptJacketTex = canvasTex(512, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#b8a2f0"); g.addColorStop(0.45, "#8a64dc"); g.addColorStop(1, "#4b2a9e");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const cx = w / 2;
  c.fillStyle = "#f4f0ff"; c.fillRect(cx - 2, 0, 4, h); // zíper
  c.textAlign = "center"; c.fillStyle = "#ffffff";
  c.font = "900 34px \"Baloo 2\", sans-serif"; c.fillText("APT", cx + 56, 70);
  c.font = "700 11px \"Baloo 2\", sans-serif"; c.fillText("associação", cx + 56, 86); c.fillText("patinação", cx + 56, 98); c.fillText("para todos", cx + 56, 110);
  c.fillStyle = "#3a2080"; c.fillRect(0, h - 12, w, 12); // barra
});
const aptLegTex = canvasTex(64, 512, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2);
  c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "800 34px \"Baloo 2\", sans-serif"; c.fillText("Patinação para todos", 0, 0); c.restore();
});
function plainTex(color, trim) {
  return canvasTex(64, 64, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); if (trim) { c.fillStyle = trim; c.fillRect(0, h - 10, w, 10); } });
}
export const phoneScreenTex = canvasTex(128, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff9e6d'); g.addColorStop(0.55, '#ffcf8a'); g.addColorStop(0.56, '#3f8fbf'); g.addColorStop(1, '#2a5f86');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(w * 0.6, h * 0.48, 18, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, w, 34);
  c.fillStyle = '#fff'; c.font = 'bold 20px sans-serif'; c.fillText('REC', 36, 24); c.fillText('4K', 92, 24);
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2; c.strokeRect(14, 48, w - 28, h - 80);
  c.beginPath(); c.arc(w / 2, h - 18, 10, 0, Math.PI * 2); c.stroke();
});

// ---------- Rig genérico ----------
class Rig {
  constructor() { this.t = {}; this.j = {}; this.k = 14; }
  add(name, obj) { this.j[name] = obj; this.t[name] = { x: 0, y: 0, z: 0 }; }
  set(name, x = 0, y = 0, z = 0) { const t = this.t[name]; if (t) { t.x = x; t.y = y; t.z = z; } }
  apply(dt, k = this.k) {
    for (const n in this.j) {
      const o = this.j[n], t = this.t[n];
      o.rotation.x = damp(o.rotation.x, t.x, k, dt); o.rotation.y = damp(o.rotation.y, t.y, k, dt); o.rotation.z = damp(o.rotation.z, t.z, k, dt);
    }
  }
  snap() { for (const n in this.j) { const o = this.j[n], t = this.t[n]; o.rotation.set(t.x, t.y, t.z); } }
}

// ---------- Patinadora (Maria e equipe) ----------
export const SKIN_MARIA = '#dcaa86'; // moreno claro
export class Girl {
  constructor(o = {}) {
    this.o = Object.assign({ skin: SKIN_MARIA, hair: 'straight', hairColor: '#1d130f', glasses: false, cast: false, gimbal: false, outfit: 'maria', eyes: '#3a2216', pants: '#6f93c9', skate: '#f6f2ee', wheels: '#6ee7c5', accent: '#ff6fa8', hat: null, scale: 1 }, o);
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    this.rig = new Rig();
    this.mode = 'idle'; this.time = 0; this.modeTime = 0; this.phase = 0; this.speed = 1;
    this.lean = 0; this.bodyY = 0; this.bodyYT = 0;
    this.build();
    this.root.scale.setScalar(this.o.scale);
    this.shadow = blobShadow(1.1); this.root.add(this.shadow); castAll(this.root, true, false);
  }
  build() {
    const o = this.o, HIP = 0.92;
    const pelvis = new THREE.Group(); pelvis.position.y = HIP; this.body.add(pelvis); this.pelvis = pelvis;
    const outfit = OUTFITS[o.outfit] || OUTFITS.maria;
    // quadril
    let b = new Builder();
    b.add(G.cyl, outfit.pants || o.pants, { y: -0.02, sx: 0.44, sy: 0.2, sz: 0.36 });
    if (outfit.skirt) b.add(new THREE.CylinderGeometry(0.2, 0.42, 0.3, 14, 1, true), outfit.skirt, { y: -0.06 });
    if (outfit.skirtTrim) b.add(new THREE.TorusGeometry(0.42, 0.045, 5, 18), outfit.skirtTrim, { y: -0.21, rx: Math.PI / 2 });
    pelvis.add(b.build());
    if (outfit.skirt) { const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.42, 0.3, 14, 1, true), mat(outfit.skirt, { side: THREE.BackSide })); inner.position.y = -0.06; pelvis.add(inner); }
    // pernas
    for (const side of [1, -1]) {
      const leg = new THREE.Group(); leg.position.set(0.12 * side, -0.02, 0); pelvis.add(leg);
      b = new Builder();
      seg(b, G.cyl, outfit.legs || o.pants, [0, 0, 0], [0, -0.34, 0], 0.095);
      b.add(G.sph, outfit.legs || o.pants, { y: -0.34, s: 0.18 });
      leg.add(b.build());
      const knee = new THREE.Group(); knee.position.y = -0.34; leg.add(knee);
      b = new Builder();
      seg(b, G.cyl, outfit.shins || outfit.legs || o.pants, [0, 0, 0], [0, -0.28, 0], 0.085);
      if (o.shoes === "sneaker") { // tênis branco
        b.add(G.box, "#f4f4f6", { y: -0.33, z: 0.05, sx: 0.18, sy: 0.15, sz: 0.32 });
        b.add(G.sph, "#f4f4f6", { y: -0.33, z: 0.2, sx: 0.18, sy: 0.15, sz: 0.12 });
        b.add(G.box, "#c9ccd3", { y: -0.425, z: 0.06, sx: 0.19, sy: 0.04, sz: 0.36 });
        b.add(G.box, "#b9a3ee", { y: -0.3, z: 0.13, sx: 0.08, sy: 0.02, sz: 0.1 });
        knee.add(b.build());
        if (side > 0) { // escrita "Patinação para todos" na perna
          const dm = new THREE.MeshBasicMaterial({ map: aptLegTex, transparent: true, depthWrite: false });
          const d1 = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.48), dm); d1.position.set(0.1, -0.1, 0.02); d1.rotation.y = Math.PI / 2 - 0.25; knee.add(d1);
        }
        this.rig.add(side > 0 ? "legL" : "legR", leg); this.rig.add(side > 0 ? "kneeL" : "kneeR", knee);
        continue;
      }
      // patins (quad)
      const sk = o.skate, wh = outfit.wheels || o.wheels;
      b.add(G.cyl, sk, { y: -0.27, sx: 0.2, sy: 0.16, sz: 0.2 });
      b.add(G.box, sk, { y: -0.33, z: 0.05, sx: 0.19, sy: 0.13, sz: 0.34 });
      b.add(G.sph, sk, { y: -0.33, z: 0.21, sx: 0.19, sy: 0.13, sz: 0.12 });
      b.add(G.box, o.accent, { y: -0.3, z: 0.0, sx: 0.2, sy: 0.03, sz: 0.3 });
      b.add(G.box, '#ffffff', { y: -0.24, z: 0.12, sx: 0.08, sy: 0.02, sz: 0.1 }); // cadarço
      b.add(G.box, '#b8bcc4', { y: -0.41, z: 0.05, sx: 0.15, sy: 0.03, sz: 0.34 });
      b.add(G.cyl, '#d8304a', { y: -0.43, z: 0.25, sx: 0.07, sy: 0.07, sz: 0.07, rx: Math.PI / 2 }); // freio
      for (const zz of [-0.07, 0.17]) for (const xx of [-0.085, 0.085]) b.add(G.cyl, wh, { x: xx, y: -0.46, z: zz, sx: 0.12, sy: 0.05, sz: 0.12, rz: Math.PI / 2 });
      knee.add(b.build());
      this.rig.add(side > 0 ? 'legL' : 'legR', leg); this.rig.add(side > 0 ? 'kneeL' : 'kneeR', knee);
    }
    // tronco
    const torso = new THREE.Group(); torso.position.y = 0.04; pelvis.add(torso); this.torso = torso;
    const topMat = o.outfit === 'maria' ? new THREE.MeshLambertMaterial({ map: shirtTex }) : o.outfit === 'fefe' ? new THREE.MeshLambertMaterial({ map: aptJacketTex }) : mat(outfit.top);
    const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.215, 0.58, 20, 1, false, Math.PI, Math.PI * 2), topMat);
    shirt.position.y = 0.27; torso.add(shirt);
    b = new Builder();
    const topC = outfit.top;
    for (const s of [1, -1]) b.add(G.sph, topC, { x: 0.2 * s, y: 0.52, sx: 0.2, sy: 0.16, sz: 0.24 });
    b.add(G.cyl, topC, { y: 0.56, sx: 0.4, sy: 0.04, sz: 0.4 });
    b.add(G.cyl, o.skin, { y: 0.63, sx: 0.13, sy: 0.14, sz: 0.13 }); // pescoço
    if (outfit.collar) b.add(new THREE.TorusGeometry(0.15, 0.05, 6, 14), outfit.collar, { y: 0.58, rx: Math.PI / 2 });
    if (outfit.belt) b.add(G.cyl, outfit.belt, { y: 0.02, sx: 0.45, sy: 0.06, sz: 0.45 });
    if (outfit.buttons) for (let i = 0; i < 3; i++) b.add(G.sph, outfit.buttons, { y: 0.42 - i * 0.12, z: 0.235, s: 0.05 });
    if (o.outfit === 'maria') { // colar "Maria"
      b.add(new THREE.TorusGeometry(0.14, 0.006, 4, 20, Math.PI), '#e8e8ef', { y: 0.585, z: 0.02, rx: Math.PI / 2 + 0.5, rz: Math.PI });
      b.add(G.box, '#f2f2f7', { y: 0.5, z: 0.2, sx: 0.09, sy: 0.025, sz: 0.01, rx: -0.3 });
    }
    // braço direito engessado + tipoia (fixo)
    const S = [-0.29, 0.5, 0], E = [-0.27, 0.2, 0.14], W = [0.07, 0.25, 0.34];
    if (o.cast) {
      seg(b, G.cyl, topC, S, [-0.285, 0.4, 0.04], 0.085);
      seg(b, G.cyl, o.skin, [-0.285, 0.4, 0.04], E, 0.065);
      seg(b, G.cyl, '#f3efe6', E, W, 0.085, 0.08); // gesso
      b.add(G.sph, '#f3efe6', { x: E[0], y: E[1], z: E[2], s: 0.17 });
      b.add(G.sph, '#f3efe6', { x: W[0], y: W[1], z: W[2], sx: 0.17, sy: 0.15, sz: 0.17 });
      b.add(G.sph, o.skin, { x: W[0] + 0.07, y: W[1] - 0.01, z: W[2] + 0.04, sx: 0.1, sy: 0.07, sz: 0.1 }); // pontinha dos dedos
      for (let i = 1; i < 6; i++) { const t = i / 6; b.add(new THREE.TorusGeometry(0.085, 0.006, 3, 12), '#b9b3a6', { matrix: (() => { const m = segM(E, W, 1); const p = new THREE.Vector3().lerpVectors(new THREE.Vector3(...E), new THREE.Vector3(...W), t); const q = new THREE.Quaternion().setFromRotationMatrix(m); q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 + 0.25)); return new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)); })() }); }
      // tipoia
      seg(b, G.box, '#fbfaf6', [0.12, 0.6, 0.08], [0.04, 0.24, 0.36], 0.032, 0.01);
      seg(b, G.box, '#fbfaf6', [-0.12, 0.6, 0.1], [-0.23, 0.19, 0.21], 0.032, 0.01);
      seg(b, G.cyl, '#fbfaf6', [-0.22, 0.16, 0.2], [0.05, 0.2, 0.37], 0.1, 0.07);
    }
    torso.add(b.build());
    // braços animados
    const arms = o.cast ? [1] : [1, -1];
    for (const side of arms) {
      const arm = new THREE.Group(); arm.position.set(0.29 * side, 0.5, 0); torso.add(arm);
      b = new Builder();
      seg(b, G.cyl, topC, [0, 0.02, 0], [0, -0.12, 0], 0.085);
      seg(b, G.cyl, outfit.sleeves || o.skin, [0, -0.1, 0], [0, -0.27, 0], 0.065);
      b.add(G.sph, outfit.sleeves || o.skin, { y: -0.27, s: 0.13 });
      arm.add(b.build());
      const fore = new THREE.Group(); fore.position.y = -0.27; arm.add(fore);
      b = new Builder();
      seg(b, G.cyl, outfit.sleeves || o.skin, [0, 0, 0], [0, -0.24, 0], 0.058);
      if (outfit.cuff) b.add(new THREE.TorusGeometry(0.065, 0.03, 5, 10), outfit.cuff, { y: -0.2, rx: Math.PI / 2 });
      b.add(G.sph, o.skin, { y: -0.29, sx: 0.12, sy: 0.14, sz: 0.1 });
      fore.add(b.build());
      if (side > 0) { const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.07, 3, 6), mat(o.skin)); th.position.set(0, -0.28, 0.07); th.rotation.x = Math.PI / 2; th.visible = false; fore.add(th); this.thumb = th; }
      this.rig.add(side > 0 ? 'armL' : 'armR', arm); this.rig.add(side > 0 ? 'foreL' : 'foreR', fore);
      if (side > 0 && o.gimbal) this.buildGimbal(fore);
    }
    // cabeça
    const head = new THREE.Group(); head.position.y = 0.64; torso.add(head); this.head = head;
    this.buildHead(head);
    this.rig.add('body', this.body); this.rig.add('pelvis', pelvis); this.rig.add('torso', torso); this.rig.add('head', head);
    this.setBase();
    this.rig.snap();
  }
  buildGimbal(fore) {
    const g = new THREE.Group(); g.position.set(0, -0.29, 0.02); fore.add(g); this.gimbal = g;
    const b = new Builder(), gr = '#9aa1a8', dk = '#6c7178';
    b.add(G.cyl, gr, { y: 0.03, sx: 0.075, sy: 0.26, sz: 0.075 });
    b.add(G.cyl, dk, { y: 0.1, z: 0.035, sx: 0.025, sy: 0.02, sz: 0.025, rx: Math.PI / 2 });
    b.add(G.cyl, gr, { y: 0.19, sx: 0.09, sy: 0.07, sz: 0.09 });
    seg(b, G.box, gr, [0, 0.2, 0], [-0.1, 0.32, 0], 0.03, 0.03);
    b.add(G.cyl, gr, { x: -0.1, y: 0.34, sx: 0.07, sy: 0.06, sz: 0.07, rz: Math.PI / 2 });
    seg(b, G.box, gr, [-0.1, 0.34, 0], [0, 0.4, -0.03], 0.025, 0.025);
    b.add(G.box, dk, { y: 0.42, z: -0.03, sx: 0.2, sy: 0.04, sz: 0.04 });
    g.add(b.build());
    // iPhone 17 Pro (prata)
    const ph = new THREE.Group(); ph.position.set(0, 0.42, 0); g.add(ph); this.phone = ph;
    const pb = new Builder(), sil = '#dfe1e6';
    pb.add(G.box, sil, { sx: 0.17, sy: 0.33, sz: 0.026 });
    pb.add(G.box, '#cfd2d8', { y: 0.115, z: 0.018, sx: 0.17, sy: 0.085, sz: 0.012 }); // platô da câmera
    for (const [x, y] of [[-0.05, 0.135], [-0.05, 0.095], [-0.015, 0.115]]) {
      pb.add(G.cyl, '#2b2f36', { x, y, z: 0.027, sx: 0.034, sy: 0.012, sz: 0.034, rx: Math.PI / 2 });
      pb.add(G.cyl, '#5e7fb8', { x, y, z: 0.033, sx: 0.016, sy: 0.004, sz: 0.016, rx: Math.PI / 2 });
    }
    pb.add(G.cyl, '#fff7d6', { x: 0.05, y: 0.13, z: 0.026, sx: 0.016, sy: 0.006, sz: 0.016, rx: Math.PI / 2 });
    ph.add(pb.build());
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.31), new THREE.MeshBasicMaterial({ map: phoneScreenTex }));
    scr.position.z = -0.0135; scr.rotation.y = Math.PI; ph.add(scr);
    const recMat = new THREE.MeshBasicMaterial({ color: 0xff1a2e });
    this.recDots = [];
    const d1 = new THREE.Mesh(new THREE.CircleGeometry(0.013, 10), recMat); d1.position.set(0.05, 0.135, -0.0145); d1.rotation.y = Math.PI; ph.add(d1);
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), recMat); d2.position.set(0.05, 0.095, 0.03); ph.add(d2);
    this.recDots.push(d1, d2);
  }
  buildHead(head) {
    const o = this.o, b = new Builder(), R = 0.34, cy = 0.3;
    b.add(G.sph, o.skin, { y: cy, sx: R * 2, sy: R * 1.96, sz: R * 1.96 });
    // orelhas e brincos
    for (const s of [1, -1]) {
      b.add(G.sph, o.skin, { x: 0.33 * s, y: cy, sx: 0.08, sy: 0.12, sz: 0.08 });
      if (o.hoops) b.add(new THREE.TorusGeometry(0.045, 0.009, 4, 14), '#f2cf5b', { x: 0.35 * s, y: cy - 0.12, ry: Math.PI / 2 }); // argolinhas
      else b.add(G.sph, '#f6d56b', { x: 0.345 * s, y: cy - 0.07, s: 0.03 });
    }
    b.add(G.sph, darker(o.skin, 0.9), { y: cy - 0.03, z: 0.335, sx: 0.07, sy: 0.055, sz: 0.06 }); // nariz
    for (const s of [1, -1]) b.add(G.sph, '#e98a7c', { x: 0.2 * s, y: cy - 0.07, z: 0.27, sx: 0.09, sy: 0.05, sz: 0.04, ry: 0.6 * s });
    // sobrancelhas
    for (const s of [1, -1]) b.add(G.box, darker(o.hairColor, 1), { x: 0.13 * s, y: cy + 0.135, z: 0.315, sx: 0.11, sy: 0.022, sz: 0.02, rz: -0.12 * s });
    // cabelo
    const hc = o.hairColor;
    b.add(new THREE.SphereGeometry(0.36, 16, 8, 0, Math.PI * 2, 0, 1.05), hc, { y: cy + 0.035, z: -0.015 });
    b.add(new THREE.SphereGeometry(0.365, 16, 10, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, o.hair === 'braids' || o.hair === 'bun' ? 2.0 : 2.35), hc, { y: cy + 0.01, z: -0.01 });
    if (o.hair === 'straight') {
      b.add(G.sph, hc, { y: cy - 0.58, z: -0.27, sx: 0.62, sy: 1.25, sz: 0.2 });
      b.add(G.sph, hc, { y: cy - 0.2, z: -0.22, sx: 0.7, sy: 0.6, sz: 0.3 });
      for (const s of [1, -1]) {
        b.add(G.sph, hc, { x: 0.27 * s, y: cy - 0.42, z: 0.06, sx: 0.15, sy: 0.95, sz: 0.12, rz: 0.05 * s, rx: -0.12 });
        b.add(G.sph, hc, { x: 0.3 * s, y: cy - 0.05, z: 0.08, sx: 0.12, sy: 0.4, sz: 0.14 });
      }
      b.add(G.box, darker(o.skin, 0.85), { y: cy + 0.345, z: 0.1, sx: 0.018, sy: 0.01, sz: 0.24, rx: 0.4 }); // risca no meio
    } else if (o.hair === 'braids') {
      for (const s of [1, -1]) {
        // tranças boxeadoras: gomos sobre o couro cabeludo, da testa até a nuca
        for (let k = 0; k < 9; k++) {
          const ph = 0.95 + k / 8 * 2.4, rr = 0.365;
          b.add(G.sph, k % 2 ? darker(hc, 1.3) : hc, { x: 0.1 * s * (1 - 0.15 * Math.sin(ph)), y: cy + 0.03 + Math.sin(ph) * rr, z: Math.cos(ph) * rr, sx: 0.12, sy: 0.08, sz: 0.12, rx: -ph });
        }
        const pts = [];
        for (let i = 0; i < 9; i++) { const t = i / 8; pts.push([0.27 * s + 0.03 * s * Math.sin(t * 3), cy - 0.12 - t * 0.85, -0.06 + t * 0.26]); }
        pts.forEach((p, i) => b.add(G.sph, i % 2 ? darker(hc, 1.25) : hc, { x: p[0], y: p[1], z: p[2], sx: 0.14 - i * 0.006, sy: 0.13, sz: 0.12 - i * 0.004, rz: (i % 2 ? 0.4 : -0.4) * s }));
        const e = pts[8];
        b.add(new THREE.TorusGeometry(0.04, 0.018, 4, 8), '#e94b7b', { x: e[0], y: e[1] - 0.06, z: e[2], rx: Math.PI / 2 });
        b.add(G.cone, hc, { x: e[0], y: e[1] - 0.13, z: e[2], sx: 0.08, sy: 0.12, sz: 0.08, rx: Math.PI });
      }
    } else if (o.hair === 'bun') {
      b.add(G.sph, hc, { y: cy + 0.38, z: -0.1, s: 0.26 });
    } else if (o.hair === 'ponytail') {
      b.add(G.sph, hc, { y: cy + 0.15, z: -0.36, s: 0.14 });
      seg(b, G.cone, hc, [0, cy + 0.12, -0.38], [0, cy - 0.45, -0.42], 0.1);
    } else if (o.hair === 'curlySide') {
      // cabelo longo e bem cacheado, jogado para o lado esquerdo dela (+x)
      const rr = (i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
      // topo liso (puxado, risca de lado) + volume atrás + MECHAS EM ESPIRAL (ringlets), como nas fotos
      const hl = "#3d2a23";
      b.add(G.sph, hc, { y: cy - 0.2, z: -0.2, sx: 0.62, sy: 0.7, sz: 0.3 }); // volume atrás
      b.add(G.sph, hc, { x: 0.24, y: cy - 0.42, z: -0.02, sx: 0.3, sy: 0.75, sz: 0.3, rz: 0.08 }); // massa do cabelo jogado no ombro (preenche entre as mechas)
      // cacho = molinha (tubo em hélice) — fica com cara de cacho em espiral, sem virar bolinhas soltas
      const strand = (x0, y0, z0, x1, y1, z1, turns, r0, ph, col) => {
        const A = new THREE.Vector3(x0, y0, z0), B = new THREE.Vector3(x1, y1, z1), dir = B.clone().sub(A), L = dir.length(); dir.normalize();
        const u = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize(), v = new THREE.Vector3().crossVectors(dir, u);
        const pts = [], N = Math.round(turns * 8);
        for (let k = 0; k <= N; k++) {
          const t = k / N, th = t * turns * Math.PI * 2 + ph, r = r0 * (0.75 + t * 0.5);
          pts.push(A.clone().addScaledVector(dir, t * L).addScaledVector(u, Math.cos(th) * r).addScaledVector(v, Math.sin(th) * r));
        }
        b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, 0.034, 5, false), col, {});
      };
      // cachos jogados por cima do ombro esquerdo dela (+x), caindo pela frente
      for (let i = 0; i < 10; i++) {
        const u = i / 9, x0 = 0.19 + u * 0.13 + rr(i) * 0.02, z0 = -0.18 + u * 0.24;
        strand(x0, cy - 0.04 - rr(i) * 0.06, z0, x0 + 0.02 + rr(i + 3) * 0.07, cy - 0.98 - rr(i + 6) * 0.18, z0 + 0.1 + rr(i + 1) * 0.06, 6 + rr(i + 2) * 2, 0.05, i * 1.7, i % 3 ? hc : hl);
      }
      // cachos nas costas
      for (let i = 0; i < 8; i++) { const x0 = -0.22 + i * 0.06; strand(x0, cy - 0.02, -0.27, x0 * 1.1, cy - 0.8 - rr(i + 20) * 0.12, -0.31, 5 + rr(i) * 1.5, 0.048, i * 2.3, i % 3 ? hc : hl); }
      // cachinhos atrás da orelha direita
      for (let i = 0; i < 2; i++) strand(-0.26 - i * 0.04, cy - 0.02, -0.08 - i * 0.07, -0.29 - i * 0.03, cy - 0.5, -0.12 - i * 0.07, 3.5, 0.04, i, hc);
      b.add(G.box, darker(o.skin, 0.85), { x: -0.08, y: cy + 0.345, z: 0.1, sx: 0.018, sy: 0.01, sz: 0.24, rx: 0.4 }); // risca de lado
    } else if (o.hair === 'curly') {
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; if (Math.sin(a) > 0.55) continue; b.add(G.sph, hc, { x: Math.cos(a) * 0.34, y: cy - 0.15 + (i % 3) * 0.04, z: Math.sin(a) * 0.3, s: 0.22 }); }
      b.add(G.sph, hc, { y: cy - 0.25, z: -0.2, sx: 0.65, sy: 0.6, sz: 0.35 });
    }
    // chapéu de figurino
    if (o.hat === 'noel') {
      b.add(G.cone, '#d9232e', { y: cy + 0.45, z: -0.05, sx: 0.55, sy: 0.5, sz: 0.55, rx: -0.5 });
      b.add(new THREE.TorusGeometry(0.29, 0.07, 6, 16), '#ffffff', { y: cy + 0.25, z: -0.02, rx: Math.PI / 2 - 0.25 });
      b.add(G.sph, '#ffffff', { y: cy + 0.6, z: -0.28, s: 0.13 });
    } else if (o.hat === 'elfa') {
      b.add(G.cone, '#1f9e4a', { y: cy + 0.5, sx: 0.5, sy: 0.6, sz: 0.5, rz: 0.6, x: -0.12 });
      b.add(new THREE.TorusGeometry(0.28, 0.06, 6, 16), '#d9232e', { y: cy + 0.26, rx: Math.PI / 2 });
      b.add(G.sph, '#ffd34d', { x: -0.42, y: cy + 0.68, s: 0.09 });
    } else if (o.hat === 'rena') {
      for (const s of [1, -1]) { seg(b, G.cyl, '#7a4a2a', [0.18 * s, cy + 0.3, 0], [0.3 * s, cy + 0.6, 0], 0.025); seg(b, G.cyl, '#7a4a2a', [0.24 * s, cy + 0.45, 0], [0.38 * s, cy + 0.52, 0], 0.02); }
      b.add(G.sph, '#e01d2e', { y: cy - 0.03, z: 0.35, s: 0.085 });
    }
    head.add(b.build());
    // olhos (abertos / felizes)
    const eyes = new THREE.Group(); head.add(eyes); this.eyes = eyes;
    const eb = new Builder();
    for (const s of [1, -1]) {
      eb.add(G.sph, '#ffffff', { x: 0.125 * s, y: cy + 0.02, z: 0.3, sx: 0.11, sy: 0.13, sz: 0.06 });
      eb.add(G.sph, o.eyes, { x: 0.125 * s, y: cy + 0.015, z: 0.322, sx: 0.085, sy: 0.105, sz: 0.04 });
      eb.add(G.sph, '#111111', { x: 0.125 * s, y: cy + 0.015, z: 0.336, sx: 0.045, sy: 0.055, sz: 0.02 });
      eb.add(G.sph, '#ffffff', { x: 0.125 * s + 0.02, y: cy + 0.045, z: 0.345, s: 0.028 });
      eb.add(G.box, '#1a1210', { x: 0.125 * s + 0.045 * s, y: cy + 0.075, z: 0.318, sx: 0.04, sy: 0.012, sz: 0.01, rz: 0.5 * s }); // cílio
      if (o.liner) { eb.add(G.box, '#0d0a0a', { x: 0.125 * s, y: cy + 0.078, z: 0.33, sx: 0.12, sy: 0.018, sz: 0.012 }); eb.add(G.box, '#0d0a0a', { x: 0.125 * s + 0.07 * s, y: cy + 0.09, z: 0.315, sx: 0.07, sy: 0.016, sz: 0.012, rz: 0.55 * s }); }
    }
    eyes.add(eb.build());
    this.eyesHappy = new THREE.Group(); head.add(this.eyesHappy); this.eyesHappy.visible = false;
    const hb = new Builder();
    for (const s of [1, -1]) hb.add(new THREE.TorusGeometry(0.05, 0.012, 4, 10, Math.PI), '#2a1a14', { x: 0.125 * s, y: cy + 0.0, z: 0.33 });
    this.eyesHappy.add(hb.build());
    // bocas
    const mSmile = new Builder();
    mSmile.add(new THREE.CircleGeometry(0.085, 14, Math.PI, Math.PI), '#7a2430', { y: cy - 0.1, z: 0.335 });
    mSmile.add(G.box, '#ffffff', { y: cy - 0.112, z: 0.338, sx: 0.15, sy: 0.022, sz: 0.004 });
    mSmile.add(new THREE.CircleGeometry(0.035, 8, Math.PI, Math.PI), '#e46a7a', { y: cy - 0.162, z: 0.3365, sx: 1.4 });
    this.mouthSmile = mSmile.build(); head.add(this.mouthSmile);
    if (o.bigSmile) this.mouthSmile.scale.set(1.3, 1, 1.02);
    const mO = new Builder();
    mO.add(G.sph, '#5a1a24', { y: cy - 0.12, z: 0.32, sx: 0.09, sy: 0.12, sz: 0.04 });
    mO.add(G.sph, '#e46a7a', { y: cy - 0.155, z: 0.33, sx: 0.06, sy: 0.03, sz: 0.02 });
    this.mouthO = mO.build(); head.add(this.mouthO); this.mouthO.visible = false;
    // óculos (armação transparente rosada)
    if (o.glasses) {
      const gb = new Builder();
      for (const s of [1, -1]) {
        gb.add(new THREE.TorusGeometry(0.095, 0.014, 5, 18), '#e9d6d0', { x: 0.13 * s, y: cy + 0.02, z: 0.36, sy: 0.85 });
        seg(gb, G.box, '#e9d6d0', [0.22 * s, cy + 0.045, 0.35], [0.33 * s, cy + 0.04, 0.02], 0.012, 0.012);
      }
      gb.add(G.box, '#e9d6d0', { y: cy + 0.04, z: 0.37, sx: 0.07, sy: 0.016, sz: 0.016 });
      const gm = gb.build(); head.add(gm);
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
      for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.088, 16), lensMat); l.position.set(0.13 * s, cy + 0.02, 0.361); l.scale.y = 0.85; head.add(l); }
      this.glassesObj = gm;
    }
  }
  setExpr(e) {
    this.eyes.visible = e !== 'happy';
    this.eyesHappy.visible = e === 'happy';
    this.mouthO.visible = e === 'shock';
    this.mouthSmile.visible = e !== 'shock';
    this.eyes.scale.setScalar(e === 'shock' ? 1.25 : 1);
  }
  play(mode) { if (this.mode !== mode) { this.mode = mode; this.modeTime = 0; } }
  get holdsG() { return this.o.gimbal && this.holding !== false; }
  setBase() {
    const r = this.rig;
    r.set('body'); r.set('pelvis'); r.set('torso'); r.set('head');
    r.set('legL', 0, 0, 0.03); r.set('legR', 0, 0, -0.03); r.set('kneeL'); r.set('kneeR');
    r.set('armL', 0.05, 0, 0.12); r.set('foreL', -0.25);
    r.set('armR', 0.05, 0, -0.12); r.set('foreR', -0.25);
    if (this.holdsG) { r.set('armL', -1.05, 0.25, 0.25); r.set('foreL', -0.75, 0, 0); }
  }
  holdGimbal() { // mantém o gimbal na vertical
    if (!this.gimbal) return;
    const aL = this.rig.j.armL, fL = this.rig.j.foreL;
    this.gimbal.rotation.x = -(aL.rotation.x + fL.rotation.x) - this.torso.rotation.x - this.pelvis.rotation.x;
    this.gimbal.rotation.z = -aL.rotation.z * 0.8;
    this.gimbal.rotation.y = -aL.rotation.y;
  }
  update(dt) {
    this.time += dt; this.modeTime += dt;
    const r = this.rig, t = this.time, mt = this.modeTime;
    this.setBase();
    let expr = 'smile', by = 0, k = 14;
    switch (this.mode) {
      case 'idle': {
        const br = Math.sin(t * 2.2);
        r.set('torso', 0.02 * br, 0, 0); r.set('head', 0.03 * br, Math.sin(t * 0.7) * 0.15, 0.04 * Math.sin(t * 0.9));
        by = 0.008 * br;
        if (!this.holdsG) { r.set('armL', 0.05, 0, 0.12 + 0.03 * br); }
        break;
      }
      case 'skate': {
        this.phase += dt * (3.2 + this.speed * 2.2);
        const p = this.phase, s = Math.sin(p), c = Math.cos(p);
        r.set('pelvis', 0, s * 0.18, s * 0.05);
        r.set('torso', 0.32, -s * 0.22, -s * 0.04);
        r.set('head', -0.22, s * 0.16, 0);
        // empurrada lateral alternada
        r.set('legL', -0.15 + Math.max(0, s) * 0.55, 0.15, 0.04 + Math.max(0, s) * 0.42);
        r.set('legR', -0.15 + Math.max(0, -s) * 0.55, -0.15, -0.04 - Math.max(0, -s) * 0.42);
        r.set('kneeL', 0.45 - Math.max(0, s) * 0.3); r.set('kneeR', 0.45 - Math.max(0, -s) * 0.3);
        by = -0.1 + Math.abs(c) * 0.04;
        if (!this.holdsG) { r.set('armL', -s * 0.7, 0, 0.25); r.set('armR', s * 0.7, 0, -0.25); r.set('foreL', -0.5); r.set('foreR', -0.5); }
        else r.set('armL', -1.0 - s * 0.05, 0.25, 0.25 + s * 0.04);
        r.set('body', 0, 0, this.lean);
        break;
      }
      case 'jump': {
        r.set('torso', 0.1); r.set('head', -0.15);
        r.set('legL', -0.9, 0, 0.12); r.set('legR', -0.2, 0, -0.12); r.set('kneeL', 1.3); r.set('kneeR', 1.6);
        if (!this.holdsG) { r.set('armL', -0.4, 0, 1.6); r.set('armR', -0.4, 0, -1.6); } else r.set('armL', -1.4, 0.2, 0.5);
        expr = 'happy'; k = 18;
        break;
      }
      case 'slide': {
        by = -0.42;
        r.set('torso', 0.7); r.set('head', -0.6);
        r.set('legL', -1.35, 0, 0.1); r.set('kneeL', 0.05); r.set('legR', -0.2, 0, -0.2); r.set('kneeR', 2.1);
        if (this.holdsG) r.set('armL', -1.4, 0.3, 0.3);
        k = 20;
        break;
      }
      case 'scare': {
        const w = Math.sin(mt * 40) * Math.max(0, 1 - mt * 1.5);
        r.set('torso', -0.45 + w * 0.1, 0, w * 0.1); r.set('head', -0.25, w * 0.3, 0);
        r.set('legL', -0.3, 0, 0.35); r.set('legR', 0.3, 0, -0.35); r.set('kneeL', 0.5); r.set('kneeR', 0.3);
        r.set('armL', -0.5 + w * 0.2, 0, 2.3);
        if (!this.holdsG) r.set('armR', -0.5, 0, -2.3);
        by = mt < 0.35 ? Math.sin(mt / 0.35 * Math.PI) * 0.45 : 0;
        expr = 'shock'; k = 22;
        break;
      }
      case 'fall': {
        if (mt < 0.3) { // tropeça
          r.set('body', 0.9, 0, 0.2); r.set('armL', -2.6, 0, 0.6); r.set('legL', 0.6); r.set('legR', 0.9); expr = 'shock'; k = 16;
        } else if (mt < 1.35) { // sentada no presente, tonta
          const wob = Math.sin(mt * 9);
          r.set('body', -0.25, 0, 0); r.set('torso', -0.2 + wob * 0.04, 0, wob * 0.12); r.set('head', 0.1, wob * 0.3, wob * 0.2);
          r.set('legL', -1.55, 0.15, 0.25); r.set('legR', -1.4, -0.15, -0.25); r.set('kneeL', 0.25); r.set('kneeR', 0.4);
          r.set('armL', -0.3, 0, 1.0);
          by = -0.15; expr = mt < 0.8 ? 'shock' : 'smile';
        } else { // levanta
          r.set('torso', 0.4); r.set('legL', -0.6); r.set('legR', -0.3); r.set('kneeL', 1.0); r.set('kneeR', 0.6);
          by = -0.25; k = 9;
        }
        break;
      }
      case 'cheer': {
        const hop = Math.abs(Math.sin(t * 7));
        by = hop * 0.18;
        r.set('torso', -0.15, Math.sin(t * 3.5) * 0.25, 0); r.set('head', -0.25, 0, Math.sin(t * 7) * 0.12);
        r.set('armL', -0.2, 0, 2.6 + Math.sin(t * 12) * 0.25); r.set('foreL', -0.4);
        if (!this.holdsG) { r.set('armR', -0.2, 0, -2.6 - Math.sin(t * 12 + 1) * 0.25); r.set('foreR', -0.4); }
        r.set('legL', -0.2, 0, 0.15); r.set('legR', 0.1, 0, -0.15); r.set('kneeL', 0.4 * hop); r.set('kneeR', 0.3 * hop);
        expr = 'happy';
        break;
      }
      case 'wave': {
        r.set('head', 0, 0, Math.sin(t * 2) * 0.08);
        r.set('armL', -0.3, 0, 2.5 + Math.sin(t * 10) * 0.35); r.set('foreL', -0.3);
        expr = 'happy';
        break;
      }
      case 'pose': { // pose da foto
        r.set('torso', -0.05, 0, 0.05); r.set('head', 0.05, 0, 0.12);
        if (this.holdsG) { r.set('armL', -0.9, -0.3, 0.9); r.set('foreL', -1.0); }
        else { r.set('armL', -0.2, 0, 2.4); r.set('foreL', -0.5); r.set('armR', -0.1, 0, -0.5); r.set('foreR', -1.6); }
        r.set('legL', 0, 0, 0.12); r.set('legR', 0.25, 0, -0.08); r.set('kneeR', 0.3);
        expr = 'happy';
        break;
      }
      case 'arabesque': {
        r.set('torso', 0.55, 0, 0); r.set('head', -0.5);
        r.set('legR', 1.4, 0, -0.1); r.set('kneeR', 0.1); r.set('legL', 0, 0, 0.05);
        r.set('armL', -1.4, 0, 0.6); if (!this.holdsG) r.set('armR', 0.4, 0, -1.5);
        expr = 'happy';
        break;
      }
      case 'spin': {
        r.set('armL', -0.1, 0, 1.4); if (!this.holdsG) r.set('armR', -0.1, 0, -1.4);
        r.set('legR', -0.4, 0, -0.3); r.set('kneeR', 0.9);
        expr = 'happy';
        break;
      }
      case 'toss': { // jogada pro alto: estrela
        r.set('armL', 0, 0, 2.2); r.set('foreL', -0.1);
        if (!this.holdsG) r.set('armR', 0, 0, -2.2);
        r.set('legL', 0, 0, 0.55); r.set('legR', 0, 0, -0.55); r.set('head', -0.3);
        expr = 'happy'; k = 10;
        break;
      }
      case 'lift': { // braços pra cima para jogar/receber
        r.set('armL', -2.9, 0, 0.2); r.set('foreL', -0.2); r.set('armR', -2.9, 0, -0.2); r.set('foreR', -0.2);
        r.set('torso', -0.15); r.set('head', -0.5); r.set('kneeL', 0.35); r.set('kneeR', 0.35); r.set('legL', -0.2); r.set('legR', -0.2);
        by = -0.04; expr = 'happy';
        break;
      }
      case "run": { // correndo a pé
        this.phase += dt * 11;
        const p = this.phase, s = Math.sin(p);
        r.set("legL", -s * 0.75, 0, 0.03); r.set("legR", s * 0.75, 0, -0.03);
        r.set("kneeL", 0.5 + Math.max(0, s) * 0.9); r.set("kneeR", 0.5 + Math.max(0, -s) * 0.9);
        r.set("armL", s * 0.8, 0, 0.15); r.set("armR", -s * 0.8, 0, -0.15); r.set("foreL", -1.1); r.set("foreR", -1.1);
        r.set("torso", 0.18); r.set("head", -0.1); by = Math.abs(Math.cos(p)) * 0.08; expr = "happy"; k = 20;
        break;
      }
      case 'thumbs': { // joinha
        r.set('armL', -1.25, 0, 0.35); r.set('foreL', -1.35, 0, 0); r.set('head', 0.05, 0, 0.1);
        r.set('torso', -0.05, 0.15, 0); expr = 'happy';
        break;
      }
      case 'lookself': { // se olha (blusa, tranças, patins)
        const p = Math.min(1, mt / 1.6);
        r.set('head', 0.55 - p * 0.5, Math.sin(mt * 2.4) * 0.5, 0); r.set('torso', 0.12, Math.sin(mt * 2.4) * 0.25, 0);
        r.set('armL', -0.3, 0, 0.7); r.set('foreL', -0.9);
        if (mt > 1.6) { r.set('head', -0.05, 0, 0.15); expr = 'happy'; }
        break;
      }
      case 'hug': { // abraço apertado
        r.set('armL', -1.35, -0.55, 0.25); r.set('foreL', -1.1, 0, 0);
        r.set('armR', -1.35, 0.55, -0.25); r.set('foreR', -1.1, 0, 0);
        r.set('torso', 0.1, 0, Math.sin(t * 3) * 0.06); r.set('head', 0.05, 0, Math.sin(t * 3) * 0.12 + 0.2);
        by = Math.abs(Math.sin(t * 6)) * 0.03; expr = 'happy'; k = 10;
        break;
      }
      case 'side': { // abraçada de lado: um braço por cima do ombro da amiga, o outro fazendo joinha
        const d = this.sideDir ?? 1, a = d > 0 ? 'L' : 'R', o = d > 0 ? 'R' : 'L'; // d = 1: amiga do lado esquerdo
        r.set('arm' + a, -0.15, 0, d * 1.7); r.set('fore' + a, -0.55, 0, 0);
        r.set('arm' + o, -1.25, 0, -d * 0.35); r.set('fore' + o, -1.35, 0, 0);
        r.set('head', 0.05, 0, d * (this.sideTilt ?? 0.18)); r.set('torso', 0, 0, d * 0.06);
        expr = 'happy';
        break;
      }
      case 'clap': {
        const c = Math.sin(t * 16);
        r.set('armL', -1.2, -0.5 + c * 0.2, 0.2); r.set('foreL', -0.6); r.set('armR', -1.2, 0.5 - c * 0.2, -0.2); r.set('foreR', -0.6);
        by = Math.abs(Math.sin(t * 5)) * 0.05; expr = 'happy';
        break;
      }
    }
    this.bodyY = damp(this.bodyY, by, k, dt);
    this.body.position.y = this.bodyY + (this.o.shoes === 'sneaker' ? -0.1 : 0);
    r.apply(dt, k);
    this.holdGimbal();
    if (this.gimbal) this.gimbal.visible = this.holding !== false;
    if (this.thumb) this.thumb.visible = this.mode === 'thumbs';
    this.setExpr(expr);
    if (this.recDots) { const on = (t % 1) < 0.6; for (const d of this.recDots) d.visible = on; }
  }
}
function darker(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }

const OUTFITS = {
  maria: { top: '#151515', pants: null, legs: null },
  noel: { top: '#d42330', pants: '#d42330', skirt: '#d42330', skirtTrim: '#ffffff', legs: '#f4e6e0', collar: '#ffffff', cuff: '#ffffff', sleeves: '#d42330', belt: '#1a1a1a', wheels: '#ff4f6a' },
  elfa: { top: '#1f9e4a', pants: '#1f9e4a', skirt: '#1f9e4a', skirtTrim: '#d42330', legs: '#ffffff', shins: '#d42330', collar: '#d42330', buttons: '#ffd34d', sleeves: '#1f9e4a', wheels: '#ffd34d' },
  rena: { top: '#8a5432', pants: '#8a5432', skirt: '#b0703f', skirtTrim: '#f3e3c6', legs: '#5b351e', collar: '#d42330', sleeves: '#8a5432', wheels: '#ffffff' },
  neve: { top: '#e9f3ff', pants: '#bcd8ff', skirt: '#bcd8ff', skirtTrim: '#ffffff', legs: '#ffffff', collar: '#7fb6ff', sleeves: '#e9f3ff', wheels: '#9fd0ff' },
  pessoa: { top: '#4a7bd1', pants: '#334', legs: null },
  fefe: { top: '#8a64dc', pants: '#5a36b0', legs: '#5f3bb6', shins: '#5232a6', sleeves: '#7f58d4', collar: '#b8a2f0', cuff: '#4b2a9e' },
};

export function buildMaria(opts) {
  return new Girl({ hair: opts.braids ? 'braids' : 'straight', glasses: !!opts.glasses, cast: true, gimbal: true, outfit: 'maria' });
}
// Fefe, a melhor amiga da Maria: pele clara, cachos longos de lado, delineado e gorro de Noel
export function buildFefe() {
  const f = new Girl({ skin: "#e4b391", hair: "curlySide", hairColor: "#161012", hoops: true, outfit: "fefe", hat: "noel", liner: true, bigSmile: true, eyes: "#4a2a18", shoes: "sneaker" });
  // medalha (aparece na foto final da equipe)
  const mb = new Builder();
  mb.add(G.box, "#e0202a", { x: -0.07, y: 0.47, z: 0.22, sx: 0.035, sy: 0.2, sz: 0.01, rz: 0.35, rx: -0.25 });
  mb.add(G.box, "#ffffff", { x: 0.07, y: 0.47, z: 0.22, sx: 0.035, sy: 0.2, sz: 0.01, rz: -0.35, rx: -0.25 });
  mb.add(G.cyl, "#ffd34d", { y: 0.36, z: 0.25, sx: 0.12, sy: 0.02, sz: 0.12, rx: Math.PI / 2 });
  mb.add(G.cyl, "#e8b830", { y: 0.36, z: 0.262, sx: 0.07, sy: 0.005, sz: 0.07, rx: Math.PI / 2 });
  f.medal = mb.build(); f.medal.visible = false; f.torso.add(f.medal);
  return f;
}
const TEAM_SKINS = ['#f1c7a8', '#c08560', '#8d5a3c', '#e8b48f', '#a86f4c', '#f5d2bb'];
const TEAM_HAIR = ['#1d130f', '#5a3420', '#c9913f', '#2b1b12', '#7a3b1c', '#e7c46a'];
export function buildTeamGirl(i) {
  const outfits = ['noel', 'elfa', 'rena', 'noel', 'elfa', 'neve'];
  const hairs = ['bun', 'ponytail', 'straight', 'curly', 'bun', 'ponytail'];
  const hats = { noel: 'noel', elfa: 'elfa', rena: 'rena', neve: null };
  const of = outfits[i % outfits.length];
  return new Girl({ skin: TEAM_SKINS[i % 6], hairColor: TEAM_HAIR[(i * 5) % 6], hair: hairs[i % 6], outfit: of, hat: hats[of], skate: '#ffffff', accent: of === 'elfa' ? '#d42330' : '#1f9e4a', eyes: '#3a2216' });
}
export function buildPerson(i, kid = false) {
  const tops = ['#3d7be0', '#e0533d', '#f2b632', '#4fbf7a', '#9b59d0', '#ff7fb0', '#2fb7c4', '#ffffff'];
  const g = new Girl({ skin: TEAM_SKINS[i % 6], hairColor: TEAM_HAIR[(i * 3) % 6], hair: ['curly', 'bun', 'ponytail', 'straight'][i % 4], outfit: 'pessoa', skate: '#333', wheels: '#333', pants: ['#2d3e6b', '#3b3b3b', '#6f93c9', '#7a5a3a'][i % 4], scale: kid ? 0.62 : 0.95 + (i % 3) * 0.05 });
  // trocar cor da blusa
  g.torso.children[0].material = mat(tops[i % tops.length]);
  return g;
}

// ---------- Rabugento Verde ----------
export class Grump {
  constructor() {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.rig = new Rig(); this.mode = 'idle'; this.time = Math.random() * 10; this.modeTime = 0; this.bodyY = 0;
    const F = '#9ee21f', F2 = '#7cc414', F3 = '#b9f23f';
    const fur = (geo, amt, seed) => shaggy(geo, amt, seed);
    // pernas
    const pelvis = new THREE.Group(); pelvis.position.y = 1.15; this.body.add(pelvis); this.pelvis = pelvis;
    for (const s of [1, -1]) {
      const leg = new THREE.Group(); leg.position.set(0.2 * s, 0, 0); pelvis.add(leg);
      const b = new Builder();
      b.add(fur(new THREE.CylinderGeometry(0.11, 0.08, 1, 7, 3), 0.25, 3 + s), F2, { y: -0.5 });
      for (let i = 0; i < 4; i++) b.add(G.coneLo, i % 2 ? F : F3, { x: 0.08 * s, y: -0.2 - i * 0.2, rz: -1.2 * s, sx: 0.08, sy: 0.18, sz: 0.08 });
      // pantufa felpuda
      b.add(fur(new THREE.SphereGeometry(0.2, 8, 6), 0.25, 9), '#ffffff', { y: -1.06, z: 0.1, sx: 1.1, sy: 0.7, sz: 1.6 });
      b.add(G.sph, '#ffd6e2', { y: -1.03, z: 0.38, s: 0.08 });
      leg.add(b.build(true));
      this.rig.add(s > 0 ? 'legL' : 'legR', leg);
    }
    // tronco barrigudo (pêra)
    const torso = new THREE.Group(); pelvis.add(torso); this.torso = torso;
    let b = new Builder();
    const prof = [];
    const pts = [[0.001, 0], [0.38, 0.05], [0.5, 0.25], [0.48, 0.45], [0.36, 0.7], [0.26, 0.95], [0.22, 1.12], [0.001, 1.2]];
    for (const [x, y] of pts) prof.push(new THREE.Vector2(x, y));
    b.add(fur(new THREE.LatheGeometry(prof, 10), 0.14, 5), F, { y: -0.1, sz: 0.9 });
    b.add(fur(new THREE.SphereGeometry(0.33, 8, 6), 0.1, 7), F3, { y: 0.22, z: 0.16, sx: 1.1, sy: 1, sz: 0.9 }); // barriga
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, y = 0.05 + (i % 9) * 0.12, rr = 0.42 - Math.abs(y - 0.35) * 0.28;
      b.add(G.coneLo, i % 3 ? F : F2, { x: Math.cos(a) * rr, y, z: Math.sin(a) * rr * 0.9, sx: 0.12, sy: 0.3, sz: 0.12, rz: -Math.cos(a) * 1.3, rx: Math.sin(a) * 1.3 });
    }
    // saco de presentes roubados
    b.add(fur(new THREE.SphereGeometry(0.42, 9, 7), 0.08, 11), '#a77a4a', { y: 0.75, z: -0.5, sx: 1.1, sy: 1.25, sz: 0.9 });
    b.add(G.cyl, '#7a5530', { y: 1.2, z: -0.45, sx: 0.16, sy: 0.12, sz: 0.16 });
    b.add(G.box, '#e8394b', { x: -0.12, y: 1.32, z: -0.45, s: 0.22, ry: 0.4 });
    b.add(G.box, '#ffd34d', { x: -0.12, y: 1.32, z: -0.45, sx: 0.23, sy: 0.05, sz: 0.23, ry: 0.4 });
    b.add(G.box, '#3fb8ff', { x: 0.12, y: 1.3, z: -0.5, s: 0.18, ry: -0.3, rz: 0.3 });
    b.add(G.box, '#8be04a', { x: 0.0, y: 1.38, z: -0.38, s: 0.15, ry: 0.8 });
    seg(b, G.cyl, '#7a5530', [0.25, 1.05, 0.0], [0.15, 1.2, -0.4], 0.03);
    torso.add(b.build(true));
    // braços longos, dedos longos
    for (const s of [1, -1]) {
      const arm = new THREE.Group(); arm.position.set(0.3 * s, 0.95, 0.02); torso.add(arm);
      b = new Builder();
      b.add(fur(new THREE.CylinderGeometry(0.09, 0.07, 0.62, 6, 3), 0.3, 13 + s), F2, { y: -0.3 });
      for (let i = 0; i < 3; i++) b.add(G.coneLo, F, { x: 0.06 * s, y: -0.15 - i * 0.18, rz: -1.3 * s, sx: 0.08, sy: 0.18, sz: 0.08 });
      arm.add(b.build(true));
      const fore = new THREE.Group(); fore.position.y = -0.6; arm.add(fore);
      b = new Builder();
      b.add(fur(new THREE.CylinderGeometry(0.07, 0.06, 0.55, 6, 2), 0.3, 17 + s), F2, { y: -0.27 });
      b.add(G.sph, F, { y: -0.58, sx: 0.16, sy: 0.12, sz: 0.1 });
      for (let f = 0; f < 4; f++) seg(b, G.cylLo, F2, [(-0.045 + f * 0.03), -0.6, 0], [(-0.07 + f * 0.05), -0.86 + Math.abs(f - 1.5) * 0.04, 0.03], 0.018);
      fore.add(b.build(true));
      this.rig.add(s > 0 ? 'armL' : 'armR', arm); this.rig.add(s > 0 ? 'foreL' : 'foreR', fore);
      if (s < 0) { // caneca branca
        const mug = new Builder();
        mug.add(G.cyl, '#ffffff', { sx: 0.16, sy: 0.18, sz: 0.16 });
        mug.add(new THREE.TorusGeometry(0.05, 0.015, 5, 10), '#ffffff', { x: -0.09 });
        mug.add(G.cyl, '#5a3520', { y: 0.08, sx: 0.13, sy: 0.02, sz: 0.13 });
        this.mug = mug.build(); this.mug.position.set(0, -0.72, 0.1); fore.add(this.mug);
      }
    }
    // cabeça em forma de pera
    const head = new THREE.Group(); head.position.set(0, 1.08, 0.12); torso.add(head); this.head = head;
    b = new Builder();
    const hp = [[0.001, 0], [0.3, 0.04], [0.37, 0.2], [0.32, 0.42], [0.2, 0.62], [0.13, 0.75], [0.001, 0.82]].map(([x, y]) => new THREE.Vector2(x, y));
    b.add(fur(new THREE.LatheGeometry(hp, 10), 0.06, 21), F, {});
    b.add(G.sph, F3, { y: 0.1, z: 0.12, sx: 0.62, sy: 0.3, sz: 0.5 }); // bochechas/queixo
    for (let i = 0; i < 6; i++) b.add(G.cone, i % 2 ? F : F2, { x: (i - 2.5) * 0.04, y: 0.92, z: -0.02, sx: 0.07, sy: 0.32, sz: 0.07, rz: (i - 2.5) * 0.28 }); // tufo espetado
    for (const s of [1, -1]) {
      b.add(G.sph, '#f3f07a', { x: 0.12 * s, y: 0.38, z: 0.25, sx: 0.15, sy: 0.12, sz: 0.08 });
      b.add(G.sph, '#d23a1d', { x: 0.115 * s, y: 0.37, z: 0.285, s: 0.065 });
      b.add(G.sph, '#111', { x: 0.115 * s, y: 0.37, z: 0.3, s: 0.035 });
      b.add(G.sph, F, { x: 0.12 * s, y: 0.43, z: 0.26, sx: 0.17, sy: 0.08, sz: 0.1 }); // pálpebra caída (entediado)
      b.add(G.box, '#3c6b10', { x: 0.13 * s, y: 0.5, z: 0.28, sx: 0.2, sy: 0.07, sz: 0.07, rz: 0.4 * s, ry: -0.2 * s }); // sobrancelha franzida
      b.add(G.sph, F, { x: 0.33 * s, y: 0.3, s: 0.1 });
    }
    b.add(G.sph, '#6aa816', { y: 0.27, z: 0.34, sx: 0.09, sy: 0.07, sz: 0.06 }); // nariz
    b.add(new THREE.TorusGeometry(0.13, 0.018, 4, 12, Math.PI), '#2e4d0a', { y: 0.11, z: 0.315, rz: 0 }); // boca rabugenta (pra baixo)
    head.add(b.build(true));
    const mo = new Builder();
    mo.add(G.sph, '#3a1414', { y: 0.12, z: 0.3, sx: 0.2, sy: 0.12, sz: 0.06 });
    mo.add(G.box, '#fff8c8', { y: 0.16, z: 0.33, sx: 0.14, sy: 0.03, sz: 0.01 });
    this.mouthOpen = mo.build(); this.mouthOpen.visible = false; head.add(this.mouthOpen);
    this.rig.add('body', this.body); this.rig.add('pelvis', pelvis); this.rig.add('torso', torso); this.rig.add('head', head);
    this.shadow = blobShadow(1.4); this.root.add(this.shadow); castAll(this.root, true, false);
    this.showMug(true);
    this.update(0.016); this.rig.snap();
  }
  showMug(v) { if (this.mug) this.mug.visible = v; }
  play(m) { if (this.mode !== m) { this.mode = m; this.modeTime = 0; } }
  update(dt) {
    this.time += dt; this.modeTime += dt;
    const r = this.rig, t = this.time, mt = this.modeTime;
    r.set('body'); r.set('pelvis'); r.set('torso', 0.35, 0, 0); r.set('head', 0.15, 0, 0);
    r.set('legL', 0, 0, 0.06); r.set('legR', 0, 0, -0.06);
    r.set('armL', 0.1, 0, 0.25); r.set('foreL', -0.2); r.set('armR', -0.6, 0, -0.2); r.set('foreR', -1.2);
    let by = 0, open = false, k = 10;
    switch (this.mode) {
      case 'idle': {
        const s = Math.sin(t * 1.6);
        r.set('torso', 0.38 + s * 0.04, s * 0.08, 0); r.set('head', 0.15, Math.sin(t * 0.8) * 0.3, s * 0.05);
        break;
      }
      case 'hide': {
        r.set('torso', 0.55, 0, 0); r.set('head', 0.3, 0, 0); by = -0.35;
        r.set('armL', -0.5, 0, 0.1); r.set('armR', -0.5, 0, -0.1);
        break;
      }
      case 'peek': {
        r.set('body', 0, 0, Math.sin(t * 3) * 0.05 + 0.25); r.set('head', 0.1, 0.4, 0.2);
        break;
      }
      case 'boo': { // susto!
        const p = Math.min(1, mt * 6);
        r.set('torso', -0.1, 0, 0); r.set('head', -0.25, 0, 0);
        r.set('armL', -0.6, 0, 2.1); r.set('foreL', -0.7); r.set('armR', -0.6, 0, -2.1); r.set('foreR', -0.7);
        r.set('legL', -0.3, 0, 0.35); r.set('legR', 0.2, 0, -0.35);
        by = Math.sin(Math.min(1, mt * 3) * Math.PI) * 0.6 * p; open = true; k = 22;
        break;
      }
      case 'run': { // foge desengonçado
        const p = t * 16;
        r.set('torso', 0.5, Math.sin(p) * 0.3, 0); r.set('head', -0.1, 0, Math.sin(p * 0.5) * 0.3);
        r.set('legL', Math.sin(p) * 1.1, 0, 0.1); r.set('legR', -Math.sin(p) * 1.1, 0, -0.1);
        r.set('armL', -Math.sin(p) * 1.2, 0, 1.2); r.set('armR', Math.sin(p) * 1.2, 0, -1.2);
        by = Math.abs(Math.sin(p)) * 0.2; open = true; k = 20;
        break;
      }
      case 'throw': {
        const p = (mt % 0.8) / 0.8;
        r.set('armL', p < 0.5 ? 0.8 : -2.4, 0, 0.3); r.set('foreL', -0.3);
        r.set('torso', p < 0.5 ? 0.6 : 0.1, 0.3, 0);
        open = p > 0.5; k = 16;
        break;
      }
      case 'grumble': {
        const s = Math.sin(t * 5);
        r.set('armL', -0.4, 0, 0.6 + s * 0.2); r.set('foreL', -1.4); r.set('head', 0.1, s * 0.2, 0);
        open = Math.sin(t * 9) > 0.3;
        break;
      }
      case 'dance': { // no show, dançando de má vontade
        const s = Math.sin(t * 5.2);
        r.set('torso', 0.25, s * 0.35, s * 0.1); r.set('head', 0.1, -s * 0.3, s * 0.15);
        r.set('armL', -0.3, 0, 1.2 + s * 0.6); r.set('armR', -0.3, 0, -1.2 + s * 0.6); r.set('foreL', -0.8); r.set('foreR', -0.8);
        r.set('legL', 0, 0, 0.15 + Math.max(0, s) * 0.3); r.set('legR', 0, 0, -0.15 + Math.min(0, s) * 0.3);
        by = Math.abs(s) * 0.12;
        break;
      }
      case 'pose': {
        r.set('torso', 0.2, 0, 0); r.set('head', 0.05, 0, -0.15);
        r.set('armL', 0, 0, 1.0); r.set('foreL', -1.6); r.set('armR', 0, 0, -1.0); r.set('foreR', -1.6);
        break;
      }
      case 'smile': {
        r.set('torso', 0.1); r.set('head', -0.1, 0, -0.2); r.set('armL', -0.2, 0, 2.3); r.set('foreL', -0.4);
        open = true;
        break;
      }
    }
    this.bodyY = damp(this.bodyY, by, k, dt);
    this.body.position.y = this.bodyY;
    r.apply(dt, k);
    this.mouthOpen.visible = open;
  }
}

// ---------- Caramelo ----------
export class Dog {
  constructor() {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.mode = 'bow'; this.time = 0; this.modeTime = 0; this.bark = 0;
    const C = '#cf5f22', C2 = '#e58a4c', C3 = '#a84816';
    const b = new Builder();
    // corpo magrelo
    b.add(G.sph, C, { y: 0.55, sx: 0.36, sy: 0.32, sz: 0.78 });
    b.add(G.sph, C2, { y: 0.5, z: 0.2, sx: 0.3, sy: 0.3, sz: 0.4 });
    this.torsoMesh = b.build(); this.body.add(this.torsoMesh);
    // pernas (pivôs)
    this.legs = [];
    for (const [x, z] of [[0.11, 0.26], [-0.11, 0.26], [0.11, -0.26], [-0.11, -0.26]]) {
      const p = new THREE.Group(); p.position.set(x, 0.52, z); this.body.add(p);
      const lb = new Builder();
      seg(lb, G.cyl, C, [0, 0, 0], [0, -0.45, 0], 0.045);
      lb.add(G.sph, C2, { y: -0.47, z: 0.03, sx: 0.1, sy: 0.07, sz: 0.13 });
      p.add(lb.build()); this.legs.push(p);
    }
    // cabeça
    const head = new THREE.Group(); head.position.set(0, 0.78, 0.36); this.body.add(head); this.head = head;
    const hb = new Builder();
    hb.add(G.sph, C, { y: 0.08, sx: 0.36, sy: 0.34, sz: 0.36 });
    hb.add(G.sph, C2, { y: 0.0, z: 0.2, sx: 0.2, sy: 0.15, sz: 0.24 }); // focinho
    hb.add(G.sph, '#141414', { y: 0.05, z: 0.32, sx: 0.09, sy: 0.07, sz: 0.06 }); // nariz preto brilhante
    hb.add(G.sph, '#ffffff', { x: 0.02, y: 0.07, z: 0.345, s: 0.022 });
    for (const s of [1, -1]) {
      hb.add(G.sph, '#141414', { x: 0.085 * s, y: 0.15, z: 0.15, sx: 0.08, sy: 0.09, sz: 0.05 });
      hb.add(G.sph, '#ffffff', { x: 0.085 * s + 0.015, y: 0.17, z: 0.17, s: 0.03 });
      hb.add(G.box, C3, { x: 0.09 * s, y: 0.22, z: 0.15, sx: 0.08, sy: 0.02, sz: 0.02, rz: -0.35 * s }); // sobrancelha expressiva
    }
    for (let i = 0; i < 4; i++) hb.add(G.cone, i % 2 ? C : C3, { x: (i - 1.5) * 0.035, y: 0.3, z: 0.02, sx: 0.06, sy: 0.18, sz: 0.06, rz: (i - 1.5) * 0.35, rx: -0.2 }); // topete
    head.add(hb.build());
    const tg = new Builder(); tg.add(G.sph, '#ff7d96', { y: -0.07, z: 0.26, sx: 0.08, sy: 0.03, sz: 0.12, rx: 0.4 });
    this.tongue = tg.build(); head.add(this.tongue);
    this.ears = [];
    for (const s of [1, -1]) {
      const e = new THREE.Group(); e.position.set(0.13 * s, 0.18, 0.0); head.add(e);
      const eb = new Builder(); eb.add(G.sph, C3, { x: 0.03 * s, y: -0.16, sx: 0.09, sy: 0.32, sz: 0.14 });
      e.add(eb.build()); e.rotation.z = 0.25 * s; this.ears.push(e);
    }
    // coleira vermelha grossa com tachinhas
    const cb = new Builder();
    cb.add(new THREE.TorusGeometry(0.15, 0.045, 6, 16), '#d81f2a', { y: 0.68, z: 0.3, rx: Math.PI / 2 + 0.6 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const v = new THREE.Vector3(Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19).applyEuler(new THREE.Euler(0.6, 0, 0)); cb.add(G.sph, '#dfe3ea', { x: v.x, y: 0.68 + v.y, z: 0.3 + v.z, s: 0.04 }); }
    this.body.add(cb.build());
    // rabão peludo erguido
    const tail = new THREE.Group(); tail.position.set(0, 0.68, -0.36); this.body.add(tail); this.tail = tail;
    const tb = new Builder();
    for (let i = 0; i < 6; i++) tb.add(shaggy(new THREE.SphereGeometry(0.5, 6, 5), 0.2, 30 + i), i === 5 ? C2 : C, { y: 0.08 + i * 0.09, z: -0.04 - i * 0.025, s: 0.16 + Math.sin(i / 5 * Math.PI) * 0.08 });
    tail.add(tb.build(true));
    this.shadow = blobShadow(1.0); this.root.add(this.shadow); castAll(this.root, true, false);
  }
  play(m) { if (this.mode !== m) { this.mode = m; this.modeTime = 0; } }
  doBark() { this.bark = 0.35; }
  update(dt) {
    this.time += dt; this.modeTime += dt; this.bark = Math.max(0, this.bark - dt);
    const t = this.time;
    this.tail.rotation.z = Math.sin(t * 18) * 0.6; this.tail.rotation.x = -0.25;
    let bodyRot = 0, by = 0;
    const L = this.legs;
    if (this.mode === 'bow') { // posição de brincadeira
      bodyRot = 0.38; by = -0.12 + Math.sin(t * 6) * 0.02;
      L[0].rotation.x = L[1].rotation.x = -1.1; L[2].rotation.x = L[3].rotation.x = 0.35;
      this.head.rotation.set(-0.45, Math.sin(t * 2) * 0.2, Math.sin(t * 3) * 0.15);
    } else if (this.mode === 'run') {
      const p = t * 16;
      L[0].rotation.x = Math.sin(p) * 0.9; L[1].rotation.x = Math.sin(p + 0.4) * 0.9; L[2].rotation.x = -Math.sin(p) * 0.9; L[3].rotation.x = -Math.sin(p + 0.4) * 0.9;
      bodyRot = Math.sin(p) * 0.12; by = Math.abs(Math.cos(p)) * 0.12;
      this.head.rotation.set(-0.1 + Math.sin(p) * 0.1, 0, 0);
    } else if (this.mode === 'lie') {
      by = -0.36; bodyRot = 0;
      L[0].rotation.x = L[1].rotation.x = -1.5; L[2].rotation.x = L[3].rotation.x = 1.5;
      this.head.rotation.set(-0.1, Math.sin(t * 1.5) * 0.15, Math.sin(t * 1.2) * 0.12);
    } else if (this.mode === 'sit') {
      bodyRot = -0.5; by = -0.08;
      L[0].rotation.x = L[1].rotation.x = 0.5; L[2].rotation.x = L[3].rotation.x = -1.2;
      this.head.rotation.set(0.3, Math.sin(t * 2) * 0.2, 0);
    } else if (this.mode === 'jump') {
      const p = Math.abs(Math.sin(t * 7));
      by = p * 0.4; bodyRot = -0.3;
      L[0].rotation.x = L[1].rotation.x = -0.8; L[2].rotation.x = L[3].rotation.x = 0.6;
      this.head.rotation.set(-0.3, 0, Math.sin(t * 7) * 0.2);
    }
    if (this.bark > 0) { this.head.rotation.x -= 0.35 * Math.sin(this.bark / 0.35 * Math.PI); }
    this.tongue.visible = this.mode !== 'lie' || Math.sin(t) > 0;
    this.body.rotation.x = bodyRot; this.body.position.y = by;
    for (const e of this.ears) e.rotation.x = Math.sin(t * 10 + e.position.x * 9) * 0.15 + (this.mode === 'run' ? -0.5 : 0);
  }
}

// ---------- Duda, a fãzinha ----------
export const dudaSignTex = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#fff'; roundRect(c, 0, 0, w, h, 24); c.fill();
  c.strokeStyle = '#ff4fa3'; c.lineWidth = 14; roundRect(c, 12, 12, w - 24, h - 24, 18); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#e0157a'; c.font = '900 62px "Baloo 2", "Trebuchet MS", sans-serif'; c.fillText('VAI MARIA', w / 2, 88);
  c.fillStyle = '#1f9e4a'; c.font = '900 70px "Baloo 2", "Trebuchet MS", sans-serif'; c.fillText('CUBISTA!', w / 2, 168);
  c.fillStyle = '#e0202a';
  for (const [x, y] of [[50, 50], [462, 206], [462, 50], [50, 206]]) { c.beginPath(); c.moveTo(x, y + 12); c.bezierCurveTo(x - 16, y, x - 10, y - 14, x, y - 5); c.bezierCurveTo(x + 10, y - 14, x + 16, y, x, y + 12); c.fill(); }
});
export class Kid {
  constructor() {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    this.mode = 'sign'; this.time = Math.random() * 5; this.modeTime = 0;
    const P = '#ff3fa4', P2 = '#ffa3d2', SK = '#f6d3c0', HAIR = '#f4d27a';
    const b = new Builder();
    // botinhas
    for (const s of [1, -1]) {
      b.add(G.cyl, '#ff7fc0', { x: 0.09 * s, y: 0.09, sx: 0.14, sy: 0.18, sz: 0.16 });
      b.add(G.sph, '#ff7fc0', { x: 0.09 * s, y: 0.04, z: 0.06, sx: 0.14, sy: 0.09, sz: 0.2 });
      b.add(new THREE.TorusGeometry(0.075, 0.035, 5, 10), '#ffffff', { x: 0.09 * s, y: 0.18, rx: Math.PI / 2 });
      // calça listrada
      for (let i = 0; i < 4; i++) b.add(G.cyl, i % 2 ? '#ffffff' : '#ff5aa8', { x: 0.09 * s, y: 0.22 + i * 0.05, sx: 0.12, sy: 0.05, sz: 0.12 });
    }
    // casaco acolchoado
    for (let i = 0; i < 3; i++) b.add(G.sph, i % 2 ? P : '#ff52ad', { y: 0.46 + i * 0.12, sx: 0.42 - i * 0.05, sy: 0.17, sz: 0.36 - i * 0.04 });
    b.add(G.box, '#ffffff', { y: 0.55, z: 0.17, sx: 0.02, sy: 0.3, sz: 0.02 });
    // cachecol felpudo comprido
    b.add(shaggy(new THREE.TorusGeometry(0.13, 0.06, 6, 12), 0.2, 41), P2, { y: 0.74, rx: Math.PI / 2 });
    b.add(shaggy(new THREE.BoxGeometry(0.1, 0.5, 0.05, 1, 4, 1), 0.2, 42), P2, { x: 0.08, y: 0.5, z: 0.2, rz: 0.1 });
    for (let i = 0; i < 4; i++) b.add(G.box, P2, { x: 0.06 + i * 0.012, y: 0.23, z: 0.21, sx: 0.015, sy: 0.06, sz: 0.015 });
    this.body.add(b.build());
    // braços
    this.arms = [];
    for (const s of [1, -1]) {
      const a = new THREE.Group(); a.position.set(0.19 * s, 0.65, 0); this.body.add(a);
      const ab = new Builder();
      seg(ab, G.cyl, P, [0, 0, 0], [0, -0.22, 0], 0.06);
      ab.add(G.sph, '#ffffff', { y: -0.24, s: 0.09 });
      a.add(ab.build()); this.arms.push(a);
    }
    // cabeça grande
    const head = new THREE.Group(); head.position.y = 0.8; this.body.add(head); this.head = head;
    const hb = new Builder(), cy = 0.24;
    hb.add(G.sph, SK, { y: cy, sx: 0.5, sy: 0.48, sz: 0.46 });
    hb.add(G.sph, HAIR, { y: cy + 0.06, z: -0.04, sx: 0.56, sy: 0.5, sz: 0.52 });
    hb.add(G.sph, HAIR, { y: cy - 0.1, z: -0.17, sx: 0.64, sy: 0.34, sz: 0.34 }); // volume atrás, na altura dos ombros (fica atrás do rosto, não embaixo do queixo)
    for (const s of [1, -1]) {
      hb.add(G.sph, HAIR, { x: 0.255 * s, y: cy - 0.04, z: -0.03, sx: 0.13, sy: 0.24, sz: 0.16 }); // mechinhas ao lado do rosto, sem descer pro queixo
      seg(hb, G.cone, HAIR, [0.12 * s, cy + 0.24, 0], [0.38 * s, cy + 0.6, -0.02], 0.045); // trancinha pra cima
      // laço vermelho grande
      hb.add(G.cone, '#e01d2e', { x: 0.2 * s + 0.06, y: cy + 0.38, z: 0.02, sx: 0.12, sy: 0.14, sz: 0.06, rz: Math.PI / 2 });
      hb.add(G.cone, '#e01d2e', { x: 0.2 * s - 0.06, y: cy + 0.38, z: 0.02, sx: 0.12, sy: 0.14, sz: 0.06, rz: -Math.PI / 2 });
      hb.add(G.sph, '#b5121f', { x: 0.2 * s, y: cy + 0.38, z: 0.03, s: 0.06 });
      // olhos grandes azuis
      hb.add(G.sph, '#ffffff', { x: 0.085 * s, y: cy + 0.0, z: 0.19, sx: 0.11, sy: 0.13, sz: 0.06 });
      hb.add(G.sph, '#3d8eff', { x: 0.085 * s, y: cy - 0.005, z: 0.215, sx: 0.085, sy: 0.1, sz: 0.03 });
      hb.add(G.sph, '#0d1830', { x: 0.085 * s, y: cy - 0.005, z: 0.226, sx: 0.04, sy: 0.05, sz: 0.02 });
      hb.add(G.sph, '#ffffff', { x: 0.085 * s + 0.02, y: cy + 0.03, z: 0.232, s: 0.025 });
      hb.add(G.sph, '#ff8fa3', { x: 0.15 * s, y: cy - 0.08, z: 0.17, sx: 0.08, sy: 0.05, sz: 0.03 }); // bochecha rosada
    }
    hb.add(new THREE.CircleGeometry(0.045, 10, Math.PI, Math.PI), '#b0304a', { y: cy - 0.1, z: 0.225 });
    hb.add(G.sph, '#f0b9a0', { y: cy - 0.04, z: 0.235, s: 0.03 });
    head.add(hb.build());
    // cartaz
    const sign = new THREE.Group(); sign.position.set(0, 1.5, 0.12); this.body.add(sign); this.sign = sign;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), new THREE.MeshBasicMaterial({ map: dudaSignTex, side: THREE.DoubleSide }));
    sign.add(sm);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7), mat('#c89a5a')); st.position.set(0, -0.4, -0.01); sign.add(st);
    this.shadow = blobShadow(0.7); this.root.add(this.shadow); castAll(this.root, true, false);
    this.root.scale.setScalar(1.0);
  }
  play(m) { if (this.mode !== m) { this.mode = m; this.modeTime = 0; } }
  update(dt) {
    this.time += dt; this.modeTime += dt;
    const t = this.time, A = this.arms;
    let by = 0;
    this.sign.visible = this.mode === 'sign';
    if (this.mode === 'sign') {
      by = Math.abs(Math.sin(t * 6)) * 0.08;
      A[0].rotation.set(-2.6, 0, -0.3); A[1].rotation.set(-2.6, 0, 0.3);
      this.sign.rotation.z = Math.sin(t * 6) * 0.12; this.sign.position.y = 1.45 + by;
      this.head.rotation.set(-0.1, 0, Math.sin(t * 3) * 0.1);
    } else if (this.mode === 'wave' || this.mode === 'cheer') {
      const hop = this.mode === 'cheer' ? Math.abs(Math.sin(t * 8)) * 0.15 : 0;
      by = hop;
      A[0].rotation.set(0, 0, 2.6 + Math.sin(t * 12) * 0.35); A[1].rotation.set(0, 0, this.mode === 'cheer' ? -2.6 - Math.sin(t * 12) * 0.35 : -0.3);
      this.head.rotation.set(-0.1, 0, Math.sin(t * 4) * 0.12);
    } else if (this.mode === 'selfie') {
      A[0].rotation.set(-2.2, 0, 0.6); A[1].rotation.set(0, 0, -2.4);
      this.head.rotation.set(0, 0, 0.25);
    } else {
      A[0].rotation.set(0, 0, 0.3); A[1].rotation.set(0, 0, -0.3);
      this.head.rotation.set(0, Math.sin(t) * 0.2, 0);
    }
    this.body.position.y = by;
  }
}

// ---------- Multidão instanciada (arquibancada) ----------
export function makeCrowd(positions, rotY = 0) {
  const n = positions.length;
  const bodyGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.6, 7); bodyGeo.translate(0, 0.3, 0);
  const headGeo = new THREE.SphereGeometry(0.17, 8, 6); headGeo.translate(0, 0.78, 0);
  const lightGeo = new THREE.PlaneGeometry(0.1, 0.16); lightGeo.translate(0, 1.15, 0.12);
  const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), n);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), n);
  const phones = new THREE.InstancedMesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0xfff4c8 }), n);
  const tops = ['#e04646', '#3d7be0', '#f2b632', '#4fbf7a', '#ff7fb0', '#9b59d0', '#ffffff', '#2fb7c4', '#d42330', '#1f9e4a'];
  const c = new THREE.Color(), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    bodies.setColorAt(i, c.set(tops[i % tops.length]));
    heads.setColorAt(i, c.set(TEAM_SKINS[(i * 7) % 6]));
  }
  const crowd = { bodies, heads, phones, positions, rotY, phase: positions.map(() => Math.random() * 6), phoneOn: positions.map(() => Math.random() < 0.35), excite: 0.3 };
  crowd.update = (t) => {
    let pi = 0;
    for (let i = 0; i < n; i++) {
      const p = positions[i];
      const y = p.y + Math.max(0, Math.sin(t * (5 + crowd.excite * 4) + crowd.phase[i])) * 0.12 * crowd.excite;
      m.makeRotationY(rotY + (p.ry || 0)); m.setPosition(p.x, y, p.z);
      bodies.setMatrixAt(i, m); heads.setMatrixAt(i, m);
      if (crowd.phoneOn[i]) { phones.setMatrixAt(pi++, m); }
    }
    phones.count = pi;
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = phones.instanceMatrix.needsUpdate = true;
  };
  crowd.update(0);
  bodies.instanceColor.needsUpdate = true; heads.instanceColor.needsUpdate = true;
  return crowd;
}
