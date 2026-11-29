// A jornada: Saboó → Gonzaga → Canal 4 → Praiamar → Rebouças (runner de 3 faixas, com fim).
import * as THREE from '../lib/three.module.min.js';
import { Builder, G, mulberry, rand, randi, pick, clamp, damp, lerp, glowSprite, VC_GLOW_TWINKLE, IS_MOBILE, fmt, mat, blobShadow, setupShadow, castAll, QUALITY } from './util.js';
import { buildMaria, buildFefe, buildPerson, Grump, Dog, Kid } from './characters.js';
import { THEMES as CT, SPECIAL as CS, buildReboucasComplex, RB, tickWater } from './cidade.js';
import { CHUNK, THEMES, SPECIAL, HEART, STARG, PLAY, TRI, giftMesh, garlandMesh, xmasTree, roundTree, kiosk, buildReboucas, car, ship } from './props.js';
import { playSong, stopSong, sfx } from './audio.js';
import { $, say, faceCard, popText, toast, setFollowers, showHUD, setPlace, setRoute, setRecTime, setPowerups, card, fadeTo, wait, cine, show } from './ui.js';
import { Confetti, Sparks, DizzyStars, shake } from './fx.js';

const LANE = 2.2;
export const STOPS = ['Casa', 'Gonzaga', 'Canal 4', 'Praiamar', 'Rebouças'];
export const GRUMP_LINES = [
  'Ódio, ódio, ódio. Ódio em dobro. Detesto completamente.',
  'Sou um gênio. Meu cérebro é um labirinto!',
  'Se eu não puder encontrá-lo, vou inventar um motivo para odiar o Natal!',
  'Desculpe, não consigo te ouvir. Eu não falo coisas ridículas.',
  'O problema não é o Natal. São as pessoas.',
  'Eu não odeio pessoas. Elas apenas… me irritam.',
  'Alegria forçada não combina comigo.',
];
let grumpLineIdx = 0;
export const nextGrumpLine = () => GRUMP_LINES[grumpLineIdx++ % GRUMP_LINES.length];

const SKIES = [
  { top: '#5ea8ff', mid: '#ffd9a0', bot: '#ffb36b', fog: '#ffd2a0', hemi: ['#fff3e0', '#6a5a4a', 1.55], sun: ['#ffe6c0', 2.1], disc: '#fff1b0', sea: '#3a9ec0', stars: 0, glow: 0.75, cloud: '#fff4ea', cloudE: '#5a4a40' },
  { top: '#4f6fd0', mid: '#ff9f8a', bot: '#ff7a45', fog: '#f7a07c', hemi: ['#ffe3d3', '#5a4060', 1.45], sun: ['#ffbc8a', 1.8], disc: '#ffd27a', sea: '#3a7fb0', stars: 0.1, glow: 0.85, cloud: '#ffd9c8', cloudE: '#704a48' },
  { top: '#363c96', mid: '#d46aa6', bot: '#ff9c7a', fog: '#c27aa6', hemi: ['#f3d6ff', '#40305a', 1.3], sun: ['#ffb0cc', 1.35], disc: '#ffb3a0', sea: '#36609a', stars: 0.45, glow: 1, cloud: '#e9b6d8', cloudE: '#5a3a64' },
  { top: '#121848', mid: '#463a8a', bot: '#a8609a', fog: '#54488a', hemi: ['#c6ccff', '#2a2050', 1.15], sun: ['#b8c0ff', 0.95], disc: '#fff7e0', sea: '#253c78', stars: 0.9, glow: 1.15, moon: true, cloud: '#7a7cb8', cloudE: '#2a2a58' },
  { top: '#0a0f30', mid: '#1f2a6a', bot: '#4c4c9c', fog: '#2f3572', hemi: ['#b6c4ff', '#202040', 1.05], sun: ['#a8b4ff', 0.9], disc: '#fffbe8', sea: '#1d3266', stars: 1, glow: 1.2, moon: true, cloud: '#5a6098', cloudE: '#1c2048' },
];

const TRECHOS = [
  {
    title: 'Saindo de casa!', step: 'Trecho 1 de 5 · Saboó → Gonzaga', song: 'jingle', speed: [11.5, 13.5], diff: 0.5, route: [0, 1],
    fact: 'A Maria mora no <b>Saboó</b>, bairro entre os <b>morros</b> e o <b>Porto de Santos</b>, o maior da América Latina. Pela <b>Av. Martins Fontes</b> dá pra ver armazéns, guindastes e navios!',
    chunks: ['casa', 'saboo', 'serrat', 'saboo', 'martinsSign', 'martins', 'martins', 'martins', 'anacostaIn', 'avenida', 'avenida', 'gonzagaSign'],
    fill: 'avenida',
    events: [
      { d: 0, type: 'place', name: 'Saboó · R. Flamínio Levy, 333' },
      { d: 26, type: 'duda', x: 4.4 },
      { d: 95, type: 'clip', name: 'Monte Serrat ao fundo', bonus: 200 },
      { d: 150, type: 'place', name: 'Av. Martins Fontes' },
      { d: 175, type: 'clip', name: 'Armazéns e guindastes do porto', bonus: 250 },
      { d: 200, type: 'bonde' },
      { d: 222, type: 'clip', name: 'Bondinho turístico', bonus: 250 },
      { d: 250, type: 'grumpThrow', side: -1, n: 3 },
      { d: 315, type: 'place', name: 'Av. Ana Costa' },
      { d: 330, type: 'vlt' },
      { d: 352, type: 'clip', name: 'O VLT passando', bonus: 250 },
      { d: 420, type: 'grumpHide', side: 1, cover: 'poste' },
    ],
  },
  {
    title: 'Chegando no Gonzaga!', step: 'Trecho 2 de 5 · Gonzaga', song: 'deck', speed: [12.5, 14], diff: 0.62, route: [1, 1.5],
    fact: 'O <b>Gonzaga</b> é o coração do comércio de Santos. Todo fim de ano a <b>Praça da Independência</b> ganha a <b>casinha do Papai Noel</b>, e a cidade se enche com mais de <b>2 milhões de luzinhas</b>!',
    chunks: ['gonzagaSign', 'comercio', 'comercio', 'comercio', 'praca', 'comercio', 'comercio', 'comercio', 'comercio', 'vilinha', 'orlaGonzaga', 'orla'],
    fill: 'orla',
    events: [
      { d: 0, type: 'place', name: 'Gonzaga · comércio' },
      { d: 70, type: 'clip', name: 'Calçadão do Gonzaga', bonus: 200 },
      { d: 110, type: 'grumpHide', side: -1, cover: 'arvore' },
      { d: 150, type: 'place', name: 'Praça da Independência' },
      { d: 165, type: 'clip', name: 'Praça da Independência', bonus: 300 },
      { d: 178, type: 'clip', name: 'Casinha do Papai Noel', bonus: 300 },
      { d: 275, type: 'grumpHide', side: 1, cover: 'poste' },
      { d: 345, type: 'place', name: 'Orla do Gonzaga' },
      { d: 362, type: 'clip', name: 'Vilinha de Natal na orla', bonus: 300 },
      { d: 395, type: 'grumpThrow', side: 1, n: 3 },
    ],
  },
  {
    title: 'Pelo Canal 4!', step: 'Trecho 3 de 5 · Boqueirão → Canal 4', song: 'jingle', speed: [13, 14.5], diff: 0.72, route: [1.5, 2],
    fact: 'Os <b>canais de Santos</b> foram projetados por <b>Saturnino de Brito</b> e cortam a cidade da praia até o porto. O <b>Canal 4</b> corre no meio da <b>Av. Siqueira Campos</b>, com muretas e pontinhas!',
    chunks: ['orla', 'canal3', 'tortos', 'noelPraia', 'canal4Entrada', 'canalAv', 'canalPonte', 'canalAv', 'canalAv', 'canalPonte', 'canalAv', 'canalAv', 'canalPonte'],
    fill: 'canalAv',
    events: [
      { d: 0, type: 'place', name: 'Orla · Boqueirão' },
      { d: 45, type: 'clip', name: 'Canal 3 e suas muretas', bonus: 250 },
      { d: 70, type: 'dog', side: 1 },
      { d: 90, type: 'clip', name: 'Prédios tortos da orla', bonus: 350 },
      { d: 118, type: 'noel' },
      { d: 128, type: 'clip', name: 'Papai Noel de bermuda!', bonus: 400 },
      { d: 152, type: 'place', name: 'Canal 4 · Av. Siqueira Campos' },
      { d: 205, type: 'grumpHide', side: 1, cover: 'arvore' },
      { d: 240, type: 'clip', name: 'Ponte do Canal 4', bonus: 300 },
      { d: 300, type: 'pigeons' },
      { d: 340, type: 'grumpThrow', side: 1, n: 4 },
      { d: 400, type: 'clip', name: 'Luzinhas nas pontes do canal', bonus: 300 },
      { d: 430, type: 'dog', side: 1 },
    ],
  },
  {
    title: 'Rumo ao Praiamar!', step: 'Trecho 4 de 5 · Canal 4 → Praiamar', song: 'deck', speed: [13.5, 15], diff: 0.8, route: [2, 3],
    fact: 'O <b>Praiamar</b> é o maior shopping de Santos, na <b>Aparecida</b>. No Natal ele ganha uma <b>árvore gigante</b> e muita luz na fachada!',
    chunks: ['canalAv', 'canalPonte', 'canalAv', 'bairroAlto', 'canal5Cross', 'bairroAlto', 'bairroAlto', 'praiamarAprox', 'bairroAlto', 'bairroAlto', 'bairroAlto', 'praiamar', 'bairroAlto'],
    fill: 'bairroAlto',
    events: [
      { d: 0, type: 'place', name: 'Canal 4 · Embaré' },
      { d: 70, type: 'grumpThrow', side: 1, n: 3 },
      { d: 140, type: 'dogRun', dur: 140 },
      { d: 150, type: 'place', name: 'Canal 5 · Av. Alm. Cochrane' },
      { d: 165, type: 'clip', name: 'Canal 5', bonus: 250 },
      { d: 275, type: 'place', name: 'Aparecida' },
      { d: 330, type: 'pigeons' },
      { d: 370, type: 'dog', side: -1 },
      { d: 405, type: 'place', name: 'Praiamar Shopping' },
      { d: 430, type: 'clip', name: 'Árvore gigante do Praiamar', bonus: 400 },
      { d: 462, type: 'grumpHide', side: -1, cover: 'arvore' },
    ],
  },
  {
    title: 'Reta final: Rebouças!', step: 'Trecho 5 de 5 · Ponta da Praia → Rebouças', song: 'jingle', speed: [14, 15.5], diff: 0.85, route: [3, 4],
    fact: 'Na <b>Ponta da Praia</b> os navios passam pertinho da areia, entrando no porto. Por dentro do bairro, perto da <b>Av. Dino Bueno</b>, fica a praça do <b>Complexo Esportivo Rebouças</b>, onde é o show!',
    chunks: ['ponta', 'pier', 'ponta', 'pontaSign', 'pontaRes', 'dinoBueno', 'pontaRes', 'pontaRes', 'pontaRes', 'reboucasRua'],
    fill: 'pontaRes',
    end: true,
    events: [
      { d: 0, type: 'place', name: 'Aparecida → Ponta da Praia' },
      { d: 10, type: 'ship' },
      { d: 30, type: 'place', name: 'Ponte Edgard Perdigão' },
      { d: 45, type: 'clip', name: 'Luzes da Ponte Edgard Perdigão', bonus: 350 },
      { d: 75, type: 'clip', name: 'Navio gigante entrando no porto', bonus: 400 },
      { d: 95, type: 'grumpHide', side: 1, cover: 'quiosque' },
      { d: 130, type: 'place', name: 'Ponta da Praia · por dentro do bairro' },
      { d: 190, type: 'place', name: 'Av. Dino Bueno' },
      { d: 250, type: 'grumpThrow', side: -1, n: 4 },
      { d: 335, type: 'place', name: 'Praça Eng. José Rebouças' },
    ],
  },
];
// Chunks genéricos por tema
const GENERIC = {
  porto: THEMES.porto, avenida: (b, r, g) => { THEMES.avenida(b, r, {}); }, gonzaga: (b, r) => THEMES.avenida(b, r, { shops: true, arches: r() < 0.6 }),
  orla: THEMES.orla, ponta: THEMES.ponta,
  ...CT,
};
const SPECIALS = { ...SPECIAL, ...CS };
// Ruas paralelas onde passam carros (x das faixas, por tema); sem tráfego = pista de bairro
const TRAFFIC = { orla: [-9.5, -12.6], ponta: [-9.5, -12.6], avenida: [-13.5, -17.5], gonzaga: [-13.5, -17.5], comercio: [-13.4, -16.8], praca: [-13.5, -17.5], gonzagaSign: [-13.4, -16.8], vilinha: [-9.5, -12.6], orlaGonzaga: [-9.5, -12.6], canal3: [-9.5, -12.6], tortos: [-9.5, -12.6], noelPraia: [-9.5, -12.6], pier: [-9.5, -12.6], canalAv: [-16.4, -19.8], canalPonte: [-16.4, -19.8], canal4Entrada: [-16.4, -19.8], martins: [-9.6, -12.6], martinsSign: [-9.6, -12.6], anacostaIn: [-13.5, -17.5] };
const VARIANTS = 4;

class Pool {
  constructor(make) { this.make = make; this.free = []; }
  get() { return this.free.pop() || this.make(); }
  put(o) { o.visible = false; this.free.push(o); }
}

export class Journey {
  constructor(g, name, idx = 0) {
    this.g = g; this.idx = clamp(idx | 0, 0, TRECHOS.length - 1);
    this.pausable = true;
    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.Fog('#ffd2a0', 55, 165);
    this.hemi = new THREE.HemisphereLight('#fff', '#666', 1.4); s.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.position.set(-6, 10, 4); s.add(this.sun); s.add(this.sun.target);
    setupShadow(this.sun, 15, 50); // sombra de verdade que acompanha a Maria
    // céu (esfera com degradê)
    const sg = new THREE.SphereGeometry(300, 24, 16);
    sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sg.attributes.position.count * 3), 3));
    this.sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.sky.renderOrder = -10; s.add(this.sky);
    const stp = []; for (let i = 0; i < 500; i++) { const u = Math.random() * Math.PI * 2, v = Math.random() * 0.9 + 0.08; stp.push(Math.cos(u) * Math.cos(v) * 280, Math.sin(v) * 280, Math.sin(u) * Math.cos(v) * 280); }
    const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.Float32BufferAttribute(stp, 3));
    this.stars = new THREE.Points(stg, new THREE.PointsMaterial({ color: '#fffbe0', size: 1.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    s.add(this.stars);
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(12, 24), new THREE.MeshBasicMaterial({ color: '#fff', fog: false, depthWrite: false }));
    this.sunGlow = glowSprite('#ffb070', 90, 0.6); this.sunGlow.material.fog = false;
    s.add(this.sunDisc); s.add(this.sunGlow);
    // nuvens low-poly em volta do horizonte, girando devagar
    this.clouds = new THREE.Group(); const cb = new Builder();
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2 + rand(-0.12, 0.12), R = rand(150, 225), y = rand(40, 92), cx = Math.cos(a) * R, cz = Math.sin(a) * R;
      const n = randi(4, 7), w = rand(10, 16);
      for (let k = 0; k < n; k++) { const t = k / (n - 1) - 0.5; cb.add(G.ico1, '#ffffff', { x: cx + t * w * 2.6 * -Math.sin(a), y: y + rand(-1, 4) - Math.abs(t) * 5, z: cz + t * w * 2.6 * Math.cos(a), sx: w * rand(1.0, 1.5), sy: w * rand(0.55, 0.8), sz: w * rand(0.9, 1.2) }); }
    }
    const cm = cb.build(); this.cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
    cm.traverse(c => { if (c.isMesh) { c.material = this.cloudMat; c.renderOrder = -9; } });
    this.clouds.add(cm); s.add(this.clouds);
    // mar e chão de fundo (seguem a jogadora)
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 420), new THREE.MeshLambertMaterial({ color: '#3a9ec0' }));
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.set(277, -0.35, 0); s.add(this.sea);
    this.groundFar = new THREE.Mesh(new THREE.PlaneGeometry(500, 420), new THREE.MeshLambertMaterial({ color: '#8a8478' }));
    this.groundFar.rotation.x = -Math.PI / 2; this.groundFar.position.set(-220, -0.08, 0); s.add(this.groundFar);
    // personagens
    this.maria = buildMaria(g.opts); s.add(this.maria.root); this.maria.root.rotation.y = Math.PI;
    this.dizzy = new DizzyStars(); this.maria.head.add(this.dizzy.group); this.dizzy.group.position.y = 0.75;
    this.hat = this.makeSantaHat(); this.maria.head.add(this.hat); this.hat.visible = false;
    this.grump = new Grump(); s.add(this.grump.root); this.grump.root.visible = false;
    this.dog = new Dog(); s.add(this.dog.root); this.dog.root.visible = false;
    this.duda = new Kid(); s.add(this.duda.root); this.duda.root.visible = false;
    this.noel = this.makeNoel(); s.add(this.noel); this.noel.visible = false;
    this.fefe = buildFefe(); s.add(this.fefe.root); this.fefe.root.visible = false;
    // personagens maiores na pista, para a jogadora perceber que chegaram
    for (const c of [this.grump, this.dog, this.duda]) c.root.scale.setScalar(1.22);
    this.noel.scale.setScalar(1.25);
    // gente acenando na calçada (pool de 3) e pombos
    this.wavers = [0, 1, 2].map(i => { const p = buildPerson(30 + i * 7, i === 1); p.root.visible = false; s.add(p.root); return p; });
    this.nextWaver = 40;
    const pb = new Builder();
    pb.add(G.sph, '#8d94a3', { sx: 0.32, sy: 0.24, sz: 0.46 }); pb.add(G.sph, '#6f7787', { y: 0.16, z: 0.2, s: 0.18 });
    pb.add(G.cone, '#e0a030', { y: 0.15, z: 0.32, sx: 0.05, sy: 0.1, sz: 0.05, rx: Math.PI / 2 });
    pb.add(G.box, '#7a8292', { y: 0.04, z: -0.26, sx: 0.18, sy: 0.04, sz: 0.2 });
    this.pigeonGeo = pb.build(); this.pigeons = [];
    this.confetti = new Confetti(s, 260); this.sparks = new Sparks(s, 240, 0.4); this.dust = new Sparks(s, 90, 0.35);
    castAll(this.maria.root, true, false);
    // pools
    this.chunkPools = {}; this.activeChunks = [];
    const tint = (o) => o;
    this.pools = {
      heart: new Pool(() => this.addMesh(new THREE.Mesh(HEART, mat('#ff3d7f', { emissive: 0x551020 })))),
      star: new Pool(() => this.addMesh(new THREE.Mesh(STARG, mat('#ffd21f', { emissive: 0x554400 })))),
      play: new Pool(() => { const b = new Builder(); b.add(PLAY, '#ff2a3d', {}); b.add(TRI, '#ffffff', { z: 0.1 }); b.add(TRI, '#ffffff', { z: -0.1, ry: Math.PI }); return this.addMesh(b.build()); }),
      hatItem: new Pool(() => this.addMesh(this.makeSantaHat(1.6))),
      cane: new Pool(() => this.addMesh(this.makeCane())),
      viral: new Pool(() => { const b = new Builder(); b.glow(STARG, '#fff07a', { s: 1.2 }); b.add(G.torus, '#ff4fa3', { s: 1.6 }); return this.addMesh(b.build()); }),
      giftS: [0, 1, 2, 3].map(i => new Pool(() => this.addMesh(giftMesh([0.95, 0.85, 0.95], [['#e0202a', '#ffd34d'], ['#3fb8ff', '#ffffff'], ['#9ee21f', '#e0202a'], ['#ff4fa3', '#ffffff']][i])))),
      giftB: [0, 1].map(i => new Pool(() => this.addMesh(giftMesh([2 * LANE - 0.3, 1.15, 1.2], [['#7a3dd1', '#ffd34d'], ['#e0202a', '#9ee21f']][i])))), // presente largo: ocupa 2 faixas inteiras
      garland3: new Pool(() => this.addMesh(garlandMesh(7.0))),
      garland2: new Pool(() => this.addMesh(garlandMesh(4.0))),
      cover_poste: new Pool(() => { const b = new Builder(); b.add(G.cylLo, '#3d4250', { y: 2.6, sx: 0.32, sy: 5.2, sz: 0.32 }); b.twinkle(STARG, '#ffe14d', { y: 4.4, s: 2.2 }); return this.addMesh(b.build()); }),
      cover_arvore: new Pool(() => { const b = new Builder(); xmasTree(b, 0, 0, 0.8, 0.1); return this.addMesh(b.build()); }),
      cover_quiosque: new Pool(() => { const b = new Builder(); kiosk(b, 0, 0); return this.addMesh(b.build()); }),
      car: new Pool(() => { const b = new Builder(); car(b, 0, 0, pick(['#e0202a', '#3fb8ff', '#f2f2f2', '#ffd34d', '#2f2f2f', '#9b59d0', '#1f9e4a'])); return this.addMesh(b.build()); }),
    };
    this.items = []; this.obstacles = []; this.flyers = []; this.cars = []; this.movers = [];
    this.input = { lane: 0 };
    this.bindInput();
    this.t = 0;
  }
  addMesh(o) { castAll(o, true, false); this.scene.add(o); return o; }
  makeSantaHat(s = 1) {
    const b = new Builder();
    b.add(G.cone, '#d9232e', { y: 0.2 * s, z: -0.02 * s, sx: 0.62 * s, sy: 0.55 * s, sz: 0.62 * s, rx: -0.45 });
    b.add(new THREE.TorusGeometry(0.32 * s, 0.08 * s, 6, 16), '#ffffff', { y: 0.0, rx: Math.PI / 2 - 0.2 });
    b.add(G.sph, '#ffffff', { y: 0.38 * s, z: -0.22 * s, s: 0.15 * s });
    const m = b.build(); m.position.set(0, s === 1 ? 0.55 : 0, 0); return m;
  }
  makeCane() {
    const b = new Builder();
    for (let i = 0; i < 6; i++) b.add(G.cyl, i % 2 ? '#ffffff' : '#e0202a', { y: -0.5 + i * 0.18, sx: 0.16, sy: 0.18, sz: 0.16 });
    b.add(new THREE.TorusGeometry(0.22, 0.08, 6, 12, Math.PI), '#e0202a', { y: 0.55, x: -0.22 });
    b.add(new THREE.TorusGeometry(0.22, 0.085, 6, 12, Math.PI * 0.5), '#ffffff', { y: 0.55, x: -0.22, rz: 0.6 });
    return b.build();
  }
  makeNoel() { // Papai Noel de bermuda (é verão em Santos!)
    const g = new THREE.Group(); const b = new Builder();
    const sk = '#f1c7a8';
    for (const s of [1, -1]) { b.add(G.cyl, sk, { x: 0.18 * s, y: 0.45, sx: 0.18, sy: 0.9, sz: 0.18 }); b.add(G.box, '#3fb8ff', { x: 0.18 * s, y: 0.03, z: 0.06, sx: 0.22, sy: 0.05, sz: 0.4 }); }
    b.add(G.cyl, '#e0202a', { y: 1.0, sx: 0.62, sy: 0.4, sz: 0.55 }); // bermuda
    b.add(G.cyl, '#ffffff', { y: 0.82, sx: 0.64, sy: 0.06, sz: 0.57 });
    b.add(G.sph, '#e0202a', { y: 1.55, sx: 0.95, sy: 1.0, sz: 0.85 }); // barrigão de camiseta vermelha
    b.add(G.box, '#ffffff', { y: 1.55, z: 0.42, sx: 0.08, sy: 0.8, sz: 0.05 });
    b.add(G.cyl, '#1a1a1a', { y: 1.25, sx: 0.9, sy: 0.12, sz: 0.8 });
    b.add(G.sph, sk, { y: 2.25, s: 0.55 });
    b.add(G.sph, '#ffffff', { y: 2.05, z: 0.12, sx: 0.6, sy: 0.5, sz: 0.45 }); // barba
    b.add(G.box, '#111', { y: 2.33, z: 0.27, sx: 0.42, sy: 0.1, sz: 0.04 }); // óculos escuros
    b.add(G.cone, '#e0202a', { y: 2.65, z: -0.05, sx: 0.55, sy: 0.5, sz: 0.55, rx: -0.5 });
    b.add(new THREE.TorusGeometry(0.27, 0.07, 6, 14), '#ffffff', { y: 2.45, rx: Math.PI / 2 });
    b.add(G.sph, sk, { x: 0.45, y: 1.55, s: 0.2 });
    b.add(G.cyl, sk, { x: 0.5, y: 1.25, sx: 0.12, sy: 0.6, sz: 0.12, rz: 0.2 });
    // prancha de surfe
    b.add(G.sph, '#ffd34d', { x: -1.0, y: 1.2, z: -0.2, sx: 0.55, sy: 2.6, sz: 0.1, rz: 0.12 });
    b.add(G.box, '#e0202a', { x: -1.0, y: 1.2, z: -0.14, sx: 0.08, sy: 2.2, sz: 0.02, rz: 0.12 });
    g.add(b.build());
    const arm = new THREE.Group(); arm.position.set(-0.45, 1.75, 0); g.add(arm); this.noelArm = arm;
    const ab = new Builder(); ab.add(G.cyl, sk, { y: 0.3, sx: 0.12, sy: 0.6, sz: 0.12 }); ab.add(G.sph, sk, { y: 0.65, s: 0.2 }); arm.add(ab.build());
    g.add(blobShadow(1.4));
    return g;
  }

  // ---------- Entrada / montagem do trecho ----------
  async enter() {
    showHUD(true);
    setFollowers(this.g.score.followers);
    await this.setupTrecho(this.idx, true);
  }
  async setupTrecho(i, first = false) {
    this.idx = i; const T = this.T = TRECHOS[i];
    this.running = false; this.done = false;
    this.len = T.chunks.length * CHUNK - 40;
    // limpa tudo
    for (const c of this.activeChunks) this.chunkPools[c.key].put(c.obj);
    this.activeChunks = []; this.nextChunk = 0;
    for (const it of this.items) it.pool.put(it.obj); this.items = [];
    for (const o of this.obstacles) o.pool.put(o.obj); this.obstacles = [];
    for (const f of this.flyers) f.pool.put(f.obj); this.flyers = [];
    for (const c of this.cars) c.pool.put(c.obj); this.cars = [];
    for (const m of this.movers) this.scene.remove(m.obj); this.movers = [];
    if (this.reb) { this.scene.remove(this.reb); this.reb = null; }
    for (const p of this.pigeons) this.scene.remove(p.obj); this.pigeons = [];
    for (const w of this.wavers) w.root.visible = false; this.nextWaver = 40; this.fefe.root.visible = false; this.fefeRun = null; this.hugBounce = null;
    this.grump.root.visible = false; this.dog.root.visible = false; this.duda.root.visible = false; this.noel.visible = false;
    this.gState = null; this.dState = null;
    this.events = T.events.map(e => ({ ...e, fired: false })).sort((a, b) => a.d - b.d);
    // estado da jogadora
    this.d = 0; this.x = 0; this.y = 0; this.vy = 0; this.lane = 0; this.slide = 0; this.fall = 0; this.scareT = 0; this.slowT = 0; this.inv = 0;
    this.speed = 0; this.combo = 0; this.comboT = 0; this.ease = 0;
    this.pw = { shield: 0, cane: 0, magnet: 0 };
    this.hat.visible = false;
    this.nextPattern = 45; this.lastPower = 0; this.laneStats = { items: 0, obstacles: 0 }; this.laneBad = 0;
    this.maria.play('idle'); this.maria.root.position.set(0, 0, 0);
    this.applySky(this.mixSky(i, 0));
    for (let k = 0; k < 5; k++) this.spawnChunk();
    if (T.end) { // a praça do Rebouças, girada para a entrada de cima ficar de frente para a rua de chegada
      this.reb = buildReboucasComplex({ skipNorth: true }); this.reb.rotation.y = Math.PI;
      this.reb.position.set(RB.entrance.x, 0, -(this.len + 12) + RB.entrance.z); this.scene.add(this.reb);
    }
    this.skyT = 0; this.sea.visible = true;
    setPlace(T.events[0].name);
    this.updateRoute();
    this.updateCamera(1, true);
    // cartão do trecho
    if (!first) await fadeTo(1, 400);
    await fadeTo(0, 500);
    stopSong(0.4);
    await card({ step: T.step, title: T.title, fact: T.fact, stops: STOPS, idx: Math.floor(T.route[0]) });
    playSong(T.song);
    if (i === 0) { say(this.maria.head, 'Partiu Rebouças! Gravando! 🎥', { cls: 'maria', offY: 1.1, dur: 2.2 }); }
    this.maria.play('cheer');
    await wait(i === 0 ? 900 : 400);
    this.running = true; this.maria.play('skate');
    if (i === 0) toast(IS_MOBILE ? 'Deslize ← → ↑ ↓ · toque = pular' : 'Setas ou WASD · Espaço = pular', 2.6);
  }
  mixSky(i, f) { // degradê contínuo: o trecho i vai virando o céu do trecho seguinte
    const a = SKIES[i], b = SKIES[Math.min(i + 1, SKIES.length - 1)], t = f * 0.85;
    const c = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString();
    const n = (x, y) => lerp(x, y, t);
    return { top: c(a.top, b.top), mid: c(a.mid, b.mid), bot: c(a.bot, b.bot), fog: c(a.fog, b.fog), hemi: [c(a.hemi[0], b.hemi[0]), c(a.hemi[1], b.hemi[1]), n(a.hemi[2], b.hemi[2])],
      sun: [c(a.sun[0], b.sun[0]), n(a.sun[1], b.sun[1])], disc: c(a.disc, b.disc), sea: c(a.sea, b.sea), stars: n(a.stars, b.stars), glow: n(a.glow, b.glow), moon: t > 0.55 ? !!b.moon : !!a.moon,
      cloud: c(a.cloud, b.cloud), cloudE: c(a.cloudE, b.cloudE), f: i + f };
  }
  applySky(S) {
    this.skyCfg = S;
    const pos = this.sky.geometry.attributes.position, col = this.sky.geometry.attributes.color;
    const top = new THREE.Color(S.top), mid = new THREE.Color(S.mid), bot = new THREE.Color(S.bot), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 300;
      if (y > 0.18) c.copy(mid).lerp(top, Math.min(1, (y - 0.18) / 0.55)); else if (y > -0.02) c.copy(bot).lerp(mid, (y + 0.02) / 0.2); else c.copy(bot);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    this.scene.fog.color.set(S.fog);
    this.hemi.color.set(S.hemi[0]); this.hemi.groundColor.set(S.hemi[1]); this.hemi.intensity = S.hemi[2];
    this.sun.color.set(S.sun[0]); this.sun.intensity = S.sun[1];
    this.sea.material.color.set(S.sea);
    this.stars.material.opacity = S.stars; this.stars.visible = S.stars > 0;
    this.sunDisc.material.color.set(S.disc); this.sunGlow.material.color.set(S.moon ? '#8090ff' : S.disc);
    this.sunGlow.material.opacity = S.moon ? 0.35 : 0.7;
    this.sunDisc.scale.setScalar(S.moon ? 0.55 : 1);
    this.glowK = S.glow;
    this.cloudMat.color.set(S.cloud); this.cloudMat.emissive.set(S.cloudE);
  }

  // ---------- Chunks ----------
  spawnChunk() {
    const T = this.T, i = this.nextChunk++;
    let key = T.chunks[i] || T.fill;
    let obj;
    const z0 = -(i * CHUNK) + 20;
    const variant = SPECIALS[key] ? key : key + '#' + Math.floor(Math.random() * VARIANTS);
    if (!this.chunkPools[variant]) this.chunkPools[variant] = new Pool(() => {
      const g = new THREE.Group(); const b = new Builder();
      const base = variant.split('#')[0];
      const fn = SPECIALS[base] || GENERIC[base];
      fn(b, mulberry(hash(variant)), g);
      g.add(b.build());
      const cast = QUALITY.level >= 2; // no celular os prédios só recebem sombra
      g.traverse(c => { if (c.isMesh && !c.material.transparent) { c.receiveShadow = true; c.castShadow = cast; } });
      this.scene.add(g); return g;
    });
    obj = this.chunkPools[variant].get(); obj.visible = true; obj.position.set(0, 0, z0);
    this.activeChunks.push({ key: variant, obj, z0 });
  }
  // ---------- Padrões de obstáculos e coletáveis ----------
  spawnPatterns() {
    const ahead = this.d + 95;
    while (this.nextPattern < ahead && this.nextPattern < this.len - 30) {
      const d = this.nextPattern;
      // evita sobrepor eventos do vilão/cachorro
      const busy = this.events.some(e => (e.type === 'grumpHide' || e.type === 'dog' || e.type === 'grumpThrow') && d > e.d - 30 && d < e.d + (e.type === 'grumpThrow' ? 45 : 12)) || (this.dState && this.dState.type === 'run');
      const diff = clamp(this.T.diff - this.ease, 0.25, 1);
      let L = 24;
      if (busy) { this.lineItems('heart', randi(-1, 1), d, 6); L = 16; }
      else L = this.pattern(d, diff);
      this.nextPattern += L + lerp(22, 9, diff) + rand(0, 6);
    }
  }
  pattern(d, diff) {
    const r = Math.random(), lane = randi(-1, 1), other = pick([-1, 0, 1].filter(l => l !== lane));
    const canPower = d - this.lastPower > 140;
    if (canPower && r < 0.12) { this.lastPower = d; this.lineItems('play', lane, d, 5); this.powerItem(pick(['hatItem', 'cane', 'viral']), lane, d + 14); return 20; }
    const pats = ['single', 'arc', 'garland', 'zig'];
    if (diff > 0.55) pats.push('double', 'slalom', 'garland2');
    if (diff > 0.65) pats.push('double', 'wide');
    const p = pick(pats);
    const nObs = this.obstacles.length;
    let L = 14;
    switch (p) {
      case 'single': this.gift(lane, d); this.lineItems('heart', other, d - 6, 7); L = 14; break;
      case 'arc': { // presente largo em 2 faixas; as estrelas fazem um arco sobre UMA dessas faixas (pega pulando)
        const left = lane === 1 ? 0 : lane, free = left === -1 ? 1 : -1;
        this.bigGift(left, d); this.arcItems(pick([left, left + 1]), d, 'star'); this.lineItems('heart', free, d - 6, 6); L = 16; break;
      }
      case 'wide': {
        const left = lane === 1 ? 0 : lane, free = left === -1 ? 1 : -1;
        this.bigGift(left, d); this.arcItems(pick([left, left + 1]), d, 'star'); this.gift(free, d + 14); L = 22; break;
      }
      case 'garland': this.garland(3, 0, d); this.lineItems('heart', lane, d - 2, 4, 0.55); L = 12; break;
      case 'garland2': { const free = pick([-1, 1]); this.garland(2, -free * 0.5, d); this.gift(free, d); this.lineItems('star', free, d - 8, 3, 2.3); L = 14; break; }
      case 'double': this.gift(lane, d); this.gift(other, d); this.lineItems('star', [-1, 0, 1].find(l => l !== lane && l !== other), d - 4, 6); L = 12; break;
      case 'slalom': this.gift(lane, d); this.gift(other, d + 13); this.lineItems('heart', other, d - 4, 3); this.lineItems('heart', lane, d + 9, 3); L = 20; break;
      case 'zig': default: { // fileira que troca de faixa (com espaço para desviar), nunca sai da pista
        let l = lane, dd = d;
        for (let k = 0; k < 9; k++) { if (k % 3 === 0 && k) { l = clamp(l + (l === 1 ? -1 : l === -1 ? 1 : pick([-1, 1])), -1, 1); dd += 2.8; } this.item('heart', this.laneX(l), dd, 0.8); dd += 2.2; }
        this.gift(pick([-1, 0, 1].filter(x => x !== l)), dd + 7); L = dd + 9 - d; break;
      }
    }
    this.checkPassable(nObs);
    return L;
  }
  // ---- Checagem das faixas: nada nasce fora do centro de uma faixa jogável ----
  laneX(l) {
    if (l !== -1 && l !== 0 && l !== 1) { this.laneBad = (this.laneBad || 0) + 1; console.warn('[faixas] faixa inválida corrigida:', l); l = clamp(Math.round(l), -1, 1); }
    return l * LANE;
  }
  snapX(x, what) { // garante X = centro de faixa (-2.2, 0 ou 2.2)
    const l = clamp(Math.round(x / LANE), -1, 1);
    if (Math.abs(x - l * LANE) > 0.01) { this.laneBad = (this.laneBad || 0) + 1; console.warn('[faixas]', what, 'fora do centro da faixa, x =', x.toFixed(2), '→', l * LANE); }
    return l * LANE;
  }
  checkPassable(from) { // sempre sobra uma faixa livre, ou dá para pular/abaixar tudo que bloqueia
    const list = this.obstacles.slice(from);
    for (const o of list) {
      const near = this.obstacles.filter(q => q.alive !== false && Math.abs(q.d - o.d) < 3);
      const lanes = new Set(near.flatMap(q => q.lanes));
      const needs = new Set(near.map(q => q.pass));
      if (lanes.size >= 3 && needs.size > 1) { // bloqueia as 3 faixas pedindo pulo E abaixar ao mesmo tempo: remove
        console.warn('[faixas] padrão impossível removido em d =', o.d.toFixed(1)); this.laneBad = (this.laneBad || 0) + 1;
        o.pool.put(o.obj); this.obstacles.splice(this.obstacles.indexOf(o), 1);
      }
    }
    this.laneStats = this.laneStats || { items: 0, obstacles: 0 };
    window.__faixas = { ...this.laneStats, corrigidos: this.laneBad || 0 };
  }
  item(type, x, d, y = 0.85) {
    x = this.snapX(x, type);
    const pool = this.pools[type], obj = pool.get(); obj.visible = true;
    obj.position.set(x, y, -d); obj.rotation.set(0, 0, 0);
    const s = type === 'heart' ? 0.7 : type === 'star' ? 0.85 : type === 'play' ? 0.75 : 0.9;
    obj.scale.setScalar(s);
    this.items.push({ type, obj, pool, x, d, y, base: y, s });
    if (this.laneStats) this.laneStats.items++;
  }
  lineItems(type, lane, d, n, y = 0.85) { const x = this.laneX(lane); for (let k = 0; k < n; k++) this.item(type, x, d + k * 2.4, y); }
  arcItems(lane, d, type) { const x = this.laneX(lane); for (let k = 0; k < 7; k++) { const t = k / 6; this.item(type, x, d - 5 + t * 10, 0.9 + Math.sin(t * Math.PI) * 2.0); } }
  powerItem(type, lane, d) { this.item(type, this.laneX(lane), d, 1.0); }
  gift(lane, d, fromAir = false) {
    const x = this.laneX(lane);
    const pool = pick(this.pools.giftS), obj = pool.get(); obj.visible = true;
    obj.position.set(x, 0, -d); obj.rotation.set(0, rand(-0.3, 0.3), 0); obj.scale.set(1, 1, 1);
    const o = { type: 'gift', obj, pool, x, d, hw: 0.5, h: 0.9, alive: true, lanes: [lane], pass: 'jump' };
    this.obstacles.push(o); if (this.laneStats) this.laneStats.obstacles++; return o;
  }
  bigGift(laneLeft, d) { // ocupa exatamente as faixas laneLeft e laneLeft+1
    if (laneLeft !== -1 && laneLeft !== 0) { console.warn('[faixas] presente largo inválido', laneLeft); laneLeft = clamp(Math.round(laneLeft), -1, 0); }
    const pool = pick(this.pools.giftB), obj = pool.get(); obj.visible = true;
    const x = (laneLeft + 0.5) * LANE;
    obj.position.set(x, 0, -d); obj.rotation.set(0, 0, 0); obj.scale.set(1, 1, 1);
    this.obstacles.push({ type: 'big', obj, pool, x, d, hw: LANE - 0.15, h: 1.2, alive: true, lanes: [laneLeft, laneLeft + 1], pass: 'jump' });
  }
  garland(n, laneC, d) {
    const pool = n === 3 ? this.pools.garland3 : this.pools.garland2, obj = pool.get(); obj.visible = true;
    obj.position.set(laneC * LANE, 0, -d); obj.scale.set(1, 1, 1);
    const lanes = n === 3 ? [-1, 0, 1] : [laneC - 0.5, laneC + 0.5];
    this.obstacles.push({ type: 'garland', obj, pool, x: laneC * LANE, d, hw: n === 3 ? 3.4 : 2.2, h: 99, alive: true, lanes, pass: 'duck' });
  }

  // ---------- Controles ----------
  bindInput() {
    this.onKey = (e) => {
      if (!this.running || this.g.paused) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') this.move(-1);
      else if (k === 'arrowright' || k === 'd') this.move(1);
      else if (k === 'arrowup' || k === 'w' || k === ' ') { this.jump(); e.preventDefault(); }
      else if (k === 'arrowdown' || k === 's') this.duck();
    };
    addEventListener('keydown', this.onKey);
    const c = $('c');
    this.onDown = e => { this.touch = { x: e.clientX, y: e.clientY, t: performance.now(), used: false }; };
    this.onMove = e => {
      const t = this.touch; if (!t || t.used || !this.running) return;
      const dx = e.clientX - t.x, dy = e.clientY - t.y, th = Math.min(40, innerWidth * 0.06);
      if (Math.abs(dx) > th || Math.abs(dy) > th) {
        t.used = true;
        if (Math.abs(dx) > Math.abs(dy)) this.move(dx > 0 ? 1 : -1); else if (dy < 0) this.jump(); else this.duck();
      }
    };
    this.onUp = () => { const t = this.touch; if (t && !t.used && this.running && performance.now() - t.t < 300) this.jump(); this.touch = null; };
    c.addEventListener('pointerdown', this.onDown); addEventListener('pointermove', this.onMove); addEventListener('pointerup', this.onUp);
  }
  exit() {
    removeEventListener('keydown', this.onKey);
    $('c').removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); removeEventListener('pointerup', this.onUp);
    setPowerups([]);
  }
  canAct() { return this.fall <= 0; }
  move(dir) { if (!this.canAct()) return; const nl = clamp(this.lane + dir, -1, 1); if (nl !== this.lane) { this.lane = nl; sfx.lane(); this.maria.lean = -dir * 0.3; } }
  jump() { if (!this.canAct()) return; if (this.y <= 0.001) { this.vy = 10.2; this.slide = 0; sfx.jump(); this.maria.play('jump'); } }
  duck() { if (!this.canAct()) return; if (this.y > 0.05) { this.vy = -18; } this.slide = 0.75; sfx.slide(); this.maria.play('slide'); }

  // ---------- Pontuação ----------
  addFol(n, at, txt, big = false) {
    const s = this.g.score; s.followers += n; setFollowers(s.followers, true);
    if (txt !== null) popText(at || this.maria.root.position.clone().setY(2.5), txt || `+${n}`, big);
  }

  // ---------- Eventos de roteiro ----------
  fireEvents() {
    for (const e of this.events) {
      if (e.fired) continue;
      const trig = e.type === 'grumpHide' || e.type === 'dog' ? e.d - 95 : e.type === 'duda' ? e.d - 90 : e.type === 'pigeons' ? e.d - 70 : e.type === 'noel' ? e.d - 100 : e.type === 'ship' || e.type === 'vlt' || e.type === 'bonde' ? e.d - 10 : (e.at ?? e.d);
      if (this.d < trig) continue;
      e.fired = true;
      switch (e.type) {
        case 'place': setPlace(e.name); if (e.d > 0) toast(`📍 ${e.name}`, 1.6); break;
        case 'clip': this.addFol(e.bonus, null, null); this.g.score.clips++; toast(`${e.name}<small>+${e.bonus} seguidores</small>`, 2, 'clip'); sfx.shutter(); sfx.ding(); break;
        case 'duda': this.duda.root.visible = true; this.duda.root.position.set(e.x, 0.12, -e.d); this.duda.root.rotation.y = -0.4; this.duda.play('sign'); this.dudaEv = { d: e.d, said: false }; break;
        case 'grumpHide': this.startGrumpHide(e); break;
        case 'grumpThrow': this.startGrumpThrow(e); break;
        case 'dog': this.startDog(e); break;
        case 'dogRun': this.startDogRun(e); break;
        case 'pigeons': this.spawnPigeons(e.d); break;
        case 'noel': this.noel.visible = true; this.noel.position.set(20, -0.02, -e.d); this.noel.rotation.y = -1.1; break;
        case 'vlt': this.addMover(this.makeTram('#f2f2f2', '#1f9e4a', 'VLT'), -15.5, e.d + 40, 6); break;
        case 'bonde': this.addMover(this.makeTram('#1f6b3a', '#f2e6c8', 'BONDE'), -6.6, e.d + 35, 5, true); break;
        case 'ship': { const b = new Builder(); ship(b, 0, 0, 90, '#7a1f1f'); const o = b.build(); o.position.set(48, -0.3, -(e.d + 80)); this.scene.add(o); this.movers.push({ obj: o, v: 4, x: 48 }); break; }
      }
    }
  }
  // Fala importante: balão grande + rostinho do personagem + câmera lenta para dar tempo de ler
  talk(ch, who, text, { offY = 1.2, big = false, slow = 1.3 } = {}) {
    const cls = who === 'grump' ? 'grump' : who === 'maria' ? 'maria' : who === 'fefe' ? 'fefe' : 'friend';
    say(ch.head, text, { cls, offY, big });
    faceCard(who, text);
    if (slow) this.g.slowmo?.(slow);
  }
  spawnPigeons(d) { // pombos na pista que voam quando a Maria chega perto
    for (let i = 0; i < 7; i++) {
      const o = this.pigeonGeo.clone(); o.position.set(rand(-3.5, 3.5), 0.12, -d - rand(-3, 3)); o.rotation.y = rand(0, 6.3);
      castAll(o, true, false); this.scene.add(o); this.pigeons.push({ obj: o, fly: false, vx: rand(-4, 4), vy: rand(3.5, 5), t: rand(0, 3) });
    }
  }
  makeTram(c1, c2, label) {
    const b = new Builder();
    for (let k = 0; k < (label === 'VLT' ? 3 : 1); k++) {
      const z = k * 9.5;
      b.add(G.box, c1, { y: 1.9, z, sx: 2.6, sy: 2.8, sz: 9 });
      b.add(G.box, c2, { y: 0.8, z, sx: 2.65, sy: 0.7, sz: 9.05 });
      b.add(G.box, label === 'VLT' ? '#1a1a1a' : '#5a3a1a', { y: 3.45, z, sx: 2.4, sy: 0.3, sz: 8.6 });
      for (let w = 0; w < 5; w++) for (const s of [1, -1]) b.glow(G.box, '#ffe6a3', { x: s * 1.31, y: 2.2, z: z - 3.6 + w * 1.8, sx: 0.04, sy: 1.0, sz: 1.3 });
      for (let w = 0; w < 8; w++) b.twinkle(G.sphLo, ['#ff4d4d', '#ffd34d', '#4dff88'][w % 3], { x: 1.33, y: 3.3, z: z - 4 + w * 1.15, s: 0.14 });
    }
    if (label !== 'VLT') { b.add(G.box, '#333', { y: 4.6, sx: 0.08, sy: 2, sz: 0.08, rx: 0.4 }); }
    b.glow(G.box, '#fff6c8', { y: 1.4, z: -4.55, sx: 1.6, sy: 0.3, sz: 0.05 });
    const o = b.build(); this.scene.add(o); return o;
  }
  addMover(obj, x, d, v, slowDown = false) { obj.position.set(x, 0, -d); this.movers.push({ obj, v, x }); }

  startGrumpHide(e) {
    const side = e.side, gz = -e.d;
    const cov = this.pools['cover_' + e.cover].get(); cov.visible = true;
    const cx = side * 6.0;
    cov.position.set(cx, 0.1, gz + 1.4); cov.rotation.y = 0;
    this.grump.root.visible = true; this.grump.root.position.set(side * (e.cover === 'poste' ? 6.0 : 6.4), 0.1, gz);
    this.grump.root.rotation.y = side > 0 ? -0.8 : 0.8; // espiando a pista
    this.grump.play(e.cover === 'poste' ? 'peek' : 'hide'); this.grump.showMug(true);
    this.gState = { type: 'hide', side, gz, cov, coverPool: this.pools['cover_' + e.cover], phase: 'wait', t: 0 };
  }
  startGrumpThrow(e) {
    this.grump.root.visible = true; this.grump.showMug(false);
    this.gState = { type: 'throw', side: e.side, n: e.n, thrown: 0, t: 0, phase: 'in', gx: e.side * 9, off: 34 };
    this.grump.root.position.set(e.side * 9, 0.1, -this.d - 34);
    this.grump.play('run');
    this.talk(this.grump, 'grump', nextGrumpLine(), { offY: 1.3 });
    sfx.grumble();
  }
  startDog(e) {
    this.dog.root.visible = true; this.dog.root.position.set(e.side * 5.2, 0.12, -e.d);
    this.dog.root.rotation.y = e.side > 0 ? -0.9 : 0.9; this.dog.play('bow');
    this.dState = { type: 'static', side: e.side, dz: -e.d, done: false };
  }
  startDogRun(e) {
    this.dog.root.visible = true; this.dog.play('run'); this.dog.root.rotation.y = Math.PI;
    this.dState = { type: 'run', t: 0, end: this.d + e.dur, side: 1, phase: 'join', grumped: false };
    this.dog.root.position.set(6, 0.1, -this.d + 6);
    this.talk(this.dog, 'dog', 'AU AU! Vou com você! 🐶', { offY: 0.9, slow: 0 }); sfx.bark();
  }

  // ---------- Update ----------
  update(dt) {
    this.t += dt;
    const T = this.T, sc = this.g.score;
    VC_GLOW_TWINKLE.color.setScalar(this.glowK * (0.75 + 0.25 * Math.sin(this.t * 5)));
    // velocidade
    const prog = clamp(this.d / this.len, 0, 1);
    let target = this.running ? lerp(T.speed[0], T.speed[1], prog) : 0;
    if (this.pw.cane > 0) target *= 1.45;
    if (this.slowT > 0) { target *= 0.45; this.slowT -= dt; }
    if (this.fall > 0) target = 0;
    this.speed = damp(this.speed, target, this.fall > 0 ? 10 : 2.5, dt);
    this.d += this.speed * dt;
    if (this.running) { sc.time += dt; setRecTime(sc.time); }
    // física da jogadora
    this.x = damp(this.x, this.lane * LANE, 13, dt);
    if (this.fall > 0) {
      this.fall -= dt;
      if (this.fall <= 0) { this.maria.play('skate'); this.dizzy.group.visible = false; this.inv = 1.3; }
    } else {
      this.vy -= 30 * dt; this.y += this.vy * dt;
      if (this.y <= 0) { if (this.vy < -8 && this.maria.mode === 'jump') { sfx.land(); this.sparks.emit(this.maria.root.position, 6, '#ffffff', 2, 0.3); } this.y = 0; this.vy = 0; if (this.maria.mode === 'jump') this.maria.play('skate'); }
      if (this.slide > 0) { this.slide -= dt; if (this.slide <= 0 && this.maria.mode === 'slide') this.maria.play('skate'); }
      if (this.scareT > 0) { this.scareT -= dt; if (this.scareT <= 0) this.maria.play(this.running ? 'skate' : 'idle'); }
    }
    this.maria.lean = damp(this.maria.lean, 0, 6, dt);
    this.inv = Math.max(0, this.inv - dt);
    const m = this.maria.root;
    if (this.fall > 0) { const el = 1.65 - this.fall; this.fy = damp(this.fy || 0, el < 0.28 ? 0.35 : this.fall < 0.3 ? 0 : this.fallY, 12, dt); } else this.fy = 0;
    m.position.set(this.x, this.fall > 0 ? this.fy : this.y, -this.d);
    m.visible = this.inv <= 0 || Math.floor(this.inv * 12) % 2 === 0;
    this.maria.shadow.position.y = 0.02 - m.position.y; this.maria.shadow.scale.setScalar(1 / (1 + m.position.y * 0.4));
    this.maria.speed = this.speed / 14;
    this.maria.update(dt);
    this.dizzy.update(dt);
    // power-ups
    for (const k in this.pw) if (this.pw[k] > 0 && k !== 'shield') this.pw[k] = Math.max(0, this.pw[k] - dt);
    this.hat.visible = this.pw.shield > 0;
    const pl = [];
    if (this.pw.shield > 0) pl.push({ icon: '🎅', frac: 1 });
    if (this.pw.cane > 0) pl.push({ icon: '🍭', frac: this.pw.cane / 6 });
    if (this.pw.magnet > 0) pl.push({ icon: '⭐', frac: this.pw.magnet / 9 });
    if ((this._plKey || '') !== pl.map(p => p.icon + (p.frac * 20 | 0)).join()) { this._plKey = pl.map(p => p.icon + (p.frac * 20 | 0)).join(); setPowerups(pl); }
    if (this.pw.cane > 0 && Math.random() < 0.5) this.sparks.emit(m.position.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 0.3, 0.5)), 1, pick(['#ff4d6a', '#ffffff']), 1.5, 0.4);
    sfx.wheels(this.speed, this.y <= 0.01 && this.fall <= 0);
    if (this.y <= 0.01 && this.fall <= 0 && this.speed > 4 && Math.random() < dt * 16) // poeirinha das rodinhas
      this.dust.emit(m.position.clone().add(new THREE.Vector3(rand(-0.25, 0.25), 0.06, 0.35)), 1, pick(['#f1e6d2', '#ffffff', '#ffd98a']), 1.1, 0.35);
    this.skyT -= dt;
    if (this.skyT <= 0) { this.skyT = 0.25; this.applySky(this.mixSky(this.idx, clamp(this.d / this.len, 0, 1))); }
    this.clouds.rotation.y += dt * 0.006; tickWater(this.t);
    this.updateLife(dt);
    // mundo
    while (this.nextChunk * CHUNK < this.d + 150 && (!this.T.end || this.nextChunk < this.T.chunks.length)) this.spawnChunk();
    for (let i = this.activeChunks.length - 1; i >= 0; i--) { const c = this.activeChunks[i]; if (c.z0 - CHUNK > -this.d + 25) { this.chunkPools[c.key].put(c.obj); this.activeChunks.splice(i, 1); } }
    if (this.running) { this.spawnPatterns(); this.fireEvents(); }
    this.updateItems(dt);
    this.updateObstacles(dt);
    this.updateCars(dt);
    this.updateGrump(dt);
    this.updateDog(dt);
    this.updateFriends(dt);
    for (const mv of this.movers) mv.obj.position.z -= mv.v * dt;
    this.confetti.update(dt); this.sparks.update(dt); this.dust.update(dt);
    // combo some
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    this.updateRoute();
    // fim do trecho
    if (this.running && this.d >= this.len) this.finishTrecho();
    this.updateCamera(dt);
  }
  updateLife(dt) {
    // gente acenando na calçada da direita
    const key = this.T.chunks[Math.floor((this.d + 60) / CHUNK)] || this.T.fill;
    if (this.running && this.d + 55 > this.nextWaver) {
      const w = this.wavers.find(p => !p.root.visible);
      if (w && !['casa', 'pier', 'reboucasRua', 'praiamar'].includes(key)) {
        const beach = ['orla', 'ponta', 'tortos', 'noelPraia', 'canal3', 'vilinha', 'orlaGonzaga'].includes(key);
        w.root.visible = true; w.root.position.set(beach ? 5.9 : 7.7, 0.18, -this.nextWaver); w.root.rotation.y = -0.9; w.play('idle'); w.waved = false;
      }
      this.nextWaver += rand(28, 50);
    }
    for (const w of this.wavers) if (w.root.visible) {
      const dz = -w.root.position.z - this.d;
      if (!w.waved && dz < 16) { w.waved = true; w.play(pick(['wave', 'cheer', 'clap'])); }
      if (dz < -8) w.root.visible = false; else w.update(dt);
    }
    // pombos
    for (const p of this.pigeons) {
      p.t += dt;
      const dz = -p.obj.position.z - this.d;
      if (!p.fly && dz < 11) { p.fly = true; if (Math.random() < 0.3) sfx.whoosh?.(); }
      if (p.fly) { p.obj.position.x += p.vx * dt; p.obj.position.y += p.vy * dt; p.obj.position.z -= 3 * dt; p.obj.rotation.z = Math.sin(p.t * 30) * 0.5; p.vy += 1.5 * dt; }
      else p.obj.position.y = 0.12 + Math.max(0, Math.sin(p.t * 6)) * 0.04;
    }
    // Fefe correndo até a Maria (chegada)
    if (this.fefe.root.visible) {
      if (this.fefeRun) {
        const f = this.fefe.root.position, T = this.fefeRun.target, dx = T.x - f.x, dz = T.z - f.z, L = Math.hypot(dx, dz);
        if (L < 0.06) { this.fefeRun.res?.(); this.fefeRun = null; }
        else { const st = Math.min(L, 6.5 * dt); f.x += dx / L * st; f.z += dz / L * st; this.fefe.root.rotation.y = Math.atan2(dx, dz); }
      }
      if (this.hugBounce != null && !this.fefeRun) { // pulinhos de alegria no abraço
        this.hugBounce += dt; const y = this.hugBounce < 2.6 ? Math.abs(Math.sin(this.hugBounce * 5.5)) * 0.07 : 0;
        this.fefe.root.position.y = y; this.maria.root.position.y = y;
      }
      this.fefe.update(dt);
    }
  }
  updateRoute() {
    const T = this.T, f = clamp(this.d / this.len, 0, 1);
    const r = lerp(T.route[0], T.route[1], f) / (STOPS.length - 1);
    setRoute(r, STOPS, Math.floor(T.route[0] + (f >= 1 ? 1 : 0)));
  }
  updateItems(dt) {
    const mx = this.x, my = this.y + 0.9, md = this.d;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i], o = it.obj;
      if (it.d < md - 2.5) { it.pool.put(o); this.items.splice(i, 1); continue; }
      o.rotation.y += dt * 3;
      // ímã
      if (this.pw.magnet > 0 && ['heart', 'star', 'play'].includes(it.type) && it.d - md < 14 && it.d - md > -1) {
        it.x = clamp(damp(it.x, mx, 8, dt), -LANE, LANE); it.y = damp(it.y, my, 8, dt); it.d = damp(it.d, md + 0.3, 6, dt);
      }
      o.position.set(it.x, it.y + Math.sin(this.t * 4 + it.d) * 0.12, -it.d);
      if (Math.abs(it.x - mx) < 0.95 && Math.abs(it.d - md) < 0.9 && Math.abs(it.y - my) < (this.slide > 0 ? 1.4 : 1.25)) {
        this.collect(it);
        it.pool.put(o); this.items.splice(i, 1);
      }
    }
  }
  collect(it) {
    const p = it.obj.position.clone();
    this.combo++; this.comboT = 1.2;
    switch (it.type) {
      case 'heart': this.addFol(3 + Math.min(10, this.combo >> 2), p, '+❤'); sfx.collect(this.combo); this.sparks.emit(p, 6, '#ff5a8a', 2.5, 0.4); this.g.score.likes++; break;
      case 'star': this.addFol(12, p, '+12 ⭐'); sfx.collect(this.combo + 2); this.sparks.emit(p, 8, '#ffd34d', 3, 0.45); break;
      case 'play': this.addFol(30, p, '+30 ▶', true); sfx.big(); this.sparks.emit(p, 10, '#ff3040', 3, 0.5); break;
      case 'hatItem': this.pw.shield = 1; sfx.power(); toast('🎅 Gorro de Natal!<small>Te protege de um susto ou tombo</small>', 2); this.confetti.burst(p, 30, 3, 5); break;
      case 'cane': this.pw.cane = 6; sfx.power(); toast('🍭 Bengala doce!<small>Velocidade turbo e invencível!</small>', 2); this.confetti.burst(p, 30, 3, 5); break;
      case 'viral': this.pw.magnet = 9; sfx.power(); toast('⭐ Viralizou!<small>Os likes vêm até você!</small>', 2); this.confetti.burst(p, 30, 3, 5); break;
    }
  }
  updateObstacles(dt) {
    const mx = this.x, my = this.y, md = this.d;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (o.d < md - 7 || !o.alive && o.gone) { o.pool.put(o.obj); this.obstacles.splice(i, 1); continue; }
      if (o.squash) { o.squash -= dt; o.obj.scale.y = damp(o.obj.scale.y, 0.55, 12, dt); o.obj.scale.x = o.obj.scale.z = damp(o.obj.scale.x, 1.2, 12, dt); if (o.squash <= 0) { o.gone = true; o.alive = false; this.confetti.burst(o.obj.position.clone().setY(0.6), 40, 3, 5); sfx.pop(); } continue; }
      if (!o.alive || this.fall > 0) continue;
      if (Math.abs(o.d - md) > 0.75 || Math.abs(o.x - mx) > o.hw + 0.32) continue;
      // colisão
      if (o.type === 'garland') { if (this.slide > 0) continue; }
      else if (my > o.h - 0.15) continue;
      if (this.inv > 0) continue;
      this.hitObstacle(o);
    }
  }
  hitObstacle(o) {
    if (this.pw.cane > 0 || this.pw.shield > 0) {
      if (this.pw.shield > 0 && this.pw.cane <= 0) { this.pw.shield = 0; toast('🎅 Ufa! O gorro te salvou!', 1.6); }
      o.alive = false; o.gone = true; this.confetti.burst(o.obj.position.clone().setY(0.7), 50, 4, 6); sfx.pop(); this.addFol(15, o.obj.position.clone().setY(1.5), '+15 💥');
      this.inv = 0.5; return;
    }
    this.combo = 0; this.g.score.falls++;
    this.ease = Math.min(0.35, this.ease + 0.1);
    if (o.type === 'garland') { // esbarrou nas luzinhas: cambaleia
      this.maria.play('scare'); this.scareT = 0.7; this.slowT = 0.7; this.inv = 1.0;
      this.sparks.emit(this.maria.root.position.clone().setY(1.8), 16, '#ffd34d', 3, 0.5); sfx.miss(); shake.kick(0.15);
      say(this.maria.head, pick(['Ai, as luzinhas!', 'Opa! 😅', 'Quase!']), { cls: 'maria', offY: 1.1, dur: 1.4 });
      return;
    }
    // tropeça e cai de bunda no presente
    this.fall = 1.65; this.fallY = o.h * 0.55 - 0.72; this.y = 0; this.vy = 0; this.slide = 0;
    this.maria.play('fall'); this.dizzy.group.visible = true;
    o.squash = 1.45; this.x = o.type === 'big' ? this.x : o.x;
    sfx.fall(); shake.kick(0.22);
    this.sparks.emit(o.obj.position.clone().setY(1), 12, '#ffffff', 3, 0.4);
    say(this.maria.head, pick(['Ai, minha bunda! 😂', 'Tá tudo bem, tá gravando!', 'Opa! Vai pro vídeo de erros!', 'Ainda bem que era fofinho!']), { cls: 'maria', offY: 1.2, dur: 1.8 });
  }
  updateCars(dt) {
    const key = this.T.chunks[Math.floor((this.d + 120) / CHUNK)] || this.T.fill;
    const tr = TRAFFIC[key];
    if (!tr || this.braking) return;
    if (Math.random() < dt * 0.9 && this.cars.length < 6) {
      const pool = this.pools.car, obj = pool.get(); obj.visible = true;
      const lane = pick(tr);
      const dir = lane === tr[1] ? 1 : -1;
      obj.position.set(lane, 0, -this.d - 150); obj.rotation.y = dir > 0 ? 0 : Math.PI;
      this.cars.push({ obj, pool, v: dir > 0 ? 16 : -5 });
    }
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i]; c.obj.position.z += c.v * dt;
      if (c.obj.position.z > -this.d + 25 || c.obj.position.z < -this.d - 220) { c.pool.put(c.obj); this.cars.splice(i, 1); }
    }
  }
  updateGrump(dt) {
    const s = this.gState, gr = this.grump;
    if (!s) return;
    s.t += dt;
    gr.update(dt);
    const pz = -this.d;
    if (s.type === 'hide') {
      const dist = pz - s.gz; // positivo = ainda não chegou
      if (s.phase === 'wait' && dist < 15 && this.running) {
        s.phase = 'boo'; s.t = 0;
        gr.play('boo'); sfx.boo(); gr.showMug(false);
        this.talk(gr, 'grump', nextGrumpLine(), { offY: 1.3 });
        const near = Math.abs(this.x - s.side * LANE) < 2.5;
        if (near && this.fall <= 0) {
          if (this.pw.shield > 0) { this.pw.shield = 0; toast('🎅 O gorro te protegeu do susto!', 1.8); this.addFol(50, null, '+50'); }
          else {
            this.maria.play('scare'); this.scareT = 0.8; this.slowT = 0.9; sfx.scream(); shake.kick(0.4); this.g.score.scares++;
            say(this.maria.head, pick(['AAAAAH!! 😱', 'SOCORRO!', 'QUE SUSTO!!', 'AI MEU DEUS!']), { cls: 'maria', offY: 1.25, dur: 1.4, big: true });
            this.addFol(40, null, '+40 📈 susto viral!');
          }
        } else { setTimeout(() => toast('😎 Ufa! Passou longe!<small>+60</small>', 1.4), 250); this.addFol(60, null, null); }
      }
      if (s.phase === 'boo') {
        const tx = s.side * 3.4; gr.root.position.x = damp(gr.root.position.x, tx, 10, dt);
        gr.root.rotation.y = damp(gr.root.rotation.y, 0, 8, dt);
        if (s.t > 0.8) { gr.play('grumble'); s.phase = 'after'; }
      }
      if (s.phase === 'after' && dist < -14) { s.coverPool.put(s.cov); gr.root.visible = false; this.gState = null; }
      if (s.phase === 'wait' && dist < -20) { s.coverPool.put(s.cov); gr.root.visible = false; this.gState = null; }
    } else if (s.type === 'throw') {
      const gz = pz - s.off;
      if (s.phase === 'in') { s.gx = damp(s.gx, s.side * 4.8, 3, dt); if (s.t > 1.2) { s.phase = 'throw'; s.t = 0; gr.play('throw'); } }
      else if (s.phase === 'throw') {
        if (s.t > 0.85 && s.thrown < s.n) {
          s.t = 0; s.thrown++;
          const lane = s.thrown === 1 ? Math.round(this.lane) : randi(-1, 1);
          const o = this.gift(lane, this.d + s.off - 2);
          o.alive = false; o.flyT = 0; o.fromX = gr.root.position.x; o.obj.position.set(o.fromX, 2.6, gz);
          this.flyers.push(o);
          sfx.whoosh();
        }
        if (s.thrown >= s.n && s.t > 0.6) { s.phase = 'out'; s.t = 0; gr.play('run'); }
      } else if (s.phase === 'out') {
        s.gx = damp(s.gx, s.side * 16, 2, dt);
        if (s.t > 2.5) { gr.root.visible = false; this.gState = null; }
      }
      gr.root.position.set(s.gx, 0.1, gz);
      gr.root.rotation.y = s.phase === 'out' ? (s.side > 0 ? -Math.PI / 2 : Math.PI / 2) : (s.side > 0 ? -0.6 : 0.6);
    } else if (s.type === 'flee') {
      gr.root.position.x = damp(gr.root.position.x, s.side * 18, 2, dt);
      gr.root.position.z -= this.speed * dt * 0.9;
      if (s.t > 3) { gr.root.visible = false; this.gState = null; }
    }
    // presentes voando
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const o = this.flyers[i]; o.flyT += dt / 0.7;
      const t = Math.min(1, o.flyT);
      o.obj.position.x = lerp(o.fromX, o.x, t); o.obj.position.y = 2.6 * (1 - t) + Math.sin(t * Math.PI) * 2.5; o.obj.position.z = -o.d;
      o.obj.rotation.x = t * 6;
      if (t >= 1) { o.obj.rotation.x = 0; o.obj.position.y = 0; o.alive = true; this.flyers.splice(i, 1); this.sparks.emit(o.obj.position.clone().setY(0.3), 8, '#ffffff', 2, 0.3); }
    }
  }
  updateDog(dt) {
    const s = this.dState, dg = this.dog;
    if (!s) return;
    dg.update(dt);
    const pz = -this.d;
    if (s.type === 'static') {
      if (!s.done && pz < s.dz + 0.5) {
        s.done = true;
        dg.doBark(); sfx.bark(); dg.play('jump');
        const near = Math.abs(this.x - s.side * LANE) < 1.3;
        if (near) { this.addFol(150, dg.root.position.clone().setY(1.8), '+150 🐶 carinho!', true); this.sparks.emit(dg.root.position.clone().setY(1), 14, '#ff5a8a', 3, 0.6); this.g.score.caramelo++; this.talk(dg, 'dog', 'AU AU! Feliz Natal, Maria! 🐶', { offY: 0.9 }); }
        else { this.addFol(30, dg.root.position.clone().setY(1.8), '+30 🐶'); say(dg.head, 'AU AU! 🐶', { cls: 'friend', offY: 0.9 }); }
      }
      if (pz < s.dz - 18) { dg.root.visible = false; this.dState = null; }
    } else if (s.type === 'run') {
      s.t += dt;
      const tx = (this.lane >= 1 ? -1 : 1) * 3.7;
      dg.root.position.x = damp(dg.root.position.x, tx, 3, dt);
      dg.root.position.z = damp(dg.root.position.z, pz - 1.2, 4, dt);
      dg.root.rotation.y = Math.PI;
      if (s.t > 2 && !s.grumped && this.d > s.end - 90) { // o vilão aparece… e o Caramelo espanta!
        s.grumped = true; s.gt = 0;
        this.grump.root.visible = true; this.grump.showMug(true);
        this.grump.root.position.set(4.4 * Math.sign(tx), 0.1, pz - 16); this.grump.root.rotation.y = 0; this.grump.play('boo');
        this.gState = null; sfx.boo();
        this.talk(this.grump, 'grump', nextGrumpLine(), { offY: 1.3 });
      }
      if (s.grumped && s.gt !== undefined) {
        s.gt += dt;
        if (s.gt > 0.25 && !s.barked) { s.barked = true; dg.doBark(); sfx.bark(); setTimeout(() => sfx.bark(), 250); this.talk(dg, 'dog', 'AU AU AU AU!! 🐶💢', { offY: 0.9, big: true, slow: 0.8 }); }
        if (s.gt > 1.0 && !s.fled) {
          s.fled = true; this.grump.play('run'); sfx.scream();
          this.gState = { type: 'flee', side: Math.sign(tx) || 1, t: 0 };
          setTimeout(() => say(this.maria.head, 'Valeu, Caramelo!! 💖', { cls: 'maria', offY: 1.1, dur: 1.8 }), 600);
          this.addFol(200, null, null); toast('🐶 Caramelo espantou o Rabugento!<small>+200 seguidores</small>', 2);
          this.g.score.caramelo++;
        }
        if (s.gt < 1.0) this.grump.root.position.z = pz - Math.max(6, 16 - s.gt * 10);
      }
      if (Math.random() < dt * 0.4) { dg.doBark(); }
      if (this.d > s.end) { s.type = 'leave'; s.t = 0; say(dg.head, 'Au! Até o show! 🐶', { cls: 'friend', dur: 1.5, offY: 0.9 }); }
    } else if (s.type === 'leave') {
      s.t += dt; dg.root.position.x = damp(dg.root.position.x, 12, 1.5, dt); dg.root.position.z -= this.speed * 0.7 * dt;
      if (s.t > 2.5) { dg.root.visible = false; this.dState = null; }
    }
  }
  updateFriends(dt) {
    if (this.duda.root.visible) {
      this.duda.update(dt);
      const dz = this.duda.root.position.z;
      if (this.dudaEv && !this.dudaEv.said && -this.d < dz + 24) { this.dudaEv.said = true; this.talk(this.duda, 'duda', 'Feliz Natal, Maria!! 🎄', { offY: 1.1 }); this.addFol(50, null, null); setTimeout(() => say(this.maria.head, 'Valeu, Duda!! 💖', { cls: 'maria', offY: 1.1 }), 1800); }
      if (-this.d < dz - 15) this.duda.root.visible = false;
    }
    if (this.noel.visible) {
      this.noelArm.rotation.z = 2.4 + Math.sin(this.t * 9) * 0.4;
      if (-this.d < this.noel.position.z - 30) this.noel.visible = false;
    }
  }
  updateCamera(dt, snap = false) {
    const cam = this.g.camera, m = this.maria.root.position;
    const a = innerWidth / innerHeight, portrait = a < 1;
    const back = portrait ? 8.6 : 6.6, up = portrait ? 4.6 : 3.7, fov = portrait ? 72 : 60;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const tx = this.x * (portrait ? 0.45 : 0.6);
    const ty = up + this.y * 0.35 + (this.fall > 0 ? -0.6 : 0);
    const tz = m.z + back - (this.fall > 0 ? 1.8 : 0);
    if (snap) cam.position.set(tx, ty, tz);
    else { cam.position.x = damp(cam.position.x, tx, 6, dt); cam.position.y = damp(cam.position.y, ty, 6, dt); cam.position.z = damp(cam.position.z, tz, 12, dt); }
    cam.rotation.set(0, 0, 0);
    cam.lookAt(this.x * 0.5, 1.3 + this.y * 0.3, m.z - 7);
    // céu, mar e sol seguem a câmera
    this.sky.position.copy(cam.position); this.stars.position.copy(cam.position); this.clouds.position.set(cam.position.x, 0, cam.position.z);
    this.sea.position.z = m.z; this.groundFar.position.z = m.z;
    const sp = new THREE.Vector3(70, this.skyCfg.moon ? 40 + (this.skyCfg.f - 3) * 14 : 30 - this.skyCfg.f * 7, -230).add(cam.position);
    this.sunDisc.position.copy(sp); this.sunDisc.lookAt(cam.position); this.sunGlow.position.copy(sp);
    this.sun.position.set(m.x - 6, 12, m.z + 6); this.sun.target.position.set(m.x, 0, m.z - 4);
  }

  // ---------- Fim de trecho ----------
  async finishTrecho() {
    this.running = false;
    if (this.T.end) return this.arrive();
    this.maria.play('cheer');
    sfx.big(); this.confetti.burst(this.maria.root.position.clone().setY(2), 60, 4, 6);
    say(this.maria.head, pick(['Uhuuul! 🎉', 'Próxima parada!', 'Tá ficando lindo o vídeo!']), { cls: 'maria', offY: 1.1, dur: 1.5 });
    await wait(1300);
    await fadeTo(1, 500);
    await this.setupTrecho(this.idx + 1);
  }
  async arrive() { // freada com estilo na frente do Rebouças
    const m = this.maria;
    this.braking = true;
    sfx.brake(); stopSong(1.2);
    const start = this.d;
    cine(true);
    const t0 = performance.now();
    await new Promise(res => {
      const step = () => {
        const t = (performance.now() - t0) / 1000;
        if (t < 1.1) { m.root.rotation.y = Math.PI + Math.min(1, t / 0.5) * Math.PI * 0.5; this.sparks.emit(m.root.position.clone().add(new THREE.Vector3(rand(-0.4, 0.4), 0.1, 0)), 3, '#ffd34d', 3, 0.4); requestAnimationFrame(step); }
        else res();
      };
      step();
    });
    m.root.rotation.y = 0; m.play('cheer');
    say(m.head, 'Cheguei!! ✨', { cls: 'maria', offY: 1.15 });
    sfx.applause(2, 0.3);
    this.confetti.burst(m.root.position.clone().setY(2.5), 90, 5, 7);
    this.camOrbit = 0;
    this.updateCamera = (dt) => { // câmera gira até a frente dela, com o ginásio ao fundo
      const cam = this.g.camera; this.camOrbit = Math.min(1, this.camOrbit + dt * 0.5);
      const k = this.camOrbit * this.camOrbit * (3 - 2 * this.camOrbit);
      const p = m.root.position;
      cam.position.set(p.x + 2.2 * k, lerp(4.2, 2.0, k), p.z + lerp(8, 5.2, k));
      cam.lookAt(p.x, lerp(1.3, 2.2, k), p.z - 6 * k);
      this.sky.position.copy(cam.position); this.stars.position.copy(cam.position);
    };
    await wait(1500);
    // mini-cena: a Fefe sai correndo do portão
    const f = this.fefe, p = m.root.position;
    f.root.visible = true; f.root.position.set(p.x + 2.5, 0, p.z - 13); f.play('run');
    this.talk(f, 'fefe', 'MARIAAA!! 💖', { offY: 1.25, big: true, slow: 0 });
    sfx.collect?.(6);
    const tgt = new THREE.Vector3(p.x + 0.64, 0, p.z);
    this.camOrbit = 0;
    this.updateCamera = (dt) => {
      const cam = this.g.camera; this.camOrbit = Math.min(1, this.camOrbit + dt * 0.35);
      const k = this.camOrbit * this.camOrbit * (3 - 2 * this.camOrbit);
      const port = innerWidth < innerHeight, cx = (p.x + f.root.position.x) / 2, cz = (p.z + f.root.position.z) / 2;
      cam.position.set(cx + lerp(2.2, 0.6, k), lerp(2.0, 1.7, k), cz + lerp(5.2, port ? 5.2 : 3.9, k));
      cam.lookAt(cx, lerp(2.0, 1.2, k), cz - lerp(4, 0, k));
      this.sky.position.copy(cam.position); this.stars.position.copy(cam.position); this.clouds.position.set(cam.position.x, 0, cam.position.z);
    };
    await new Promise(res => { this.fefeRun = { target: tgt, res }; });
    // o abraço!
    // abraço de lado, as duas viradas para a câmera (braço por cima do ombro, cabeça encostada) — fica claro que é abraço
    f.root.position.copy(tgt);
    m.root.rotation.y = 0.28; f.root.rotation.y = -0.28;
    m.sideDir = 1; m.sideTilt = 0.32; f.sideDir = -1; f.sideTilt = 0.36;
    m.play('side'); f.play('side');
    this.hugBounce = 0;
    say(m.head, 'FEFE!! 💖', { cls: 'maria', offY: 1.85, big: true }); // acima do balão da Fefe (cabeças juntas no abraço)
    sfx.applause(2, 0.3); sfx.ding();
    const mid = new THREE.Vector3(p.x + 0.35, 1.9, p.z);
    for (let i = 0; i < 7; i++) setTimeout(() => { popText(mid.clone().add(new THREE.Vector3(rand(-0.8, 0.8), rand(0, 0.8), 0)), pick(['💖', '💕', '💗']), true, 0.2); this.sparks.emit(mid, 6, '#ff5a8a', 2.5, 0.6); }, i * 260);
    this.g.score.followers += 200; setFollowers(this.g.score.followers, true);
    await wait(3200);
    say(f.head, 'Bora pro show, amiga! ✨', { cls: 'fefe', offY: 1.25 });
    f.play('cheer'); m.play('cheer');
    await wait(2200);
    cine(false);
    await fadeTo(1, 700);
    this.g.goto('queue');
  }
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
