import { clamp, lerp, TAU, fillRound, ellipse, shade, hexToRgba, hashString } from './util.js';

/* ============================================================
   RHYTHM LEGENDS — original character roster
   All artwork is drawn procedurally with Canvas 2D paths.
   ============================================================ */

export const CHARACTERS = {
  riff: {
    id: 'riff', name: 'Riff', tag: 'The Neon Songbird', role: 'player',
    skin: '#f3b98f', skinShade: '#d9956a', hair: '#20e6c8', hairDark: '#0a8f7d',
    shirt: '#ff3d6e', shirt2: '#b31247', pants: '#242a5c', accent: '#ffd23f',
    shoe: '#f8f7ff', eye: '#241634', style: 'spiky', accessory: 'headphones',
    outfit: 'jacket', glove: '#1b1538', aura: '#35e4ff', build: 1,
  },
  vex: {
    id: 'vex', name: 'Vex', tag: 'The Velvet Static', role: 'opponent',
    skin: '#b07aff', skinShade: '#8b4fd6', hair: '#ff3d8b', hairDark: '#9d1459',
    shirt: '#221641', shirt2: '#4c2a86', pants: '#120d27', accent: '#35e4ff',
    shoe: '#35e4ff', eye: '#fff06b', style: 'spiky', accessory: 'glasses',
    outfit: 'jacket', glove: '#0e0a20', aura: '#ff3d8b', build: 1.02,
  },
  mochi: {
    id: 'mochi', name: 'Mochi', tag: 'The Sugar Cyclone', role: 'opponent',
    skin: '#ffd9c4', skinShade: '#efb094', hair: '#ff9ec7', hairDark: '#df5a96',
    shirt: '#fff4fb', shirt2: '#ffc1df', pants: '#ff6aa8', accent: '#6fffe9',
    shoe: '#ffffff', eye: '#5b2a48', style: 'buns', accessory: 'none',
    outfit: 'dress', glove: '#ff6aa8', aura: '#ff9ec7', build: 0.94,
  },
  bolt: {
    id: 'bolt', name: 'Bolt', tag: 'Unit 808: Voltage', role: 'opponent',
    skin: '#c9d8e8', skinShade: '#92a6bd', hair: '#35e4ff', hairDark: '#176f88',
    shirt: '#ff8a1f', shirt2: '#a94b00', pants: '#262d3d', accent: '#35e4ff',
    shoe: '#3b485c', eye: '#35e4ff', style: 'robot', accessory: 'visor',
    outfit: 'armor', glove: '#5c6d82', aura: '#35e4ff', build: 1.05, robot: true,
  },
  luna: {
    id: 'luna', name: 'Luna', tag: 'The Midnight Bloom', role: 'opponent',
    skin: '#dcc0ff', skinShade: '#b18bda', hair: '#7066ff', hairDark: '#332b93',
    shirt: '#1f477a', shirt2: '#0e2448', pants: '#1a2d55', accent: '#b6fffa',
    shoe: '#d8f7ff', eye: '#b9f5ff', style: 'long', accessory: 'flower',
    outfit: 'dress', glove: '#b6fffa', aura: '#b6fffa', build: 0.97,
  },
  nyx: {
    id: 'nyx', name: 'Nyx', tag: 'The Eclipse Diva', role: 'opponent',
    skin: '#a08ac8', skinShade: '#77609e', hair: '#180c2b', hairDark: '#000000',
    shirt: '#3c1026', shirt2: '#74122f', pants: '#170b1f', accent: '#ff3d5e',
    shoe: '#ff3d5e', eye: '#ff4d6d', style: 'horns', accessory: 'crown',
    outfit: 'cloak', glove: '#16091f', aura: '#ff3d5e', build: 1.03,
  },
  echo: {
    id: 'echo', name: 'Echo', tag: 'The Loop Runner', role: 'player',
    skin: '#e8b98a', skinShade: '#c49466', hair: '#b6ff6a', hairDark: '#5f9e1f',
    shirt: '#2b3048', shirt2: '#121626', pants: '#0e1120', accent: '#ff5cf0',
    shoe: '#b6ff6a', eye: '#ff5cf0', style: 'cap', accessory: 'headphones',
    outfit: 'hoodie', glove: '#1a1f33', aura: '#b6ff6a', build: 0.98,
  },
  glitch: {
    id: 'glitch', name: 'Glitch', tag: 'The Broken Signal', role: 'player',
    skin: '#7184ff', skinShade: '#4555c9', hair: '#35e4ff', hairDark: '#176f88',
    shirt: '#0b0d1e', shirt2: '#1c2a6b', pants: '#080a16', accent: '#7dff8e',
    shoe: '#35e4ff', eye: '#7dff8e', style: 'glitch', accessory: 'antenna',
    outfit: 'armor', glove: '#1a2340', aura: '#7dff8e', build: 1.01, robot: true,
  },
  gold: {
    id: 'gold', name: 'Golden Riff', tag: 'The Encore Legend', role: 'player',
    skin: '#ffd89a', skinShade: '#d9a04d', hair: '#ffe86b', hairDark: '#c98a12',
    shirt: '#fff4d0', shirt2: '#e0a31a', pants: '#3a2a0c', accent: '#35e4ff',
    shoe: '#fff9e8', eye: '#6a3f00', style: 'spiky', accessory: 'headphones',
    outfit: 'jacket', glove: '#7a4d00', aura: '#ffd23f', build: 1.03,
  },
  nova: {
    id: 'nova', name: 'Nova', tag: 'The Starline Pilot', role: 'player',
    skin: '#d89a72', skinShade: '#a96c48', hair: '#ffb84d', hairDark: '#a84d22',
    shirt: '#193b78', shirt2: '#10254d', pants: '#11182e', accent: '#66e8ff',
    shoe: '#dffaff', eye: '#9ff8ff', style: 'spiky', accessory: 'visor',
    outfit: 'armor', glove: '#21365f', aura: '#66e8ff', build: 1,
  },
  mara: {
    id: 'mara', name: 'Mara', tag: 'The Bassline Pirate', role: 'opponent',
    skin: '#b96f50', skinShade: '#87482f', hair: '#17473b', hairDark: '#09241f',
    shirt: '#592d25', shirt2: '#321814', pants: '#1b2521', accent: '#f3c75f',
    shoe: '#d2a94a', eye: '#eaff82', style: 'long', accessory: 'crown',
    outfit: 'cloak', glove: '#4a1f18', aura: '#f3c75f', build: 1.06,
  },
  io: {
    id: 'io', name: 'Io', tag: 'The Lunar Archivist', role: 'player',
    skin: '#e7c3d3', skinShade: '#bd91a8', hair: '#d8e3ff', hairDark: '#7f8eb8',
    shirt: '#4a4f91', shirt2: '#292d64', pants: '#1c1e43', accent: '#c1ffef',
    shoe: '#effcff', eye: '#f1eaff', style: 'buns', accessory: 'glasses',
    outfit: 'hoodie', glove: '#6872a7', aura: '#c1ffef', build: 0.92,
  },
  rook: {
    id: 'rook', name: 'Rook', tag: 'The Concrete Cipher', role: 'opponent',
    skin: '#7d5a46', skinShade: '#563925', hair: '#20201f', hairDark: '#090909',
    shirt: '#d49a33', shirt2: '#82591a', pants: '#25272b', accent: '#ff7448',
    shoe: '#bdbfc2', eye: '#ffcf66', style: 'cap', accessory: 'none',
    outfit: 'jacket', glove: '#35373b', aura: '#ff7448', build: 1.12,
  },
  silk: {
    id: 'silk', name: 'Silk', tag: 'The Velvet Acrobat', role: 'player',
    skin: '#8f5f45', skinShade: '#63402f', hair: '#ff6dc6', hairDark: '#9d286d',
    shirt: '#521d55', shirt2: '#301032', pants: '#23182d', accent: '#71f4df',
    shoe: '#e7fff8', eye: '#ffb9e5', style: 'long', accessory: 'flower',
    outfit: 'dress', glove: '#7d387d', aura: '#71f4df', build: 0.96,
  },
  pixel: {
    id: 'pixel', name: 'Pixel', tag: 'The Tiny Speedrunner', role: 'player',
    skin: '#f0bf96', skinShade: '#c68f65', hair: '#55df92', hairDark: '#1d7950',
    shirt: '#214d86', shirt2: '#143159', pants: '#17213b', accent: '#ffdf55',
    shoe: '#6fffb1', eye: '#1e2638', style: 'cap', accessory: 'headphones',
    outfit: 'hoodie', glove: '#2c587f', aura: '#55df92', build: 0.86,
  },
  tempest: {
    id: 'tempest', name: 'Tempest', tag: 'The Storm Conductor', role: 'opponent',
    skin: '#c8b0df', skinShade: '#9b82b5', hair: '#e9f7ff', hairDark: '#84a5b8',
    shirt: '#273c67', shirt2: '#172442', pants: '#10172b', accent: '#58cfff',
    shoe: '#c7efff', eye: '#d9ffff', style: 'spiky', accessory: 'glasses',
    outfit: 'armor', glove: '#3d536f', aura: '#58cfff', build: 1.08,
  },
  ember: {
    id: 'ember', name: 'Ember', tag: 'The Furnace Poet', role: 'player',
    skin: '#8b4b38', skinShade: '#5d3025', hair: '#ff7a31', hairDark: '#9f2c18',
    shirt: '#7a1d20', shirt2: '#441013', pants: '#211519', accent: '#ffd35a',
    shoe: '#ffb15c', eye: '#ffe49a', style: 'buns', accessory: 'flower',
    outfit: 'jacket', glove: '#55232a', aura: '#ff7a31', build: 1,
  },
  frost: {
    id: 'frost', name: 'Frost', tag: 'The Iceglass DJ', role: 'opponent',
    skin: '#cde1ed', skinShade: '#91adb9', hair: '#a9efff', hairDark: '#4a9bb5',
    shirt: '#365b85', shirt2: '#203654', pants: '#182336', accent: '#effcff',
    shoe: '#a9efff', eye: '#eaffff', style: 'long', accessory: 'visor',
    outfit: 'cloak', glove: '#d7f8ff', aura: '#a9efff', build: 1.01,
  },
  reverb: {
    id: 'reverb', name: 'Reverb', tag: 'The Echo Giant', role: 'opponent',
    skin: '#7e9b70', skinShade: '#52664a', hair: '#c7a7ff', hairDark: '#675094',
    shirt: '#30244a', shirt2: '#18122b', pants: '#11101c', accent: '#ffcf73',
    shoe: '#a99bd5', eye: '#fff0ad', style: 'horns', accessory: 'crown',
    outfit: 'armor', glove: '#4b3d66', aura: '#c7a7ff', build: 1.18,
  },
  yumi: {
    id: 'yumi', name: 'Yumi', tag: 'The Petal Technician', role: 'player',
    skin: '#efc3ae', skinShade: '#c9957d', hair: '#7560b7', hairDark: '#3e316f',
    shirt: '#d9b7ff', shirt2: '#8d67ba', pants: '#393153', accent: '#ff78ab',
    shoe: '#fff0f7', eye: '#7e4f79', style: 'buns', accessory: 'flower',
    outfit: 'dress', glove: '#a584cf', aura: '#ff78ab', build: 0.91,
  },
  atlas: {
    id: 'atlas', name: 'Atlas', tag: 'The Worldbeat Titan', role: 'opponent',
    skin: '#754e3b', skinShade: '#50342a', hair: '#41372f', hairDark: '#1d1815',
    shirt: '#315c50', shirt2: '#1b3932', pants: '#1d2522', accent: '#e7bd62',
    shoe: '#4d725f', eye: '#ffe39a', style: 'horns', accessory: 'crown',
    outfit: 'armor', glove: '#6a503a', aura: '#e7bd62', build: 1.15,
  },
  whisper: {
    id: 'whisper', name: 'Whisper', tag: 'The Quiet Frequency', role: 'player',
    skin: '#b39b88', skinShade: '#8a7565', hair: '#d5e0df', hairDark: '#788f8f',
    shirt: '#5a7777', shirt2: '#344949', pants: '#222f31', accent: '#d8fff7',
    shoe: '#eefdf9', eye: '#cafff1', style: 'long', accessory: 'glasses',
    outfit: 'hoodie', glove: '#7b9794', aura: '#d8fff7', build: 0.95,
  },
  circuit: {
    id: 'circuit', name: 'Circuit', tag: 'The Grid Phantom', role: 'opponent',
    skin: '#9ba2bc', skinShade: '#69718e', hair: '#ffde58', hairDark: '#b47720',
    shirt: '#20283d', shirt2: '#101522', pants: '#090b12', accent: '#51ffc7',
    shoe: '#51ffc7', eye: '#ffef99', style: 'glitch', accessory: 'antenna',
    outfit: 'armor', glove: '#303a50', aura: '#51ffc7', build: 1.04, robot: true,
  },
  sol: {
    id: 'sol', name: 'Sol', tag: 'The Solar Drummer', role: 'opponent',
    skin: '#c58d61', skinShade: '#965f3d', hair: '#ffcf45', hairDark: '#c46c20',
    shirt: '#ff8b28', shirt2: '#9f3f16', pants: '#442017', accent: '#fff1a1',
    shoe: '#ffcf45', eye: '#fff5bb', style: 'spiky', accessory: 'visor',
    outfit: 'jacket', glove: '#803619', aura: '#ffcf45', build: 1.07,
  },
  mona: {
    id: 'mona', name: 'Mona', tag: 'The Midnight Muse', role: 'player',
    skin: '#d9b58e', skinShade: '#ad8a63', hair: '#25243f', hairDark: '#090913',
    shirt: '#5d4a8b', shirt2: '#362851', pants: '#1d1a30', accent: '#ff96d8',
    shoe: '#ded0ff', eye: '#d3bcff', style: 'long', accessory: 'glasses',
    outfit: 'dress', glove: '#755e9d', aura: '#ff96d8', build: 0.98,
  },
  zero: {
    id: 'zero', name: 'Zero', tag: 'The Null Champion', role: 'opponent',
    skin: '#6d6f88', skinShade: '#46475a', hair: '#1d1d2c', hairDark: '#05050a',
    shirt: '#e3e7ef', shirt2: '#929aaa', pants: '#171923', accent: '#ff3838',
    shoe: '#d9dde5', eye: '#ff3838', style: 'glitch', accessory: 'antenna',
    outfit: 'armor', glove: '#30313d', aura: '#ff3838', build: 1.1, robot: true,
  },
  aria: {
    id: 'aria', name: 'Aria', tag: 'The Skyglass Singer', role: 'player',
    skin: '#f2c8aa', skinShade: '#be9477', hair: '#78baff', hairDark: '#355fa1',
    shirt: '#8dcfff', shirt2: '#4e78aa', pants: '#263b63', accent: '#fff1ff',
    shoe: '#effaff', eye: '#6c81dc', style: 'long', accessory: 'headphones',
    outfit: 'dress', glove: '#91b8de', aura: '#78baff', build: 0.94,
  },
  hex: {
    id: 'hex', name: 'Hex', tag: 'The Sixfold Sorcerer', role: 'opponent',
    skin: '#af89cc', skinShade: '#80619a', hair: '#5e2e88', hairDark: '#301642',
    shirt: '#1a1638', shirt2: '#0d0b24', pants: '#090816', accent: '#d979ff',
    shoe: '#5e2e88', eye: '#e9aaff', style: 'horns', accessory: 'crown',
    outfit: 'cloak', glove: '#33205a', aura: '#d979ff', build: 1.09,
  },
  titan: {
    id: 'titan', name: 'Titan', tag: 'The Final Authority', role: 'boss',
    skin: '#6f7993', skinShade: '#464e64', hair: '#e8edf7', hairDark: '#78859e',
    shirt: '#261d43', shirt2: '#130f27', pants: '#0d0c18', accent: '#ffcf45',
    shoe: '#c6cedd', eye: '#ffcf45', style: 'horns', accessory: 'crown',
    outfit: 'armor', glove: '#3a3752', aura: '#ffcf45', build: 1.22,
  },
};

export const CHARACTER_LIST = Object.values(CHARACTERS);

/* Per-character synth voices: the same note sounds different depending on who sings it. */
export const CHARACTER_VOICES = {
  riff:  { wave: 'sawtooth', root: 64, filter: 2200, vibrato: 5, gain: 0.9 },
  vex:   { wave: 'triangle', root: 52, filter: 1400, vibrato: 4, gain: 0.85 },
  mochi: { wave: 'square',   root: 76, filter: 3200, vibrato: 7, gain: 0.7 },
  bolt:  { wave: 'square',   root: 48, filter: 1100, vibrato: 2, gain: 0.8 },
  luna:  { wave: 'sine',     root: 69, filter: 2600, vibrato: 6, gain: 0.8 },
  nyx:   { wave: 'sawtooth', root: 45, filter: 900,  vibrato: 3, gain: 0.9 },
  echo:  { wave: 'triangle', root: 60, filter: 1800, vibrato: 4, gain: 0.85 },
  glitch:{ wave: 'square',   root: 55, filter: 2400, vibrato: 9, gain: 0.65 },
  gold:  { wave: 'sawtooth', root: 67, filter: 2800, vibrato: 5, gain: 0.9 },
  nova: { wave: 'sawtooth', root: 72, filter: 2600, vibrato: 3, gain: 0.8 },
  mara: { wave: 'triangle', root: 48, filter: 1250, vibrato: 2, gain: 0.95 },
  io: { wave: 'sine', root: 64, filter: 3000, vibrato: 7, gain: 0.68 },
  rook: { wave: 'square', root: 50, filter: 1050, vibrato: 1, gain: 0.92 },
  silk: { wave: 'sawtooth', root: 69, filter: 2100, vibrato: 8, gain: 0.78 },
  pixel: { wave: 'square', root: 79, filter: 3400, vibrato: 2, gain: 0.68 },
  tempest: { wave: 'triangle', root: 57, filter: 1650, vibrato: 10, gain: 0.82 },
  ember: { wave: 'sawtooth', root: 55, filter: 1350, vibrato: 6, gain: 0.9 },
  frost: { wave: 'sine', root: 74, filter: 3600, vibrato: 4, gain: 0.7 },
  reverb: { wave: 'triangle', root: 43, filter: 900, vibrato: 3, gain: 1 },
  yumi: { wave: 'sine', root: 77, filter: 3100, vibrato: 9, gain: 0.72 },
  atlas: { wave: 'sawtooth', root: 46, filter: 1150, vibrato: 2, gain: 0.98 },
  whisper: { wave: 'sine', root: 62, filter: 1450, vibrato: 5, gain: 0.55 },
  circuit: { wave: 'square', root: 59, filter: 2800, vibrato: 12, gain: 0.76 },
  sol: { wave: 'sawtooth', root: 65, filter: 2400, vibrato: 5, gain: 0.88 },
  mona: { wave: 'triangle', root: 60, filter: 1950, vibrato: 11, gain: 0.78 },
  zero: { wave: 'square', root: 40, filter: 750, vibrato: 14, gain: 0.9 },
  aria: { wave: 'sine', root: 71, filter: 3300, vibrato: 8, gain: 0.75 },
  hex: { wave: 'triangle', root: 53, filter: 1700, vibrato: 13, gain: 0.86 },
  titan: { wave: 'sawtooth', root: 38, filter: 800, vibrato: 4, gain: 1 },
};

/* Motion profiles keep each legend's idle groove and performance silhouette distinct. */
export const CHARACTER_MOTIONS = {
  nova: { style: 'float', speed: 1.15, bob: 4.2, sway: 0.035, arms: 1.2 },
  mara: { style: 'swagger', speed: 0.78, bob: 1.8, sway: 0.075, arms: 2.8 },
  io: { style: 'orbit', speed: 0.62, bob: 2.3, sway: 0.052, arms: 1.6 },
  rook: { style: 'grounded', speed: 0.7, bob: 1.2, sway: 0.018, arms: 0.7 },
  silk: { style: 'dance', speed: 1.35, bob: 3.2, sway: 0.095, arms: 4.5 },
  pixel: { style: 'bounce', speed: 1.6, bob: 5.2, sway: 0.025, arms: 2.4 },
  tempest: { style: 'conduct', speed: 0.95, bob: 2.5, sway: 0.06, arms: 5.5 },
  ember: { style: 'pulse', speed: 1.12, bob: 2.8, sway: 0.045, arms: 3.4 },
  frost: { style: 'glide', speed: 0.58, bob: 1.5, sway: 0.04, arms: 1.1 },
  reverb: { style: 'heavy', speed: 0.55, bob: 1.4, sway: 0.025, arms: 2.1 },
  yumi: { style: 'flutter', speed: 1.28, bob: 3.8, sway: 0.07, arms: 4.1 },
  atlas: { style: 'stomp', speed: 0.68, bob: 2.1, sway: 0.02, arms: 1.5 },
  whisper: { style: 'breath', speed: 0.42, bob: 1.6, sway: 0.025, arms: 0.8 },
  circuit: { style: 'glitch', speed: 1.9, bob: 2.8, sway: 0.045, arms: 3.2 },
  sol: { style: 'drum', speed: 1.08, bob: 3.5, sway: 0.035, arms: 4.8 },
  mona: { style: 'sway', speed: 0.88, bob: 2.7, sway: 0.085, arms: 2.6 },
  zero: { style: 'glitch', speed: 2.2, bob: 2.2, sway: 0.03, arms: 2.8 },
  aria: { style: 'float', speed: 0.82, bob: 3.7, sway: 0.055, arms: 2.2 },
  hex: { style: 'spell', speed: 1.05, bob: 2.8, sway: 0.065, arms: 4.4 },
  titan: { style: 'heavy', speed: 0.48, bob: 1.1, sway: 0.016, arms: 1.8 },
};

/* ---------- low level helpers ---------- */
const OUTLINE = 'rgba(18, 9, 32, 0.9)';

function limb(ctx, pts, width, color, outline = OUTLINE) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 7;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function outlinedRound(ctx, x, y, w, h, r, fill, outline = OUTLINE, lw = 4) {
  fillRound(ctx, x, y, w, h, r, fill);
  if (outline) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function outlinedCircle(ctx, x, y, r, fill, outline = OUTLINE, lw = 4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

/* ---------- hair / head ---------- */
function drawHairBack(ctx, cfg, t, anim) {
  const sway = Math.sin(t * 2.2) * 2;
  ctx.fillStyle = cfg.hairDark;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  switch (cfg.style) {
    case 'long':
      ctx.beginPath();
      ctx.moveTo(-36, -26);
      ctx.bezierCurveTo(-58, 10, -52, 56, -38 + sway, 82);
      ctx.quadraticCurveTo(-10, 96, 10, 82);
      ctx.bezierCurveTo(36, 54, 52, 16, 38, -26);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      break;
    case 'horns':
      ctx.beginPath();
      ctx.moveTo(-38, -20);
      ctx.bezierCurveTo(-60, 20, -48, 70, -28, 92);
      ctx.quadraticCurveTo(0, 104, 30, 92);
      ctx.bezierCurveTo(54, 62, 60, 10, 36, -22);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // horns
      ctx.fillStyle = cfg.accent;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 22, -34);
        ctx.quadraticCurveTo(s * 52, -72, s * 64, -108);
        ctx.quadraticCurveTo(s * 42, -86, s * 18, -58);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = shade(cfg.accent, -30);
        ctx.beginPath();
        ctx.moveTo(s * 34, -70);
        ctx.quadraticCurveTo(s * 52, -90, s * 60, -102);
        ctx.quadraticCurveTo(s * 46, -84, s * 32, -68);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = cfg.accent;
      }
      break;
    case 'buns':
      outlinedCircle(ctx, -32, -38, 22, cfg.hairDark);
      outlinedCircle(ctx, 34, -40, 24, cfg.hairDark);
      ctx.fillStyle = cfg.hair;
      ctx.beginPath();
      ctx.arc(-32, -38, 14, 0.4, 5.4); ctx.fill();
      ctx.beginPath();
      ctx.arc(34, -40, 15, 0.4, 5.4); ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -12, 45, 38, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
      break;
    case 'spiky':
      ctx.beginPath();
      ctx.moveTo(-42, -20);
      ctx.lineTo(-58, -42); ctx.lineTo(-44, -42);
      ctx.lineTo(-54, -68); ctx.lineTo(-34, -56);
      ctx.lineTo(-32, -84); ctx.lineTo(-10, -64);
      ctx.lineTo(2, -92); ctx.lineTo(18, -66);
      ctx.lineTo(36, -84); ctx.lineTo(40, -56);
      ctx.lineTo(60, -66); ctx.lineTo(52, -38);
      ctx.lineTo(64, -28); ctx.lineTo(42, -16);
      ctx.closePath();
      ctx.fillStyle = cfg.hairDark; ctx.fill(); ctx.stroke();
      break;
    case 'cap':
      ctx.beginPath();
      ctx.ellipse(0, -14, 46, 40, 0, Math.PI * 0.95, TAU * 0.98);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
      break;
    case 'glitch': {
      ctx.fillStyle = cfg.hairDark;
      const cells = [[-44,-46,22,18],[-18,-58,26,16],[12,-50,20,20],[30,-36,18,22],[-48,-24,18,20],[-6,-30,18,14]];
      for (const [x, y, w, h] of cells) ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = cfg.hair; ctx.lineWidth = 2;
      for (const [x, y, w, h] of cells) ctx.strokeRect(x, y, w, h);
      break;
    }
    default:
      ctx.beginPath();
      ctx.ellipse(0, -16, 44, 40, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
  }
}

function drawHairFront(ctx, cfg, t) {
  ctx.fillStyle = cfg.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  switch (cfg.style) {
    case 'spiky': {
      ctx.beginPath();
      ctx.moveTo(-40, -20);
      ctx.lineTo(-24, -44);
      ctx.lineTo(-6, -30);
      ctx.lineTo(6, -48);
      ctx.lineTo(22, -32);
      ctx.lineTo(40, -44);
      ctx.lineTo(44, -14);
      ctx.quadraticCurveTo(20, -28, 2, -22);
      ctx.quadraticCurveTo(-18, -26, -40, -20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(cfg.hair, -35);
      ctx.beginPath();
      ctx.moveTo(-24, -44); ctx.lineTo(-6, -30); ctx.lineTo(-12, -20); ctx.closePath(); ctx.fill();
      break;
    }
    case 'buns':
    case 'long': {
      ctx.beginPath();
      ctx.moveTo(-42, -18);
      ctx.quadraticCurveTo(-36, -48, 0, -50);
      ctx.quadraticCurveTo(38, -48, 42, -16);
      ctx.quadraticCurveTo(24, -34, 8, -26);
      ctx.quadraticCurveTo(-12, -40, -42, -18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(cfg.hair, 18);
      ctx.beginPath();
      ctx.moveTo(4, -46); ctx.quadraticCurveTo(30, -38, 40, -18);
      ctx.quadraticCurveTo(22, -32, 8, -26); ctx.closePath(); ctx.fill();
      break;
    }
    case 'horns': {
      ctx.beginPath();
      ctx.moveTo(-44, -16);
      ctx.quadraticCurveTo(-40, -54, 2, -54);
      ctx.quadraticCurveTo(40, -50, 44, -14);
      ctx.quadraticCurveTo(30, -26, 14, -32);
      ctx.lineTo(6, -16); ctx.lineTo(-6, -32);
      ctx.quadraticCurveTo(-28, -26, -44, -16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      break;
    }
    case 'cap': {
      ctx.beginPath();
      ctx.moveTo(-44, -22);
      ctx.quadraticCurveTo(-34, -52, 8, -50);
      ctx.quadraticCurveTo(40, -46, 44, -20);
      ctx.quadraticCurveTo(22, -34, 4, -30);
      ctx.quadraticCurveTo(-20, -36, -44, -22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // cap
      ctx.beginPath();
      ctx.ellipse(-2, -40, 44, 30, -0.08, Math.PI, TAU);
      ctx.fillStyle = cfg.accent; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -40); ctx.lineTo(62, -30); ctx.lineTo(58, -20); ctx.lineTo(8, -30);
      ctx.closePath(); ctx.fillStyle = shade(cfg.accent, -25); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cfg.shirt2;
      ctx.beginPath(); ctx.arc(0, -52, 6, 0, TAU); ctx.fill();
      break;
    }
    case 'glitch': {
      ctx.fillStyle = cfg.hair;
      const cells = [[-42,-44,24,16],[-8,-54,24,14],[22,-46,20,18],[-30,-30,20,14],[6,-32,22,12]];
      for (const [x, y, w, h] of cells) {
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
      }
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(0, -14, 44, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill(); ctx.stroke();
    }
  }
}

function drawAccessory(ctx, cfg, t) {
  const acc = cfg.accessory;
  if (acc === 'headphones') {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, -6, 46, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -6, 46, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    for (const s of [-1, 1]) {
      outlinedRound(ctx, s * 36 - 10, -12, 20, 30, 8, cfg.shirt2);
      ctx.fillStyle = cfg.accent;
      ctx.beginPath(); ctx.arc(s * 36, 3, 4, 0, TAU); ctx.fill();
    }
  } else if (acc === 'glasses') {
    ctx.strokeStyle = '#f4e9ff'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(s === -1 ? -28 : 8, -12, 22, 17, 6); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(8, -5); ctx.stroke();
  } else if (acc === 'flower') {
    const px = 30, py = -44;
    ctx.fillStyle = '#fff6ff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + t * 0.15;
      ellipse(ctx, px + Math.cos(a) * 8, py + Math.sin(a) * 8, 6, 6, i % 2 ? '#ffd1f0' : '#ffffff');
    }
    ellipse(ctx, px, py, 4, 4, cfg.accent);
  } else if (acc === 'crown') {
    ctx.fillStyle = cfg.accent;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -46); ctx.lineTo(-24, -64); ctx.lineTo(-12, -54);
    ctx.lineTo(0, -70); ctx.lineTo(12, -54); ctx.lineTo(24, -64); ctx.lineTo(28, -46);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ellipse(ctx, 0, -58, 4, 4, '#fff3a8');
  } else if (acc === 'antenna') {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -48); ctx.quadraticCurveTo(24, -82, 40, -80); ctx.stroke();
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(8, -48); ctx.quadraticCurveTo(24, -82, 40, -80); ctx.stroke();
    ellipse(ctx, 40, -80, 6, 6, cfg.accent);
  }
}

function drawHeadLocal(ctx, cfg, t, anim, seed = 0) {
  const sing = anim.sing || 0;
  const hurt = anim.hurt || 0;
  const blinkPhase = (t * 0.9 + seed * 1.7) % 4.4;
  const blink = blinkPhase < 0.16 && sing < 0.4;
  const moodTilt = (anim.dir === 0 ? -0.05 : anim.dir === 3 ? 0.05 : 0) + Math.sin(t * 1.8) * 0.015;
  ctx.save();
  ctx.rotate(moodTilt);

  drawHairBack(ctx, cfg, t, anim);

  // neck
  outlinedRound(ctx, -12, 28, 24, 24, 8, cfg.skinShade);

  // ears
  for (const s of [-1, 1]) outlinedCircle(ctx, s * 40, 4, 10, cfg.skin, OUTLINE, 3);

  if (cfg.style === 'robot' || cfg.style === 'glitch') {
    // metallic head
    const g = ctx.createLinearGradient(0, -44, 0, 44);
    g.addColorStop(0, shade(cfg.skin, 28));
    g.addColorStop(0.5, cfg.skin);
    g.addColorStop(1, cfg.skinShade);
    ctx.beginPath(); ctx.roundRect(-42, -44, 84, 88, 24);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    // cheek vents
    ctx.strokeStyle = shade(cfg.skinShade, -20); ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-34, 18 + i * 7); ctx.lineTo(-20, 18 + i * 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, 18 + i * 7); ctx.lineTo(34, 18 + i * 7); ctx.stroke();
    }
    // visor
    const vg = ctx.createLinearGradient(-30, -20, 30, 6);
    vg.addColorStop(0, 'rgba(12,20,48,0.96)');
    vg.addColorStop(0.6, cfg.accent);
    vg.addColorStop(1, 'rgba(12,20,48,0.96)');
    ctx.beginPath(); ctx.roundRect(-32, -22, 64, 28, 12);
    ctx.fillStyle = vg; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
    // eyes
    ctx.fillStyle = '#ffffff';
    for (const s of [-1, 1]) {
      if (blink) { ctx.fillRect(s * 16 - 6, 2, 12, 2); continue; }
      ctx.beginPath(); ctx.ellipse(s * 16, 1, 7, 8, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = cfg.eye;
    for (const s of [-1, 1]) {
      if (blink) continue;
      ctx.beginPath(); ctx.arc(s * 16 + 2, 1, 4, 0, TAU); ctx.fill();
    }
    // mouth speaker
    ctx.strokeStyle = shade(cfg.skinShade, -30); ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const hh = sing > 0.05 ? 3 + sing * 7 : 2.5;
      ctx.beginPath(); ctx.moveTo(4 + i * 7, 24 - hh / 2); ctx.lineTo(4 + i * 7, 24 + hh / 2); ctx.stroke();
    }
    if (cfg.style === 'glitch') {
      ctx.fillStyle = cfg.accent;
      for (let i = 0; i < 4; i++) {
        const gx = Math.sin(t * 3 + i * 2.1) * 40;
        ctx.fillRect(gx, -36 + i * 20, 8, 3);
      }
    }
    ctx.restore();
    return;
  }

  // face
  const faceGrad = ctx.createRadialGradient(-10, -16, 8, 0, 0, 48);
  faceGrad.addColorStop(0, shade(cfg.skin, 18));
  faceGrad.addColorStop(1, cfg.skin);
  ctx.beginPath(); ctx.ellipse(0, 0, 42, 44, 0, 0, TAU);
  ctx.fillStyle = faceGrad; ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();

  // blush
  ctx.fillStyle = 'rgba(255, 110, 150, 0.28)';
  ellipse(ctx, -24, 16, 10, 5, 'rgba(255, 110, 150, 0.28)');
  ellipse(ctx, 28, 14, 9, 5, 'rgba(255, 110, 150, 0.24)');

  // eyes
  const eyeY = -4;
  for (const s of [-1, 1]) {
    const ex = s === -1 ? -16 : 18;
    if (blink) {
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ex, eyeY + 3, 7, 0.15, Math.PI - 0.15); ctx.stroke();
      continue;
    }
    ctx.beginPath(); ctx.ellipse(ex, eyeY, 9, 11, 0, 0, TAU);
    ctx.fillStyle = '#fffafd'; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(ex + 3, eyeY + 1, 4.6, 0, TAU);
    ctx.fillStyle = cfg.eye; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 4.5, eyeY - 1, 1.7, 0, TAU);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    if (hurt > 0.3) {
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ex - 7, eyeY - 12); ctx.lineTo(ex + 7, eyeY - 7); ctx.stroke();
    }
  }

  // eyebrows
  ctx.strokeStyle = cfg.hairDark; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const browRaise = sing > 0.1 ? -4 : 0;
  ctx.beginPath();
  ctx.moveTo(-26, -22 + browRaise + (hurt ? 4 : 0));
  ctx.quadraticCurveTo(-17, -28 + browRaise, -7, -22 + browRaise);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, -22 + browRaise);
  ctx.quadraticCurveTo(18, -28 + browRaise, 28, -21 + browRaise + (hurt ? 4 : 0));
  ctx.stroke();

  // nose
  ctx.strokeStyle = cfg.skinShade; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(27, 6, 5, 0.4, 2.4); ctx.stroke();

  // mouth
  const mx = 13, my = 24;
  if (hurt > 0.25) {
    ctx.strokeStyle = '#4a1730'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(mx - 9, my + 3); ctx.quadraticCurveTo(mx, my - 4, mx + 9, my + 3); ctx.stroke();
  } else if (sing > 0.08) {
    const open = 4 + sing * 14;
    ctx.beginPath(); ctx.ellipse(mx, my, 9, open, 0, 0, TAU);
    ctx.fillStyle = '#3b1028'; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(mx, my + open * 0.45, 6, open * 0.32, 0, 0, TAU);
    ctx.fillStyle = '#ff6f9f'; ctx.fill();
    if (open > 9) {
      ctx.fillStyle = '#fff4f8';
      ctx.fillRect(mx - 6, my - open + 2, 12, 3);
    }
  } else {
    ctx.strokeStyle = '#4a1730'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(mx, my - 4, 9, 0.2, Math.PI - 0.2); ctx.stroke();
  }

  drawHairFront(ctx, cfg, t);
  drawAccessory(ctx, cfg, t);
  ctx.restore();
}

/* ---------- full body ---------- */
function poseHands(dir, t, singing) {
  const sway = Math.sin(t * 2.6) * 2.5;
  switch (dir) {
    case 0:
      return { L: [[-30, -140], [-62, -138], [-84, -120]], R: [[30, -140], [48, -126], [26, -110]] };
    case 3:
      return { L: [[-30, -140], [-46, -128], [-18, -108]], R: [[30, -140], [64, -140], [88, -122]] };
    case 1:
      return { L: [[-30, -140], [-44, -116], [-12, -94]], R: [[30, -140], [48, -118], [22, -92]] };
    case 2:
      return { L: [[-30, -140], [-54, -172], [-48, -206 + sway]], R: [[30, -140], [56, -176], [54, -212 - sway]] };
    default:
      return { L: [[-30, -140], [-42, -112], [-40 + sway, -84]], R: [[30, -140], [44, -114], [42 - sway, -86]] };
  }
}

function victoryHands(kind, t) {
  const sway = Math.sin(t * 3.2) * 4;
  if (kind > 0) {
    return {
      L: [[-30, -140], [-58, -172], [-46 + sway, -214]],
      R: [[30, -140], [58, -172], [46 - sway, -214]],
    };
  }
  return {
    L: [[-30, -140], [-46, -104], [-32 + sway * 0.5, -72]],
    R: [[30, -140], [46, -104], [32 - sway * 0.5, -72]],
  };
}

export function drawCharacter(ctx, charId, x, y, scale, facing, anim = {}) {
  const cfg = CHARACTERS[charId] || CHARACTERS.riff;
  const t = anim.time || 0;
  const dir = anim.dir ?? -1;
  const victory = clamp(anim.victory || 0, -1, 1);
  let sing = clamp(anim.sing || 0, 0, 1);
  if (victory > 0) sing = Math.max(sing, 0.75);
  const hurt = clamp(anim.hurt || 0, 0, 1);
  const bounce = anim.bounce || 0;
  const seed = (hashString(charId) % 100) / 100;
  const motion = CHARACTER_MOTIONS[charId] || { style: 'default', speed: 1, bob: 2.2, sway: 0.012, arms: 2.6 };
  const motionT = t * motion.speed;
  const victoryHop = victory > 0 ? Math.abs(Math.sin(motionT * 5.4)) * 9 : 0;
  const bob = Math.sin(motionT * 2.7 + seed * 6) * motion.bob + bounce * 4 + victoryHop + (victory < 0 ? -5 : 0);
  const lean = (dir === 0 ? -0.05 : dir === 3 ? 0.05 : 0)
    + (Math.sin(motionT * 1.9 + seed) * motion.sway)
    + victory * 0.035 + (victory < 0 ? -0.08 : 0);
  const shakeX = hurt > 0 ? Math.sin(motionT * (motion.style === 'glitch' ? 46 : 36)) * 4 * hurt : 0;
  ctx.motionProfile = motion;

  ctx.save();
  ctx.translate(x + shakeX, y);
  ctx.scale(facing * scale * (cfg.build || 1), scale * (cfg.build || 1));
  ctx.translate(0, bob);
  ctx.rotate(lean);

  // shadow
  ctx.beginPath(); ctx.ellipse(0, 3, 46, 10, 0, 0, TAU);
  ctx.fillStyle = 'rgba(5, 2, 15, 0.38)'; ctx.fill();

  // cape / back cloth
  if (cfg.outfit === 'cloak') {
    ctx.beginPath();
    ctx.moveTo(-30, -148);
    ctx.quadraticCurveTo(-70, -80, -52, 6 + Math.sin(t * 2.2) * 4);
    ctx.quadraticCurveTo(0, 26, 52, 6 - Math.sin(t * 2.2) * 4);
    ctx.quadraticCurveTo(70, -80, 30, -148);
    ctx.closePath();
    ctx.fillStyle = cfg.shirt2; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = hexToRgba(cfg.accent, 0.45); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-30, -140); ctx.quadraticCurveTo(-54, -60, -38, 0); ctx.stroke();
  }

  // legs
  const legSwing = Math.sin(motionT * 5.4 + seed) * (3 + (motion.style === 'stomp' || motion.style === 'heavy' ? 2 : 0)) + (bounce * 2);
  const hipY = -70;
  limb(ctx, [[-18, hipY], [-22 + legSwing, -34], [-24 + legSwing, -8]], 16, cfg.pants);
  limb(ctx, [[18, hipY], [22 - legSwing, -34], [24 - legSwing, -8]], 16, cfg.pants);
  // shoes
  outlinedRound(ctx, -42 + legSwing, -12, 34, 15, 6, cfg.shoe);
  outlinedRound(ctx, 8 - legSwing, -12, 34, 15, 6, cfg.shoe);
  ctx.strokeStyle = hexToRgba(cfg.accent, 0.9); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-38 + legSwing, -5); ctx.lineTo(-12 + legSwing, -5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12 - legSwing, -5); ctx.lineTo(38 - legSwing, -5); ctx.stroke();

  // torso
  if (cfg.outfit === 'dress') {
    ctx.beginPath();
    ctx.moveTo(-28, -148);
    ctx.quadraticCurveTo(-36, -110, -44, -62);
    ctx.quadraticCurveTo(0, -46, 44, -62);
    ctx.quadraticCurveTo(36, -110, 28, -148);
    ctx.closePath();
    ctx.fillStyle = cfg.shirt; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-44, -62); ctx.quadraticCurveTo(0, -46, 44, -62); ctx.lineTo(40, -74); ctx.quadraticCurveTo(0, -58, -40, -74); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hexToRgba(cfg.accent, 0.5);
    ctx.beginPath(); ctx.ellipse(0, -112, 8, 22, 0, 0, TAU); ctx.fill();
  } else if (cfg.outfit === 'armor') {
    ctx.beginPath();
    ctx.moveTo(-34, -146);
    ctx.lineTo(-40, -96); ctx.lineTo(-24, -62);
    ctx.lineTo(24, -62); ctx.lineTo(40, -96);
    ctx.lineTo(34, -146);
    ctx.closePath();
    ctx.fillStyle = cfg.shirt; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    // chest plate
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-26, -138); ctx.lineTo(26, -138); ctx.lineTo(20, -88); ctx.lineTo(0, -78); ctx.lineTo(-20, -88); ctx.closePath(); ctx.fill();
    // core
    const glow = 0.6 + Math.sin(t * 4) * 0.2 + sing * 0.3;
    ctx.beginPath(); ctx.arc(0, -108, 9 + glow * 2, 0, TAU);
    ctx.fillStyle = cfg.accent; ctx.fill();
    ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, -108, 17 + glow * 3, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  } else if (cfg.outfit === 'hoodie') {
    outlinedRound(ctx, -34, -150, 68, 88, 24, cfg.shirt);
    // hood
    ctx.beginPath(); ctx.ellipse(0, -142, 36, 16, 0, 0, TAU);
    ctx.fillStyle = cfg.shirt2; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
    // pocket
    outlinedRound(ctx, -24, -104, 48, 26, 10, cfg.shirt2, OUTLINE, 3);
    ctx.fillStyle = cfg.accent;
    ctx.fillRect(-3, -112, 6, 20);
  } else {
    outlinedRound(ctx, -34, -150, 68, 88, 24, cfg.shirt);
    // jacket panels
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-34, -146); ctx.lineTo(-6, -140); ctx.lineTo(-14, -70); ctx.lineTo(-34, -66); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(34, -146); ctx.lineTo(6, -140); ctx.lineTo(14, -70); ctx.lineTo(34, -66); ctx.closePath(); ctx.fill();
    // collar
    ctx.fillStyle = cfg.shirt;
    ctx.beginPath(); ctx.moveTo(-20, -150); ctx.lineTo(0, -130); ctx.lineTo(20, -150); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
    // zipper
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(0, -68); ctx.stroke();
    // belt
    ctx.fillStyle = cfg.shirt2;
    ctx.fillRect(-34, -78, 68, 12);
    ctx.fillStyle = cfg.accent;
    ctx.fillRect(-7, -77, 14, 10);
  }

  // arms
  const hands = victory > 0 ? victoryHands(1, t) : victory < 0 ? victoryHands(-1, t) : poseHands(dir, t, sing);
  const sleeve = cfg.outfit === 'armor' ? shade(cfg.shirt, -12) : cfg.shirt;
  for (const side of ['L', 'R']) {
    const pts = hands[side];
    limb(ctx, pts, 13, sleeve);
    const [hx, hy] = pts[2];
    outlinedCircle(ctx, hx, hy, 8, cfg.glove || cfg.skin, OUTLINE, 3);
  }

  // neck + head
  outlinedRound(ctx, -11, -158, 22, 18, 7, cfg.skinShade);
  ctx.save();
  ctx.translate(0, -190);
  ctx.rotate(Math.sin(t * 2.1 + seed) * 0.018 + sing * 0.03 + victory * 0.04 + (victory < 0 ? -0.1 : 0));
  drawHeadLocal(ctx, cfg, t, { ...anim, sing, hurt, dir, victory }, seed);
  ctx.restore();

  // sparkle aura while singing
  if (sing > 0.5 && anim.sparkle !== false) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const a = t * 2.2 + i * 2.1;
      const px = Math.cos(a) * 62;
      const py = -150 + Math.sin(a * 1.4) * 42;
      ctx.fillStyle = hexToRgba(cfg.aura || cfg.accent, 0.55 * sing);
      ctx.beginPath(); ctx.arc(px, py, 2.5 + Math.sin(a * 3) * 1.2, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}

/* Draw just the head — used for HUD icons and small avatars. */
export function drawCharacterHead(ctx, charId, x, y, scale, time = 0, opts = {}) {
  const cfg = CHARACTERS[charId] || CHARACTERS.riff;
  const seed = (hashString(charId) % 100) / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  drawHeadLocal(ctx, cfg, time, {
    sing: opts.sing || 0, hurt: opts.hurt || 0, dir: opts.dir ?? -1,
  }, seed);
  ctx.restore();
}

export function drawCharacterPortrait(canvas, charId, facing = 1, time = 0, anim = {}) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || canvas.width;
  const h = canvas.clientHeight || canvas.height;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w / 250, h / 330) * 1.35;
  const feetY = h * 0.93;
  drawCharacter(ctx, charId, w / 2, feetY, scale, facing, {
    time, dir: anim.dir ?? -1, sing: anim.sing || 0, hurt: anim.hurt || 0, bounce: anim.bounce || 0, sparkle: false,
  });
}

/* Shared palette for lanes / notes */
export const LANE_COLORS = [
  { main: '#ff4fa3', light: '#ff9ccb', dark: '#a4115c', name: 'left' },
  { main: '#35d6ff', light: '#a5f0ff', dark: '#0a6b8c', name: 'down' },
  { main: '#6dff8a', light: '#c2ffcc', dark: '#167a34', name: 'up' },
  { main: '#ffb03a', light: '#ffe0a1', dark: '#a35b00', name: 'right' },
];
