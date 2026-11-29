// Efeitos: confete instanciado, faíscas, estrelinhas de tontura, neve, tremor de câmera.
import * as THREE from '../lib/three.module.min.js';
import { softTex, rand, pick } from './util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();

// Confete: InstancedMesh com retângulos girando (1 draw call)
export class Confetti {
  constructor(scene, max = 400) {
    this.max = max;
    const g = new THREE.PlaneGeometry(0.12, 0.2);
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), max);
    this.mesh.frustumCulled = false;
    this.p = [];
    for (let i = 0; i < max; i++) { this.p.push({ alive: false, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, r: 0, rs: 0, a: 0, life: 0 }); this.mesh.setColorAt(i, _c.set('#fff')); }
    this.mesh.count = max; this.idx = 0;
    scene.add(this.mesh);
    this.colors = ['#ff4fa3', '#ffd34d', '#1f9e4a', '#e0202a', '#3fb8ff', '#ffffff', '#9ee21f', '#ff8a3d'];
    this.timeScale = 1;
    this.hideAll();
  }
  hideAll() { for (let i = 0; i < this.max; i++) { this.p[i].alive = false; _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); } this.mesh.instanceMatrix.needsUpdate = true; }
  burst(pos, n = 80, spread = 4, up = 7, gravity = 1) {
    for (let k = 0; k < n; k++) {
      const p = this.p[this.idx]; this.mesh.setColorAt(this.idx, _c.set(pick(this.colors)));
      this.idx = (this.idx + 1) % this.max;
      p.alive = true; p.x = pos.x + rand(-0.3, 0.3); p.y = pos.y; p.z = pos.z + rand(-0.3, 0.3);
      const a = rand(0, Math.PI * 2), sp = rand(0.3, 1) * spread;
      p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rand(0.5, 1) * up;
      p.r = rand(0, 6); p.rs = rand(4, 12); p.a = rand(0, 6); p.life = rand(3, 5); p.g = gravity;
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  rain(center, w, h, n) { // cai de cima
    for (let k = 0; k < n; k++) {
      const p = this.p[this.idx]; this.mesh.setColorAt(this.idx, _c.set(pick(this.colors)));
      this.idx = (this.idx + 1) % this.max;
      p.alive = true; p.x = center.x + rand(-w, w); p.y = center.y + h + rand(0, 6); p.z = center.z + rand(-w, w);
      p.vx = rand(-0.5, 0.5); p.vz = rand(-0.5, 0.5); p.vy = 0; p.r = rand(0, 6); p.rs = rand(3, 9); p.a = rand(0, 6); p.life = 8; p.g = 0.25;
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    dt *= this.timeScale;
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0 || p.y < -1) { p.alive = false; _m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, _m); continue; }
      p.vy -= 9 * p.g * dt; if (p.vy < -2.2) p.vy = -2.2; // resistência do ar
      p.vx *= 1 - 1.5 * dt; p.vz *= 1 - 1.5 * dt;
      p.x += p.vx * dt + Math.sin(p.a + p.r) * 0.5 * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.r += p.rs * dt;
      _e.set(p.r, p.r * 0.7 + p.a, p.a); _q.setFromEuler(_e);
      _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(1, 1, 1));
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Faíscas / brilhos (Points aditivos)
export class Sparks {
  constructor(scene, max = 200, size = 0.35) {
    this.max = max;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3); this.life = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size, map: softTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.points.frustumCulled = false;
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -999;
    scene.add(this.points); this.i = 0;
  }
  emit(pos, n, color, speed = 3, life = 0.6, up = 1) {
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = this.i; this.i = (this.i + 1) % this.max;
      this.pos[i * 3] = pos.x; this.pos[i * 3 + 1] = pos.y; this.pos[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI;
      this.v[i * 3] = Math.cos(a) * Math.sin(b) * speed; this.v[i * 3 + 1] = Math.abs(Math.cos(b)) * speed * up; this.v[i * 3 + 2] = Math.sin(a) * Math.sin(b) * speed;
      this.col[i * 3] = _c.r; this.col[i * 3 + 1] = _c.g; this.col[i * 3 + 2] = _c.b;
      this.life[i] = life * rand(0.6, 1.2);
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[i * 3 + 1] = -999; continue; }
      this.v[i * 3 + 1] -= 6 * dt;
      this.pos[i * 3] += this.v[i * 3] * dt; this.pos[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      const f = Math.min(1, this.life[i] * 3);
      this.col[i * 3] *= 0.985; this.col[i * 3 + 1] *= 0.985; this.col[i * 3 + 2] *= 0.985;
      if (f < 0.05) this.pos[i * 3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

// Estrelinhas girando na cabeça (tontura)
export class DizzyStars {
  constructor() {
    this.group = new THREE.Group();
    const geo = new THREE.OctahedronGeometry(0.09, 0);
    const m = new THREE.MeshBasicMaterial({ color: 0xffe14d });
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(geo, m); this.group.add(s); }
    this.group.visible = false; this.t = 0;
  }
  update(dt) {
    if (!this.group.visible) return;
    this.t += dt;
    this.group.children.forEach((s, i) => { const a = this.t * 6 + i / 4 * Math.PI * 2; s.position.set(Math.cos(a) * 0.42, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.42); s.rotation.y = this.t * 8; });
  }
}

// Neve caindo (Points)
export class Snow {
  constructor(scene, n, box) {
    this.n = n; this.box = box;
    this.pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { this.pos[i * 3] = rand(box.x0, box.x1); this.pos[i * 3 + 1] = rand(box.y0, box.y1); this.pos[i * 3 + 2] = rand(box.z0, box.z1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.18, map: softTex, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
    this.points.frustumCulled = false; this.t = 0;
    scene.add(this.points);
  }
  update(dt) {
    this.t += dt; const b = this.box;
    for (let i = 0; i < this.n; i++) {
      this.pos[i * 3 + 1] -= dt * (0.8 + (i % 5) * 0.15);
      this.pos[i * 3] += Math.sin(this.t + i) * dt * 0.3;
      if (this.pos[i * 3 + 1] < b.y0) this.pos[i * 3 + 1] = b.y1;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

// Tremor de câmera
export const shake = {
  amt: 0, t: 0,
  kick(a) { this.amt = Math.max(this.amt, a); },
  apply(cam, dt) {
    if (this.amt <= 0.001) return;
    this.t += dt;
    cam.position.x += (Math.sin(this.t * 53) + Math.sin(this.t * 31)) * 0.5 * this.amt;
    cam.position.y += (Math.sin(this.t * 47) + Math.sin(this.t * 23)) * 0.5 * this.amt;
    cam.rotation.z += Math.sin(this.t * 37) * this.amt * 0.1;
    this.amt *= Math.exp(-6 * dt);
  },
};
