// Interface em DOM: balões presos a objetos 3D, pop-ups de pontos, avisos, HUD, cartões e diálogos.
import * as THREE from '../lib/three.module.min.js';
import { fmt } from './util.js';

export const $ = id => document.getElementById(id);
const _v = new THREE.Vector3();
let camera = null;
export function setUICamera(c) { camera = c; }
function project(obj, offY, out) {
  if (obj.isVector3) _v.copy(obj); else obj.getWorldPosition(_v);
  _v.y += offY;
  _v.project(camera);
  out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (-_v.y * 0.5 + 0.5) * innerHeight; out.vis = _v.z < 1;
  return out;
}

// ---------- Balões ----------
const bubbles = [];
export function say(obj, text, { cls = '', dur = 3, offY = 2.6, big = false } = {}) {
  dur = Math.max(dur, 3.2 + text.length * 0.055); // tempo proporcional ao texto (mínimo ~3,5 s)
  // remove balão anterior do mesmo dono
  for (const b of bubbles) if (b.obj === obj) b.t = b.dur;
  const el = document.createElement('div');
  el.className = 'bubble ' + cls + (big ? ' big' : '');
  el.textContent = text;
  $('bubbles').appendChild(el);
  const b = { el, obj, t: 0, dur, offY, p: {} };
  bubbles.push(b);
  return b;
}
// ---------- Cartão com o rostinho de quem fala ----------
const FACES = {};
const NAMES = { grump: "Rabugento", dog: "Caramelo", duda: "Duda", fefe: "Fefe", maria: "Maria" };
function faceTex(who) {
  if (FACES[who]) return FACES[who];
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  const circ = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const ell = (cx, cy, rx, ry, col, rot = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 7); x.fill(); };
  const smile = (y, w, col = "#3a1010", lw = 5) => { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = "round"; x.beginPath(); x.arc(64, y - w * 0.6, w, 0.25 * Math.PI, 0.75 * Math.PI); x.stroke(); };
  const eyes = (y, d = 20, col = "#1a1010", r = 7) => { circ(64 - d, y, r, col); circ(64 + d, y, r, col); circ(64 - d + 2, y - 2, r * 0.35, "#fff"); circ(64 + d + 2, y - 2, r * 0.35, "#fff"); };
  const hat = () => { x.fillStyle = "#d9232e"; x.beginPath(); x.moveTo(24, 40); x.quadraticCurveTo(64, -12, 112, 22); x.lineTo(104, 40); x.fill(); ell(64, 40, 44, 10, "#fff"); circ(112, 22, 9, "#fff"); };
  if (who === "grump") {
    circ(64, 70, 46, "#7cc23a"); for (let i = 0; i < 9; i++) ell(24 + i * 10, 34 + Math.abs(i - 4) * 3, 8, 14, "#5c9a24", (i - 4) * 0.2);
    x.fillStyle = "#1a2a08"; x.fillRect(36, 54, 22, 6); x.fillRect(70, 54, 22, 6); circ(47, 68, 6, "#ffe14d"); circ(81, 68, 6, "#ffe14d"); circ(47, 68, 3, "#111"); circ(81, 68, 3, "#111");
    x.strokeStyle = "#2a3a10"; x.lineWidth = 5; x.beginPath(); x.moveTo(40, 96); x.quadraticCurveTo(64, 84, 92, 98); x.stroke();
  } else if (who === "dog") {
    ell(30, 62, 14, 30, "#a85a20", 0.3); ell(98, 62, 14, 30, "#a85a20", -0.3); circ(64, 66, 42, "#d98a3a"); ell(64, 88, 24, 18, "#f2c08a");
    eyes(60, 18, "#1a1010", 8); ell(64, 78, 10, 7, "#1a1010"); ell(64, 100, 8, 10, "#ff7a9a");
    x.strokeStyle = "#c41c26"; x.lineWidth = 8; x.beginPath(); x.arc(64, 66, 46, 0.3 * Math.PI, 0.7 * Math.PI); x.stroke();
  } else if (who === "duda") {
    circ(64, 62, 48, "#5a3a22"); circ(64, 70, 38, "#c98a62"); ell(30, 40, 14, 14, "#5a3a22"); ell(98, 40, 14, 14, "#5a3a22");
    eyes(66, 15); smile(88, 13); ell(40, 82, 7, 4, "rgba(255,90,120,.45)"); ell(88, 82, 7, 4, "rgba(255,90,120,.45)");
  } else if (who === "fefe") {
    for (let i = 0; i < 16; i++) circ(i < 8 ? 22 + Math.sin(i) * 4 : 104 + Math.cos(i) * 6, 50 + (i % 8) * 10, 13, "#151012");
    circ(64, 70, 38, "#eec4a6"); hat(); eyes(66, 15, "#2a1810", 6);
    x.strokeStyle = "#111"; x.lineWidth = 3; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 8, 64); x.lineTo(64 + s * 26, 60); x.stroke(); }
    x.fillStyle = "#fff"; x.strokeStyle = "#7a2030"; x.lineWidth = 3; x.beginPath(); x.arc(64, 84, 16, 0.05 * Math.PI, 0.95 * Math.PI); x.closePath(); x.fill(); x.stroke();
    ell(38, 82, 7, 4, "rgba(255,90,120,.4)"); ell(90, 82, 7, 4, "rgba(255,90,120,.4)");
  } else {
    circ(64, 62, 48, "#1a1210"); circ(64, 70, 38, "#a86a45"); eyes(66, 15); smile(88, 13);
    x.strokeStyle = "#e85a9a"; x.lineWidth = 3; x.strokeRect(36, 56, 22, 18); x.strokeRect(70, 56, 22, 18);
  }
  return (FACES[who] = c.toDataURL());
}
let faceT = null;
export function faceCard(who, text, dur) {
  let el = $("facecard");
  if (!el) { el = document.createElement("div"); el.id = "facecard"; el.innerHTML = "<img alt=\"\"><div><b></b><span></span></div>"; document.body.appendChild(el); }
  el.className = "show " + who;
  el.querySelector("img").src = faceTex(who);
  el.querySelector("b").textContent = NAMES[who] || "";
  el.querySelector("span").textContent = text;
  clearTimeout(faceT);
  faceT = setTimeout(() => el.classList.remove("show"), (dur || Math.max(3.2, 2.6 + text.length * 0.055)) * 1000);
}
export function hideFaceCard() { const el = $("facecard"); if (el) el.classList.remove("show"); }
export function clearBubbles() { hideFaceCard(); for (const b of bubbles) b.el.remove(); bubbles.length = 0; }

// ---------- Pop-ups de pontos ----------
const pops = [];
export function popText(objOrVec, text, big = false, offY = 1.5) {
  const el = document.createElement('div');
  el.className = 'pop' + (big ? ' big' : '');
  el.textContent = text;
  $('popups').appendChild(el);
  const pos = objOrVec.isVector3 ? objOrVec.clone() : new THREE.Vector3().setFromMatrixPosition(objOrVec.matrixWorld);
  pops.push({ el, pos, t: 0, dur: 0.9, offY, p: {} });
  if (pops.length > 14) { const o = pops.shift(); o.el.remove(); }
}

export function updateUI(dt) {
  if (!camera) return;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i]; b.t += dt;
    if (b.t >= b.dur) { b.el.remove(); bubbles.splice(i, 1); continue; }
    project(b.obj, b.offY, b.p);
    const w = b.el.offsetWidth, h = b.el.offsetHeight;
    const x = Math.max(8, Math.min(innerWidth - w - 8, b.p.x - w / 2));
    const y = Math.max(60, Math.min(innerHeight - h - 10, b.p.y - h - 14));
    const s = b.t < 0.18 ? 0.4 + b.t / 0.18 * 0.6 : (b.dur - b.t < 0.2 ? (b.dur - b.t) / 0.2 : 1);
    b.el.style.transform = `translate(${x | 0}px, ${y | 0}px) scale(${s.toFixed(3)})`;
    b.el.style.visibility = b.p.vis ? 'visible' : 'hidden';
  }
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt;
    if (p.t >= p.dur) { p.el.remove(); pops.splice(i, 1); continue; }
    project(p.pos, p.offY + p.t * 1.6, p.p);
    const a = 1 - Math.max(0, (p.t - 0.5) / 0.4);
    const s = p.t < 0.12 ? 0.6 + p.t / 0.12 * 0.5 : 1.1 - Math.min(0.1, p.t);
    p.el.style.transform = `translate(${(p.p.x - 30) | 0}px, ${p.p.y | 0}px) scale(${s.toFixed(2)})`;
    p.el.style.opacity = a.toFixed(2);
  }
}

// ---------- Aviso central ----------
let toastTimer = 0;
export function toast(html, dur = 2, cls = '') {
  const t = $('toast');
  t.className = cls; t.innerHTML = html;
  void t.offsetWidth; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), dur * 1000);
}

// ---------- HUD ----------
let shownFol = 0;
export function setFollowers(n, bump = false) {
  shownFol = n;
  $('fol').textContent = fmt(n);
  if (bump) { const f = $('fol').parentElement.parentElement; f.classList.remove('bump'); void f.offsetWidth; f.classList.add('bump'); }
}
export function showHUD(v) { $('hud').classList.toggle('hidden', !v); $('btn-pause').classList.toggle('hidden', !v); }
export function setPlace(txt) { $('place').textContent = txt; }
let _rk = "";
export function setRoute(progress, stops, idx) {
  const key = (progress * 300 | 0) + "/" + idx + "/" + stops.length; if (key === _rk) return; _rk = key;
  $('route-fill').style.width = (progress * 100).toFixed(1) + '%';
  const d = $('route-dots');
  if (d.childElementCount !== stops.length + 1) {
    d.innerHTML = stops.map((_, i) => `<i style="left:${(i / (stops.length - 1) * 100).toFixed(1)}%"></i>`).join('') + '<span class="me">🛼</span>';
  }
  [...d.querySelectorAll('i')].forEach((el, i) => el.classList.toggle('done', i <= idx));
  d.querySelector('.me').style.left = (progress * 100).toFixed(1) + '%';
}
let _rt = -1;
export function setRecTime(sec) {
  if ((sec | 0) === _rt) return; _rt = sec | 0;
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  $('rec-time').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function setPowerups(list) { // [{icon, name, frac}]
  const el = $('powerups');
  el.innerHTML = list.map(p => `<div class="pu">${p.icon} <span class="bar"><i style="width:${(p.frac * 100) | 0}%"></i></span></div>`).join('');
}

// ---------- Telas ----------
export function show(id, v = true) { $(id).classList.toggle('show', v); }
export function fadeTo(v, ms = 600) { const f = $('fade'); f.style.transitionDuration = ms + 'ms'; f.style.opacity = v; return wait(ms); }
export function flash(ms = 500) {
  const f = $('flash');
  f.style.transition = 'none'; f.style.opacity = 1; void f.offsetWidth;
  f.style.transition = `opacity ${ms}ms ease-out`; f.style.opacity = 0;
}
export function cine(v) { document.body.classList.toggle('cine', v); }
export const wait = ms => new Promise(r => setTimeout(r, ms));

// Cartão entre trechos com minimapa da rota
export function card({ step, title, fact, stops, idx }) {
  $('card-step').textContent = step;
  $('card-title').textContent = title;
  $('card-fact').innerHTML = fact;
  // minimapa: linha curva com paradas
  const n = stops.length, W = 360, H = 60;
  const pts = stops.map((s, i) => [10 + i / (n - 1) * (W - 20), 40 - Math.sin(i / (n - 1) * Math.PI) * 22 + (i === 0 ? -10 : 0)]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' ');
  const done = pts.slice(0, idx + 1).map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' ');
  $('card-map').innerHTML = `<svg viewBox="0 0 ${W} ${H + 14}">
    <path d="M0 ${H + 6} Q ${W / 2} ${H - 8} ${W} ${H + 6}" stroke="#7fc8ff" stroke-width="6" fill="none" opacity=".6"/>
    <path d="${path}" stroke="#d9cfe6" stroke-width="5" fill="none" stroke-dasharray="2 8" stroke-linecap="round"/>
    <path d="${done}" stroke="#ff4fa3" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === idx ? 8 : 6}" fill="${i <= idx ? '#ffd34d' : '#fff'}" stroke="#1f9e4a" stroke-width="3"/>
      <text x="${p[0]}" y="${p[1] - 12}" text-anchor="middle" font-size="11" font-weight="800" fill="#241a3a" font-family="Baloo 2, sans-serif">${stops[i]}</text>`).join('')}
    <text x="${pts[idx][0]}" y="${pts[idx][1] + 6}" text-anchor="middle" font-size="18">🛼</text>
  </svg>`;
  show('card', true);
  return new Promise(res => {
    let done = false;
    const go = () => { if (done) return; done = true; show('card', false); window.removeEventListener('keydown', key); res(); };
    const key = e => { if (e.key === ' ' || e.key === 'Enter') go(); };
    $('card-go').onclick = go;
    window.addEventListener('keydown', key);
  });
}

// Diálogo com botões
export function dialog(name, text, buttons = []) {
  $('dlg-name').textContent = name;
  $('dlg-name').style.display = name ? '' : 'none';
  $('dlg-text').textContent = text;
  const bx = $('dlg-btns'); bx.innerHTML = '';
  $('dialog').classList.remove('hidden');
  return new Promise(res => {
    if (!buttons.length) { res(); return; }
    buttons.forEach((b, i) => {
      const el = document.createElement('button');
      el.textContent = b; if (i > 0) el.className = 'alt';
      el.onclick = (e) => { e.stopPropagation(); res(i); };
      bx.appendChild(el);
    });
  });
}
export function hideDialog() { $('dialog').classList.add('hidden'); }
