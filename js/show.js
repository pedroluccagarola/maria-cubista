// O Show de Natal no Ginásio Rebouças: luzes, equipe, minigame de ritmo (medley com flashbacks),
// o "jogar pro alto" em câmera lenta, a foto da equipe e os créditos.
import * as THREE from '../lib/three.module.min.js';
import { setupShadow, castAll } from './util.js';
import { Builder, G, canvasTex, damp, lerp, clamp, rand, pick, softTex, VC_GLOW_TWINKLE, glowSprite, IS_MOBILE, fmt, starShapeGeo, roundRect, easeInOut, mat } from './util.js';
import { buildMaria, buildFefe, buildTeamGirl, Grump, Dog, Kid, makeCrowd } from './characters.js';
import { xmasTree, giftDeco, drawIcon } from './props.js';
import { playSong, stopSong, sfx, audioTime, outputLatency, SONG_INFO, initAudio, loadTrack, playTrack, stopTracks } from './audio.js';
import { $, say, toast, setFollowers, showHUD, setPlace, fadeTo, wait, dialog, hideDialog, flash, cine, show, popText, clearBubbles } from './ui.js';
import { Confetti, Sparks, Snow, shake } from './fx.js';

const STAR = starShapeGeo(0.25);
const LIGHTS = ['#ff4d4d', '#ffd34d', '#4dff88', '#4dc3ff', '#ff7fe0', '#ffffff'];
// Medley do show. "track" = mp3 em audio/ com mapa de batidas (audio/<nome>.json, gerado pela análise);
// se o mp3 não carregar, o bloco usa a música gerada em código ("song") como reserva.
const SECTIONS = [
  { track: 'viva', song: 'deck', bars: 8, theme: 'viva', title: '🌼 Viva – A Vida é uma Festa!', colors: ['#ff8a00', '#ff4fa3', '#9b4dff', '#ffd34d'], icon: '🌼', icon2: '🪅' },
  { track: 'rock', song: 'rock', bars: 8, theme: 'rock', title: '✨ Flashback: Noite do Rock', colors: ['#ff2020', '#ff8a00', '#ffffff'], icon: '🎸', icon2: '⚡' },
  { track: 'pop', song: 'pop', bars: 8, theme: 'pop', title: '✨ Flashback: o Rei do Pop', colors: ['#ff4fff', '#ffffff', '#7a5cff'], icon: '🧤', icon2: '🕺' },
  { track: 'piratas', song: 'sailor', bars: 8, theme: 'piratas', title: '✨ Flashback: Piratas do Caribe', colors: ['#3ab8ff', '#1affd5', '#ffd34d'], icon: '🏴‍☠️', icon2: '⚓' },
  { song: 'wish', bars: 17, theme: 'final', title: '🎁 Grande final de Natal!', colors: ['#ffd34d', '#ff4fa3', '#4dff88'], icon: '🎁', icon2: '⭐' },
];
const OPENING = { theme: 'natal', title: '🎄 Abertura de Natal', colors: ['#ff3a3a', '#3aff7a', '#ffd34d'], icon: '⭐' };
// ===== CALIBRAGEM DO RITMO =====
// Se os ícones chegarem ANTES da batida, aumente; se chegarem DEPOIS, diminua (em segundos, ex.: 0.03).
// A latência do alto-falante (AudioContext.outputLatency) já é descontada automaticamente.
export const RHYTHM_OFFSET = 0;
const BLOCK_OVERLAP = 1.0; // segundos de transição (um bloco sai em fade enquanto o próximo entra)
export function preloadShowMusic() { for (const sec of SECTIONS) if (sec.track) loadTrack(sec.track); }

export class ShowScene {
  constructor(g, name) {
    this.g = g; this.startAt = name; this.t = 0; this.ts = 1;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#0d0f22');
    s.fog = new THREE.Fog('#0d0f22', 30, 70);
    this.hemi = new THREE.HemisphereLight('#fff1e0', '#3a3550', 1.5); s.add(this.hemi);
    this.key = new THREE.DirectionalLight('#ffffff', 1.6); this.key.position.set(2, 12, 14); s.add(this.key, this.key.target); setupShadow(this.key, 13, 40);
    this.buildGym();
    // crowd
    const pos = [];
    for (const side of [-1, 1]) for (let k = 0; k < (side < 0 ? 5 : 3); k++) for (let x = -14; x <= 14; x += 1.05) {
      if (side < 0 && k === 0 && Math.abs(x + 3.4) < 1.8) continue; // lugar da Duda e da Fefe
      pos.push({ x: x + rand(-0.15, 0.15), y: 0.55 * (k + 1), z: side * (11.4 + k * 1.2), ry: side > 0 ? Math.PI : 0 });
    }
    this.crowd = makeCrowd(pos);
    s.add(this.crowd.bodies, this.crowd.heads, this.crowd.phones);
    // personagens
    this.maria = buildMaria(g.opts); s.add(this.maria.root);
    this.girls = [];
    for (let i = 0; i < 8; i++) { const gl = buildTeamGirl(i); s.add(gl.root); this.girls.push({ c: gl, a: i / 8 * Math.PI * 2, act: null, y: 0, pos: new THREE.Vector3() }); }
    this.grump = new Grump(); s.add(this.grump.root);
    this.dog = new Dog(); s.add(this.dog.root); this.dog.root.visible = false;
    this.duda = new Kid(); this.duda.root.position.set(-4.3, 0.55, -11.3); this.duda.play('cheer'); s.add(this.duda.root);
    // a Fefe torcendo na primeira fileira da arquibancada
    this.fefe = buildFefe(); this.fefe.root.position.set(-2.7, 0.55, -11.35); this.fefe.play('cheer'); s.add(this.fefe.root); this.fefeT = 6;
    for (const c of [this.maria, this.fefe, this.duda, this.grump, this.dog]) castAll(c.root, true, false);
    this.girls.forEach(gl => castAll(gl.c.root, true, false));
    this.grumpHats = this.makeGrumpHats();
    // efeitos
    this.confetti = new Confetti(s, 500); this.sparks = new Sparks(s, 300, 0.5);
    this.snow = new Snow(s, IS_MOBILE ? 260 : 420, { x0: -17, x1: 17, y0: 0, y1: 14, z0: -10, z1: 10 });
    this.snow.points.visible = false;
    this.buildSpots();
    this.themeProps = this.buildThemeProps();
    this.formation = { R: 5, dir: 1, speed: 0.35, wobble: 0 };
    this.camPos = new THREE.Vector3(0, 7, 18.4); this.camLook = new THREE.Vector3(0, 2, 0);
    this.camT = this.camPos.clone(); this.lookT = this.camLook.clone(); this.camK = 1.5;
    this.lightLevel = 1; this.lightTarget = 1;
    this.tossLight = new THREE.PointLight('#fff1d6', 0, 0, 1.2); s.add(this.tossLight);
    this.mode = 'intro';
    preloadShowMusic();
    this.rh = null;
    this.onTap = this.onTap.bind(this); this.onKey = this.onKey.bind(this);
  }
  // ---------- Ginásio ----------
  buildGym() {
    const b = new Builder(), Y = '#ffd21a';
    const P = (x0, x1, z0, z1, c, y = 0) => b.add(G.plane, c, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, sx: Math.abs(x1 - x0), sy: Math.abs(z1 - z0), rx: -Math.PI / 2 });
    const line = (x0, z0, x1, z1, w = 0.09) => { const L = Math.hypot(x1 - x0, z1 - z0); b.add(G.box, Y, { x: (x0 + x1) / 2, y: 0.008, z: (z0 + z1) / 2, sx: L, sy: 0.006, sz: w, ry: -Math.atan2(z1 - z0, x1 - x0) }); };
    const arc = (cx, cz, r, a0, a1, n = 28) => { for (let i = 0; i < n; i++) { const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n; line(cx + Math.cos(t0) * r, cz + Math.sin(t0) * r, cx + Math.cos(t1) * r, cz + Math.sin(t1) * r); } };
    P(-22, 22, -20, 20, '#7d837a', -0.01); // piso de cimento em volta
    P(-16.6, 16.6, -10.4, 10.4, '#c98f55');
    for (let i = 0; i < 22; i++) b.add(G.box, ['#d9a56b', '#cf995e', '#e0b07a'][i % 3], { x: -15.75 + i * 1.5, y: 0.002, z: 0, sx: 1.48, sy: 0.004, sz: 20.6 }); // tábuas
    // linhas amarelas da quadra (como na foto): limites, meio, círculo, garrafões e 3 pontos
    line(-16, -10, 16, -10); line(-16, 10, 16, 10); line(-16, -10, -16, 10); line(16, -10, 16, 10); line(0, -10, 0, 10);
    arc(0, 0, 1.9, 0, Math.PI * 2, 32);
    for (const s of [-1, 1]) {
      const bx = s * 16;
      line(bx, -2.45, bx - s * 5.8, -2.45); line(bx, 2.45, bx - s * 5.8, 2.45); line(bx - s * 5.8, -2.45, bx - s * 5.8, 2.45);
      arc(bx - s * 5.8, 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 18);
      arc(bx - s * 1.6, 0, 6.75, s > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, s > 0 ? Math.PI * 1.4 : Math.PI * 0.4, 36);
    }
    // arquibancadas de concreto verdes
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
      b.add(G.box, k % 2 ? '#3f8a5a' : '#4a9866', { y: 0.275 * (k + 1), z: side * (11.4 + k * 1.2), sx: 32, sy: 0.55 * (k + 1), sz: 1.2 });
      b.add(G.box, '#2f6f46', { y: 0.55 * (k + 1) + 0.01, z: side * (11.4 + k * 1.2) - side * 0.58, sx: 32, sy: 0.03, sz: 0.06 });
    }
    // grade verde baixa (com pisca-pisca e festão)
    for (const side of [-1, 1]) {
      b.add(G.box, '#2f7d4a', { y: 1.0, z: side * 10.6, sx: 32.4, sy: 0.07, sz: 0.07 });
      b.add(G.box, '#2f7d4a', { y: 0.12, z: side * 10.6, sx: 32.4, sy: 0.07, sz: 0.07 });
      for (let i = 0; i <= 64; i++) b.add(G.box, '#2f7d4a', { x: -16.2 + i * 0.506, y: 0.55, z: side * 10.6, sx: 0.035, sy: 0.9, sz: 0.035 });
      for (let i = 0; i < 64; i++) b.twinkle(G.sphLo, LIGHTS[i % 6], { x: -15.8 + i * 0.5, y: 0.92 + Math.abs(Math.sin(i * 0.4)) * 0.08, z: side * 10.6 - side * 0.05, s: 0.14 });
      for (let i = 0; i < 16; i++) b.add(G.torus, '#1f8a3e', { x: -15 + i * 2, y: 0.98, z: side * 10.62, s: 0.55, sy: 0.35 }); // festão
    }
    // paredes: verde embaixo, branca em cima, janelas altas
    for (const z of [-19.5, 19.5]) { b.add(G.box, '#2f7d4a', { y: 2, z, sx: 44, sy: 4, sz: 0.5 }); b.add(G.box, '#eeebe2', { y: 8.25, z, sx: 44, sy: 8.5, sz: 0.5 }); }
    for (const s of [-1, 1]) { b.add(G.box, '#2f7d4a', { x: s * 21.5, y: 2, sx: 0.5, sy: 4, sz: 40 }); b.add(G.box, '#eeebe2', { x: s * 21.5, y: 8.25, sx: 0.5, sy: 8.5, sz: 40 }); }
    for (const z of [-19.2, 19.2]) for (let i = 0; i < 9; i++) {
      const x = -18 + i * 4.5; if (z < 0 && Math.abs(x) < 7) continue; // a faixa de Feliz Natal fica no meio
      b.add(G.box, '#d9d5ca', { x, y: 10.2, z, sx: 3.2, sy: 1.9, sz: 0.12 }); b.glow(G.box, '#1d2a55', { x, y: 10.2, z: z * 0.995, sx: 2.9, sy: 1.6, sz: 0.06 });
      b.add(G.box, '#d9d5ca', { x, y: 10.2, z: z * 0.993, sx: 0.08, sy: 1.6, sz: 0.05 });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -15 + i * 5; b.glow(G.box, '#1d2a55', { x: s * 21.2, y: 10.2, z, sx: 0.06, sy: 1.6, sz: 2.9 }); }
    // telhado: vigas escuras e telhas translúcidas alaranjadas
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++) b.glow(G.box, i % 3 === 1 ? '#f0b060' : '#d98a3a', { x: -19.8 + i * 4.4, y: 14.1, z: s * 10, sx: 4.3, sy: 0.08, sz: 20.6, rx: s * 0.26 });
      for (let k = 0; k < 4; k++) b.add(G.box, '#3a2e28', { y: 12.75 + k * 0.92, z: s * (17.5 - k * 4.8), sx: 43.5, sy: 0.22, sz: 0.22 }); // terças
    }
    for (let i = 0; i < 9; i++) { // tesouras
      const x = -20 + i * 5;
      for (const s of [-1, 1]) b.add(G.box, '#4a3a30', { x, y: 14.0, z: s * 10, sx: 0.32, sy: 0.4, sz: 20.6, rx: s * 0.26 });
      b.add(G.box, '#4a3a30', { x, y: 12.3, sx: 0.3, sy: 0.3, sz: 39 });
      for (let k = -3; k <= 3; k++) b.add(G.box, '#4a3a30', { x, y: 12.3 + (3 - Math.abs(k)) * 0.42, z: k * 5.2, sx: 0.16, sy: (3 - Math.abs(k)) * 0.84 + 0.1, sz: 0.16 });
      for (let k = 0; k < 14; k++) b.twinkle(G.sphLo, LIGHTS[(k + i) % 6], { x, y: 12.05, z: -16.5 + k * 2.55, s: 0.22 }); // luzinhas nas vigas
    }
    // tabelas de basquete nas duas pontas
    for (const s of [-1, 1]) {
      const x = s * 17.6;
      b.add(G.box, '#3a3f4a', { x: x + s * 1.1, y: 1.9, sx: 0.25, sy: 3.8, sz: 0.25 });
      b.add(G.box, '#3a3f4a', { x: x + s * 0.5, y: 3.75, sx: 1.4, sy: 0.18, sz: 0.18 });
      b.add(G.box, '#ffffff', { x, y: 3.9, sx: 0.08, sy: 1.05, sz: 1.8 });
      b.add(G.box, '#e0202a', { x: x - s * 0.05, y: 3.75, sx: 0.04, sy: 0.45, sz: 0.6 });
      b.add(G.torus, '#ff6a00', { x: x - s * 0.32, y: 3.1, sx: 0.5, sy: 0.5, sz: 0.5, rx: Math.PI / 2 });
      b.add(G.box, '#c41c26', { x: x + s * 1.1, y: 3.95, sx: 0.3, sy: 0.3, sz: 0.3 }); b.add(G.cone, '#c41c26', { x, y: 4.65, s: 0.5 }); // gorrinho de Natal na tabela
    }
    // decoração de Natal
    xmasTree(b, -18.8, -6, 1.6, 0);
    xmasTree(b, 18.8, -6, 1.6, 0);
    for (let i = 0; i < 6; i++) giftDeco(b, -18.6 + Math.cos(i) * 1.6, -3.6 + Math.sin(i) * 1.2, 0.7, LIGHTS[i % 5]);
    for (let i = 0; i < 9; i++) { const x = -14 + i * 3.5, y = 11 - (i % 2) * 1.2; b.add(G.cyl, '#888', { x, y: y + 0.65, z: (i % 3 - 1) * 4, sx: 0.02, sy: 1.3, sz: 0.02 }); b.twinkle(STAR, LIGHTS[i % 6], { x, y, z: (i % 3 - 1) * 4, s: 1.6 }); }
    for (let i = 0; i <= 60; i++) { const t = i / 60, x = -21 + t * 42; b.twinkle(G.sphLo, LIGHTS[i % 6], { x, y: 7.6 - Math.abs(Math.sin(t * Math.PI * 5)) * 1.0, z: -19.1, s: 0.3 }); }
    for (const x of [-16, 16]) { b.add(new THREE.TorusGeometry(1.4, 0.42, 8, 20), '#1f8a3e', { x, y: 6.4, z: -19.1 }); b.add(G.sph, '#e0202a', { x, y: 5.1, z: -18.9, s: 0.55 }); }
    this.scene.add(b.build());
    this.scene.traverse(c => { if (c.isMesh && c.material && !c.material.transparent) c.receiveShadow = true; });
    const mk = (tex, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(x, y, z); this.scene.add(m); return m; };
    mk(canvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = '#c41c26'; roundRect(c, 0, 0, w, h, 40); c.fill(); c.strokeStyle = '#ffd34d'; c.lineWidth = 12; roundRect(c, 10, 10, w - 20, h - 20, 32); c.stroke();
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '800 120px "Baloo 2", sans-serif'; c.fillText('FELIZ NATAL!', w / 2, 150);
      c.font = '700 44px "Baloo 2", sans-serif'; c.fillStyle = '#ffe9a8'; c.fillText('Kings Patinação Artística · Show 2026', w / 2, 220);
    }), 13, 3.25, 0, 10.2, -19.1);
    // placa da Prefeitura (como na foto do ginásio)
    mk(canvasTex(1024, 160, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f6f3f'; c.fillRect(0, 0, 150, h);
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(75, 30); c.lineTo(118, 52); c.lineTo(110, 118); c.lineTo(75, 135); c.lineTo(40, 118); c.lineTo(32, 52); c.closePath(); c.fill();
      c.fillStyle = '#1f6f3f'; c.font = '800 30px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('S', 75, 98);
      c.textAlign = 'left'; c.fillStyle = '#1f6f3f'; c.font = '800 54px "Baloo 2", sans-serif'; c.fillText('PREFEITURA DE SANTOS', 180, 72);
      c.font = '700 40px "Baloo 2", sans-serif'; c.fillStyle = '#2a2a2a'; c.fillText('Secretaria de Esportes', 180, 125);
    }), 8.4, 1.3, 0, 5.2, -19.15);
    // logo no centro da quadra
    const logo = mk(canvasTex(512, 512, (c, w, h) => {
      c.translate(w / 2, h / 2);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; c.fillStyle = i % 2 ? '#1f9e4a' : '#2bb35a'; c.beginPath(); c.ellipse(Math.cos(a) * 200, Math.sin(a) * 200, 34, 18, a + 1, 0, 7); c.fill(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = '#e0202a'; c.beginPath(); c.arc(Math.cos(a) * 200, Math.sin(a) * 200, 14, 0, 7); c.fill(); }
      c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = '800 66px "Baloo 2", sans-serif'; c.fillText('SHOW DE', 0, -10); c.fillText('NATAL', 0, 60);
    }), 7.2, 7.2, 0, 0.02, 0);
    logo.rotation.x = -Math.PI / 2; logo.material.opacity = 0.85;
  }
  buildSpots() {
    this.spots = [];
    const cone = new THREE.ConeGeometry(1.6, 1, 20, 1, true); cone.translate(0, -0.5, 0);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({ map: softTex, color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2;
      const src = new THREE.Vector3(-12 + i * 4.8, 12.6, i % 2 ? -5 : 5);
      m.position.copy(src);
      this.scene.add(m, pool);
      this.spots.push({ m, pool, src, target: new THREE.Vector3(), cur: new THREE.Vector3(src.x, 0, 0), on: 0, k: i });
    }
  }
  buildThemeProps() {
    const P = {};
    // navio pirata (cenário do show do ano passado)
    let b = new Builder();
    b.add(G.box, '#3a2414', { y: 1.4, sx: 9, sy: 2.4, sz: 2.6 });
    b.add(G.cone, '#3a2414', { x: 5.2, y: 1.4, sx: 2.6, sy: 2.4, sz: 2.6, rz: -Math.PI / 2 });
    b.add(G.box, '#5a3820', { x: -3.6, y: 3.0, sx: 2, sy: 1.2, sz: 2.6 });
    b.add(G.box, '#d8b26a', { y: 2.7, sx: 9.2, sy: 0.2, sz: 2.7 });
    for (const x of [-1.5, 2]) { b.add(G.cyl, '#5a3820', { x, y: 5.5, sx: 0.25, sy: 7, sz: 0.25 }); b.add(G.box, '#111111', { x, y: 5.5, z: 0.2, sx: 3.4, sy: 3.4, sz: 0.06 }); b.add(G.sph, '#f2f2f2', { x, y: 5.7, z: 0.28, sx: 0.8, sy: 0.75, sz: 0.1 }); }
    b.add(G.box, '#111', { x: 2, y: 9.3, sx: 1.2, sy: 0.7, sz: 0.05 });
    for (let i = 0; i < 5; i++) b.add(G.sph, '#111', { x: -3 + i * 1.6, y: 1.6, z: 1.32, sx: 0.4, sy: 0.4, sz: 0.05 });
    P.piratas = b.build(); P.piratas.position.set(-1, -12, -7.5);
    // luva brilhante gigante + bola de espelhos
    b = new Builder();
    b.add(G.box, '#f4f4f4', { y: 2.4, sx: 2.2, sy: 2.6, sz: 0.9 });
    for (let i = 0; i < 4; i++) b.add(G.cyl, '#f4f4f4', { x: -0.8 + i * 0.53, y: 4.3 - Math.abs(i - 1.5) * 0.25, sx: 0.46, sy: 1.8, sz: 0.46 });
    b.add(G.cyl, '#f4f4f4', { x: 1.3, y: 2.8, sx: 0.46, sy: 1.4, sz: 0.46, rz: -0.9 });
    b.add(G.cyl, '#f4f4f4', { y: 0.8, sx: 1.9, sy: 1.0, sz: 1.0 });
    for (let i = 0; i < 40; i++) b.glow(G.oct, pick(['#ffffff', '#cfe8ff', '#ffe9a8']), { x: rand(-1.1, 1.1), y: rand(0.6, 5), z: 0.5, s: 0.18 });
    P.pop = b.build(); P.pop.position.set(0, -12, -7.5);
    b = new Builder(); b.add(new THREE.IcosahedronGeometry(1, 2), '#d9dce6', {}); for (let i = 0; i < 30; i++) b.glow(G.box, '#ffffff', { x: Math.cos(i * 2.4) * 1.0, y: Math.sin(i * 1.3) * 0.9, z: Math.sin(i * 2.4) * 1.0, s: 0.16 });
    b.add(G.cyl, '#888', { y: 2.5, sx: 0.04, sy: 4, sz: 0.04 });
    this.disco = b.build(true); this.disco.position.set(0, 20, 0); this.scene.add(this.disco);
    // guitarra gigante
    b = new Builder();
    b.add(G.sph, '#e0202a', { y: 1.6, sx: 3.4, sy: 3.0, sz: 0.6 });
    b.add(G.sph, '#e0202a', { y: 3.6, sx: 2.4, sy: 2.2, sz: 0.6 });
    b.add(G.sph, '#111', { y: 2.2, sx: 0.8, sy: 0.8, sz: 0.62 });
    b.add(G.box, '#8a5a2a', { y: 6.6, sx: 0.5, sy: 5, sz: 0.3 });
    b.add(G.box, '#222', { y: 9.4, sx: 0.8, sy: 1.0, sz: 0.3 });
    for (let i = 0; i < 4; i++) b.add(G.box, '#dddddd', { x: -0.15 + i * 0.1, y: 5.5, z: 0.18, sx: 0.02, sy: 7, sz: 0.02 });
    b.glow(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.8, 1.6), new THREE.Vector2(0.3, 1.6), new THREE.Vector2(0.9, 3), new THREE.Vector2(-0.4, 1.2), new THREE.Vector2(0.1, 1.2), new THREE.Vector2(-0.5, 0)]), { depth: 0.2, bevelEnabled: false }), '#ffd34d', { x: 3, y: 4, s: 1.3 });
    P.rock = b.build(); P.rock.position.set(0, -12, -7.5); P.rock.rotation.z = -0.35;
    // Viva – A Vida é uma Festa: violão, caveirinhas coloridas e fofas, flores de cempasúchil
    b = new Builder();
    b.add(G.sph, '#c8782a', { y: 1.4, sx: 2.6, sy: 2.4, sz: 0.7 }); b.add(G.sph, '#c8782a', { y: 3.0, sx: 2.0, sy: 1.9, sz: 0.7 });
    b.add(G.cyl, '#3a1f10', { y: 1.9, sx: 0.75, sy: 0.72, sz: 0.75, rx: Math.PI / 2 });
    b.add(G.box, '#5a3018', { y: 5.6, sx: 0.42, sy: 4.4, sz: 0.25 }); b.add(G.box, '#3a1f10', { y: 8.1, sx: 0.7, sy: 0.9, sz: 0.25 });
    b.add(G.box, '#3a1f10', { y: 0.9, sx: 1.0, sy: 0.14, sz: 0.3 });
    for (let i = 0; i < 6; i++) b.add(G.box, '#f2f2f2', { x: -0.15 + i * 0.06, y: 4.5, z: 0.38, sx: 0.015, sy: 7.2, sz: 0.015 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.add(G.sph, ['#ff4fa3', '#ffd34d', '#9b4dff', '#3ab8ff'][i % 4], { x: Math.cos(a) * 1.0, y: 1.4 + Math.sin(a) * 0.9, z: 0.36, s: 0.22 }); } // flores pintadas no tampo
    const skull = (x, z, col, s) => {
      b.add(G.sph, '#fff6ea', { x, y: 0.75 * s, z, sx: 1.2 * s, sy: 1.05 * s, sz: 1.1 * s }); b.add(G.box, '#fff6ea', { x, y: 0.25 * s, z: z + 0.08 * s, sx: 0.7 * s, sy: 0.35 * s, sz: 0.7 * s });
      for (const e of [-1, 1]) { b.add(G.sph, col, { x: x + e * 0.24 * s, y: 0.8 * s, z: z + 0.45 * s, s: 0.34 * s }); b.add(G.sph, '#1a1020', { x: x + e * 0.24 * s, y: 0.8 * s, z: z + 0.52 * s, s: 0.2 * s }); b.add(G.sph, '#ffffff', { x: x + e * 0.24 * s + 0.04 * s, y: 0.85 * s, z: z + 0.6 * s, s: 0.07 * s }); }
      b.add(G.sph, '#1a1020', { x, y: 0.55 * s, z: z + 0.52 * s, sx: 0.12 * s, sy: 0.1 * s, sz: 0.05 * s });
      b.add(G.box, '#ff8fb8', { x, y: 0.38 * s, z: z + 0.46 * s, sx: 0.42 * s, sy: 0.05 * s, sz: 0.04 * s });
      for (let k = 0; k < 5; k++) b.add(G.sph, col, { x: x + (k - 2) * 0.17 * s, y: 1.25 * s, z: z + 0.32 * s, s: 0.14 * s }); // florzinhas na testa
    };
    [[-4.2, 0.6, '#ff4fa3', 1.1], [-2.6, 1.2, '#3ab8ff', 0.8], [2.8, 1.1, '#9b4dff', 0.9], [4.3, 0.5, '#ffd34d', 1.15]].forEach(([x, z, c, k]) => skull(x, z, c, k));
    for (let i = 0; i < 26; i++) { // cempasúchil
      const x = -6 + (i % 13) * 1.0 + rand(-0.2, 0.2), z = (i < 13 ? -0.6 : 2.0) + rand(-0.3, 0.3);
      b.add(G.cylLo, '#2f7d3a', { x, y: 0.25, z, sx: 0.05, sy: 0.5, sz: 0.05 });
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; b.add(G.sph, k % 2 ? '#ff8a00' : '#ffa62a', { x: x + Math.cos(a) * 0.14, y: 0.55, z: z + Math.sin(a) * 0.14, s: 0.2 }); }
      b.add(G.sph, '#ff7000', { x, y: 0.62, z, s: 0.2 });
    }
    P.viva = b.build(); P.viva.position.set(0, -12, -7.5);
    // papel picado colorido pendurado (desce do teto)
    const pc = ['#ff4fa3', '#ff8a00', '#9b4dff', '#ffd34d', '#3ab8ff', '#2bd47a'];
    const picTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h * 0.82); c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(i * w / 8, h * (i % 2 ? 1 : 0.82)); c.lineTo(w, 0); c.lineTo(0, 0); c.fill(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(22 + i * 28, 22 + j * 26, 7, 0, 7); c.fill(); } c.beginPath(); c.moveTo(64, 30); c.lineTo(80, 60); c.lineTo(48, 60); c.fill(); });
    this.picado = new THREE.Group();
    const picGeo = new THREE.PlaneGeometry(1.1, 1.1);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(picGeo, new THREE.MeshBasicMaterial({ map: picTex, color: pc[(i + row) % 6], transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      const x = -16 + i * 1.9, t = i / 17;
      m.position.set(x, 11.6 - Math.sin(t * Math.PI) * 0.9, -17 + row * 5.5); m.userData.ph = i * 0.7 + row; this.picado.add(m);
    }
    this.picado.position.y = 14; this.scene.add(this.picado);
    for (const k in P) this.scene.add(P[k]);
    return P;
  }
  makeGrumpHats() {
    const h = {};
    let b = new Builder();
    b.add(G.sph, '#111', { y: 0.12, sx: 0.9, sy: 0.4, sz: 0.7 });
    b.add(new THREE.TorusGeometry(0.42, 0.09, 6, 3), '#111', { y: 0.02, rx: Math.PI / 2, sz: 0.4 });
    b.add(G.sph, '#fff', { y: 0.16, z: 0.32, s: 0.14 });
    h.piratas = b.build();
    b = new Builder(); b.add(G.cyl, '#111', { y: 0.2, sx: 0.6, sy: 0.35, sz: 0.6 }); b.add(G.cyl, '#111', { y: 0.03, sx: 1.0, sy: 0.04, sz: 1.0 }); b.add(G.cyl, '#fff', { y: 0.08, sx: 0.62, sy: 0.08, sz: 0.62 });
    h.pop = b.build();
    b = new Builder(); b.add(G.box, '#111', { y: 0.05, sx: 0.5, sy: 0.12, sz: 0.06 }); h.rock = b.build(); // óculos escuros
    b = new Builder(); b.add(G.cone, '#d9232e', { y: 0.3, sx: 0.55, sy: 0.6, sz: 0.55, rx: -0.4 }); b.add(new THREE.TorusGeometry(0.28, 0.07, 6, 14), '#fff', { y: 0.02, rx: Math.PI / 2 }); b.add(G.sph, '#fff', { y: 0.55, z: -0.25, s: 0.14 });
    h.final = b.build(); h.natal = h.final;
    b = new Builder(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.add(G.sph, i % 2 ? '#ff8a00' : '#ffb020', { x: Math.cos(a) * 0.36, z: Math.sin(a) * 0.36, s: 0.2 }); } h.viva = b.build(); // coroa de cempasúchil
    for (const k of ['piratas', 'pop', 'final', 'viva']) { h[k].position.set(0, 0.82, 0); h[k].visible = false; this.grump.head.add(h[k]); }
    h.rock.position.set(0, 0.38, 0.33); h.rock.visible = false; this.grump.head.add(h.rock);
    return h;
  }
  setTheme(th) {
    this.theme = th;
    for (const k of ['piratas', 'pop', 'rock', 'final', 'viva']) this.grumpHats[k].visible = k === th || (th === 'natal' && k === 'final');
    this.propTarget = th;
    this.sec = SECTIONS.find(s => s.theme === th) || OPENING; // abertura de Natal (antes do medley)
    this.spots.forEach((sp, i) => { sp.m.material.color.set(this.sec.colors[i % this.sec.colors.length]); sp.pool.material.color.set(this.sec.colors[i % this.sec.colors.length]); });
    this.confetti.colors = this.sec.colors.concat(['#ffffff']);
    this.formation = { natal: { R: 5, dir: 1, speed: 0.35, wobble: 0 }, piratas: { R: 4.2, dir: -1, speed: 0.45, wobble: 1.2 }, pop: { R: 3.6, dir: 1, speed: 0.6, wobble: 0.4 }, rock: { R: 5.5, dir: -1, speed: 0.7, wobble: 1.8 }, viva: { R: 4.6, dir: 1, speed: 0.5, wobble: 1.0 }, final: { R: 4.8, dir: 1, speed: 0.4, wobble: 0.6 } }[th];
  }

  // ---------- Roteiro ----------
  async enter() {
    showHUD(true); setPlace('Show de Natal · Ginásio Rebouças'); setFollowers(this.g.score.followers);
    $('btn-pause').classList.add('hidden');
    const port = innerWidth < innerHeight;
    this.g.camera.fov = port ? 72 : 55; this.g.camera.updateProjectionMatrix();
    this.maria.root.position.set(port ? 3.5 : 6, 0, 7.6); this.maria.root.rotation.y = Math.PI - 0.5; this.maria.play('idle');
    this.grump.root.position.set(0, 0, -2); this.grump.root.visible = false;
    this.girls.forEach((gl, i) => { gl.c.root.visible = false; gl.c.root.position.set(-18, 0, -3 + i * 0.8); gl.c.root.rotation.y = Math.PI / 2; });
    if (this.startAt === 'final') { this.lightTarget = 0.4; this.lightLevel = 0.4; this.grump.root.visible = true; this.setTheme('final'); this.spotsOn = true; this.snow.points.visible = true; this.girls.forEach(gl => gl.c.root.visible = true); this.layoutGirls(true); this.girlsEnter = true; await fadeTo(0, 500); return this.finale(); }
    this.cam(0, 6.5, 18.4, 0, 2.5, -2, 0.8);
    await fadeTo(0, 900);
    toast('🏟️ Ginásio Rebouças<small>Show de Natal · Kings Patinação Artística</small>', 2.6);
    sfx.applause(3, 0.25);
    await wait(2600);
    this.cam(port ? 6 : 9, 2.4, 11.5, port ? 3 : 5, 1.6, 6.5, 1.5);
    say(this.maria.head, 'Gimbal ligado, bateria cheia… vai começar! 🎥', { cls: 'maria', offY: 1.15, dur: 2.6 });
    await wait(2400);
    // luzes apagam…
    this.cam(0, 5.5, 17, 0, 3, -2, 1);
    this.lightTarget = 0.12; sfx.lightsOff();
    this.crowd.phoneOn = this.crowd.phoneOn.map(() => Math.random() < 0.6);
    toast('🤫 As luzes se apagaram…', 1.6);
    await wait(1500);
    sfx.drumroll(1.6);
    await wait(1600);
    // …e os holofotes acendem!
    sfx.cymbal(); this.spotsOn = true; this.lightTarget = 0.4; this.setTheme('natal');
    this.snow.points.visible = true;
    this.crowd.excite = 1; sfx.applause(3, 0.5);
    this.girlsEnter = true; this.girls.forEach(gl => { gl.c.root.visible = true; gl.c.play('skate'); });
    this.grump.root.visible = true; this.grump.play('dance');
    toast('❄️ Neve no ginásio! As meninas entram na quadra!', 2.2);
    await wait(2400);
    say(this.grump.head, 'Eu? Num show de Natal? Hmpf… só hoje.', { cls: 'grump', dur: 2.6, offY: 1.4 });
    await wait(1800);
    await dialog('Como jogar', 'Agora são DUAS faixas, no ritmo da música! Quando o ícone chegar no círculo, toque do lado ESQUERDO ou DIREITO da tela (no teclado: ← / → ou A / D). Quando vierem dois juntos, toque com os dois dedos! Cada acerto vira um giro ou salto da equipe — e a Maria grava tudo! 🎥', ['Começar! ▶']);
    hideDialog();
    await this.rhythm();
    await this.finale();
  }
  cam(px, py, pz, lx, ly, lz, k = 1.5) { this.camT.set(px, py, pz); this.lookT.set(lx, ly, lz); this.camK = k; }
  layoutGirls(snap, R = null) {
    this.girls.forEach((gl, i) => {
      const a = gl.a;
      const r = R ?? this.formation.R;
      gl.pos.set(Math.cos(a) * r, 0, Math.sin(a) * r * 0.75);
      if (snap) { gl.c.root.position.copy(gl.pos); }
      gl.c.play('skate'); gl.c.speed = 0.6;
    });
  }

  // ---------- Minigame de ritmo ----------
  async rhythm() {
    initAudio();
    const cv = $('rhythm'); cv.classList.remove('hidden');
    this.rctx = cv.getContext('2d');
    this.resizeRhythm();
    const lead = 1.7;
    // garante que as músicas já estão carregadas (normalmente já vieram durante a fila)
    const tracks = await Promise.all(SECTIONS.map(sec => sec.track ? Promise.race([loadTrack(sec.track), wait(9000).then(() => null)]) : null));
    const now = audioTime();
    let S = now + 1.4;
    const notes = [], plan = [];
    for (let si = 0; si < SECTIONS.length; si++) {
      const sec = SECTIONS[si], tr = tracks[si];
      if (tr) { // bloco com mp3: notas do mapa de batidas, no tempo do áudio
        const seg = tr.map.trecho, dur = seg.fim - seg.inicio;
        plan.push({ sec, start: S, end: S + dur, track: tr, from: seg.inicio, dur, fadeIn: seg.fadeEntrada, fadeOut: seg.fadeSaida, spb: tr.map.periodoBatida, beat0: tr.map.batidas[0] - seg.inicio });
        for (const n of tr.map.notas) {
          const lane = n.lado ?? (n.forte ? 0 : 1), time = S + (n.t - seg.inicio);
          notes.push({ time, lane, icon: lane ? sec.icon2 : sec.icon, judged: false, sec, strong: n.forte });
          if (n.dupla) notes.push({ time, lane: 1 - lane, icon: lane ? sec.icon : sec.icon2, judged: false, sec, strong: true });
        }
        S += dur - BLOCK_OVERLAP;
        continue;
      }
      const song = SONG_INFO[sec.song], spb = 60 / song.bpm, beats = sec.bars * song.bar;
      plan.push({ sec, start: S, end: S + beats * spb, spb, beat0: 0 });
      let last = -9;
      for (const n of song.notes) {
        if (n.t >= beats - 0.01) break;
        const on = Math.abs(n.t - Math.round(n.t)) < 0.01;
        const gap = song.bar === 3 ? 3 : 2;
        if (!on || n.t - last < gap - 0.01 || n.t < (song.bar === 3 ? 3 : 2)) continue;
        last = n.t;
        const k = notes.length, lane = (k % 4 === 3) ? 0 : (Math.floor(n.t / song.bar) % 2); // música gerada: alterna por compasso
        notes.push({ time: S + n.t * spb, lane, icon: lane ? sec.icon2 : sec.icon, judged: false, sec });
      }
      S += beats * spb;
    }
    notes.sort((a, b) => a.time - b.time);
    this.rh = { notes, plan, lead, idx: 0, perfect: 0, good: 0, miss: 0, combo: 0, best: 0, fb: [], pulse: [0, 0], secIdx: -1, end: plan[plan.length - 1].end };
    window.__rh = this.rh; // para testes
    addEventListener('pointerdown', this.onTap); addEventListener('keydown', this.onKey);
    // toca o medley seção a seção
    await new Promise(res => { this.rh.done = res; });
    removeEventListener('pointerdown', this.onTap); removeEventListener('keydown', this.onKey);
    cv.classList.add('hidden');
    const r = this.rh; this.rh = null;
    const total = r.perfect + r.good + r.miss;
    const gained = r.perfect * 40 + r.good * 20 + r.best * 10;
    this.g.score.followers += gained; this.g.score.perfect = r.perfect; setFollowers(this.g.score.followers, true);
    const grade = r.miss <= total * 0.1 ? 'Show PERFEITO! 🌟' : r.miss <= total * 0.35 ? 'Que show lindo! 💖' : 'Show emocionante! 🎄';
    toast(`${grade}<small>${r.perfect} perfeitos · ${r.good} bons · combo ${r.best} · +${fmt(gained)} seguidores</small>`, 3.6);
    sfx.applause(4, 0.7); this.crowd.excite = 1.4;
    this.confetti.rain(new THREE.Vector3(0, 0, 0), 12, 10, 160);
    await wait(3800);
  }
  resizeRhythm() { const cv = $('rhythm'); const d = Math.min(devicePixelRatio, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; this.rd = d; }
  onKey(e) {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    const lane = (k === 'arrowleft' || k === 'a' || k === 'f') ? 0 : (k === 'arrowright' || k === 'd' || k === 'j' || k === 'l') ? 1 : (k === ' ' || k === 'enter' || k === 'arrowup' || k === 'w') ? -1 : null;
    if (lane === null) return;
    e.preventDefault(); this.judge(lane);
  }
  onTap(e) { if (e.target.closest && e.target.closest('button')) return; this.judge(e.clientX < innerWidth / 2 ? 0 : 1); } // cada dedo conta (multi-toque)
  songNow() { return audioTime() - outputLatency() - RHYTHM_OFFSET; }
  judge(lane = -1) { // lane -1 = qualquer faixa (Espaço/Enter)
    const r = this.rh; if (!r) return;
    const t = this.songNow();
    let best = null, bd = 9;
    for (const n of r.notes) { if (n.judged || (lane >= 0 && n.lane !== lane)) continue; const d = Math.abs(n.time - t); if (d < bd) { bd = d; best = n; } if (n.time - t > 0.5) break; }
    if (!best || bd > 0.2) return;
    best.judged = true;
    const perfect = bd <= 0.085;
    if (perfect) r.perfect++; else r.good++;
    r.combo++; r.best = Math.max(r.best, r.combo);
    r.fb.push({ txt: perfect ? 'PERFEITO!' : 'BOA!', col: perfect ? '#ffd34d' : '#7dffb0', t: 0, lane: best.lane });
    sfx.hit(perfect);
    r.pulse[best.lane] = 1;
    this.teamMove(perfect);
  }
  teamMove(perfect) {
    // giro ou salto da equipe, a Maria comemora gravando
    const n = perfect ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const gl = pick(this.girls);
      gl.act = { type: perfect ? (Math.random() < 0.5 ? 'spin' : 'jump') : 'jump', t: 0 };
    }
    if (perfect && Math.random() < 0.35) { const gl = pick(this.girls); gl.act = { type: 'arabesque', t: 0 }; }
    const p = pick(this.girls).c.root.position;
    this.sparks.emit(p.clone().setY(1.2), 14, pick(this.sec.colors), 4, 0.6);
    if (perfect) this.confetti.burst(p.clone().setY(1.5), 18, 3, 5);
    this.maria.play(perfect ? 'cheer' : 'idle'); this.mariaCheerT = 0.6;
    this.g.score.followers += perfect ? 40 : 20; setFollowers(this.g.score.followers, true);
    this.crowd.excite = 1.3;
  }
  updateRhythm(dt) {
    const r = this.rh; if (!r) return;
    const t = this.songNow(), at = audioTime();
    // seções e músicas (agendadas no relógio do AudioContext)
    const nextIdx = r.plan.findIndex(p => t < p.end);
    for (let i = 0; i < r.plan.length; i++) {
      const p = r.plan[i];
      if (!p.started && at >= p.start - 0.35) {
        p.started = true;
        if (p.track) { stopSong(0.8); playTrack(p.track, Math.max(p.start, at + 0.02), p.from + Math.max(0, at + 0.02 - p.start), p.dur - Math.max(0, at + 0.02 - p.start), { fadeIn: p.fadeIn, fadeOut: p.fadeOut }); }
        else playSong(p.sec.song, { at: Math.max(0, p.start - audioTime() - 0.12), fade: 0.15 });
      }
    }
    let cur = -1; for (let i = 0; i < r.plan.length; i++) if (t >= r.plan[i].start - (i ? BLOCK_OVERLAP * 0.5 : 0)) cur = i; // troca o cenário no meio da transição
    if (cur >= 0 && cur !== r.secIdx) {
      r.secIdx = cur; const sec = r.plan[cur].sec;
      this.setTheme(sec.theme);
      toast(sec.title + (sec.theme !== 'natal' && sec.theme !== 'final' ? '<small>shows de fim de ano que a equipe já fez</small>' : ''), 2.4);
      sfx.cymbal();
      if (sec.theme === 'final') this.confetti.rain(new THREE.Vector3(), 12, 10, 120);
    }
    if (t > r.end + 0.4) { stopSong(1.2); stopTracks(1); r.done(); return; }
    // notas perdidas
    for (const n of r.notes) {
      if (n.judged) continue;
      if (t - n.time > 0.2) { n.judged = true; n.missed = true; r.miss++; r.combo = 0; r.fb.push({ txt: 'Ops!', col: '#ff8a8a', t: 0, lane: n.lane }); }
      if (n.time - t > 0.3) break;
    }
    // desenho
    const c = this.rctx, d = this.rd, W = innerWidth, H = innerHeight;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, W, H);
    const ty = H - Math.max(96, H * 0.15), sy = Math.max(110, H * 0.3), R = Math.min(34, W * 0.075);
    const gapX = Math.min(R * 2.7 + 18, W * 0.2), LX = [W / 2 - gapX, W / 2 + gapX], cx = W / 2;
    const secNow = r.plan[Math.max(0, cur)].sec, laneCol = [secNow.colors[0], secNow.colors[1]];
    const beatP = (() => { const p = r.plan[Math.max(0, cur)]; return 1 - ((t - p.start - p.beat0) / p.spb % 1 + 1) % 1; })(); // pulsa na batida da música
    for (let L = 0; L < 2; L++) {
      const x = LX[L];
      r.pulse[L] = Math.max(0, r.pulse[L] - dt * 4);
      // trilho
      c.fillStyle = 'rgba(10,8,30,0.3)'; roundRect(c, x - R - 12, sy - R - 10, (R + 12) * 2, ty - sy + R * 2 + 20, R + 12); c.fill();
      c.strokeStyle = laneCol[L]; c.globalAlpha = 0.45; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
      // alvo
      c.lineWidth = 5 + r.pulse[L] * 6; c.strokeStyle = `rgba(255,255,255,${0.7 + r.pulse[L] * 0.3})`;
      c.beginPath(); c.arc(x, ty, R + 4 + beatP * 3 + r.pulse[L] * 8, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.3 + r.pulse[L] * 0.45; c.fillStyle = laneCol[L]; c.fill(); c.globalAlpha = 1;
      c.font = '800 15px "Baloo 2", sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.textAlign = 'center';
      c.fillText(L ? '▶' : '◀', x, ty + R + 22);
    }
    // notas
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const n of r.notes) {
      const dtn = n.time - t;
      if (dtn > r.lead) break;
      if (n.judged && !n.missed) continue;
      if (dtn < -0.5) continue;
      const y = ty - (dtn / r.lead) * (ty - sy);
      const a = n.missed ? Math.max(0, 1 + dtn * 2) : 1;
      c.globalAlpha = a;
      const rr = n.strong ? R * 1.1 : R;
      const nx = LX[n.lane];
      c.fillStyle = n.missed ? '#555' : '#ffffff'; c.beginPath(); c.arc(nx, y, rr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = n.sec.colors[n.lane]; c.lineWidth = 4; c.stroke();
      c.font = `${R * 1.15}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; c.fillStyle = '#000';
      c.fillText(n.icon, nx, y + 2);
      c.globalAlpha = 1;
    }
    // feedback
    for (let i = r.fb.length - 1; i >= 0; i--) {
      const f = r.fb[i]; f.t += dt; if (f.t > 0.7) { r.fb.splice(i, 1); continue; }
      c.globalAlpha = 1 - f.t / 0.7; c.font = `800 ${28 + (1 - f.t) * 8}px "Baloo 2", sans-serif`;
      c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.6)'; const fx = f.lane ? LX[1] + R + 64 : LX[0] - R - 64; c.strokeText(f.txt, fx, ty - 20 - f.t * 50); c.fillStyle = f.col; c.fillText(f.txt, fx, ty - 20 - f.t * 50);
      c.globalAlpha = 1;
    }
    if (r.combo >= 3) { c.font = '800 22px "Baloo 2", sans-serif'; c.fillStyle = '#ffd34d'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.5)'; c.strokeText(`combo x${r.combo}`, cx, sy - R - 24); c.fillText(`combo x${r.combo}`, cx, sy - R - 24); }
  }

  // ---------- Grande final ----------
  async finale() {
    this.mode = 'finale';
    this.grump.play('dance');
    // a Maria vai pro meio da quadra
    this.cam(0, 3.2, 12, 0, 1.4, 0, 1.2);
    this.girls.forEach(gl => { gl.c.play('clap'); gl.act = null; });
    this.mariaWalk = new THREE.Vector3(0, 0, 0.2); this.maria.play('skate');
    this.formation = { R: 6.5, dir: 1, speed: 0.15, wobble: 0 };
    say(this.maria.head, 'Eu?? No meio da quadra?! 😳', { cls: 'maria', offY: 1.15, dur: 2.2 });
    toast('💖 As meninas chamaram a Maria pro meio da quadra!', 2.4);
    await wait(2600); if (this.dead || this.mode === "credits") return;
    this.maria.root.rotation.y = 0; this.maria.play('idle');
    // as meninas cercam ela
    this.circleIn = true;
    this.grump.root.position.set(0, 0, -4.2);
    this.spots.forEach(sp => sp.focus = true);
    stopSong(0.8);
    await wait(1800); if (this.dead || this.mode === "credits") return;
    this.girls.forEach(gl => gl.c.play('lift'));
    sfx.drumroll(1.3);
    say(this.girls[0].c.head, 'Um, dois…', { cls: 'friend', dur: 1.2, offY: 1.1 });
    await wait(1300); if (this.dead || this.mode === "credits") return;
    say(this.girls[4].c.head, 'TRÊÊS!! 🎉', { cls: 'friend', dur: 1.3, offY: 1.1, big: true });
    // pro alto, em câmera lenta
    playSong('silent', { loop: false, vol: 1.1 });
    this.toss = { t: 0, dur: 6.5 }; this.lightTarget = 0.7;
    this.maria.play('toss');
    sfx.whoosh(); sfx.applause(5, 0.6);
    this.crowd.excite = 1.6;
    this.confetti.timeScale = 0.35;
    this.confetti.burst(new THREE.Vector3(0, 2, 0), 140, 6, 9);
    const cap = document.createElement('div');
    cap.className = 'pop big'; cap.style.cssText = 'position:fixed;left:50%;top:22%;transform:translate(-50%,-50%);font-size:clamp(28px,8vw,52px);z-index:13;opacity:0;transition:opacity 1s;text-align:center;white-space:normal;width:90vw';
    cap.innerHTML = '✨ 10 anos sobre rodas ✨';
    document.body.appendChild(cap); this.cap = cap;
    await wait(1200); if (this.dead || this.mode === "credits") return; cap.style.opacity = 1;
    this.confetti.rain(new THREE.Vector3(), 10, 8, 200);
    await wait(3000); if (this.dead || this.mode === "credits") return;
    cap.style.opacity = 0;
    await wait(2400); if (this.dead || this.mode === "credits") return;
    cap.remove();
    this.confetti.timeScale = 1;
    // pousa nos braços delas
    this.maria.play('cheer'); this.girls.forEach(gl => gl.c.play('cheer'));
    sfx.applause(4, 0.8); this.dog.root.visible = true; this.dog.root.position.set(9, 0, 6); this.dogTarget = new THREE.Vector3(1.2, 0, 2.4); this.dog.play('run');
    say(this.maria.head, 'Gente!! Eu amo vocês!! 😭💖', { cls: 'maria', offY: 1.15, dur: 2.6, big: true });
    this.duda.play('cheer'); say(this.duda.head, 'MARIAAAA!! 💖', { cls: 'friend', dur: 2.4, offY: 1.2 });
    this.fefe.play('cheer'); setTimeout(() => !this.dead && say(this.fefe.head, 'ESSA É A MINHA AMIGA!! 😭💜', { cls: 'fefe', offY: 1.2, big: true }), 700);
    await wait(2800); if (this.dead || this.mode === "credits") return;
    say(this.grump.head, 'Tá… foi bonitinho. Mas não conta pra ninguém.', { cls: 'grump', dur: 3, offY: 1.4 });
    await wait(2600); if (this.dead || this.mode === "credits") return;
    await this.teamPhoto(); if (this.dead || this.mode === "credits") return;
  }
  async teamPhoto() {
    toast('📸 Foto da equipe! Todo mundo junto!', 2);
    await fadeTo(1, 500); if (this.dead || this.mode === "credits") return;
    this.mode = 'photo'; this.circleIn = false; this.toss = null; clearBubbles(); this.tossLight.intensity = 0; this.maria.body.rotation.z = 0;
    // posições da foto
    this.maria.root.position.set(-0.36, 0, 1.3); this.maria.root.rotation.y = 0.12; this.maria.sideDir = 1; this.maria.sideTilt = 0.16; this.maria.play('side');
    const f = this.fefe; f.root.position.set(0.36, 0, 1.3); f.root.rotation.y = -0.12; f.sideDir = -1; f.sideTilt = 0.2; f.play('side');
    if (f.medal) f.medal.visible = true; // medalha no pescoço
    this.duda.root.position.set(-1.1, 0, 2.5); this.duda.root.rotation.y = 0.2; this.duda.play('cheer');
    const slots = [[-1.65, 0.9], [1.65, 0.9], [-2.9, 0.5], [2.9, 0.5], [-0.75, -0.3], [0.75, -0.3], [-2.2, -0.6], [2.2, -0.6]];
    const poses = ['cheer', 'pose', 'arabesque', 'wave', 'pose', 'cheer', 'wave', 'pose'];
    this.girls.forEach((gl, i) => { const [x, z] = slots[i]; gl.c.root.position.set(x, z < 0 ? 0.35 : 0, z); gl.c.root.rotation.y = -x * 0.08; gl.c.play(poses[i]); gl.act = null; });
    this.riser.visible = true;
    this.grump.root.position.set(0, 0.35, -1.6); this.grump.root.rotation.y = 0; this.grump.play('smile');
    this.grumpHats.final.visible = true;
    this.dog.root.visible = true; this.dog.root.position.set(0.2, 0, 2.6); this.dog.root.rotation.y = Math.PI / 2; this.dog.play('lie'); this.dogTarget = null;
    this.spots.forEach((sp, i) => { sp.focus = false; sp.target.set((i - 2.5) * 1.2, 0, 0.8); });
    this.lightTarget = 0.9; this.snow.points.visible = true;
    const port = innerWidth < innerHeight;
    this.cam(0, 2.0, port ? 10.5 : 7.2, 0, 1.45, 0, 99);
    await fadeTo(0, 500); if (this.dead || this.mode === "credits") return;
    for (const n of ['3', '2', '1']) { toast(`<span style="font-size:52px">${n}</span>`, 0.7); sfx.collect(0); await wait(800); if (this.dead || this.mode === "credits") return; }
    toast('<span style="font-size:40px">Xiiiis! 📸</span>', 0.9);
    sfx.flash(); await wait(520); if (this.dead || this.mode === "credits") return;
    this.capture = true; // captura no próximo render
    await wait(80); if (this.dead || this.mode === "credits") return;
    flash(900); sfx.shutter();
    await wait(600); if (this.dead || this.mode === "credits") return;
    this.showPolaroid();
  }
  afterRender() {
    if (!this.capture) return;
    this.capture = false;
    try { this.photoURL = this.g.renderer.domElement.toDataURL('image/jpeg', 0.92); } catch (e) { this.photoURL = null; }
  }
  showPolaroid() {
    const img = $('photo-img');
    if (this.photoURL) img.src = this.photoURL;
    show('photo', true);
    requestAnimationFrame(() => $('polaroid').classList.add('show'));
    this.g.score.followers += 500; setFollowers(this.g.score.followers, true);
    sfx.applause(2, 0.4);
    $('btn-save').onclick = () => this.savePhoto();
    $('btn-credits').onclick = () => this.credits();
  }
  savePhoto() {
    const src = this.photoURL; if (!src) return;
    const im = new Image();
    im.onload = () => {
      const W = 1000, pad = 40, ih = Math.round(W * 0.8 - pad * 2) ;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = ih + pad * 2 + 170;
      const c = cv.getContext('2d');
      c.fillStyle = '#fffdf8'; c.fillRect(0, 0, cv.width, cv.height);
      // recorte "cover"
      const tw = W - pad * 2, th = ih, sr = im.width / im.height, tr = tw / th;
      let sw = im.width, sh = im.height, sx = 0, sy = 0;
      if (sr > tr) { sw = im.height * tr; sx = (im.width - sw) / 2; } else { sh = im.width / tr; sy = (im.height - sh) / 2; }
      c.drawImage(im, sx, sy, sw, sh, pad, pad, tw, th);
      c.fillStyle = '#2a2a4a'; c.textAlign = 'center'; c.font = '700 64px Caveat, "Segoe Print", cursive';
      c.fillText('Show de Natal 2026 • Rebouças 🎄', W / 2, ih + pad + 95);
      c.font = '600 34px Caveat, cursive'; c.fillText('@mariacubista · 10 anos sobre rodas', W / 2, ih + pad + 145);
      const a = document.createElement('a'); a.download = 'foto-equipe-maria-cubista.jpg'; a.href = cv.toDataURL('image/jpeg', 0.92); document.body.appendChild(a); a.click(); a.remove();
    };
    im.src = src;
  }
  async credits() {
    show('photo', false); $('polaroid').classList.remove('show');
    await fadeTo(1, 600);
    this.mode = 'credits';
    this.girls.forEach(gl => gl.c.root.visible = false); this.maria.root.visible = false; this.grump.root.visible = false; this.riser.visible = false;
    clearBubbles(); this.cap?.remove(); this.toss = null; this.circleIn = false; this.dogTarget = null; this.tossLight.intensity = 0;
    this.dog.root.visible = true; this.duda.root.visible = true;
    const port = innerWidth < innerHeight, sx = port ? 0.75 : 2.7;
    this.duda.root.position.set(-sx, 0, 1.6); this.duda.root.rotation.y = port ? 0.15 : 0.45; this.duda.play('cheer');
    this.dog.root.position.set(sx, 0, 1.6); this.dog.root.rotation.y = port ? -0.2 : -0.5; this.dog.play('jump');
    const f = this.fefe; f.root.visible = true; if (f.medal) f.medal.visible = false; f.root.position.set(port ? 0 : -sx - 1.25, 0, port ? 0.9 : 1.2); f.root.rotation.y = port ? 0 : 0.5; f.play('wave');
    this.cam(0, port ? 2.4 : 1.6, port ? 6.2 : 6.4, 0, port ? 2.9 : 1.6, 0, 99);
    this.lightTarget = 0.85;
    const s = this.g.score, gained = s.followers - s.start;
    $('cr-stats').innerHTML = `@mariacubista ganhou <b>+${fmt(gained)}</b> seguidores<br><span style="font-size:15px">❤️ ${s.likes} likes · 🎬 ${s.clips} clipes · 😱 ${s.scares} sustos · 🎁 ${s.falls} tombos · 🐶 ${s.caramelo}x Caramelo</span>`;
    show('credits', true); $('credits').scrollTop = 0;
    showHUD(false);
    playSong('wish', { vol: 0.9 });
    await fadeTo(0, 800);
    const greet = () => {
      if (this.mode !== 'credits') return;
      say(this.duda.head, pick(['Feliz Natal!! 🎄', 'Feliz Natal, Maria! 💖', 'Você é demais! ✨']), { cls: 'friend', dur: 2.4, offY: 1.1 });
      setTimeout(() => { if (this.mode === 'credits') { this.fefe.play(pick(['wave', 'cheer'])); say(this.fefe.head, pick(['Feliz Natal!! 🎄💜', 'Feliz Natal, gente!! ✨', 'Feliz Natal, amiga! 💜']), { cls: 'fefe', offY: 1.2 }); } }, 700);
      setTimeout(() => { if (this.mode === 'credits') { say(this.dog.head, 'AU AU! Feliz Natal! 🐶', { cls: 'friend', dur: 2.2, offY: 0.9 }); sfx.bark(); this.dog.doBark(); } }, 1400);
      this.greetT = setTimeout(greet, 5200);
    };
    greet();
    $('btn-again').onclick = async () => {
      clearTimeout(this.greetT); this.mode = 'end';
      await fadeTo(1, 500);
      show('credits', false);
      Object.assign(this.g.score, { followers: 122, likes: 0, clips: 0, falls: 0, scares: 0, caramelo: 0, perfect: 0, time: 0 });
      stopSong(0.3);
      this.g.goto('menu');
    };
  }
  exit() { stopTracks(0.3); this.dead = true; this.cap?.remove(); clearTimeout(this.greetT); hideDialog(); $('rhythm').classList.add('hidden'); }
  resize() { if (this.rh) this.resizeRhythm(); }

  // ---------- Update ----------
  update(dt) {
    this.t += dt;
    const t = this.t;
    VC_GLOW_TWINKLE.color.setScalar(0.75 + 0.25 * Math.sin(t * 5));
    // luz geral
    this.lightLevel = damp(this.lightLevel, this.lightTarget, 3, dt);
    this.hemi.intensity = 0.35 + 1.25 * this.lightLevel;
    this.key.intensity = 0.7 + 1.0 * this.lightLevel;
    // holofotes
    const secCols = this.sec ? this.sec.colors : ['#fff'];
    this.spots.forEach((sp, i) => {
      sp.on = damp(sp.on, this.spotsOn ? 1 : 0, 2, dt);
      if (sp.focus) sp.target.set(Math.cos(t * 2 + i) * 0.4, 0, Math.sin(t * 2 + i) * 0.4);
      else if (this.mode !== 'photo') sp.target.set(Math.sin(t * (0.5 + i * 0.13) + i) * 7, 0, Math.cos(t * (0.4 + i * 0.1) + i * 2) * 5);
      sp.cur.lerp(sp.target, 1 - Math.exp(-3 * dt));
      const dir = sp.cur.clone().sub(sp.src); const len = dir.length(); dir.normalize();
      sp.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      sp.m.scale.set(1, len, 1);
      sp.m.material.opacity = 0.12 * sp.on; sp.pool.material.opacity = 0.75 * sp.on;
      sp.pool.position.set(sp.cur.x, 0.03 + i * 0.002, sp.cur.z);
    });
    // props temáticos sobem/descem
    for (const k in this.themeProps) { const p = this.themeProps[k]; const up = this.propTarget === k && this.mode !== 'finale' && this.mode !== 'photo' && this.mode !== 'credits'; p.position.y = damp(p.position.y, up ? 0 : -12, 2.5, dt); p.visible = p.position.y > -11.5; }
    if (this.picado) { const up = this.propTarget === 'viva' && this.mode !== 'finale' && this.mode !== 'photo' && this.mode !== 'credits'; this.picado.position.y = damp(this.picado.position.y, up ? 0 : 14, 2, dt); this.picado.visible = this.picado.position.y < 13.5; if (this.picado.visible) this.picado.children.forEach(m => { m.rotation.x = Math.sin(t * 2 + m.userData.ph) * 0.25; }); }
    this.disco.position.y = damp(this.disco.position.y, this.propTarget === 'pop' && !this.mode.startsWith('f') ? 10 : 20, 2, dt); this.disco.rotation.y += dt;
    // equipe
    const F = this.formation;
    this.girls.forEach((gl, i) => {
      const c = gl.c;
      if (this.mode === 'photo' || this.mode === 'credits') { c.update(dt); return; }
      if (this.circleIn) {
        const a = i / 8 * Math.PI * 2;
        gl.pos.set(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55);
        c.root.position.lerp(gl.pos, 1 - Math.exp(-3 * dt));
        c.root.rotation.y = Math.atan2(-c.root.position.x, -c.root.position.z);
      } else if (this.girlsEnter || this.mode === 'finale') {
        gl.a += dt * F.speed * F.dir;
        const r = F.R + Math.sin(gl.a * 3 + t) * F.wobble * 0.5;
        gl.pos.set(Math.cos(gl.a) * r, 0, Math.sin(gl.a) * r * 0.72);
        const prev = c.root.position.clone();
        c.root.position.x = damp(c.root.position.x, gl.pos.x, 4, dt); c.root.position.z = damp(c.root.position.z, gl.pos.z, 4, dt);
        const mv = c.root.position.clone().sub(prev);
        if (mv.lengthSq() > 1e-6 && !gl.act) c.root.rotation.y = damp(c.root.rotation.y, Math.atan2(mv.x, mv.z), 8, dt);
        if (this.mode !== 'finale' && !gl.act && c.mode !== 'skate') c.play('skate');
      }
      if (gl.act) {
        gl.act.t += dt;
        const a = gl.act;
        if (a.type === 'spin') { c.play('spin'); c.root.rotation.y += dt * 16; if (a.t > 0.6) gl.act = null; }
        else if (a.type === 'jump') { c.play('jump'); c.root.position.y = Math.sin(Math.min(1, a.t / 0.55) * Math.PI) * 1.1; c.root.rotation.y += dt * 10; if (a.t > 0.55) { gl.act = null; c.root.position.y = 0; } }
        else if (a.type === 'arabesque') { c.play('arabesque'); if (a.t > 0.9) gl.act = null; }
      }
      c.speed = 0.7;
      c.update(dt);
    });
    // Maria
    if (this.mariaCheerT > 0) { this.mariaCheerT -= dt; if (this.mariaCheerT <= 0 && this.mode !== 'finale') this.maria.play('idle'); }
    if (this.mariaWalk) {
      const p = this.maria.root.position, d = this.mariaWalk.clone().sub(p); const L = d.length();
      if (L > 0.05) { p.addScaledVector(d.normalize(), Math.min(L, 3.2 * dt)); this.maria.root.rotation.y = damp(this.maria.root.rotation.y, Math.atan2(d.x, d.z), 6, dt); }
      else this.mariaWalk = null;
    }
    if (this.toss) {
      this.toss.t += dt;
      const k = clamp(this.toss.t / this.toss.dur, 0, 1);
      const h = Math.sin(k * Math.PI) * 4.6 + 1.6 * (k > 0.95 ? (1 - (k - 0.95) / 0.05) : 1) * (k < 0.05 ? k / 0.05 : 1);
      this.maria.root.position.y = h;
      this.maria.root.rotation.y = Math.sin(k * Math.PI) * 0.4;
      this.maria.body.rotation.z = Math.sin(k * Math.PI * 2) * 0.15;
      if (Math.random() < dt * 8) this.sparks.emit(this.maria.root.position.clone().add(new THREE.Vector3(rand(-1, 1), 1, rand(-1, 1))), 3, pick(['#ffd34d', '#ffffff', '#ff4fa3']), 2, 0.8);
      const a = -0.7 + k * 1.4;
      this.cam(Math.sin(a) * 7, 1.6 + h * 0.75, Math.cos(a) * 7 + 0.5, 0, h + 0.9, 0, 3);
      this.tossLight.position.set(this.maria.root.position.x + Math.sin(a) * 3, h + 2.5, 3.5);
      this.tossLight.intensity = damp(this.tossLight.intensity, 28, 3, dt);
      if (k >= 1) { this.toss = null; this.maria.root.position.y = 0; this.maria.body.rotation.z = 0; }
    }
    this.maria.update(dt);
    // demais
    this.grump.update(dt);
    if (this.dogTarget) { const p = this.dog.root.position, d = this.dogTarget.clone().sub(p), L = d.length(); if (L > 0.1) { p.addScaledVector(d.normalize(), Math.min(L, 7 * dt)); this.dog.root.rotation.y = Math.atan2(d.x, d.z); } else { this.dogTarget = null; this.dog.play('jump'); } }
    this.dog.update(dt);
    this.duda.update(dt); this.fefe.update(dt);
    if (this.mode !== 'photo' && this.mode !== 'credits' && this.mode !== 'intro') {
      this.fefeT -= dt;
      if (this.fefeT <= 0) { this.fefeT = rand(7, 11); this.fefe.play(pick(['cheer', 'cheer', 'wave'])); say(this.fefe.head, pick(['VAI MARIAAA!! 💜', 'ARRASA, AMIGA!! ✨', 'ESSA É MINHA AMIGA!! 😍', 'UHUUUL!! 🎉']), { cls: 'fefe', offY: 1.2 }); }
    }
    this.crowd.excite = damp(this.crowd.excite, 0.5, 0.5, dt);
    if (Math.floor(t * 30) % 2 === 0) this.crowd.update(t);
    this.confetti.update(dt); this.sparks.update(dt);
    if (this.snow.points.visible) this.snow.update(dt);
    this.updateRhythm(dt);
    // câmera
    const cam = this.g.camera, K = this.camK;
    if (K >= 99) { this.camPos.copy(this.camT); this.camLook.copy(this.lookT); }
    else {
      for (const ax of ['x', 'y', 'z']) { this.camPos[ax] = damp(this.camPos[ax], this.camT[ax], K, dt); this.camLook[ax] = damp(this.camLook[ax], this.lookT[ax], K, dt); }
    }
    cam.position.copy(this.camPos); cam.rotation.set(0, 0, 0); cam.lookAt(this.camLook);
    if (this.mode === 'credits') { cam.position.x += Math.sin(t * 0.3) * 0.4; cam.lookAt(this.camLook); }
  }
  get riser() {
    if (!this._riser) {
      const b = new Builder(); b.add(G.box, '#c41c26', { y: 0.17, z: -0.9, sx: 7.5, sy: 0.34, sz: 1.6 }); b.add(G.box, '#ffffff', { y: 0.35, z: -0.1, sx: 7.6, sy: 0.04, sz: 0.06 });
      this._riser = b.build(); this._riser.visible = false; this.scene.add(this._riser);
    }
    return this._riser;
  }
}
