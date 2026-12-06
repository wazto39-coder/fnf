import { clamp, mulberry32, hashString, midiToFreq, pick, chance } from './util.js';
import { EXPANSION_SONGS } from './expansion.js';

/* ============================================================
   RHYTHM LEGENDS — original soundtrack + chart composer
   Every track is synthesized live with the Web Audio API and
   every chart is generated deterministically from the song seed.
   ============================================================ */

export const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  pentatonic: [0, 2, 4, 7, 9, 11, 14],
};

const CH = {
  // A minor
  Am: { bass: 45, notes: [57, 60, 64] },
  F: { bass: 41, notes: [53, 57, 60] },
  C: { bass: 48, notes: [55, 60, 64] },
  G: { bass: 43, notes: [55, 59, 62] },
  // C major
  Cmaj: { bass: 48, notes: [60, 64, 67] },
  Gmaj: { bass: 43, notes: [59, 62, 67] },
  Amin: { bass: 45, notes: [57, 60, 64] },
  Fmaj: { bass: 41, notes: [57, 60, 65] },
  // E minor / D
  Em: { bass: 40, notes: [55, 59, 62] },
  Dmaj: { bass: 38, notes: [57, 62, 66] },
  Dmin: { bass: 38, notes: [53, 57, 62] },
  Bb: { bass: 34, notes: [53, 58, 62] },
  // D major / B minor
  Bmin: { bass: 47, notes: [59, 62, 66] },
  A: { bass: 45, notes: [57, 61, 64] },
  // E major / C# minor
  E: { bass: 40, notes: [56, 59, 64] },
  B: { bass: 47, notes: [59, 63, 66] },
  Csm: { bass: 49, notes: [56, 61, 64] },
};

const CHORD_QUALITIES = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
};
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];

/* Expansion songs describe progressions as scale-degree + quality pairs. */
function chordsFor(def) {
  if (def.chords) return def.chords;
  const prog = def.prog || [[0, 'min'], [5, 'maj'], [3, 'maj'], [7, 'maj']];
  return prog.map(([degree, quality]) => {
    const root = def.key + MAJOR_STEPS[((degree % 7) + 7) % 7] + Math.floor(degree / 7) * 12;
    const intervals = CHORD_QUALITIES[quality] || CHORD_QUALITIES.maj;
    return {
      bass: root - 12,
      notes: intervals.map(i => root + i),
    };
  });
}

const BASE_SONGS = [
  {
    id: 'neon-dawn', title: 'Neon Dawn', artist: 'Riff vs Vex', opponent: 'vex',
    stage: 'neon', bpm: 112, bars: 32, genre: 'Synthwave', tag: 'SYNTHWAVE',
    mood: 'Rain-slick rooftops and a city waking up.',
    key: 57, scale: 'minor', chords: [CH.Am, CH.F, CH.C, CH.G],
    drums: 'synthwave', leadWave: 'sawtooth', altWave: 'square', bassWave: 'sawtooth', padWave: 'triangle', arpWave: 'square',
    desc: 'Vex claims the rooftop stage. Riff answers with a sunrise riff.',
  },
  {
    id: 'sugar-rush', title: 'Sugar Rush', artist: 'Riff vs Mochi', opponent: 'mochi',
    stage: 'candy', bpm: 128, bars: 32, genre: 'Bubblegum Pop', tag: 'BUBBLE POP',
    mood: 'A carnival of candy and chaos.',
    key: 60, scale: 'major', chords: [CH.Cmaj, CH.Gmaj, CH.Amin, CH.Fmaj],
    drums: 'pop', leadWave: 'triangle', altWave: 'square', bassWave: 'triangle', padWave: 'sine', arpWave: 'triangle',
    desc: 'Mochi runs the Sugar Carnival. Nobody leaves without a song.',
  },
  {
    id: 'thunder-circuit', title: 'Thunder Circuit', artist: 'Riff vs Bolt', opponent: 'bolt',
    stage: 'arena', bpm: 140, bars: 32, genre: 'Electro House', tag: 'ELECTRO',
    mood: 'Steel, sparks and a bassline that could power a city.',
    key: 52, scale: 'minor', chords: [CH.Em, CH.C, CH.Gmaj, CH.Dmaj],
    drums: 'electro', leadWave: 'square', altWave: 'sawtooth', bassWave: 'sawtooth', padWave: 'sawtooth', arpWave: 'square',
    desc: 'Unit 808 challenges the city champion to a voltage duel.',
  },
  {
    id: 'midnight-bloom', title: 'Midnight Bloom', artist: 'Riff vs Luna', opponent: 'luna',
    stage: 'garden', bpm: 120, bars: 32, genre: 'Future Bass', tag: 'FUTURE BASS',
    mood: 'A garden that only sings under the moon.',
    key: 50, scale: 'major', chords: [CH.Dmaj, CH.A, CH.Bmin, CH.Gmaj],
    drums: 'future', leadWave: 'triangle', altWave: 'sine', bassWave: 'sine', padWave: 'sawtooth', arpWave: 'triangle',
    desc: 'Luna guards the last living melody in the moonlit garden.',
  },
  {
    id: 'final-eclipse', title: 'Final Eclipse', artist: 'Riff vs Nyx', opponent: 'nyx',
    stage: 'eclipse', bpm: 152, bars: 36, genre: 'Drum & Bass', tag: 'DRUM & BASS',
    mood: 'The sky goes dark. The final chorus begins.',
    key: 50, scale: 'minor', chords: [CH.Dmin, CH.Bb, CH.F, CH.C],
    drums: 'dnb', leadWave: 'sawtooth', altWave: 'square', bassWave: 'square', padWave: 'sawtooth', arpWave: 'square',
    desc: 'Nyx moves to silence the Rhythm Core forever. One last battle.',
  },
  {
    id: 'static-dreams', title: 'Static Dreams', artist: 'Riff vs Glitch', opponent: 'glitch',
    stage: 'arcade', bpm: 132, bars: 32, genre: 'Chiptune', tag: 'CHIPTUNE',
    mood: 'A lost arcade cabinet with one song left inside.',
    key: 52, scale: 'major', chords: [CH.E, CH.B, CH.Csm, CH.A],
    drums: 'chip', leadWave: 'square', altWave: 'triangle', bassWave: 'square', padWave: 'triangle', arpWave: 'square',
    desc: 'A bonus signal from a machine that refuses to power down.',
    bonus: true,
  },
  {
    id: 'echo-chamber', title: 'Echo Chamber', artist: 'Riff vs Echo', opponent: 'echo',
    stage: 'garden', bpm: 118, bars: 32, genre: 'Dream Pop', tag: 'DREAM POP',
    mood: 'Every note comes back a little brighter.',
    key: 53, scale: 'major', chords: [CH.Fmaj, CH.Cmaj, CH.Dmaj, CH.Amin],
    drums: 'future', leadWave: 'triangle', altWave: 'sine', bassWave: 'triangle', padWave: 'sine', arpWave: 'triangle',
    desc: 'Echo loops the garden melody into a duet under the fireflies.',
  },
  {
    id: 'phantom-phrase', title: 'Phantom Phrase', artist: 'Riff vs Nyx', opponent: 'nyx',
    stage: 'haunt', bpm: 138, bars: 32, genre: 'Haunted Cabaret', tag: 'SPOOKY',
    mood: 'The theatre is empty. The curtains are not.',
    key: 49, scale: 'minor', chords: [CH.Csm, CH.Amin, CH.E, CH.B],
    drums: 'electro', leadWave: 'sawtooth', altWave: 'triangle', bassWave: 'square', padWave: 'sawtooth', arpWave: 'triangle',
    desc: 'A ghost light flickers over the abandoned Orpheum stage.',
  },
  {
    id: 'encore', title: 'Encore', artist: 'Riff vs Golden Riff', opponent: 'gold',
    stage: 'arena', bpm: 160, bars: 36, genre: 'Festival Trap', tag: 'SHOWTIME',
    mood: 'One more song. One more chance to be legendary.',
    key: 52, scale: 'minor', chords: [CH.Em, CH.C, CH.Dmaj, CH.B],
    drums: 'dnb', leadWave: 'sawtooth', altWave: 'square', bassWave: 'sawtooth', padWave: 'sawtooth', arpWave: 'square',
    desc: 'Golden Riff returns for the encore of a lifetime.',
  },
];

/* Phase 11–20 catalog: 120 new original tracks appended without touching the originals. */
export const SONGS = [...BASE_SONGS, ...EXPANSION_SONGS];

export const SONG_BY_ID = Object.fromEntries(SONGS.map(s => [s.id, s]));

const LANE_PATTERNS = [
  [0, 1, 2, 3, 2, 1, 0, 1],
  [0, 2, 1, 3, 0, 3, 2, 1],
  [3, 2, 1, 0, 1, 2, 3, 2],
  [1, 0, 2, 3, 1, 3, 0, 2],
  [0, 3, 1, 2, 3, 0, 2, 1],
  [2, 0, 3, 1, 2, 3, 0, 1],
];

const RHYTHMS = {
  sparse: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0],
  quarters: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  eighths: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  sync: [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1],
  dense: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
  bounce: [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0],
};

const DRUMS = {
  synthwave: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [6, 14], clap: [] },
  pop: { kick: [0, 6, 8, 14], snare: [4, 12], hat: [2, 6, 10, 14], open: [], clap: [4, 12] },
  electro: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], open: [6, 14], clap: [] },
  future: { kick: [0, 6, 10], snare: [8], hat: [0, 3, 6, 10, 12, 15], open: [], clap: [8] },
  dnb: { kick: [0, 10], snare: [4, 7, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14, 15], open: [], clap: [] },
  chip: { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [], clap: [] },
};

const BASS_PATTERNS = {
  synthwave: [0, 2, 4, 6, 8, 10, 12, 14],
  pop: [0, 3, 6, 8, 11, 14],
  electro: [0, 2, 3, 4, 6, 8, 10, 12, 14, 15],
  future: [0, 6, 8, 10, 14],
  dnb: [0, 3, 6, 10, 13],
  chip: [0, 2, 4, 6, 8, 10, 12, 14],
};

function arrangementFor(bars) {
  if (bars >= 64) {
    return [
      { start: 0, end: 2, type: 'intro' },
      { start: 2, end: 10, type: 'verse', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 10, end: 18, type: 'prechorus', sides: ['o', 'p', 'o', 'p', 'o', 'p', 'o', 'p'] },
      { start: 18, end: 30, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 30, end: 38, type: 'bridge', sides: ['o', 'p', 'o', 'p'] },
      { start: 38, end: 44, type: 'breakdown', sides: ['o', 'p', 'o', 'p'] },
      { start: 44, end: 56, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 56, end: 62, type: 'solo', sides: ['p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 62, end: 64, type: 'outro' },
    ];
  }
  if (bars >= 48) {
    return [
      { start: 0, end: 2, type: 'intro' },
      { start: 2, end: 10, type: 'verse', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 10, end: 16, type: 'prechorus', sides: ['o', 'p', 'o', 'p', 'o', 'p'] },
      { start: 16, end: 26, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 26, end: 32, type: 'bridge', sides: ['o', 'p', 'o', 'p'] },
      { start: 32, end: 38, type: 'breakdown', sides: ['o', 'p', 'o', 'p'] },
      { start: 38, end: 46, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 46, end: 48, type: 'outro' },
    ];
  }
  if (bars >= 36) {
    return [
      { start: 0, end: 2, type: 'intro' },
      { start: 2, end: 10, type: 'verse', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 10, end: 18, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 18, end: 22, type: 'bridge', sides: ['o', 'p', 'o', 'p'] },
      { start: 22, end: 30, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
      { start: 30, end: 34, type: 'breakdown', sides: ['o', 'p', 'o', 'p'] },
      { start: 34, end: 36, type: 'outro' },
    ];
  }
  return [
    { start: 0, end: 2, type: 'intro' },
    { start: 2, end: 10, type: 'verse', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
    { start: 10, end: 18, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
    { start: 18, end: 22, type: 'bridge', sides: ['o', 'p', 'o', 'p'] },
    { start: 22, end: 30, type: 'chorus', sides: ['o', 'o', 'p', 'p', 'o', 'o', 'p', 'p'] },
    { start: 30, end: 32, type: 'outro' },
  ];
}

function sectionForBar(arr, bar) {
  for (const s of arr) if (bar >= s.start && bar < s.end) return s;
  return arr[arr.length - 1];
}

function makePhrase(def, type, seed) {
  const rng = mulberry32(seed);
  let templates;
  if (type === 'intro' || type === 'outro') templates = ['quarters', 'sparse', 'eighths'];
  else if (type === 'verse') templates = ['quarters', 'eighths', 'sync', 'bounce'];
  else if (type === 'chorus') templates = ['eighths', 'sync', 'dense', 'bounce'];
  else if (type === 'bridge') templates = ['sync', 'sparse', 'quarters'];
  else templates = ['sparse', 'sync', 'quarters'];
  const t1 = RHYTHMS[pick(rng, templates)];
  const t2 = RHYTHMS[pick(rng, templates)];
  const mask = [...t1, ...t2];
  mask[0] = 1; mask[16] = 1;
  const lanePat = pick(rng, LANE_PATTERNS);
  const notes = [];
  let degree = 4;
  let noteIndex = 0;
  for (let step = 0; step < 32; step++) {
    if (!mask[step]) continue;
    degree = clamp(degree + pick(rng, [-2, -1, -1, 0, 0, 1, 1, 2]), 0, 11);
    const lane = lanePat[noteIndex % lanePat.length];
    noteIndex++;
    let len = 0;
    const local = step % 16;
    if ((local === 14 || local === 15) && chance(rng, 0.24)) len = 4;
    if (local === 12 && chance(rng, 0.08)) len = 3;
    notes.push({ step, lane, degree, len });
  }
  return { notes, rng };
}

function pitchFor(def, degree, chord, strong, rng) {
  const scale = SCALES[def.scale] || SCALES.minor;
  const oct = Math.floor(degree / 7);
  const deg = ((degree % 7) + 7) % 7;
  let midi = def.key + 12 + scale[deg] + oct * 12;
  if (strong && chance(rng, 0.7)) {
    const tones = chord.notes.map(n => n + 12);
    let best = tones[0], bd = 999;
    for (const m of tones) {
      const d = Math.abs(m - midi);
      if (d < bd) { bd = d; best = m; }
    }
    midi = best;
  }
  return midi;
}

function addDrums(events, def, bar, barStart, stepMs, section, rng) {
  const p = DRUMS[def.drums] || DRUMS.synthwave;
  const soft = section.type === 'intro' || section.type === 'outro';
  const intensity = soft ? 0.65 : section.type === 'chorus' ? 1 : 0.85;
  const add = (step, type, vel = 0.8, dur = 90) => {
    events.push({ t: barStart + step * stepMs, type, vel: vel * intensity, dur });
  };
  for (const s of p.kick) add(s, 'kick', 0.95, 180);
  for (const s of p.snare) add(s, 'snare', 0.72, 150);
  for (const s of p.clap) add(s, 'clap', 0.5, 130);
  for (const s of p.hat) add(s, 'hat', 0.28 + (s % 4 === 0 ? 0.08 : 0), 45);
  for (const s of p.open) add(s, 'openhat', 0.26, 150);
  if (section.type === 'chorus' && chance(rng, 0.25)) {
    for (let s = 0; s < 16; s += 2) add(s, 'hat', 0.16, 35);
  }
  if (bar === section.end - 1) {
    for (let s = 12; s < 16; s++) add(s, 'snare', 0.3 + (s - 12) * 0.12, 100);
  }
  if (bar === section.start) add(0, 'crash', 0.55, 900);
  if (section.type === 'chorus' && bar === section.start) {
    events.push({ t: barStart - stepMs * 4, type: 'riser', vel: 0.45, dur: stepMs * 16 });
  }
}

function addBassAndPads(events, def, bar, barStart, barMs, stepMs, chord, section, rng) {
  const bassPat = BASS_PATTERNS[def.drums] || BASS_PATTERNS.synthwave;
  const soft = section.type === 'intro' || section.type === 'outro';
  const sustain = def.drums === 'future' && (section.type === 'chorus' || section.type === 'bridge');
  if (sustain) {
    events.push({ t: barStart, type: 'bass', freq: midiToFreq(chord.bass - 12), dur: barMs * 0.46, vel: 0.6, wave: def.bassWave || 'sine' });
    events.push({ t: barStart + barMs * 0.5, type: 'bass', freq: midiToFreq(chord.bass - 12), dur: barMs * 0.44, vel: 0.55, wave: def.bassWave || 'sine' });
  } else {
    bassPat.forEach((step, i) => {
      const octave = i % 3 === 2 ? 12 : 0;
      events.push({
        t: barStart + step * stepMs,
        type: 'bass', freq: midiToFreq(chord.bass + octave),
        dur: stepMs * (def.drums === 'dnb' ? 1.5 : 0.78),
        vel: (soft ? 0.35 : 0.52) + (step % 4 === 0 ? 0.08 : 0),
        wave: def.bassWave || 'sawtooth',
      });
    });
  }
  // warm pad
  const padVel = soft ? 0.26 : section.type === 'chorus' ? 0.34 : 0.28;
  for (const note of chord.notes) {
    events.push({ t: barStart, type: 'pad', freq: midiToFreq(note), dur: barMs * 0.98, vel: padVel, wave: def.padWave || 'triangle' });
  }
  // arpeggio sparkle
  if (!soft && (section.type === 'chorus' || section.type === 'bridge' || chance(rng, 0.4))) {
    const arpNotes = chord.notes.map(n => n + 12);
    for (let s = 0; s < 16; s++) {
      if (s % 2 === 0 && section.type !== 'chorus') continue;
      const n = arpNotes[s % arpNotes.length] + (s % 8 >= 4 ? 12 : 0);
      events.push({
        t: barStart + s * stepMs, type: 'arp', freq: midiToFreq(n),
        dur: stepMs * 0.7, vel: 0.1 + (s % 4 === 0 ? 0.05 : 0),
        wave: def.arpWave || 'square',
      });
    }
  }
}

const DIFF_CHART_CONFIG = {
  beginner: { base: 0.55, downbeat: 0.72, eighth: 0, sixteenth: 0, chord: 0, hold: 0.03, holdLen: 2, burst: 0 },
  easy:     { base: 0.82, downbeat: 0.94, eighth: 0.22, sixteenth: 0, chord: 0, hold: 0.07, holdLen: 2, burst: 0 },
  normal:   { base: 1, downbeat: 1, eighth: 0.52, sixteenth: 0.05, chord: 0.01, hold: 0.12, holdLen: 4, burst: 0 },
  hard:     { base: 1, downbeat: 1, eighth: 0.72, sixteenth: 0.18, chord: 0.03, hold: 0.18, holdLen: 4, burst: 0.08 },
  expert:   { base: 1, downbeat: 1, eighth: 0.84, sixteenth: 0.3, chord: 0.06, hold: 0.24, holdLen: 6, burst: 0.16 },
  insane:   { base: 1, downbeat: 1, eighth: 0.92, sixteenth: 0.43, chord: 0.12, hold: 0.28, holdLen: 6, burst: 0.3 },
  extreme:  { base: 1, downbeat: 1, eighth: 1, sixteenth: 0.54, chord: 0.2, hold: 0.3, holdLen: 8, burst: 0.46 },
};

function makeCharts(baseNotes, def, barMs, stepMs, rng) {
  const playerByBar = new Map();
  for (const n of baseNotes) {
    if (n.side !== 'p') continue;
    if (!playerByBar.has(n.bar)) playerByBar.set(n.bar, []);
    playerByBar.get(n.bar).push(n);
  }

  const makeDiff = (diff) => {
    const cfg = DIFF_CHART_CONFIG[diff] || DIFF_CHART_CONFIG.normal;
    const notes = [];
    const bars = [...playerByBar.keys()].sort((a, b) => a - b);
    const diffIndex = Math.max(0, Object.keys(DIFF_CHART_CONFIG).indexOf(diff));
    for (const bar of bars) {
      const base = playerByBar.get(bar).slice().sort((a, b) => a.step - b.step);
      const used = new Set();
      const laneSeq = LANE_PATTERNS[(bar + diffIndex * 2) % LANE_PATTERNS.length];
      const nearestLane = (step) => {
        let best = base[0]?.lane ?? 0, bd = 99;
        for (const n of base) {
          const d = Math.abs(n.step - step);
          if (d < bd) { bd = d; best = n.lane; }
        }
        return best;
      };
      const add = (step, lane, lenSteps = 0) => {
        if (step < 0 || step > 15) return false;
        lane = ((lane % 4) + 4) % 4;
        const key = `${step}:${lane}`;
        if (used.has(key)) return false;
        used.add(key);
        notes.push({
          t: bar * barMs + step * stepMs, lane, len: lenSteps * stepMs,
          side: 'p', step, bar,
        });
        return true;
      };
      const fillLane = (i) => laneSeq[i % laneSeq.length];
      let fillIndex = 0;

      // The song's composed player phrase is the backbone of every chart.
      for (const n of base) {
        if (diff === 'beginner' && n.step % 4 !== 0) continue;
        if (diff === 'easy' && n.step % 2 !== 0) continue;
        if (diff === 'normal' && n.step % 2 !== 0 && !chance(rng, 0.6)) continue;
        if (chance(rng, cfg.base) || n.step === 0) add(n.step, n.lane);
      }

      // Fill the grid with a density curve that grows fairly across the seven levels.
      for (let s = 0; s < 16; s++) {
        const downbeat = s % 4 === 0;
        const eighth = s % 2 === 0;
        let p = 0;
        if (downbeat) p = cfg.downbeat;
        else if (eighth) p = cfg.eighth;
        else p = cfg.sixteenth;
        if (p <= 0) continue;
        if (used.size && [...used].some(k => k.startsWith(`${s}:`))) continue;
        if (!chance(rng, p)) continue;
        add(s, fillLane(fillIndex++));
      }

      // Higher difficulties introduce deliberate two-lane chords on strong beats.
      if (cfg.chord > 0) {
        for (const s of [0, 4, 8, 12]) {
          if (!chance(rng, cfg.chord)) continue;
          const existing = notes.find(n => n.bar === bar && n.step === s);
          const lane = existing ? (existing.lane + 2) % 4 : fillLane(fillIndex++);
          add(s, lane);
        }
      }

      // Extreme/Insane get controlled 16th bursts at phrase ends, never random walls.
      if (cfg.burst > 0 && chance(rng, cfg.burst)) {
        const start = chance(rng, 0.5) ? 8 : 12;
        for (let s = start; s < start + 4; s++) {
          if (chance(rng, 0.72)) add(s, fillLane(fillIndex++));
        }
      }

    }

    // Holds are placed after the whole chart exists so tails can never
    // swallow a note in the next bar. One hold per lane at a time.
    const sorted = notes.slice().sort((a, b) => a.t - b.t || a.lane - b.lane);
    const holdUntil = [0, 0, 0, 0];
    for (const n of sorted) {
      if (n.len > 0 || n.step < 8) continue;
      if (n.t < holdUntil[n.lane]) continue;
      if (!chance(rng, cfg.hold)) continue;
      const end = n.t + cfg.holdLen * stepMs;
      const conflict = sorted.some(o => o !== n && o.lane === n.lane && o.t > n.t && o.t < end);
      if (!conflict) {
        n.len = cfg.holdLen * stepMs;
        holdUntil[n.lane] = end;
      }
    }
    notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    return { player: notes, count: notes.length, difficulty: diff };
  };

  const opponent = [];
  for (const n of baseNotes) {
    if (n.side !== 'o') continue;
    if (n.step % 2 !== 0 && chance(rng, 0.4)) continue;
    opponent.push({ t: n.t, lane: n.lane, len: n.lenSteps * stepMs, side: 'o', step: n.step, bar: n.bar });
  }
  opponent.sort((a, b) => a.t - b.t || a.lane - b.lane);

  const chart = {};
  DIFFICULTIES.forEach((d, i) => {
    const c = makeDiff(d);
    c.opponent = opponent;
    c.opponentCount = opponent.length;
    c.rating = i + 1;
    chart[d] = c;
  });

  // Difficulty must never go backwards: a higher level may add notes,
  // but it never removes the previous level's playable backbone.
  const barList = [...playerByBar.keys()].sort((a, b) => a - b);
  const prioritySteps = [0, 4, 8, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15];
  for (let i = 1; i < DIFFICULTIES.length; i++) {
    const prev = chart[DIFFICULTIES[i - 1]];
    const cur = chart[DIFFICULTIES[i]];
    if (cur.count >= prev.count) continue;
    const safe = (t, lane, len = 0) => !cur.player.some((o) => o.lane === lane && (
      Math.abs(o.t - t) < 0.5
      || (o.len > 0 && t > o.t && t < o.t + o.len)
      || (len > 0 && o.t > t && o.t < t + len)
    ));
    const keys = new Set(cur.player.map((n) => `${n.bar}:${n.step}:${n.lane}`));
    for (const n of prev.player) {
      if (cur.count >= prev.count) break;
      const key = `${n.bar}:${n.step}:${n.lane}`;
      if (keys.has(key) || !safe(n.t, n.lane)) continue;
      cur.player.push({ ...n, len: 0 });
      keys.add(key);
      cur.count++;
    }
    if (cur.count < prev.count) {
      outer: for (const bar of barList) {
        for (const step of prioritySteps) {
          for (let lane = 0; lane < 4; lane++) {
            if (cur.count >= prev.count) break outer;
            const key = `${bar}:${step}:${lane}`;
            if (keys.has(key)) continue;
            const t = bar * barMs + step * stepMs;
            if (!safe(t, lane)) continue;
            cur.player.push({ t, lane, len: 0, side: 'p', step, bar });
            keys.add(key);
            cur.count++;
          }
        }
      }
    }
    cur.player.sort((a, b) => a.t - b.t || a.lane - b.lane);
  }
  return chart;
}

export function buildSong(def) {
  const seed = hashString(def.id + '-rhythm-legends');
  const rng = mulberry32(seed);
  const bpm = def.bpm;
  const barMs = 240000 / bpm;
  const stepMs = barMs / 16;
  const beatMs = barMs / 4;
  const bars = def.bars || 32;
  const arr = arrangementFor(bars);
  const events = [];
  const baseNotes = [];
  const phraseCache = new Map();
  const chords = chordsFor(def);

  for (let bar = 0; bar < bars; bar++) {
    const section = sectionForBar(arr, bar);
    const barStart = bar * barMs;
    const chord = chords[bar % chords.length];
    const idx = bar - section.start;
    const side = section.sides ? section.sides[idx % section.sides.length] : null;
    const phraseType = section.type;
    const phraseKey = `${phraseType}:${Math.floor(bar / 2) % 3}`;
    if (!phraseCache.has(phraseKey)) {
      phraseCache.set(phraseKey, makePhrase(def, phraseType, seed + hashString(phraseKey) + bar * 13));
    }
    const phrase = phraseCache.get(phraseKey);
    const half = (idx % 2) * 16;

    addDrums(events, def, bar, barStart, stepMs, section, rng);
    addBassAndPads(events, def, bar, barStart, barMs, stepMs, chord, section, rng);

    for (const pn of phrase.notes) {
      if (pn.step < half || pn.step >= half + 16) continue;
      const step = pn.step % 16;
      const t = barStart + step * stepMs;
      const strong = step % 4 === 0;
      const pitch = pitchFor(def, pn.degree, chord, strong, rng);
      let midi = pitch;
      let voice = 'lead';
      let vel = 0.72;
      if (side === 'o') { midi = Math.max(43, pitch - 12); voice = 'leadAlt'; vel = 0.7; }
      else if (side === 'p') { vel = 0.78; }
      else { midi = pitch + 12; vel = 0.4; }
      const lenMs = pn.len ? pn.len * stepMs : stepMs * 0.9;
      events.push({
        t, type: voice, freq: midiToFreq(midi), dur: lenMs, vel,
        pan: side === 'o' ? 0.22 : side === 'p' ? -0.22 : 0,
        wave: voice === 'leadAlt' ? (def.altWave || 'square') : (def.leadWave || 'sawtooth'),
      });
      baseNotes.push({
        t, bar, step, lane: pn.lane, pitch: midi, lenSteps: pn.len,
        side, strong,
      });
      if (side && strong && chance(rng, 0.12)) {
        events.push({ t, type: 'sparkle', freq: midiToFreq(midi + 12), dur: stepMs * 2, vel: 0.14 });
      }
    }

    // little call-and-response answer in the intro/outro
    if (!side && (bar === 1 || bar === bars - 1)) {
      const hook = [0, 3, 6, 8, 11, 14];
      hook.forEach((s, i) => {
        const midi = def.key + 24 + (i % 2 ? 7 : 0) + (i % 3 === 2 ? 3 : 0);
        events.push({ t: barStart + s * stepMs, type: 'lead', freq: midiToFreq(midi), dur: stepMs * 1.6, vel: 0.28, wave: def.leadWave || 'sawtooth' });
      });
    }
  }

  // final chord + crash
  const endT = bars * barMs;
  const lastChord = chords[(bars - 1) % chords.length];
  for (const n of lastChord.notes) {
    events.push({ t: endT - barMs * 0.5, type: 'pad', freq: midiToFreq(n + 12), dur: barMs * 1.4, vel: 0.3, wave: def.padWave || 'triangle' });
  }
  events.push({ t: endT - barMs * 0.5, type: 'crash', vel: 0.45, dur: 1400 });
  events.sort((a, b) => a.t - b.t);

  const chart = makeCharts(baseNotes, def, barMs, stepMs, rng);
  return {
    def, bpm, bars, barMs, stepMs, beatMs,
    duration: endT + 1600,
    events, chart,
    firstNote: Math.min(...DIFFICULTIES.map(d => chart[d]?.player[0]?.t ?? Infinity)),
  };
}

/* ============================================================
   Custom songs from the Beatmap Studio
   ============================================================ */
export const STYLE_SOUNDS = {
  synthwave: {
    key: 57, scale: 'minor', chords: [CH.Am, CH.F, CH.C, CH.G], drums: 'synthwave',
    leadWave: 'sawtooth', altWave: 'square', bassWave: 'sawtooth', padWave: 'triangle', arpWave: 'square',
  },
  pop: {
    key: 60, scale: 'major', chords: [CH.Cmaj, CH.Gmaj, CH.Amin, CH.Fmaj], drums: 'pop',
    leadWave: 'triangle', altWave: 'square', bassWave: 'triangle', padWave: 'sine', arpWave: 'triangle',
  },
  electro: {
    key: 52, scale: 'minor', chords: [CH.Em, CH.C, CH.Gmaj, CH.Dmaj], drums: 'electro',
    leadWave: 'square', altWave: 'sawtooth', bassWave: 'sawtooth', padWave: 'sawtooth', arpWave: 'square',
  },
  future: {
    key: 50, scale: 'major', chords: [CH.Dmaj, CH.A, CH.Bmin, CH.Gmaj], drums: 'future',
    leadWave: 'triangle', altWave: 'sine', bassWave: 'sine', padWave: 'sawtooth', arpWave: 'triangle',
  },
  dnb: {
    key: 50, scale: 'minor', chords: [CH.Dmin, CH.Bb, CH.F, CH.C], drums: 'dnb',
    leadWave: 'sawtooth', altWave: 'square', bassWave: 'square', padWave: 'sawtooth', arpWave: 'square',
  },
  chip: {
    key: 52, scale: 'major', chords: [CH.E, CH.B, CH.Csm, CH.A], drums: 'chip',
    leadWave: 'square', altWave: 'triangle', bassWave: 'square', padWave: 'triangle', arpWave: 'square',
  },
};

export function buildCustomSong(custom, difficulty) {
  const style = STYLE_SOUNDS[custom.style] || STYLE_SOUNDS.synthwave;
  const def = {
    id: `custom:${custom.id}`, title: custom.title || 'Untitled Anthem', artist: 'You',
    opponent: 'glitch', stage: custom.stage || 'arcade', bpm: custom.bpm || 120,
    bars: custom.bars || 16, genre: 'Custom', tag: 'CUSTOM', custom: true,
    audioId: custom.audioId || null,
    key: style.key, scale: style.scale, chords: style.chords, drums: style.drums,
    leadWave: style.leadWave, altWave: style.altWave, bassWave: style.bassWave,
    padWave: style.padWave, arpWave: style.arpWave,
  };
  const bpm = def.bpm;
  const barMs = 240000 / bpm;
  const stepMs = barMs / 16;
  const beatMs = barMs / 4;
  const bars = def.bars;
  const leadIn = Math.round(beatMs * 2);
  const events = [];
  const rng = mulberry32(hashString(`${custom.id}-${difficulty}`));

  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * barMs;
    const chord = def.chords[bar % def.chords.length];
    const section = bar < 1 ? { type: 'intro', start: 0, end: 1 } : bar >= bars - 1 ? { type: 'outro', start: bars - 1, end: bars } : { type: 'verse', start: 1, end: bars - 1 };
    addDrums(events, def, bar, barStart, stepMs, section, rng);
    addBassAndPads(events, def, bar, barStart, barMs, stepMs, chord, section, rng);
  }

  // count-in
  events.push({ t: 0, type: 'click', vel: 0.4, dur: 40 });
  events.push({ t: beatMs, type: 'click', vel: 0.4, dur: 40 });
  events.push({ t: beatMs * 2, type: 'click', vel: 0.55, dur: 60 });

  const chartNotes = (custom.charts?.[difficulty] || []).slice().sort((a, b) => a.step - b.step || a.lane - b.lane);
  const player = [];
  const scale = SCALES[style.scale] || SCALES.minor;
  for (const n of chartNotes) {
    const t = leadIn + n.step * stepMs;
    const lenMs = (n.len || 0) * stepMs;
    player.push({ t, lane: n.lane, len: lenMs, side: 'p', step: n.step, bar: Math.floor(n.step / 16) });
    const deg = [0, 2, 4, 6][n.lane] ?? 0;
    const oct = Math.floor(n.step / 32) % 2;
    const midi = style.key + 12 + scale[deg] + oct * 12 + (n.step % 16 >= 8 ? 2 : 0);
    events.push({
      t, type: 'lead', freq: midiToFreq(midi), dur: lenMs || stepMs * 0.9,
      vel: 0.7, pan: -0.15, wave: style.leadWave,
    });
    if (n.len && n.len >= 4) {
      events.push({ t, type: 'sparkle', freq: midiToFreq(midi + 12), dur: stepMs * 3, vel: 0.12 });
    }
  }
  // automatic opponent answers on empty downbeats — keeps the battle alive
  const opponent = [];
  for (let bar = 0; bar < bars; bar++) {
    const barStart = leadIn + bar * barMs;
    const hasPlayerNear = player.some(p => Math.abs(p.t - barStart) < barMs * 0.5);
    if (!hasPlayerNear && bar % 2 === 1) {
      for (const s of [0, 6, 10]) {
        const t = barStart + s * stepMs;
        if (player.some(p => Math.abs(p.t - t) < stepMs * 2)) continue;
        const lane = (bar + s) % 4;
        opponent.push({ t, lane, len: 0, side: 'o', step: s, bar });
        const midi = style.key + 12 + scale[[0, 2, 4, 6][lane]] + 12;
        events.push({ t, type: 'leadAlt', freq: midiToFreq(midi), dur: stepMs * 1.4, vel: 0.3, pan: 0.2, wave: style.altWave });
      }
    }
  }
  opponent.sort((a, b) => a.t - b.t);
  events.sort((a, b) => a.t - b.t);
  const duration = leadIn + bars * barMs + 1400;

  return {
    def, bpm, bars, barMs, stepMs, beatMs, duration, events, custom: true,
    chart: { [difficulty]: { player, opponent, count: player.length, opponentCount: opponent.length, rating: 2 } },
    firstNote: player[0]?.t ?? leadIn,
    leadIn,
  };
}

/* ============================================================
   Menu theme — a calm loop of the Neon City motif
   ============================================================ */
export function buildMenuTheme() {
  const bpm = 96;
  const bars = 8;
  const barMs = 240000 / bpm;
  const stepMs = barMs / 16;
  const events = [];
  const chords = [CH.Am, CH.F, CH.C, CH.G];
  const rng = mulberry32(777);
  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * barMs;
    const chord = chords[bar % chords.length];
    for (const n of chord.notes) events.push({ t: barStart, type: 'pad', freq: midiToFreq(n + 12), dur: barMs * 0.98, vel: 0.12 });
    events.push({ t: barStart, type: 'bass', freq: midiToFreq(chord.bass), dur: barMs * 0.45, vel: 0.22 });
    events.push({ t: barStart + barMs * 0.5, type: 'bass', freq: midiToFreq(chord.bass + 12), dur: barMs * 0.4, vel: 0.16 });
    events.push({ t: barStart, type: 'kick', vel: 0.28, dur: 160 });
    events.push({ t: barStart + barMs * 0.5, type: 'kick', vel: 0.2, dur: 160 });
    for (let s = 0; s < 16; s += 2) {
      if (chance(rng, 0.6)) events.push({ t: barStart + s * stepMs, type: 'hat', vel: 0.07, dur: 30 });
    }
    for (let s = 0; s < 16; s += 2) {
      const n = chord.notes[s % chord.notes.length] + 24;
      events.push({ t: barStart + s * stepMs, type: 'arp', freq: midiToFreq(n), dur: stepMs * 0.8, vel: 0.06 });
    }
  }
  const hook = [2, 4, 7, 8, 12, 14];
  for (const bar of [2, 3, 6, 7]) {
    hook.forEach((s, i) => {
      const midi = 69 + [0, 3, 7, 10, 7, 3][i] + (bar >= 6 ? 12 : 0);
      events.push({ t: bar * barMs + s * stepMs, type: 'lead', freq: midiToFreq(midi), dur: stepMs * 1.8, vel: 0.1 });
    });
  }
  events.sort((a, b) => a.t - b.t);
  return { events, loopMs: bars * barMs, bpm };
}

export const DIFFICULTIES = ['beginner', 'easy', 'normal', 'hard', 'expert', 'insane', 'extreme'];
export const DIFFICULTY_META = {
  beginner: { label: 'Beginner', color: '#b9aee0', mult: 0.5, rating: 1 },
  easy: { label: 'Easy', color: '#7dff8e', mult: 0.7, rating: 2 },
  normal: { label: 'Normal', color: '#35e4ff', mult: 1, rating: 3 },
  hard: { label: 'Hard', color: '#ffb03a', mult: 1.35, rating: 4 },
  expert: { label: 'Expert', color: '#ff3d8b', mult: 1.7, rating: 5 },
  insane: { label: 'Insane', color: '#c06bff', mult: 2.1, rating: 6 },
  extreme: { label: 'Extreme', color: '#ff2d2d', mult: 2.6, rating: 7 },
};
