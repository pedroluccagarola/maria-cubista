// Maria Cubista: Rumo ao Show — ponto de entrada.
import * as THREE from '../lib/three.module.min.js';
import { IS_MOBILE, Builder, G, canvasTex, glowSprite, damp, VC_GLOW_TWINKLE } from './util.js';
import { buildMaria, Dog, Grump } from './characters.js';
import { initAudio, playSong, toggleMute, isMuted, sfx } from './audio.js';
import { $, show, updateUI, setUICamera, fadeTo, wait, showHUD, clearBubbles, say } from './ui.js';
import { shake } from './fx.js';

// ---------- Renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE || devicePixelRatio < 2, powerPreference: 'high-performance', stencil: false });
const DPR_MAX = IS_MOBILE ? 1.6 : 2;
renderer.setPixelRatio(Math.min(devicePixelRatio, DPR_MAX));
renderer.setSize(innerWidth, innerHeight);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 400);
setUICamera(camera);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  game.current?.resize?.();
});

// ---------- Estado global ----------
const params = new URLSearchParams(location.search);
let saved = {};
try { saved = JSON.parse(localStorage.getItem('mc_opts') || '{}'); } catch (e) { }
export const game = {
  renderer, camera, current: null, paused: false, time: 0,
  opts: { braids: saved.braids ?? true, glasses: saved.glasses ?? true },
  score: { followers: 122, start: 122, likes: 0, clips: 0, falls: 0, scares: 0, caramelo: 0, perfect: 0, time: 0 },
  async goto(name, arg) {
    if (this.current) {
      const old = this.current; old.exit?.(); this.current = null;
      // libera a memória da GPU da cena anterior (recursos compartilhados são reenviados se usados de novo)
      setTimeout(() => old.scene?.traverse(o => {
        o.geometry?.dispose?.();
        for (const m of [].concat(o.material || [])) { m.map?.dispose?.(); m.dispose?.(); }
      }), 100);
    }
    clearBubbles();
    let S;
    if (name === 'menu') S = MenuScene;
    else if (name === 'run') S = (await import('./journey.js')).Journey;
    else if (name === 'arrival' || name === 'queue') S = (await import('./reboucas.js')).Reboucas;
    else if (name === 'show' || name === 'final') S = (await import('./show.js')).ShowScene;
    this.current = new S(this, name, arg);
    await this.current.enter?.();
  },
};
window.__game = game; // para depuração

// ---------- Botões globais ----------
$('btn-mute').textContent = isMuted() ? '🔇' : '🔊';
$('btn-mute').onclick = (e) => { e.stopPropagation(); initAudio(); $('btn-mute').textContent = toggleMute() ? '🔇' : '🔊'; };
$('btn-pause').onclick = (e) => { e.stopPropagation(); setPaused(true); };
$('btn-resume').onclick = () => setPaused(false);
function setPaused(v) { game.paused = v; show('pause', v); }
document.addEventListener('visibilitychange', () => { if (document.hidden && game.current?.pausable) setPaused(true); });
// desbloqueia áudio no primeiro toque
const unlock = () => { initAudio(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
addEventListener('contextmenu', e => e.preventDefault());

// ---------- Tela inicial: customização ----------
function skyTexture(stops) {
  return canvasTex(8, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}
class MenuScene {
  constructor(g) {
    this.g = g;
    const s = this.scene = new THREE.Scene();
    s.background = skyTexture([[0, '#1b1440'], [0.45, '#5b2a86'], [0.75, '#ff7a9a'], [1, '#ffc27a']]);
    s.fog = new THREE.Fog('#7a3a8a', 14, 40);
    s.add(new THREE.HemisphereLight('#ffe6f2', '#5a3a7a', 1.6));
    const sun = new THREE.DirectionalLight('#fff0d8', 2.2); sun.position.set(3, 6, 5); s.add(sun);
    // estrelas
    const sg = new THREE.BufferGeometry(); const sp = [];
    for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI - Math.PI, r = 30; sp.push(Math.cos(a) * r * 1.5, 4 + Math.random() * 16, -18 - Math.random() * 10); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff7d6', size: 0.12 })));
    // palco giratório
    const b = new Builder();
    b.add(new THREE.CylinderGeometry(1.6, 1.75, 0.3, 32), '#ff6fb0', { y: -0.15 });
    b.add(new THREE.TorusGeometry(1.62, 0.07, 6, 40), '#ffffff', { y: 0.0, rx: Math.PI / 2 });
    b.add(new THREE.CylinderGeometry(30, 30, 0.1, 40), '#3b2a6a', { y: -0.32 });
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; b.twinkle(G.sphLo, ['#ff4d4d', '#ffd34d', '#4dff88', '#4dc3ff'][i % 4], { x: Math.cos(a) * 1.72, y: -0.12, z: Math.sin(a) * 1.72, s: 0.11 }); }
    this.stage = b.build(); s.add(this.stage);
    // árvore de natal
    const t = new Builder();
    t.add(G.cyl, '#7a4a2a', { x: -2.6, y: 0.2, z: -1.2, sx: 0.25, sy: 0.5, sz: 0.25 });
    for (let i = 0; i < 4; i++) t.add(G.cone, i % 2 ? '#1f9e4a' : '#26b356', { x: -2.6, y: 0.9 + i * 0.55, z: -1.2, sx: 1.9 - i * 0.4, sy: 1.0, sz: 1.9 - i * 0.4 });
    t.glow(starGeo, '#ffe14d', { x: -2.6, y: 3.25, z: -1.2, s: 0.55 });
    for (let i = 0; i < 26; i++) { const h = i / 26, a = i * 2.2; t.twinkle(G.sphLo, ['#ff4d4d', '#ffd34d', '#4dc3ff', '#ff7fe0'][i % 4], { x: -2.6 + Math.cos(a) * (0.85 - h * 0.7), y: 0.75 + h * 2.1, z: -1.2 + Math.sin(a) * (0.85 - h * 0.7), s: 0.12 }); }
    // presentes
    [['#e0202a', '#ffd34d', -1.9, 0.0, 0.5], ['#3fb8ff', '#ffffff', -2.1, -0.1, -0.2], ['#9ee21f', '#e0202a', 2.3, -0.6, 0.6]].forEach(([c1, c2, x, z, sz]) => {
      t.add(G.box, c1, { x, y: sz / 2 - 0.3, z, s: sz }); t.add(G.box, c2, { x, y: sz / 2 - 0.3, z, sx: sz * 1.02, sy: sz * 1.02, sz: sz * 0.18 }); t.add(G.box, c2, { x, y: sz / 2 - 0.3, z, sx: sz * 0.18, sy: sz * 1.02, sz: sz * 1.02 });
    });
    s.add(t.build());
    const halo = glowSprite('#ffe14d', 2.2, 0.6); halo.position.set(-2.6, 3.25, -1.2); s.add(halo);
    // amigos: Caramelo e o Rabugento espiando atrás da árvore
    this.dog = new Dog(); this.dog.root.position.set(2.1, -0.3, 0.3); this.dog.root.rotation.y = -0.6; this.dog.play('bow'); s.add(this.dog.root);
    this.grump = new Grump(); this.grump.root.position.set(-3.5, -0.3, -2.0); this.grump.root.rotation.y = 0.5; this.grump.root.scale.setScalar(0.8); this.grump.play('peek'); s.add(this.grump.root);
    this.spin = 0; this.drag = null; this.vel = 0.5; this.t = 0; this.nextAct = 3;
    this.buildMaria();
    this.bindUI();
  }
  buildMaria() {
    if (this.maria) { this.stage.remove(this.maria.root); this.scene.remove(this.maria.root); }
    this.maria = buildMaria(this.g.opts);
    this.maria.root.position.y = 0;
    this.scene.add(this.maria.root);
  }
  bindUI() {
    const o = this.g.opts;
    document.querySelectorAll('.opt-row').forEach(row => {
      const key = row.dataset.opt;
      const refresh = () => row.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', (b.dataset.val === '1') === !!o[key]));
      row.querySelectorAll('.opt').forEach(btn => btn.onclick = () => {
        initAudio(); sfx.pop();
        o[key] = btn.dataset.val === '1'; refresh(); this.buildMaria(); this.maria.play('spin'); this.spinBoost = 1;
        try { localStorage.setItem('mc_opts', JSON.stringify(o)); } catch (e) { }
      });
      refresh();
    });
    $('hint-controls').innerHTML = IS_MOBILE
      ? '👆 Deslize: ← → desviar · ↑ pular · ↓ abaixar<br>Toque: pular'
      : '⌨️ Setas ou WASD: desviar, pular e abaixar · Espaço: pular';
    $('btn-play').onclick = async () => {
      initAudio(); sfx.big();
      $('btn-play').disabled = true;
      await fadeTo(1, 500);
      show('menu', false);
      await this.g.goto('run', 0);
      $('btn-play').disabled = false;
    };
    // girar com o dedo
    const c = $('c');
    this.onDown = e => { this.drag = e.clientX; };
    this.onMove = e => { if (this.drag != null) { const dx = e.clientX - this.drag; this.drag = e.clientX; this.spin += dx * 0.012; this.vel = dx * 0.4; } };
    this.onUp = () => { this.drag = null; };
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove); addEventListener('pointerup', this.onUp);
  }
  async enter() {
    show('menu', true); showHUD(false);
    playSong('wish');
    this.resize();
    fadeTo(0, 700);
    setTimeout(() => say(this.grump.head, 'Hmpf. Natal...', { cls: 'grump', dur: 2.6, offY: 1.2 }), 2500);
  }
  exit() {
    const c = $('c');
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); removeEventListener('pointerup', this.onUp);
  }
  resize() {
    const a = innerWidth / innerHeight;
    this.camDist = a < 0.62 ? 8.2 : a < 0.9 ? 7 : 5.6;
    this.camY = a < 0.9 ? 1.6 : 1.55;
    if (this.g.camera.fov !== 60) { this.g.camera.fov = 60; this.g.camera.updateProjectionMatrix(); }
  }
  update(dt) {
    this.t += dt;
    if (this.drag == null) { this.vel = damp(this.vel, 0.5, 2, dt); this.spin += this.vel * dt; }
    this.maria.root.rotation.y = this.spin;
    this.stage.rotation.y = this.spin;
    this.nextAct -= dt;
    if (this.nextAct <= 0) {
      const acts = ['wave', 'cheer', 'pose', 'idle', 'arabesque'];
      this.maria.play(acts[Math.floor(this.t) % acts.length]);
      this.nextAct = 2.5;
      if (Math.random() < 0.3) { this.dog.doBark(); sfx.bark(); }
    }
    if (this.maria.mode === 'spin') { this.spin += dt * 9 * (this.spinBoost || 0); this.spinBoost = Math.max(0, (this.spinBoost || 0) - dt * 1.2); }
    this.maria.update(dt); this.dog.update(dt); this.grump.update(dt);
    VC_GLOW_TWINKLE.color.setScalar(0.75 + 0.25 * Math.sin(this.t * 4));
    const cam = this.g.camera;
    cam.position.set(Math.sin(this.t * 0.2) * 0.6, this.camY, this.camDist);
    cam.lookAt(0, 1.15 + (this.camDist - 5.6) * 0.12, 0);
  }
}
import { starShapeGeo } from './util.js';
const starGeo = starShapeGeo(0.25);

// ---------- Loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min((now - last) / 1000, 1 / 20); last = now;
  if (game.paused) dt = 0;
  game.time += dt;
  const cur = game.current;
  if (!cur) return;
  cur.update(dt);
  shake.apply(camera, dt);
  renderer.render(cur.scene, camera);
  cur.afterRender?.();
  updateUI(dt);
}

// ---------- Boot ----------
(async () => {
  try { await Promise.race([document.fonts.ready, wait(2500)]); } catch (e) { }
  const scene = params.get('cena');
  show('loading', false);
  requestAnimationFrame(frame);
  if (scene) {
    $('fade').style.opacity = 1;
    initAudio();
    const map = { run: 'run', corrida: 'run', chegada: 'arrival', arrival: 'arrival', fila: 'queue', queue: 'queue', show: 'show', final: 'final' };
    await game.goto(map[scene] || 'menu', +(params.get('trecho') || 0));
  } else {
    await game.goto('menu');
  }
})();
