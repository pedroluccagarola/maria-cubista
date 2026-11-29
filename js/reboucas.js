// Chegada no Rebouças (Praça Eng. José Rebouças): entra pelo portão de cima, pega a fila no caminho central,
// e a fila contorna o ginásio até a entrada do show, como no trajeto marcado no satélite.
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, canvasTex, damp, lerp, rand, pick, VC_GLOW_TWINKLE, setupShadow, castAll } from './util.js';
import { buildMaria, buildFefe, buildPerson, Grump, Dog, Kid } from './characters.js';
import { buildReboucasComplex, RB, tickWater } from './cidade.js';
import { playSong, stopSong, sfx } from './audio.js';
import { say, faceCard, toast, setFollowers, showHUD, setPlace, fadeTo, wait, dialog, hideDialog, flash, cine, $ } from './ui.js';
import { Confetti, Sparks } from './fx.js';
import { nextGrumpLine } from './journey.js';

// caminho da fila: porta do ginásio → caminho de cima → caminho central (para baixo)
const PATH = [new THREE.Vector3(RB.door.x, 0, -29.7), new THREE.Vector3(RB.queueX + 0.2, 0, -29.7), new THREE.Vector3(RB.queueX + 0.2, 0, -3)];
const SEG = [PATH[0].distanceTo(PATH[1]), PATH[1].distanceTo(PATH[2])];
const DOOR = new THREE.Vector3(RB.door.x, 0, RB.door.z + 0.6);
function pathPos(s, out = new THREE.Vector3()) {
  if (s < 0) { const k = Math.min(1, -s / 2.4); out.copy(PATH[0]).lerp(DOOR, k); out.userData = Math.PI; return out; }
  if (s < SEG[0]) { out.copy(PATH[0]).lerp(PATH[1], s / SEG[0]); out.userData = Math.PI / 2; return out; } // virada para a porta (+x)
  out.copy(PATH[1]).lerp(PATH[2], Math.min(1, (s - SEG[0]) / SEG[1])); out.userData = Math.PI; // virada para cima (−z)
  return out;
}
const GAP = 1.75;
const DX = RB.door.x - 23.2, DZ = 23.2 - RB.door.x; // a porta foi para o canto noroeste: a fila "anda" DZ metros para o sul

export class Reboucas {
  constructor(g) {
    this.g = g; this.t = 0; this._v = new THREE.Vector3();
    const s = this.scene = new THREE.Scene();
    s.background = canvasTex(8, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1035'); gr.addColorStop(0.6, '#2a2f78'); gr.addColorStop(1, '#6a4a9a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    s.fog = new THREE.Fog('#3a3a80', 45, 140);
    s.add(new THREE.HemisphereLight('#d6dcff', '#3a3050', 1.55));
    const d = new THREE.DirectionalLight('#ffe8c8', 1.5); d.position.set(-6, 22, -40); d.target.position.set(10, 0, -18);
    setupShadow(d, 24, 70); s.add(d, d.target);
    const pts = []; for (let i = 0; i < 250; i++) pts.push(rand(-150, 150), rand(25, 90), rand(-160, 60));
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 0.5, fog: false })));
    this.reb = buildReboucasComplex(); s.add(this.reb);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: '#7a7466' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; ground.receiveShadow = true; s.add(ground);
    // luzes das portas do ginásio
    this.doorLight = new THREE.PointLight('#ffd9a0', 6, 14, 1.6); this.doorLight.position.set(DOOR.x, 2.6, DOOR.z - 2.4); s.add(this.doorLight);
    // fila
    this.queue = [];
    for (let i = 0; i < 14; i++) {
      const kid = i % 4 === 2;
      const p = i === 12 ? buildPerson(5, false) : i === 13 ? new Kid() : buildPerson(i + 2, kid);
      p.play(pick(['idle', 'idle', 'clap', 'wave']));
      if (kid) p.root.add(this.balloon(['#ff4fa3', '#3fb8ff', '#ffd34d', '#9ee21f'][i % 4]));
      castAll(p.root, true, false);
      s.add(p.root); this.queue.push({ ch: p, s: 1.5 + i * GAP, side: (i % 2) * 0.5 - 0.25 });
    }
    for (const q of this.queue) this.placeOnPath(q, 5);
    this.dudaQ = this.queue[13]; this.duda = this.dudaQ.ch; this.dudaQ.side = 0;
    // gente com celular olhando a fila
    this.crowd = [];
    for (let i = 0; i < 6; i++) {
      const p = buildPerson(i + 20, false);
      p.root.position.set(11.5 + (i % 3) * 2.2, 0, -33 - Math.floor(i / 3) * 1.6); p.root.rotation.y = 0.4 + rand(-0.3, 0.3);
      p.play(i % 2 ? 'wave' : 'clap'); castAll(p.root, true, false); s.add(p.root); this.crowd.push(p);
    }
    this.maria = buildMaria(g.opts); this.fefe = buildFefe();
    for (const c of [this.maria, this.fefe]) { castAll(c.root, true, false); s.add(c.root); }
    const E = RB.entrance;
    this.maria.root.position.set(E.x - 0.5, 0, E.z - 3); this.fefe.root.position.set(E.x + 0.5, 0, E.z - 3.3);
    this.maria.root.rotation.y = this.fefe.root.rotation.y = 0;
    this.grump = new Grump(); this.grump.root.position.set(34, 0, -33); this.grump.root.visible = false; castAll(this.grump.root, true, false); s.add(this.grump.root);
    this.dog = new Dog(); this.dog.root.position.set(4, 0, -36); this.dog.root.visible = false; castAll(this.dog.root, true, false); s.add(this.dog.root);
    this.confetti = new Confetti(s, 200); this.sparks = new Sparks(s, 100);
    this.camPos = new THREE.Vector3(E.x + 1, 4.5, E.z - 12); this.camLook = new THREE.Vector3(E.x, 1.5, E.z + 4);
    this.camT = this.camPos.clone(); this.lookT = this.camLook.clone(); this.camK = 2;
    this.walkers = new Map(); this.advance = 0; this._v = new THREE.Vector3();
  }
  balloon(color) {
    const g = new THREE.Group(); const b = new Builder();
    b.add(G.cyl, '#ffffff', { x: 0.25, y: 1.6, sx: 0.01, sy: 1.6, sz: 0.01 });
    b.add(G.sph, color, { x: 0.25, y: 2.6, sx: 0.5, sy: 0.6, sz: 0.5 });
    b.add(G.cone, color, { x: 0.25, y: 2.27, sx: 0.1, sy: 0.1, sz: 0.1, rx: Math.PI });
    g.add(b.build()); g.userData.balloon = true; return g;
  }
  cam(px, py, pz, lx, ly, lz, k = 2) { this.camT.set(px, py, pz); this.lookT.set(lx, ly, lz); this.camK = k; }
  // anda por uma lista de pontos; resolve quando chega
  walk(ch, pts, speed = 3.2) { return new Promise(res => { ch.play(ch === this.grump || ch === this.dog ? 'run' : 'skate'); ch.speed = 0.35; this.walkers.set(ch, { pts: pts.map(p => p.clone ? p.clone() : new THREE.Vector3(p[0], 0, p[1])), speed, res }); }); }
  async enter() {
    showHUD(true); setPlace('Complexo Esportivo Rebouças · Ponta da Praia'); setFollowers(this.g.score.followers);
    $('btn-pause').classList.add('hidden');
    playSong('tannen');
    const port = innerWidth < innerHeight;
    this.g.camera.fov = port ? 70 : 55; this.g.camera.updateProjectionMatrix();
    const m = this.maria, f = this.fefe, E = RB.entrance;
    await fadeTo(0, 800);
    // 1) entrando pelo portão de cima, as duas juntas
    toast('📍 Entrada do Rebouças<small>Praça Eng. José Rebouças</small>', 2.6);
    say(f.head, 'Olha o tamanho da fila!! 😱', { cls: 'fefe', offY: 1.2 });
    this.cam(E.x - 4, 9, E.z - 7, 5, 0.5, -22, 0.9); // alto, por cima da placa do portão
    const joinM = pathPos(1.5 + 14 * GAP + 0.3).clone(), joinF = joinM.clone().add(new THREE.Vector3(-0.85, 0, 0.2));
    this.walk(f, [[E.x + 0.6, E.z + 4], [5.4, -26.5], [5.4, joinF.z - 0.2], joinF], 3.1);
    await this.walk(m, [[E.x - 0.4, E.z + 4], [6.0, -27.2], [6.0, joinM.z - 0.6], joinM], 3.1);
    m.root.rotation.y = f.root.rotation.y = Math.PI;
    // 2) mural dos shows anteriores, ao lado do caminho
    const MZ = RB.muralZ;
    if (port) this.cam(11.6, 3.0, MZ, 4.4, 2.4, MZ, 1.4); else this.cam(9.6, 2.6, MZ + 6.5, 4.4, 2.3, MZ - 0.5, 1.4); // de frente para o mural
    toast('🖼️ Mural dos shows anteriores<small>Piratas, Rei do Pop, Rock e "Viva! A vida é uma festa!"</small>', 3.4);
    await wait(3000);
    this.cam(5.3, 3.3, (port ? -9.5 : -11.5) + DZ, RB.queueX, 1.3, -21.5 + DZ, 1.4);
    await dialog('Maria', 'Que fila enorme! E todo mundo trouxe 1 kg de alimento pra doação 💚', ['Continuar ▶']);
    hideDialog();
    // 3) selfie com a Duda (que está bem na frente delas)
    const du = this.duda;
    du.root.rotation.y = 0; du.play('cheer');
    say(du.head, 'É A MARIA CUBISTA!! 😍', { cls: 'friend', offY: 1.1, big: true }); faceCard('duda', 'É A MARIA CUBISTA!! 😍');
    this.cam(9.4, 2.1, -16.6 + DZ, RB.queueX - 0.3, 1.1, -20.8 + DZ, 2);
    await wait(2200);
    await dialog('Duda', 'Feliz Natal, Maria!! Tira uma selfie comigo? A Fefe também! 📸', ['Claro! 📸']);
    hideDialog();
    du.play('selfie'); m.play('pose'); f.play('side'); f.sideDir = -1; f.sideTilt = 0.25;
    du.root.rotation.y = Math.PI - 0.2; m.root.rotation.y = Math.PI + 0.25; f.root.rotation.y = Math.PI + 0.45;
    this.cam(9.6, 2.0, -23.8 + DZ, 7.2, 1.25, -19.4 + DZ, 4); // de lado, pega as três (Duda, Maria e Fefe)
    await wait(1100);
    sfx.flash(); await wait(500); flash(450); sfx.shutter();
    this.g.score.followers += 300; setFollowers(this.g.score.followers, true);
    toast('📸 Selfie com a Duda e a Fefe!<small>+300 seguidores</small>', 2.2);
    this.confetti.burst(new THREE.Vector3(RB.queueX, 2.5, -20 + DZ), 50, 3, 5);
    await wait(1800);
    du.play('wave'); du.root.rotation.y = Math.PI; m.play('idle'); f.play('cheer'); m.root.rotation.y = f.root.rotation.y = Math.PI;
    // 4) o Rabugento tenta furar a fila lá na frente, na porta
    const gr = this.grump; gr.root.visible = true; gr.play('peek'); gr.showMug(true);
    this.cam(23.4 + DX, 3.4, -36.4, 22.6 + DX, 1.3, -29.6, 1.3); // de dentro da praça, de frente para a porta do ginásio
    await this.walk(gr, [[30, -32.6], [RB.door.x - 0.2, -31.2], [RB.door.x - 0.4, -29.7]], 2.6);
    gr.play('peek'); gr.root.rotation.y = Math.PI / 2;
    say(gr.head, 'Hehe… ninguém vai perceber.', { cls: 'grump', offY: 1.3 }); faceCard('grump', 'Hehe… ninguém vai perceber.');
    await wait(3400);
    say(gr.head, nextGrumpLine(), { cls: 'grump', offY: 1.3 });
    this.cam(19.5 + DX, 6.2, -38, 20.5 + DX, 1.3, -29.5, 1.4);
    say(f.head, 'Ei! Sem furar fila, moço!! 😤', { cls: 'fefe', offY: 1.2 });
    const ch = await dialog('Maria', 'O Rabugento Verde tá furando a fila lá na frente!', ['Pro fim da fila, moço! 👉', 'Chamar o Caramelo 🐶']);
    hideDialog();
    this.queue.slice(0, 6).forEach(q => q.ch.play('clap'));
    this.cam(24 + DX, 3.0, -35.5, 21.5 + DX, 1.3, -29.5, 1.6);
    sfx.boo(); toast('😤 "Ôôôô, pro fim da fila!"', 2);
    if (ch === 1) {
      const dg = this.dog; dg.root.visible = true; dg.play('run'); dg.root.position.set(RB.queueX - 2, 0, -20);
      this.walk(dg, [[RB.queueX - 1.5, -31.2], [RB.door.x - 1.6, -31.0]], 7);
      await wait(2600); dg.doBark(); sfx.bark(); say(dg.head, 'AU AU AU!! 🐶', { cls: 'friend', offY: 0.9, big: true }); faceCard('dog', 'AU AU AU!! 🐶');
      this.g.score.caramelo++;
      await wait(900);
    } else await wait(900);
    gr.play('grumble');
    say(gr.head, 'Tá bom, tá bom… Hmpf.', { cls: 'grump', offY: 1.3 }); faceCard('grump', 'Tá bom, tá bom… Hmpf.');
    await wait(2600);
    // vai lá para o fim da fila
    this.cam(6.8, 4.6, -8 + DZ, RB.queueX, 1.2, -22 + DZ, 1.2);
    const endS = pathPos(1.5 + 15 * GAP + 0.8).clone();
    if (ch === 1) this.walk(this.dog, [[RB.queueX - 1.4, -31], [RB.queueX - 1.6, endS.z + 1.2]], 5);
    await this.walk(gr, [[RB.door.x - 1.2, -31.3], [5.2, -31.4], [5.2, endS.z + 0.4], endS], 4.6); // contorna a fila por fora
    gr.play('idle'); gr.root.rotation.y = Math.PI; this.gq = { ch: gr, s: 1.5 + 15 * GAP + 0.8, side: 0 };
    if (ch === 1) { this.dog.play('sit'); this.dog.root.rotation.y = Math.PI / 2; }
    this.g.score.followers += 150; setFollowers(this.g.score.followers, true);
    toast('🎄 O Rabugento foi pro fim da fila!<small>+150 seguidores</small>', 2.2);
    say(f.head, 'Isso aí! 🙌', { cls: 'fefe', offY: 1.2 });
    await wait(2000);
    // 5) portas abrem: a fila anda, sobe o caminho central e contorna o ginásio até a entrada
    sfx.ding(); sfx.applause(2.5, 0.35);
    this.crowd.forEach(p => p.play('wave'));
    this.mq = { ch: m, s: 1.5 + 14 * GAP + 0.3, side: 0.38 }; this.fq = { ch: f, s: this.mq.s, side: -0.42 };
    this.advance = 3.0;
    this.camFollow = true;
    toast('🚪 As portas abriram! O show vai começar!', 2.4);
    await wait(2400);
    say(f.head, 'Bora, amiga!! ✨', { cls: 'fefe', offY: 1.2 });
    await new Promise(res => { this.onNearDoor = res; });
    await dialog('', 'Entrada do ginásio! O show vai começar! Bora gravar! 🎥', ['Entrar ▶']);
    hideDialog();
    sfx.big();
    await fadeTo(1, 800);
    stopSong(0.5);
    this.g.goto('show');
  }
  exit() { hideDialog(); }
  moveTo(ch, target, speed, dt) {
    const p = ch.root.position, dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    if (dist < 0.05) return true;
    const st = Math.min(dist, speed * dt);
    p.x += dx / dist * st; p.z += dz / dist * st;
    ch.root.rotation.y = damp(ch.root.rotation.y, Math.atan2(dx, dz), 8, dt);
    return false;
  }
  placeOnPath(q, dt) {
    const v = pathPos(q.s, this._v), dir = v.userData;
    const px = v.x + (q.s >= 0 && dir === Math.PI ? q.side : 0), pz = v.z + (q.s >= 0 && dir === Math.PI / 2 ? q.side : 0);
    const p = q.ch.root.position;
    p.x = damp(p.x, px, 8, dt); p.z = damp(p.z, pz, 8, dt);
    if (q.s < -2.3) q.ch.root.visible = false;
    q.ch.root.rotation.y = damp(q.ch.root.rotation.y, dir === Math.PI / 2 ? Math.PI / 2 : Math.PI, 6, dt);
  }
  update(dt) {
    this.t += dt;
    VC_GLOW_TWINKLE.color.setScalar(1.1 * (0.75 + 0.25 * Math.sin(this.t * 5)));
    tickWater(this.t);
    this.doorLight.intensity = 6 + Math.sin(this.t * 3) * 0.6;
    for (const p of this.crowd) p.update(dt);
    for (const q of this.queue) {
      const c = q.ch; c.update(dt);
      for (const k of c.root.children) if (k.userData.balloon) { k.rotation.z = Math.sin(this.t * 1.5 + q.s) * 0.1; k.position.y = Math.sin(this.t * 2 + q.s) * 0.08; }
    }
    // a fila anda
    if (this.advance > 0) {
      const all = [...this.queue, this.mq, this.fq, this.gq].filter(Boolean);
      for (const q of all) { q.s -= this.advance * dt; if (q.ch.mode !== 'skate') { q.ch.play('skate'); q.ch.speed = 0.3; } }
      if (this.mq.s < 5 && this.onNearDoor) { this.advance = 0; for (const q of all) q.ch.play(q === this.mq || q === this.fq ? 'cheer' : 'idle'); const r = this.onNearDoor; this.onNearDoor = null; r(); }
    }
    if (this.advance > 0) for (const q of [...this.queue, this.mq, this.fq, this.gq]) if (q) this.placeOnPath(q, dt);
    // quem está andando por pontos
    for (const [ch, w] of this.walkers) {
      if (this.moveTo(ch, w.pts[0], w.speed, dt)) { w.pts.shift(); if (!w.pts.length) { this.walkers.delete(ch); ch.play('idle'); w.res(); } }
    }
    this.maria.update(dt); this.fefe.update(dt); this.grump.update(dt); this.dog.update(dt);
    this.confetti.update(dt); this.sparks.update(dt);
    // câmera
    if (this.camFollow) { // segue a Maria por fora do ginásio (oeste no caminho central, norte no caminho de cima)
      const mp = this.maria.root.position, top = this.mq.s < SEG[0] + 2;
      if (top) this.cam(mp.x - 4.5, 3.4, mp.z - 1.7, mp.x + 2.2, 1.2, mp.z + 0.3, 2); /* atrás dela, por dentro do gradil */ else this.cam(mp.x - 2.4, 3.6, mp.z + 5.5, mp.x, 1.3, mp.z - 3, 2.2);
    }
    const cam = this.g.camera;
    this.camPos.x = damp(this.camPos.x, this.camT.x, this.camK, dt); this.camPos.y = damp(this.camPos.y, this.camT.y, this.camK, dt); this.camPos.z = damp(this.camPos.z, this.camT.z, this.camK, dt);
    this.camLook.x = damp(this.camLook.x, this.lookT.x, this.camK, dt); this.camLook.y = damp(this.camLook.y, this.lookT.y, this.camK, dt); this.camLook.z = damp(this.camLook.z, this.lookT.z, this.camK, dt);
    cam.position.copy(this.camPos); cam.rotation.set(0, 0, 0); cam.lookAt(this.camLook);
  }
}
