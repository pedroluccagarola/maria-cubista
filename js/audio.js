// Áudio 100% gerado em código (Web Audio). Melodias de domínio público:
// Jingle Bells (J. Pierpont, 1857), We Wish You a Merry Christmas (trad.), Deck the Halls (trad.),
// O Tannenbaum (trad.), Drunken Sailor (trad.), Noite Feliz / Silent Night (F. Gruber, 1818).

let ctx = null, master, musicBus, sfxBus, trackBus, noiseBuf, wheelGain, wheelFilter;
let muted = false;
try { muted = localStorage.getItem('mc_mute') === '1'; } catch (e) { }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  musicBus = ctx.createGain(); musicBus.gain.value = 0.42;
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8;
  trackBus = ctx.createGain(); trackBus.gain.value = 1; // músicas gravadas (mp3) do show
  musicBus.connect(comp); sfxBus.connect(comp); trackBus.connect(comp); comp.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Rodinhas do patins: ruído contínuo filtrado
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  wheelFilter = ctx.createBiquadFilter(); wheelFilter.type = 'bandpass'; wheelFilter.frequency.value = 700; wheelFilter.Q.value = 0.8;
  wheelGain = ctx.createGain(); wheelGain.gain.value = 0;
  n.connect(wheelFilter); wheelFilter.connect(wheelGain); wheelGain.connect(sfxBus); n.start();
  setInterval(tick, 25);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
}
export const audioTime = () => ctx ? ctx.currentTime : performance.now() / 1000;
// atraso real até o som sair no alto-falante (no celular costuma ser maior)
export const outputLatency = () => ctx ? (ctx.outputLatency || 0) + (ctx.baseLatency || 0) : 0;

// ---------- Músicas gravadas do show (mp3 + mapa de batidas em JSON) ----------
const tracks = {}, playing = new Set();
const TRACK_TARGET_DB = -26; // ≈ volume da música gerada do jogo (medido: −26,5 a −28 dB)
export function loadTrack(name) { // pré-carrega e decodifica; resolve com null se faltar o arquivo
  if (tracks[name]) return tracks[name];
  return (tracks[name] = (async () => {
    const [ab, map] = await Promise.all([
      fetch(`audio/${name}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }),
      fetch(`audio/${name}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    ]);
    const dc = ctx || new OfflineAudioContext(2, 1, 44100);
    const buffer = await new Promise((res, rej) => dc.decodeAudioData(ab, res, rej));
    // nivela o volume: mede o RMS do trecho usado e ajusta para ficar igual à música do jogo
    const seg = map.trecho, sr = buffer.sampleRate, i0 = Math.floor(seg.inicio * sr), i1 = Math.min(buffer.length, Math.floor(seg.fim * sr));
    let e = 0, n = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = i0; i < i1; i += 4) { e += d[i] * d[i]; n++; } }
    const rmsDb = 10 * Math.log10(e / (n || 1) + 1e-12);
    const gain = Math.min(1, Math.pow(10, (TRACK_TARGET_DB - rmsDb) / 20));
    return { name, buffer, map, gain, rmsDb };
  })().catch(e => { console.warn("[música] sem", name, "— usando a música gerada", e); return null; }));
}
// toca um trecho [from, from + dur] do mp3 começando no tempo "when" do AudioContext, com fades
export function playTrack(tr, when, from, dur, { fadeIn = 1.2, fadeOut = 1.6, vol = 1 } = {}) {
  if (!ctx || !tr) return null;
  const src = ctx.createBufferSource(); src.buffer = tr.buffer;
  const g = ctx.createGain(); src.connect(g); g.connect(trackBus);
  g.gain.setValueAtTime(0.0001, when);
  vol *= tr.gain ?? 0.5;
  g.gain.linearRampToValueAtTime(vol, when + fadeIn);
  g.gain.setValueAtTime(vol, when + dur - fadeOut);
  g.gain.linearRampToValueAtTime(0.0001, when + dur);
  src.start(when, from, dur + 0.05);
  const h = { src, g }; playing.add(h); src.onended = () => { playing.delete(h); g.disconnect(); };
  return h;
}
export function stopTracks(fade = 0.6) {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const h of playing) { h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.linearRampToValueAtTime(0.0001, t + fade); try { h.src.stop(t + fade + 0.05); } catch (e) { } }
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('mc_mute', muted ? '1' : '0'); } catch (e) { }
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
  return muted;
}

// ---------- Notas ----------
const NOTE_IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function midi(n) { const m = /^([A-G][#b]?)(-?\d)$/.exec(n); return NOTE_IDX[m[1]] + (+m[2] + 1) * 12; }
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function parse(str) { // "E5 1, E5 1, R 2"
  return str.trim().split(/[,|\n]+/).map(s => s.trim()).filter(Boolean).map(t => { const [n, d] = t.split(/\s+/); return [n, +d]; });
}
const CHORDS = {
  C: [0, 4, 7], Cmaj7: [0, 4, 7, 11], F: [5, 9, 12], G: [7, 11, 14], G7: [7, 11, 14, 17], D7: [2, 6, 9, 12], D: [2, 6, 9], Am: [9, 12, 16], Dm: [2, 5, 9], E7: [4, 8, 11, 14], Em: [4, 7, 11],
  A7: [9, 13, 16], Bb: [10, 14, 17], E5: [4, 11, 16], A5: [9, 16, 21], G5: [7, 14, 19], D5: [2, 9, 14], C5: [0, 7, 12], Fmaj7: [5, 9, 12, 16], Am7: [9, 12, 16, 19],
};

// ---------- Músicas ----------
const SONGS = {
  jingle: {
    bpm: 150, bar: 4, style: 'jingle', lead: 'square', transpose: 0,
    mel: `E5 1,E5 1,E5 2|E5 1,E5 1,E5 2|E5 1,G5 1,C5 1.5,D5 .5|E5 4|F5 1,F5 1,F5 1.5,F5 .5|F5 1,E5 1,E5 1,E5 .5,E5 .5|E5 1,D5 1,D5 1,E5 1|D5 2,G5 2|
          E5 1,E5 1,E5 2|E5 1,E5 1,E5 2|E5 1,G5 1,C5 1.5,D5 .5|E5 4|F5 1,F5 1,F5 1.5,F5 .5|F5 1,E5 1,E5 1,E5 .5,E5 .5|G5 1,G5 1,F5 1,D5 1|C5 4`,
    chords: 'C C C C F C D7 G C C C C F C G7 C',
  },
  deck: {
    bpm: 132, bar: 4, style: 'jingle', lead: 'square', transpose: 12,
    mel: `G4 1.5,F4 .5,E4 1,D4 1|C4 1,D4 1,E4 1,C4 1|D4 .5,E4 .5,F4 .5,D4 .5,E4 1.5,D4 .5|C4 1,B3 1,C4 2|
          G4 1.5,F4 .5,E4 1,D4 1|C4 1,D4 1,E4 1,C4 1|D4 .5,E4 .5,F4 .5,D4 .5,E4 1.5,D4 .5|C4 1,B3 1,C4 2|
          D4 1.5,E4 .5,F4 1,D4 1|E4 1.5,F4 .5,G4 1,D4 1|E4 .5,F#4 .5,G4 1,A4 .5,B4 .5,C5 1|B4 1,A4 1,G4 2|
          G4 1.5,F4 .5,E4 1,D4 1|C4 1,D4 1,E4 1,C4 1|A4 .5,A4 .5,A4 .5,A4 .5,G4 1.5,F4 .5|E4 1,D4 1,C4 2`,
    chords: 'C C G C C C G C G C D G C C F C',
  },
  wish: {
    bpm: 168, bar: 3, style: 'waltz', lead: 'triangle', transpose: 0,
    mel: `R 2,G4 1|C5 1,C5 .5,D5 .5,C5 .5,B4 .5|A4 1,A4 1,A4 1|D5 1,D5 .5,E5 .5,D5 .5,C5 .5|B4 1,G4 1,G4 1|
          E5 1,E5 .5,F5 .5,E5 .5,D5 .5|C5 1,A4 1,G4 .5,G4 .5|A4 1,D5 1,B4 1|C5 2,G4 1|
          C5 1,C5 1,C5 1|B4 2,B4 1|C5 1,B4 1,A4 1|G4 2,D5 1|E5 1,D5 1,C5 1|G5 1,G4 1,G4 .5,G4 .5|A4 1,D5 1,B4 1|C5 3`,
    chords: 'C C F D G E7 Am F C C G Am G C C G C',
  },
  tannen: {
    bpm: 96, bar: 3, style: 'waltz', lead: 'triangle', transpose: 0,
    mel: `R 2,G4 1|C5 .75,C5 .25,C5 1.5,D5 .5|E5 .75,E5 .25,E5 1.5,E5 .5|D5 .5,E5 .5,F5 1,B4 1|D5 1,C5 1,R 1|
          G5 .5,G5 .5,E5 .5,A5 1.5|G5 .5,G5 .5,F5 .5,F5 1.5|F5 .5,F5 .5,D5 .5,G5 1.5|F5 .5,F5 .5,E5 .5,E5 1,G4 .5|
          C5 .75,C5 .25,C5 1.5,D5 .5|E5 .75,E5 .25,E5 1.5,E5 .5|D5 .5,E5 .5,F5 1,B4 1|D5 1,C5 2`,
    chords: 'C C C G C C G G C C C G C',
  },
  sailor: {
    bpm: 140, bar: 4, style: 'pirate', lead: 'sawtooth', transpose: 0,
    mel: `A4 1,A4 .5,A4 .5,A4 1,A4 .5,A4 .5|A4 1,D4 1,F4 1,A4 1|G4 1,G4 .5,G4 .5,G4 1,G4 .5,G4 .5|G4 1,C4 1,E4 1,G4 1|
          A4 1,A4 .5,A4 .5,A4 1,A4 .5,A4 .5|A4 1,B4 1,C5 1,D5 1|C5 1,A4 1,G4 1,E4 1|D4 2,D4 2`,
    chords: 'Dm Dm C C Dm Dm C Dm',
  },
  rock: { // riff original
    bpm: 132, bar: 4, style: 'rock', lead: 'sawtooth', transpose: 0,
    mel: `E5 .5,E5 .5,G5 .5,E5 .5,A5 1,G5 1|E5 .5,E5 .5,G5 .5,E5 .5,B4 1,D5 1|E5 .5,E5 .5,G5 .5,E5 .5,A5 1,C6 .5,B5 .5|A5 1,G5 1,E5 2|
          E5 .5,E5 .5,G5 .5,E5 .5,A5 1,G5 1|E5 .5,E5 .5,G5 .5,E5 .5,B4 1,D5 1|G5 1,A5 1,B5 1,D6 1|E6 4`,
    chords: 'E5 E5 A5 G5 E5 E5 D5 E5',
  },
  pop: { // groove original
    bpm: 116, bar: 4, style: 'pop', lead: 'square', transpose: 0,
    mel: `R .5,A4 .5,C5 .5,A4 .5,D5 1,C5 .5,A4 .5|R .5,G4 .5,A4 .5,C5 .5,A4 2|R .5,A4 .5,C5 .5,E5 .5,D5 1,C5 .5,A4 .5|G4 1,A4 .5,C5 .5,A4 2|
          E5 .5,E5 .5,D5 .5,C5 .5,D5 1,E5 1|C5 .5,A4 .5,G4 .5,A4 .5,C5 2|E5 .5,E5 .5,D5 .5,C5 .5,D5 .5,E5 .5,G5 1|A5 2,R 2`,
    chords: 'Am7 Am7 Dm Em Am7 Fmaj7 Dm Am7',
  },
  silent: {
    bpm: 84, bar: 6, style: 'ballad', lead: 'sine', transpose: 0,
    mel: `G4 1.5,A4 .5,G4 1,E4 3|G4 1.5,A4 .5,G4 1,E4 3|D5 2,D5 1,B4 3|C5 2,C5 1,G4 3|A4 2,A4 1,C5 1.5,B4 .5,A4 1|G4 1.5,A4 .5,G4 1,E4 3|
          A4 2,A4 1,C5 1.5,B4 .5,A4 1|G4 1.5,A4 .5,G4 1,E4 3|D5 2,D5 1,F5 1.5,D5 .5,B4 1|C5 3,E5 3|C5 1.5,G4 .5,E4 1,G4 1.5,F4 .5,D4 1|C4 6`,
    chords: 'C C G C F C F C G C C C',
  },
};
for (const k in SONGS) {
  const s = SONGS[k];
  s.notes = []; let t = 0;
  for (const [n, d] of parse(s.mel)) { if (n !== 'R') s.notes.push({ t, d, m: midi(n) + (s.transpose || 0) }); t += d; }
  s.length = Math.ceil(t / s.bar) * s.bar;
  s.chordList = s.chords.split(/\s+/);
}
export const SONG_INFO = SONGS;

// ---------- Instrumentos ----------
function env(g, t, a, peak, dec, sus, rel, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(peak * sus, 0.0001), t + a + dec);
  g.gain.setValueAtTime(Math.max(peak * sus, 0.0001), t + dur);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
}
function osc(type, f, t, dur, vol, out, { a = 0.01, dec = 0.1, sus = 0.6, rel = 0.12, cutoff = 0, detune = 0, vib = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  const g = ctx.createGain(); env(g, t, a, vol, dec, sus, rel, dur);
  let node = o;
  if (cutoff) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cutoff; o.connect(f2); node = f2; }
  if (vib) { const l = ctx.createOscillator(); l.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + rel + 0.05); }
  node.connect(g); g.connect(out);
  o.start(t); o.stop(t + dur + rel + 0.05);
  return o;
}
function noise(t, dur, vol, out, { type = 'highpass', f = 6000, q = 0.7, a = 0.002, rel = 0.05, rate = 1 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rate;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur + rel);
  s.connect(fl); fl.connect(g); g.connect(out);
  s.start(t, Math.random() * 1.5); s.stop(t + a + dur + rel + 0.05);
  return fl;
}
function kick(t, v = 0.9, out = musicBus) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
}
const snare = (t, v = 0.35) => { noise(t, 0.09, v, musicBus, { type: 'bandpass', f: 1900, q: 0.6 }); osc('triangle', 190, t, 0.05, v * 0.6, musicBus, { dec: 0.05, sus: 0.1, rel: 0.05 }); };
const hat = (t, v = 0.12) => noise(t, 0.02, v, musicBus, { f: 8000, rel: 0.03 });
const sleigh = (t, v = 0.13) => { for (let i = 0; i < 3; i++) noise(t + i * 0.018, 0.03, v, musicBus, { type: 'bandpass', f: 8500 + i * 900, q: 3, rel: 0.06 }); };
function bell(f, t, v = 0.18, out = musicBus, len = 1.2) {
  osc('sine', f, t, 0.02, v, out, { a: 0.003, dec: len, sus: 0.001, rel: 0.2 });
  osc('sine', f * 2.76, t, 0.01, v * 0.35, out, { a: 0.002, dec: len * 0.4, sus: 0.001, rel: 0.1 });
  osc('sine', f * 5.4, t, 0.01, v * 0.12, out, { a: 0.002, dec: len * 0.2, sus: 0.001, rel: 0.05 });
}

// ---------- Sequenciador ----------
let cur = null; // { song, start, pos(beat agendado), gainNode, loop, speed }
let pending = [];
const LOOKAHEAD = 0.2;

export function playSong(name, { loop = true, fade = 0.6, at = 0, rate = 1, vol = 1 } = {}) {
  if (!ctx) return null;
  stopSong(fade);
  const song = SONGS[name];
  const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(musicBus);
  const start = ctx.currentTime + 0.12 + at;
  g.gain.setValueAtTime(0.0001, start - 0.05); g.gain.exponentialRampToValueAtTime(vol, start + 0.25);
  cur = { song, name, start, next: 0, out: g, loop, spb: 60 / (song.bpm * rate), idx: 0, chordBeat: 0, loopN: 0 };
  return cur;
}
export function stopSong(fade = 0.5) {
  if (!cur || !ctx) { cur = null; return; }
  const g = cur.out; const t = ctx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value || 0.0001, t); g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
  setTimeout(() => g.disconnect(), (fade + 0.3) * 1000);
  cur = null;
}
export function songClock() { return cur ? { start: cur.start, spb: cur.spb, song: cur.song } : null; }

function tick() {
  if (!cur || !ctx) return;
  const now = ctx.currentTime, s = cur.song, spb = cur.spb;
  const horizon = now + LOOKAHEAD;
  // agenda batidas em passos de meia batida
  while (true) {
    const beatAbs = cur.next;
    const loopIdx = Math.floor(beatAbs / s.length);
    if (!cur.loop && loopIdx > 0) { const c = cur; setTimeout(() => { if (cur === c) stopSong(1.5); }, 500); return; }
    const t = cur.start + beatAbs * spb;
    if (t > horizon) break;
    scheduleStep(s, beatAbs % s.length, t, spb, cur.out);
    cur.next += 0.5;
  }
}
function chordAt(s, beat) { return CHORDS[s.chordList[Math.floor(beat / s.bar) % s.chordList.length]] || CHORDS.C; }
function scheduleStep(s, b, t, spb, out) {
  // melodia
  for (const n of s.notes) {
    if (n.t >= b && n.t < b + 0.5) {
      const tt = t + (n.t - b) * spb, dur = n.d * spb * 0.9, f = hz(n.m);
      if (s.style === 'ballad') {
        osc('sine', f, tt, dur, 0.22, out, { a: 0.06, dec: 0.4, sus: 0.7, rel: 0.6, vib: 3 });
        bell(f * 2, tt, 0.06, out, 1.8);
      } else if (s.style === 'rock') {
        osc('sawtooth', f, tt, dur, 0.12, out, { a: 0.005, dec: 0.1, sus: 0.7, rel: 0.08, cutoff: 2600, vib: 4 });
        osc('square', f / 2, tt, dur, 0.07, out, { a: 0.005, dec: 0.1, sus: 0.6, rel: 0.06, cutoff: 1800 });
      } else if (s.style === 'pirate') {
        osc('sawtooth', f, tt, dur, 0.1, out, { a: 0.02, dec: 0.1, sus: 0.6, rel: 0.1, cutoff: 1900, vib: 6 });
        osc('triangle', f * 2, tt, dur, 0.08, out, { a: 0.01, dec: 0.1, sus: 0.5, rel: 0.1 });
      } else {
        osc(s.lead || 'square', f, tt, dur, s.lead === 'square' ? 0.085 : 0.16, out, { a: 0.008, dec: 0.12, sus: 0.55, rel: 0.1, cutoff: 3600 });
        bell(f * 2, tt, 0.045, out, 0.5);
      }
    }
  }
  const beatInBar = b % s.bar, whole = Math.abs(beatInBar - Math.round(beatInBar)) < 0.01;
  const ch = chordAt(s, b);
  const root = 48 + ch[0];
  // acompanhamento por estilo
  if (s.style === 'jingle') {
    if (whole) {
      if (beatInBar % 2 === 0) { kick(t, 0.7, out); osc('triangle', hz(root - 12 + (beatInBar === 2 ? 7 : 0)), t, spb * 0.8, 0.28, out, { sus: 0.5 }); }
      else { snare(t, 0.16); ch.forEach(i => osc('triangle', hz(60 + i), t, spb * 0.4, 0.05, out, { sus: 0.3 })); }
    }
    sleigh(t, whole ? 0.12 : 0.07);
  } else if (s.style === 'waltz') {
    if (whole) {
      if (beatInBar === 0) { kick(t, 0.45, out); osc('triangle', hz(root - 12), t, spb * 0.9, 0.3, out, { sus: 0.5 }); }
      else ch.forEach(i => osc('triangle', hz(60 + i), t, spb * 0.35, 0.05, out, { sus: 0.3 }));
      if (beatInBar === 0) bell(hz(72 + ch[0]), t, 0.05, out, 1.5);
    }
  } else if (s.style === 'pirate') {
    if (whole) {
      osc('triangle', hz(root - 12 + (beatInBar % 2 ? 7 : 0)), t, spb * 0.7, 0.32, out, { sus: 0.4 });
      if (beatInBar % 2 === 0) kick(t, 0.6, out); else { snare(t, 0.12); ch.forEach(i => osc('square', hz(60 + i), t, spb * 0.2, 0.025, out, { sus: 0.2, cutoff: 1500 })); }
    } else hat(t, 0.06);
  } else if (s.style === 'rock') {
    osc('sawtooth', hz(root - 12), t, spb * 0.4, 0.14, out, { sus: 0.6, cutoff: 900 });
    osc('sawtooth', hz(root - 5), t, spb * 0.4, 0.08, out, { sus: 0.6, cutoff: 900 });
    if (whole) { if (beatInBar % 2 === 0) kick(t, 0.9, out); else snare(t, 0.4); }
    hat(t, 0.08);
  } else if (s.style === 'pop') {
    if (whole) { kick(t, 0.85, out); if (beatInBar % 2 === 1) snare(t, 0.25); }
    else hat(t, 0.13);
    osc('square', hz(root - 12 + (whole ? 0 : 12)), t, spb * 0.35, 0.09, out, { sus: 0.4, cutoff: 1100 });
    if (whole && beatInBar === 0) ch.forEach(i => osc('sawtooth', hz(60 + i), t, spb * 3.6, 0.025, out, { a: 0.1, sus: 0.8, cutoff: 1800, detune: 7 }));
  } else if (s.style === 'ballad') {
    if (whole && beatInBar === 0) {
      ch.forEach((i, k) => { osc('sawtooth', hz(60 + i), t, spb * s.bar, 0.025, out, { a: 0.8, dec: 0.5, sus: 0.8, rel: 1.2, cutoff: 900, detune: k * 5 - 5 }); });
      osc('sine', hz(root - 12), t, spb * s.bar, 0.18, out, { a: 0.3, sus: 0.8, rel: 1 });
    }
    if (whole) bell(hz(72 + ch[Math.floor(beatInBar) % ch.length]), t, 0.035, out, 2);
  }
}

// ---------- Efeitos sonoros ----------
function S() { return ctx && !muted; }
export const sfx = {
  wheels(speed, ground) {
    if (!ctx) return;
    const v = ground ? Math.min(0.22, speed * 0.011) : 0;
    wheelGain.gain.setTargetAtTime(v, ctx.currentTime, 0.06);
    wheelFilter.frequency.setTargetAtTime(400 + speed * 40, ctx.currentTime, 0.1);
  },
  jump() { if (!S()) return; const t = ctx.currentTime; const o = osc('square', 300, t, 0.12, 0.12, sfxBus, { sus: 0.5, cutoff: 2500 }); o.frequency.exponentialRampToValueAtTime(820, t + 0.15); },
  land() { if (!S()) return; const t = ctx.currentTime; noise(t, 0.04, 0.2, sfxBus, { type: 'lowpass', f: 900 }); },
  slide() { if (!S()) return; const t = ctx.currentTime; noise(t, 0.3, 0.18, sfxBus, { type: 'bandpass', f: 2200, q: 1.5 }); },
  lane() { if (!S()) return; const t = ctx.currentTime; noise(t, 0.07, 0.12, sfxBus, { type: 'bandpass', f: 3200, q: 2 }); },
  collect(n = 0) {
    if (!S()) return; const t = ctx.currentTime;
    const base = [76, 79, 83, 84, 88, 91][Math.min(5, n % 6)];
    bell(hz(base), t, 0.16, sfxBus, 0.4); bell(hz(base + 7), t + 0.06, 0.12, sfxBus, 0.5);
  },
  big() { if (!S()) return; const t = ctx.currentTime;[72, 76, 79, 84, 88].forEach((m, i) => bell(hz(m), t + i * 0.06, 0.15, sfxBus, 0.8)); },
  power() { if (!S()) return; const t = ctx.currentTime; for (let i = 0; i < 8; i++) osc('square', hz(64 + i * 3), t + i * 0.04, 0.05, 0.07, sfxBus, { sus: 0.4, cutoff: 3000 }); },
  scream() {
    if (!S()) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.12); o.frequency.exponentialRampToValueAtTime(700, t + 0.7);
    const l = ctx.createOscillator(); l.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 950; f1.Q.value = 4;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1500; f2.Q.value = 5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.04); g.gain.setValueAtTime(0.6, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(sfxBus);
    o.start(t); l.start(t); o.stop(t + 0.85); l.stop(t + 0.85);
  },
  boo() { if (!S()) return; const t = ctx.currentTime; const o = osc('sawtooth', 160, t, 0.35, 0.3, sfxBus, { sus: 0.7, cutoff: 700 }); o.frequency.exponentialRampToValueAtTime(90, t + 0.4); noise(t, 0.1, 0.3, sfxBus, { type: 'lowpass', f: 500 }); },
  grumble() {
    if (!S()) return; const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) { const o = osc('sawtooth', 95 + Math.random() * 30, t + i * 0.13, 0.1, 0.18, sfxBus, { sus: 0.6, cutoff: 600 }); o.frequency.linearRampToValueAtTime(70, t + i * 0.13 + 0.12); }
  },
  fall() {
    if (!S()) return; const t = ctx.currentTime;
    const o = osc('triangle', 600, t, 0.35, 0.25, sfxBus, { sus: 0.7 }); o.frequency.exponentialRampToValueAtTime(120, t + 0.35);
    noise(t + 0.3, 0.15, 0.4, sfxBus, { type: 'bandpass', f: 1300, q: 0.5 });
    kick(t + 0.32, 0.6, sfxBus);
    const b = osc('sine', 220, t + 0.38, 0.3, 0.2, sfxBus, { sus: 0.6, vib: 30 }); b.frequency.exponentialRampToValueAtTime(330, t + 0.6);
  },
  bark() {
    if (!S()) return; const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const tt = t + i * 0.17;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620, tt); o.frequency.exponentialRampToValueAtTime(260, tt + 0.1);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1000; f.Q.value = 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.55, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.12);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(tt); o.stop(tt + 0.14);
      noise(tt, 0.05, 0.15, sfxBus, { type: 'bandpass', f: 1500 });
    }
  },
  whoosh() { if (!S()) return; const t = ctx.currentTime; const f = noise(t, 0.4, 0.25, sfxBus, { type: 'bandpass', f: 400, q: 1.2, a: 0.15 }); f.frequency.exponentialRampToValueAtTime(3000, t + 0.5); },
  pop() { if (!S()) return; const t = ctx.currentTime; const o = osc('sine', 900, t, 0.05, 0.3, sfxBus, { sus: 0.3 }); o.frequency.exponentialRampToValueAtTime(200, t + 0.08); },
  flash() {
    if (!S()) return; const t = ctx.currentTime;
    const w = osc('sine', 1800, t, 0.5, 0.04, sfxBus, { a: 0.3, sus: 1, rel: 0.02 }); w.frequency.exponentialRampToValueAtTime(7000, t + 0.5);
    noise(t + 0.52, 0.03, 0.6, sfxBus, { f: 3000 }); noise(t + 0.6, 0.04, 0.4, sfxBus, { f: 2500 });
  },
  shutter() { if (!S()) return; const t = ctx.currentTime; noise(t, 0.02, 0.5, sfxBus, { f: 3000 }); noise(t + 0.07, 0.03, 0.35, sfxBus, { f: 2500 }); },
  applause(dur = 3, vol = 0.5) {
    if (!S()) return; const t = ctx.currentTime;
    const n = Math.floor(dur * 55);
    for (let i = 0; i < n; i++) {
      const tt = t + Math.random() * dur; const fade = 1 - Math.pow((tt - t) / dur, 2);
      noise(tt, 0.012, vol * (0.3 + Math.random() * 0.7) * fade, sfxBus, { type: 'bandpass', f: 1200 + Math.random() * 2000, q: 1.2, rel: 0.04 });
    }
    // gritinhos
    for (let i = 0; i < 4; i++) { const tt = t + Math.random() * dur * 0.6; const o = osc('sine', 900 + Math.random() * 500, tt, 0.25, 0.04 * vol, sfxBus, { vib: 30, sus: 0.7 }); o.frequency.linearRampToValueAtTime(1500, tt + 0.3); }
  },
  hit(perfect) { if (!S()) return; const t = ctx.currentTime; bell(hz(perfect ? 88 : 84), t, 0.18, sfxBus, 0.5); if (perfect) bell(hz(95), t + 0.05, 0.1, sfxBus, 0.6); },
  miss() { if (!S()) return; const t = ctx.currentTime; const o = osc('triangle', 200, t, 0.12, 0.12, sfxBus, { sus: 0.5 }); o.frequency.linearRampToValueAtTime(140, t + 0.15); },
  brake() { if (!S()) return; const t = ctx.currentTime; const f = noise(t, 0.6, 0.35, sfxBus, { type: 'bandpass', f: 3500, q: 6 }); f.frequency.exponentialRampToValueAtTime(1500, t + 0.6); },
  lightsOff() { if (!S()) return; const t = ctx.currentTime; kick(t, 0.9, sfxBus); noise(t, 0.2, 0.3, sfxBus, { type: 'lowpass', f: 300 }); },
  drumroll(dur = 2) { if (!S()) return; const t = ctx.currentTime; for (let i = 0; i < dur * 22; i++) noise(t + i / 22, 0.03, 0.08 + 0.25 * i / (dur * 22), sfxBus, { type: 'bandpass', f: 1800, q: 0.7 }); },
  cymbal() { if (!S()) return; const t = ctx.currentTime; noise(t, 1.2, 0.35, sfxBus, { f: 6000, rel: 1 }); kick(t, 1, sfxBus); },
  ding() { if (!S()) return; const t = ctx.currentTime; bell(hz(84), t, 0.2, sfxBus, 1); bell(hz(91), t + 0.12, 0.15, sfxBus, 1.2); },
};
// (testes) acesso aos barramentos para medir volume
export const __audioDebug = () => ({ ctx, musicBus, trackBus, master });
