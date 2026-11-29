// Maria Cubista: Rumo ao Show — ponto de entrada.
import * as THREE from '../lib/three.module.min.js';
import { IS_MOBILE, damp, clamp, VC_GLOW_TWINKLE, QUALITY, setupShadow } from './util.js';
import { buildLivingRoom } from './casa.js';
import { buildMaria, Dog, Grump } from './characters.js';
import { initAudio, playSong, toggleMute, isMuted, sfx } from './audio.js';
import { $, show, updateUI, setUICamera, fadeTo, wait, showHUD, clearBubbles, say } from './ui.js';
import { shake } from './fx.js';

// ---------- Renderer ----------
const canvas = $('c');
let game = null;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE || devicePixelRatio < 2, powerPreference: 'high-performance', stencil: false });
const DPR_MAX = IS_MOBILE ? 1.6 : 2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Qualidade automática: 2 = sombras nítidas, 1 = sombras mais leves, 0 = sem sombras e menos pixels
const qParam = new URLSearchParams(location.search).get("q");
QUALITY.level = qParam != null ? +qParam : IS_MOBILE ? 1 : 2;
function applyQuality() {
  const L = QUALITY.level;
  QUALITY.shadowSize = L >= 2 ? 2048 : 1024;
  renderer.setPixelRatio(Math.min(devicePixelRatio, [1, IS_MOBILE ? 1.35 : 1.5, DPR_MAX][L]));
  renderer.setSize(innerWidth, innerHeight);
  const wasOn = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = L >= 1;
  game?.current?.scene?.traverse(o => {
    if (o.isLight && o.shadow && o.castShadow) { o.shadow.mapSize.set(QUALITY.shadowSize, QUALITY.shadowSize); o.shadow.map?.dispose(); o.shadow.map = null; }
    if (wasOn !== renderer.shadowMap.enabled && o.material) for (const m of [].concat(o.material)) m.needsUpdate = true;
  });
}
const perf = { acc: 0, n: 0, grace: 3 };
function watchPerf(raw) { // mede o tempo de quadro e reduz a qualidade se o celular estiver sofrendo
  if (qParam != null || document.hidden || raw > 0.25) return;
  if (perf.grace > 0) { perf.grace -= raw; return; }
  perf.acc += raw; perf.n++;
  if (perf.acc > 2.5) {
    const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
    if (avg > 1 / 47 && QUALITY.level > 0) { QUALITY.level--; applyQuality(); perf.grace = 2; console.info("[qualidade] reduzida para", QUALITY.level, (1 / avg).toFixed(0) + "fps"); }
  }
}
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
game = {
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
    perf.grace = 3; perf.acc = 0; perf.n = 0;
    await this.current.enter?.();
  },
};
game.slowmo = (sec = 1.3) => { game.slowEnd = Math.max(game.slowEnd || 0, performance.now() + sec * 1000); };
window.__game = game; // para depuração
export { game };
applyQuality();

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

// ---------- Tela inicial: a sala da casa da Maria, no Saboó ----------
class MenuScene {
  constructor(g) {
    this.g = g;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#2a1d2e');
    s.add(new THREE.HemisphereLight('#ffe8d0', '#6a4a3a', 1.25));
    const key = new THREE.DirectionalLight('#fff0dc', 1.6); key.position.set(-2.5, 6, 4.5); key.target.position.set(0, 0, -0.8);
    setupShadow(key, 6, 20); s.add(key, key.target);
    const H = buildLivingRoom(); this.H = H; s.add(H.room);
    // Caramelo deitado no tapete, e o Rabugento espiando pela janela lá fora
    this.dog = new Dog(); this.dog.root.position.set(1.45, 0.01, 0.95); this.dog.root.rotation.y = -0.9; this.dog.play('lie'); s.add(this.dog.root);
    this.grump = new Grump(); this.grump.root.position.copy(H.spots.grumpWin); this.grump.root.rotation.y = 0.15; this.grump.play('peek'); s.add(this.grump.root);
    this.yaw = 0; this.drag = null; this.t = 0; this.nextAct = 3; this.busy = false;
    this.buildMaria();
    this.bindUI();
  }
  buildMaria() {
    const old = this.maria;
    this.maria = buildMaria(this.g.opts);
    this.maria.holding = false; // o gimbal está em cima do aparador
    this.maria.root.position.set(0, 0, 0.35);
    if (old) { this.maria.root.position.copy(old.root.position); this.maria.root.rotation.y = old.root.rotation.y; this.scene.remove(old.root); }
    this.scene.add(this.maria.root);
  }
  bindUI() {
    const o = this.g.opts;
    document.querySelectorAll('.opt-row').forEach(row => {
      const key = row.dataset.opt;
      const refresh = () => row.querySelectorAll('.opt').forEach(b => b.classList.toggle('on', (b.dataset.val === '1') === !!o[key]));
      row.querySelectorAll('.opt').forEach(btn => btn.onclick = () => {
        if (this.busy) return;
        initAudio(); sfx.pop();
        o[key] = btn.dataset.val === '1'; refresh(); this.buildMaria();
        // mini-animação: se olha… e faz joinha
        this.maria.play('lookself'); this.nextAct = 99;
        clearTimeout(this.actT);
        this.actT = setTimeout(() => {
          if (this.busy) return;
          this.maria.play('thumbs'); sfx.collect(3);
          const txt = key === 'glasses' ? (o.glasses ? 'Óculos: ok! 👓' : 'Sem óculos hoje! 😎') : (o.braids ? 'Tranças prontas! ✨' : 'Cabelo solto! ✨');
          say(this.maria.head, txt, { cls: 'maria', dur: 2.4, offY: 1.15 });
          this.nextAct = 2.4;
        }, 1900);
        try { localStorage.setItem('mc_opts', JSON.stringify(o)); } catch (e) { }
      });
      refresh();
    });
    $('hint-controls').innerHTML = IS_MOBILE
      ? '👆 Deslize: ← → desviar · ↑ pular · ↓ abaixar<br>Toque: pular'
      : '⌨️ Setas ou WASD: desviar, pular e abaixar · Espaço: pular';
    $('btn-play').onclick = async () => {
      if (this.busy) return;
      initAudio(); sfx.big();
      $('btn-play').disabled = true;
      show('menu', false);
      await this.leaveHome();
      await this.g.goto('run', 0);
      $('btn-play').disabled = false;
    };
    // girar a câmera com o dedo/mouse
    const c = $('c');
    this.onDown = e => { this.drag = e.clientX; };
    this.onMove = e => { if (this.drag != null) { const dx = e.clientX - this.drag; this.drag = e.clientX; this.yaw = clamp(this.yaw - dx * 0.006, -1.0, 1.0); this.lastDrag = this.t; } };
    this.onUp = () => { this.drag = null; };
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove); addEventListener('pointerup', this.onUp);
  }
  // Ao apertar JOGAR: pega o gimbal, abre a porta e sai pra rua
  async leaveHome() {
    this.busy = true; clearTimeout(this.actT);
    const m = this.maria, sp = this.H.spots;
    this.camMode = 'door';
    await this.walkTo(sp.table, 2.6);
    m.root.rotation.y = Math.PI * 0.75; m.play('thumbs');
    await wait(350);
    this.H.gimbal.visible = false; m.holding = true; m.play('idle'); sfx.ding();
    say(m.head, 'Gimbal na mão! Gravando! 🎥', { cls: 'maria', dur: 2, offY: 1.15 });
    this.dog.doBark(); sfx.bark();
    await wait(700);
    await this.walkTo(sp.door, 2.6);
    m.root.rotation.y = Math.PI / 2;
    sfx.whoosh(); this.doorOpen = true;
    await wait(650);
    this.walkTo(sp.out, 3.2);
    await wait(650);
    await fadeTo(1, 600);
  }
  walkTo(p, speed) {
    const m = this.maria; m.play('skate'); m.speed = 0.4;
    return new Promise(res => { this.walk = { p: p.clone(), speed, res }; });
  }
  async enter() {
    show('menu', true); showHUD(false);
    playSong('wish');
    this.resize();
    fadeTo(0, 700);
    setTimeout(() => say(this.grump.head, 'Hmpf. Natal...', { cls: 'grump', dur: 3.2, offY: 1.2 }), 2500);
  }
  exit() {
    clearTimeout(this.actT);
    const c = $('c');
    c.removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); removeEventListener('pointerup', this.onUp);
  }
  resize() {
    const a = innerWidth / innerHeight;
    this.camDist = a < 0.62 ? 7.4 : a < 0.9 ? 6.2 : 4.6;
    this.camY = a < 0.9 ? 1.55 : 1.5;
    if (this.g.camera.fov !== 60) { this.g.camera.fov = 60; this.g.camera.updateProjectionMatrix(); }
  }
  update(dt) {
    this.t += dt;
    const m = this.maria;
    if (this.walk) { // a Maria saindo de casa
      const w = this.walk, p = m.root.position, dx = w.p.x - p.x, dz = w.p.z - p.z, L = Math.hypot(dx, dz);
      if (L < 0.05) { const r = w.res; this.walk = null; m.play('idle'); r(); }
      else { const st = Math.min(L, w.speed * dt); p.x += dx / L * st; p.z += dz / L * st; m.root.rotation.y = damp(m.root.rotation.y, Math.atan2(dx, dz), 10, dt); }
    } else if (!this.busy) {
      this.nextAct -= dt;
      if (this.nextAct <= 0) {
        const acts = ['wave', 'idle', 'pose', 'idle', 'thumbs', 'cheer'];
        m.play(acts[Math.floor(this.t / 2.6) % acts.length]);
        this.nextAct = 2.6;
        if (Math.random() < 0.25) { this.dog.doBark(); sfx.bark(); }
      }
      m.root.rotation.y = damp(m.root.rotation.y, this.yaw * 0.35, 3, dt);
    }
    if (this.doorOpen) this.H.door.rotation.y = damp(this.H.door.rotation.y, -1.6, 4, dt);
    m.update(dt); this.dog.update(dt); this.grump.update(dt);
    VC_GLOW_TWINKLE.color.setScalar(0.75 + 0.25 * Math.sin(this.t * 4));
    // pisca-pisca da árvore em sequência
    const ph = Math.floor(this.t * 2.5);
    this.H.blink.forEach((b, i) => b.material.color.setScalar((ph + i) % 3 === 0 ? 0.25 : 1.15));
    this.H.treeLight.intensity = 5 + Math.sin(this.t * 7) * 0.6 + ((ph % 3) === 0 ? -1 : 0);
    // câmera
    const cam = this.g.camera;
    if (this.camMode === 'door') {
      cam.position.x = damp(cam.position.x, 0.2, 2, dt); cam.position.y = damp(cam.position.y, 1.9, 2, dt); cam.position.z = damp(cam.position.z, 2.2, 2, dt);
      this.look = this.look || new THREE.Vector3(0, 1.1, 0.35);
      this.look.lerp(new THREE.Vector3(m.root.position.x, 1.0, m.root.position.z), 1 - Math.exp(-3 * dt));
      cam.lookAt(this.look);
      return;
    }
    if (this.drag == null && this.t - (this.lastDrag ?? -9) > 2.5) this.yaw = damp(this.yaw, Math.sin(this.t * 0.18) * 0.45, 0.8, dt);
    const R = this.camDist;
    cam.position.set(Math.sin(this.yaw) * R, this.camY, 0.35 + Math.cos(this.yaw) * R);
    cam.lookAt(Math.sin(this.yaw) * 0.3, 1.1 + (this.camDist - 4.6) * 0.1, 0.35);
  }
}

// ---------- Loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  let dt = Math.min(raw, 1 / 20); last = now;
  watchPerf(raw);
  // câmera lenta nas falas importantes
  game.ts = damp(game.ts ?? 1, performance.now() < (game.slowEnd || 0) ? 0.32 : 1, 7, Math.min(raw, 0.1));
  dt *= game.ts;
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
