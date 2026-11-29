// Utilidades: construtor de geometria com cores embutidas (1 draw call por objeto),
// materiais compartilhados, texturas em canvas e helpers matemáticos.
import * as THREE from '../lib/three.module.min.js';

export const IS_MOBILE = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------- Materiais compartilhados ----------
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = opts.basic
    ? new THREE.MeshBasicMaterial({ color, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide, depthWrite: opts.depthWrite ?? true })
    : new THREE.MeshLambertMaterial({ color, flatShading: !!opts.flat, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide, emissive: opts.emissive ?? 0x000000 });
  matCache.set(key, m);
  return m;
}
export const VC_LIT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const VC_FLAT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const VC_GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
export const VC_GLOW_TWINKLE = new THREE.MeshBasicMaterial({ vertexColors: true });

// ---------- Builder: junta várias primitivas numa só geometria ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const _c = new THREE.Color(), _n = new THREE.Matrix3(), _v = new THREE.Vector3();

export class Builder {
  constructor() { this.parts = [[], [], []]; } // 0 = lit, 1 = glow (sem luz), 2 = glow piscante
  // add(geo, cor, {x,y,z, rx,ry,rz, sx,sy,sz, s}, layer)
  add(geo, color, t = {}, layer = 0) {
    _p.set(t.x || 0, t.y || 0, t.z || 0);
    _e.set(t.rx || 0, t.ry || 0, t.rz || 0);
    _q.setFromEuler(_e);
    const s = t.s ?? 1;
    _s.set((t.sx ?? 1) * s, (t.sy ?? 1) * s, (t.sz ?? 1) * s);
    _m.compose(_p, _q, _s);
    if (t.matrix) _m.premultiply(t.matrix);
    this.parts[layer].push({ geo, color: new THREE.Color(color), matrix: _m.clone() });
    return this;
  }
  glow(geo, color, t) { return this.add(geo, color, t, 1); }
  twinkle(geo, color, t) { return this.add(geo, color, t, 2); }
  static bake(parts) {
    if (!parts.length) return null;
    let count = 0;
    const list = parts.map(p => {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
      count += g.attributes.position.count;
      return { g, p };
    });
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
    let o = 0;
    for (const { g, p } of list) {
      const pa = g.attributes.position, na = g.attributes.normal;
      _n.getNormalMatrix(p.matrix);
      for (let i = 0; i < pa.count; i++) {
        _v.fromBufferAttribute(pa, i).applyMatrix4(p.matrix);
        pos[o * 3] = _v.x; pos[o * 3 + 1] = _v.y; pos[o * 3 + 2] = _v.z;
        if (na) { _v.fromBufferAttribute(na, i).applyMatrix3(_n).normalize(); } else _v.set(0, 1, 0);
        nor[o * 3] = _v.x; nor[o * 3 + 1] = _v.y; nor[o * 3 + 2] = _v.z;
        col[o * 3] = p.color.r; col[o * 3 + 1] = p.color.g; col[o * 3 + 2] = p.color.b;
        o++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    return geo;
  }
  // Retorna um Object3D (Group se tiver brilho) e libera as listas
  build(flat = false) {
    const g = new THREE.Group();
    const lit = Builder.bake(this.parts[0]);
    if (lit) g.add(new THREE.Mesh(lit, flat ? VC_FLAT : VC_LIT));
    const gl = Builder.bake(this.parts[1]);
    if (gl) g.add(new THREE.Mesh(gl, VC_GLOW));
    const tw = Builder.bake(this.parts[2]);
    if (tw) g.add(new THREE.Mesh(tw, VC_GLOW_TWINKLE));
    this.parts = [[], [], []];
    if (g.children.length === 1) { const m = g.children[0]; g.remove(m); return m; }
    return g;
  }
  geometry() { const g = Builder.bake(this.parts[0]); this.parts = [[], [], []]; return g; }
}

// Geometrias base reutilizáveis (low poly)
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(0.5, 12, 9),
  sphLo: new THREE.SphereGeometry(0.5, 7, 5),
  ico: new THREE.IcosahedronGeometry(0.5, 0),
  ico1: new THREE.IcosahedronGeometry(0.5, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cylLo: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  coneLo: new THREE.ConeGeometry(0.5, 1, 5),
  torus: new THREE.TorusGeometry(0.5, 0.12, 6, 14),
  plane: new THREE.PlaneGeometry(1, 1),
  oct: new THREE.OctahedronGeometry(0.5, 0),
  dodec: new THREE.DodecahedronGeometry(0.5, 0),
};

export function heartShapeGeo(depth = 0.25) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.1, -0.35, -0.55, -0.1, -0.5, 0.15);
  s.bezierCurveTo(-0.45, 0.45, -0.1, 0.5, 0, 0.25);
  s.bezierCurveTo(0.1, 0.5, 0.45, 0.45, 0.5, 0.15);
  s.bezierCurveTo(0.55, -0.1, 0.1, -0.35, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}
export function starShapeGeo(depth = 0.2, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 ? 0.22 : 0.5, a = i / (points * 2) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}
export function playShapeGeo(depth = 0.2) {
  const s = new THREE.Shape();
  const r = 0.5, k = 0.14;
  s.moveTo(-r + k, -r); s.lineTo(r - k, -r); s.quadraticCurveTo(r, -r, r, -r + k); s.lineTo(r, r - k); s.quadraticCurveTo(r, r, r - k, r);
  s.lineTo(-r + k, r); s.quadraticCurveTo(-r, r, -r, r - k); s.lineTo(-r, -r + k); s.quadraticCurveTo(-r, -r, -r + k, -r);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}
export function triGeo(depth = 0.1) {
  const s = new THREE.Shape();
  s.moveTo(-0.18, -0.25); s.lineTo(0.28, 0); s.lineTo(-0.18, 0.25); s.lineTo(-0.18, -0.25);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

// Cor de vértice deslocada para pelos desgrenhados
export function shaggy(geo, amount = 0.12, seed = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = g.attributes.position;
  const rnd = mulberry(seed);
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, 1 + (rnd() - 0.3) * amount * 2);
    const f = map.get(k);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

export function mulberry(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
export const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const easeOut = t => 1 - (1 - t) * (1 - t);

// ---------- Texturas de canvas ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const FONT = '"Baloo 2", "Trebuchet MS", "Arial Rounded MT Bold", system-ui, sans-serif';
export function signTex(lines, { w = 512, h = 256, bg = '#1f6f3f', fg = '#ffffff', border = '#ffffff', size = 64, font = FONT, radius = 26, sub = null } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = border; roundRect(ctx, 0, 0, w, h, radius); ctx.fill();
    ctx.fillStyle = bg; roundRect(ctx, 10, 10, w - 20, h - 20, radius - 6); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const arr = Array.isArray(lines) ? lines : [lines];
    const lh = size * 1.1;
    const y0 = h / 2 - (arr.length - 1) * lh / 2 - (sub ? size * 0.25 : 0);
    arr.forEach((l, i) => {
      let fs = size; ctx.font = `800 ${fs}px ${font}`;
      while (ctx.measureText(l).width > w - 50 && fs > 10) { fs -= 2; ctx.font = `800 ${fs}px ${font}`; }
      ctx.fillText(l, w / 2, y0 + i * lh);
    });
    if (sub) { ctx.font = `600 ${size * 0.42}px ${font}`; ctx.globalAlpha = 0.85; ctx.fillText(sub, w / 2, h - 20 - size * 0.4); }
  });
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function signMesh(tex, w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  return m;
}

// textura radial suave (brilho / sombra)
export const softTex = canvasTex(64, 64, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
export const shadowMat = new THREE.MeshBasicMaterial({ map: softTex, color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
export function blobShadow(size = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), shadowMat);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = 1;
  return m;
}
export function glowSprite(color, size = 1, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, 1);
  return s;
}

export function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' mi';
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace('.', ',') + ' mil';
  return n.toLocaleString('pt-BR');
}

// ---------- Sombras ----------
// Configura uma luz direcional para projetar sombra numa área de `range` metros em volta do alvo.
export const QUALITY = { level: 2, shadowSize: 2048 };
export function setupShadow(light, range = 14, far = 60) {
  light.castShadow = true;
  const c = light.shadow.camera;
  c.left = -range; c.right = range; c.top = range; c.bottom = -range; c.near = 0.5; c.far = far;
  light.shadow.mapSize.set(QUALITY.shadowSize, QUALITY.shadowSize);
  light.shadow.bias = -0.0006; light.shadow.normalBias = 0.03;
  c.updateProjectionMatrix();
  return light;
}
export function castAll(o, cast = true, receive = true) { o.traverse(c => { if (c.isMesh && !c.material?.transparent) { c.castShadow = cast; c.receiveShadow = receive; } }); return o; }
