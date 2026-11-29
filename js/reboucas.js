// Chegada no Rebouças: fila de entrada com famílias, selfie com a Duda e o Rabugento furando a fila.
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, canvasTex, damp, lerp, rand, pick, VC_GLOW_TWINKLE, glowSprite, IS_MOBILE } from './util.js';
import { buildMaria, buildPerson, Grump, Dog, Kid } from './characters.js';
import { buildReboucas } from './props.js';
import { playSong, stopSong, sfx } from './audio.js';
import { say, toast, setFollowers, showHUD, setPlace, fadeTo, wait, dialog, hideDialog, flash, cine, $ } from './ui.js';
import { Confetti, Sparks } from './fx.js';
import { nextGrumpLine } from './journey.js';

export class Reboucas {
  constructor(g) {
    this.g = g; this.t = 0;
    const s = this.scene = new THREE.Scene();
    s.background = canvasTex(8, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1035'); gr.addColorStop(0.6, '#2a2f78'); gr.addColorStop(1, '#6a4a9a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    s.fog = new THREE.Fog('#3a3a80', 40, 120);
    s.add(new THREE.HemisphereLight('#d6dcff', '#3a3050', 1.7));
    const d = new THREE.DirectionalLight('#ffe8c8', 1.6); d.position.set(6, 10, 14); s.add(d);
    const pts = []; for (let i = 0; i < 250; i++) pts.push(rand(-150, 150), rand(25, 90), rand(-160, -60));
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 0.5, fog: false })));
    this.reb = buildReboucas(); s.add(this.reb);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: '#7a7466' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; s.add(ground);
    // fila
    this.people = [];
    const QX = -3.2;
    for (let i = 0; i < 9; i++) {
      const kid = i % 3 === 1;
      const p = buildPerson(i + 2, kid);
      p.root.position.set(QX + (i % 2) * 0.5 - 0.25, 0, 2.6 + i * 2.0);
      p.root.rotation.y = Math.PI; p.play(pick(['idle', 'idle', 'clap', 'wave']));
      if (kid) p.root.add(this.balloon(['#ff4fa3', '#3fb8ff', '#ffd34d', '#9ee21f'][i % 4]));
      s.add(p.root); this.people.push(p);
    }
    // gente com celular na lateral
    for (let i = 0; i < 6; i++) {
      const p = buildPerson(i + 20, false);
      p.root.position.set(4 + (i % 3) * 1.6, 0, 6 + Math.floor(i / 3) * 3); p.root.rotation.y = -0.6 + rand(-0.3, 0.3);
      p.play(i % 2 ? 'wave' : 'clap'); s.add(p.root); this.people.push(p);
    }
    this.duda = new Kid(); this.duda.root.position.set(QX, 0, 2.6 + 9 * 2.0); this.duda.root.rotation.y = Math.PI; this.duda.play('idle'); s.add(this.duda.root);
    this.dudaMom = buildPerson(5, false); this.dudaMom.root.position.set(QX - 0.9, 0, 2.6 + 9 * 2.0 - 0.6); this.dudaMom.root.rotation.y = Math.PI; s.add(this.dudaMom.root); this.people.push(this.dudaMom);
    this.maria = buildMaria(g.opts); this.maria.root.position.set(QX + 6, 0, 34); this.maria.root.rotation.y = Math.PI; s.add(this.maria.root);
    this.grump = new Grump(); this.grump.root.position.set(-14, 0, 14); this.grump.root.rotation.y = Math.PI / 2; this.grump.root.visible = false; s.add(this.grump.root);
    this.dog = new Dog(); this.dog.root.position.set(1.5, 0, 13); this.dog.root.visible = false; s.add(this.dog.root);
    this.confetti = new Confetti(s, 200); this.sparks = new Sparks(s, 100);
    this.camPos = new THREE.Vector3(12.5, 2.6, 14); this.camLook = new THREE.Vector3(14, 2.3, 3.5);
    this.camT = this.camPos.clone(); this.lookT = this.camLook.clone(); this.camK = 2;
    this.mTarget = null; this.gTarget = null; this.dTarget = null;
  }
  balloon(color) {
    const g = new THREE.Group(); const b = new Builder();
    b.add(G.cyl, '#ffffff', { x: 0.25, y: 1.6, sx: 0.01, sy: 1.6, sz: 0.01 });
    b.add(G.sph, color, { x: 0.25, y: 2.6, sx: 0.5, sy: 0.6, sz: 0.5 });
    b.add(G.cone, color, { x: 0.25, y: 2.27, sx: 0.1, sy: 0.1, sz: 0.1, rx: Math.PI });
    g.add(b.build()); g.userData.balloon = true; return g;
  }
  cam(px, py, pz, lx, ly, lz, k = 2) { this.camT.set(px, py, pz); this.lookT.set(lx, ly, lz); this.camK = k; }
  async enter() {
    showHUD(true); setPlace('Ginásio Rebouças · Ponta da Praia'); setFollowers(this.g.score.followers);
    $('btn-pause').classList.add('hidden');
    playSong('tannen');
    const port = innerWidth < innerHeight;
    this.g.camera.fov = port ? 70 : 55; this.g.camera.updateProjectionMatrix();
    await fadeTo(0, 800);
    // 1) mural dos shows anteriores
    toast('🖼️ Mural dos shows anteriores<small>Piratas, Rei do Pop, Rock e "Viva! A vida é uma festa!"</small>', 3.2);
    await wait(2600);
    this.cam(port ? 2 : 4, 4.5, port ? 32 : 28, -2, 2, 8, 1.2);
    this.mTarget = new THREE.Vector3(-3.2, 0, 23.4); this.maria.play('skate');
    await wait(2400);
    await dialog('Maria', 'Que fila enorme! E todo mundo trouxe 1 kg de alimento pra doação 💚', ['Continuar ▶']);
    hideDialog();
    // 2) selfie com a Duda
    this.duda.root.rotation.y = 0; this.duda.play('cheer'); this.stepAside = true;
    say(this.duda.head, 'É A MARIA CUBISTA!! 😍', { cls: 'friend', dur: 2.4, offY: 1.1, big: true });
    this.cam(-1.2, 2.2, 27.5, -3.2, 1.3, 21.5, 2);
    await wait(1600);
    await dialog('Duda', 'Feliz Natal, Maria!! Tira uma selfie comigo?? 📸', ['Claro! 📸']);
    hideDialog();
    this.mTarget = new THREE.Vector3(-2.2, 0, 21.1); this.maria.play('skate');
    await wait(700);
    this.mTarget = null;
    this.duda.play('selfie'); this.maria.play('pose');
    this.duda.root.rotation.y = Math.PI - 0.25; this.maria.root.rotation.y = Math.PI + 0.25;
    this.cam(-2.7, 1.55, 17.4, -2.7, 1.25, 21, 4);
    await wait(1000);
    sfx.flash(); await wait(520); flash(450); sfx.shutter();
    this.g.score.followers += 300; setFollowers(this.g.score.followers, true);
    toast('📸 Selfie com a Duda!<small>+300 seguidores</small>', 2.2);
    this.confetti.burst(new THREE.Vector3(-3.2, 2.5, 22.5), 50, 3, 5);
    await wait(1600);
    this.duda.play('wave'); this.maria.play('idle'); this.maria.root.rotation.y = Math.PI;
    // 3) Rabugento tenta furar a fila
    this.grump.root.visible = true; this.grump.play('peek'); this.grump.showMug(true);
    this.gTarget = new THREE.Vector3(-5.0, 0, 4.0); this.gSpeed = 2.4;
    this.cam(-11, 4.2, 20, -6, 1.8, 6, 1.5);
    say(this.grump.head, 'Hehe… ninguém vai perceber.', { cls: 'grump', dur: 2.4, offY: 1.3 });
    await wait(2600);
    say(this.grump.head, nextGrumpLine(), { cls: 'grump', dur: 3, offY: 1.3 });
    const ch = await dialog('Maria', 'Ei! O Rabugento Verde tá furando a fila!', ['Pro fim da fila, moço! 👉', 'Chamar o Caramelo 🐶']);
    hideDialog();
    this.people.slice(0, 6).forEach(p => p.play('clap'));
    sfx.boo(); toast('😤 "Ôôôô, pro fim da fila!"', 1.8);
    if (ch === 1) {
      this.dog.root.visible = true; this.dog.play('run'); this.dTarget = new THREE.Vector3(-4.2, 0, 6.2);
      await wait(1200); this.dog.doBark(); sfx.bark(); say(this.dog.head, 'AU AU AU!! 🐶', { cls: 'friend', dur: 1.8, offY: 0.9, big: true });
      this.g.score.caramelo++;
      await wait(700);
    } else await wait(900);
    this.grump.play('grumble');
    say(this.grump.head, 'Tá bom, tá bom… Hmpf.', { cls: 'grump', dur: 2.2, offY: 1.3 });
    await wait(1400);
    this.grump.play('run'); this.gSpeed = 4.5; this.gPath = [new THREE.Vector3(-6.4, 0, 14), new THREE.Vector3(-1.6, 0, 27)];
    this.gTarget = this.gPath.shift();
    if (ch === 1) { this.dTarget = new THREE.Vector3(-2.2, 0, 24.5); }
    this.cam(3, 3.6, 33, -3, 1.6, 22, 1.5);
    await wait(3200);
    this.grump.play('idle'); this.grump.root.rotation.y = Math.PI;
    if (ch === 1) this.dog.play('sit');
    this.g.score.followers += 150; setFollowers(this.g.score.followers, true);
    toast('🎄 O Rabugento foi pro fim da fila!<small>+150 seguidores</small>', 2);
    await wait(1500);
    // 4) portas abrem
    sfx.ding(); sfx.applause(2.5, 0.35);
    this.doorsOpen = true;
    this.people.forEach(p => p.play('wave'));
    this.cam(0, 3, 20, 0, 3, 0, 1);
    await dialog('', 'As portas abriram! O show vai começar! Bora gravar! 🎥', ['Entrar ▶']);
    hideDialog();
    sfx.big();
    await fadeTo(1, 800);
    stopSong(0.5);
    this.g.goto('show');
  }
  exit() { hideDialog(); }
  moveTo(obj, target, speed, dt) {
    const p = obj.root.position, dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
    if (dist < 0.05) return true;
    const st = Math.min(dist, speed * dt);
    p.x += dx / dist * st; p.z += dz / dist * st;
    obj.root.rotation.y = damp(obj.root.rotation.y, Math.atan2(dx, dz), 8, dt);
    return false;
  }
  update(dt) {
    this.t += dt;
    VC_GLOW_TWINKLE.color.setScalar(1.1 * (0.75 + 0.25 * Math.sin(this.t * 5)));
    for (const p of this.people) {
      p.update(dt);
      for (const c of p.root.children) if (c.userData.balloon) { c.rotation.z = Math.sin(this.t * 1.5 + p.root.position.z) * 0.1; c.position.y = Math.sin(this.t * 2 + p.root.position.z) * 0.08; }
    }
    if (this.stepAside && !this.doorsOpen) { const p = this.people[8].root.position; p.x = damp(p.x, -5.6, 3, dt); p.z = damp(p.z, 17.6, 3, dt); }
    this.duda.update(dt); this.maria.update(dt); this.grump.update(dt); this.dog.update(dt);
    if (this.mTarget) { if (this.moveTo(this.maria, this.mTarget, 4, dt)) { this.mTarget = null; this.maria.play('idle'); this.maria.root.rotation.y = Math.PI; } }
    if (this.gTarget && this.grump.root.visible) { if (this.moveTo(this.grump, this.gTarget, this.gSpeed, dt)) { this.gTarget = this.gPath && this.gPath.length ? this.gPath.shift() : null; } }
    if (this.dTarget && this.dog.root.visible) { if (this.moveTo(this.dog, this.dTarget, 6, dt)) { this.dTarget = null; if (this.dog.mode === 'run') this.dog.play('jump'); } }
    if (this.doorsOpen) for (let i = 0; i < 9; i++) { const p = this.people[i]; if (p.root.position.z > -2) { p.root.position.z -= dt * 1.6; p.play('skate'); p.speed = 0.3; } else p.root.visible = false; }
    this.confetti.update(dt); this.sparks.update(dt);
    const cam = this.g.camera;
    this.camPos.x = damp(this.camPos.x, this.camT.x, this.camK, dt); this.camPos.y = damp(this.camPos.y, this.camT.y, this.camK, dt); this.camPos.z = damp(this.camPos.z, this.camT.z, this.camK, dt);
    this.camLook.x = damp(this.camLook.x, this.lookT.x, this.camK, dt); this.camLook.y = damp(this.camLook.y, this.lookT.y, this.camK, dt); this.camLook.z = damp(this.camLook.z, this.lookT.z, this.camK, dt);
    cam.position.copy(this.camPos); cam.rotation.set(0, 0, 0); cam.lookAt(this.camLook);
  }
}
