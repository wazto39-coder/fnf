import { clamp, lerp, TAU, fillRound, ellipse, shade, hexToRgba, hashString } from './util.js';
import { EXPANSION_CHARACTERS, EXPANSION_VOICES } from './expansion.js';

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
};

/* Phase 11–20 roster: merged in place so existing legends and saves are untouched. */
Object.assign(CHARACTERS, EXPANSION_CHARACTERS);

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
};

/* Each expansion legend gets a distinct synthesized voice profile. */
Object.assign(CHARACTER_VOICES, EXPANSION_VOICES);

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
    case 'ponytail':
      ctx.beginPath();
      ctx.ellipse(0, -10, 43, 40, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(26, -38);
      ctx.bezierCurveTo(66, -16, 70 + sway, 42, 44 + sway, 88);
      ctx.bezierCurveTo(38, 54, 26, 24, 8, -6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case 'mohawk': {
      ctx.beginPath();
      ctx.ellipse(0, -12, 40, 36, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
      const crest = [[-30,-34],[-22,-62],[-10,-40],[-2,-78],[10,-42],[22,-66],[30,-34]];
      ctx.beginPath(); ctx.moveTo(crest[0][0], crest[0][1]);
      for (const [x, y] of crest) ctx.lineTo(x, y);
      ctx.closePath(); ctx.fillStyle = cfg.hair; ctx.fill(); ctx.stroke();
      break;
    }
    case 'bob':
      ctx.beginPath();
      ctx.moveTo(-46, -18);
      ctx.bezierCurveTo(-52, 26, -44, 46 + sway, -20, 48);
      ctx.quadraticCurveTo(0, 52, 20, 48);
      ctx.bezierCurveTo(44, 46, 52, 26, 46, -18);
      ctx.closePath(); ctx.fillStyle = cfg.hairDark; ctx.fill(); ctx.stroke();
      break;
    case 'braids':
      ctx.beginPath(); ctx.ellipse(0, -14, 44, 40, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.hairDark; ctx.fill();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 30, -8);
        ctx.bezierCurveTo(s * 48, 30, s * 38, 72, s * 30, 96);
        ctx.bezierCurveTo(s * 24, 70, s * 20, 34, s * 10, -4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = hexToRgba(cfg.hair, 0.65); ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(s * 32, 8 + i * 20, 7, 10, s * 0.25, 0, Math.PI); ctx.stroke();
        }
      }
      break;
    case 'wavy':
      ctx.beginPath();
      ctx.moveTo(-40, -24);
      ctx.bezierCurveTo(-58, 10, -54, 54, -42, 84);
      ctx.quadraticCurveTo(-24, 96, -8, 82);
      ctx.quadraticCurveTo(6, 96, 24, 82);
      ctx.bezierCurveTo(52, 54, 56, 8, 40, -24);
      ctx.closePath(); ctx.fillStyle = cfg.hairDark; ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = hexToRgba(cfg.hair, 0.45); ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-34 + i * 20, -16);
        ctx.quadraticCurveTo(-44 + i * 22, 34, -28 + i * 18, 74); ctx.stroke();
      }
      break;
    case 'helmet': {
      const hg = ctx.createLinearGradient(0, -54, 0, 42);
      hg.addColorStop(0, shade(cfg.hair, 24));
      hg.addColorStop(1, cfg.hairDark);
      ctx.beginPath(); ctx.ellipse(0, -12, 46, 44, 0, Math.PI, TAU);
      ctx.fillStyle = hg; ctx.fill(); ctx.stroke();
      for (const s of [-1, 1]) outlinedRound(ctx, s * 38 - 8, -12, 16, 26, 7, cfg.hairDark);
      break;
    }
    case 'halo':
    case 'beanie':
    case 'undercut':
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
    case 'ponytail':
    case 'wavy':
    case 'bob': {
      ctx.beginPath();
      ctx.moveTo(-44, -20);
      ctx.quadraticCurveTo(-38, -52, 0, -54);
      ctx.quadraticCurveTo(40, -50, 44, -18);
      ctx.quadraticCurveTo(26, -34, 8, -28);
      ctx.quadraticCurveTo(-14, -40, -44, -20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(cfg.hair, 20);
      ctx.beginPath();
      ctx.moveTo(6, -50); ctx.quadraticCurveTo(32, -40, 42, -18);
      ctx.quadraticCurveTo(22, -32, 6, -28); ctx.closePath(); ctx.fill();
      break;
    }
    case 'mohawk': {
      const crest = [[-26,-30],[-20,-58],[-8,-38],[0,-70],[10,-40],[20,-60],[28,-30]];
      ctx.beginPath(); ctx.moveTo(crest[0][0], crest[0][1]);
      for (const [x, y] of crest) ctx.lineTo(x, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'braids': {
      ctx.beginPath();
      ctx.moveTo(-44, -20);
      ctx.quadraticCurveTo(-34, -54, 2, -54);
      ctx.quadraticCurveTo(38, -50, 44, -18);
      ctx.quadraticCurveTo(18, -30, 0, -24);
      ctx.quadraticCurveTo(-20, -30, -44, -20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'helmet': {
      const hg = ctx.createLinearGradient(-40, -52, 40, -10);
      hg.addColorStop(0, shade(cfg.hair, 30));
      hg.addColorStop(0.5, cfg.hair);
      hg.addColorStop(1, cfg.hairDark);
      ctx.beginPath(); ctx.ellipse(0, -28, 46, 32, 0, Math.PI, TAU);
      ctx.fillStyle = hg; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-34, -26); ctx.quadraticCurveTo(0, -46, 34, -26); ctx.stroke();
      break;
    }
    case 'beanie': {
      ctx.beginPath();
      ctx.ellipse(0, -32, 45, 31, 0, Math.PI, TAU);
      ctx.fillStyle = cfg.accent; ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(cfg.accent, -22);
      ctx.fillRect(-45, -34, 90, 9);
      ctx.beginPath(); ctx.arc(0, -62, 7, 0, TAU); ctx.fillStyle = cfg.accent; ctx.fill(); ctx.stroke();
      break;
    }
    case 'undercut': {
      ctx.beginPath();
      ctx.moveTo(-42, -22);
      ctx.quadraticCurveTo(-34, -52, 8, -52);
      ctx.quadraticCurveTo(42, -46, 42, -22);
      ctx.quadraticCurveTo(18, -36, 4, -30);
      ctx.quadraticCurveTo(-18, -32, -42, -22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    }
    case 'halo': {
      ctx.beginPath();
      ctx.moveTo(-44, -20);
      ctx.quadraticCurveTo(-38, -54, 2, -56);
      ctx.quadraticCurveTo(40, -52, 44, -18);
      ctx.quadraticCurveTo(20, -34, 0, -28);
      ctx.quadraticCurveTo(-22, -36, -44, -20);
      ctx.closePath(); ctx.fill(); ctx.stroke();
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
  } else if (acc === 'earring') {
    for (const s of [-1, 1]) {
      ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s * 41, 14, 6, 0, TAU); ctx.stroke();
      ellipse(ctx, s * 41, 22, 3, 5, cfg.accent);
    }
  } else if (acc === 'mask') {
    ctx.fillStyle = hexToRgba(cfg.shirt2, 0.92);
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-34, -18, 68, 34, 12); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * 16, -2, 8, 6, 0, 0, TAU);
      ctx.fillStyle = cfg.accent; ctx.fill();
    }
    ctx.strokeStyle = hexToRgba(cfg.accent, 0.55); ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-24 + i * 22, 10); ctx.lineTo(-16 + i * 22, 10); ctx.stroke();
    }
  } else if (acc === 'scarf') {
    ctx.fillStyle = cfg.accent;
    ctx.beginPath(); ctx.ellipse(0, 34, 30, 11, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, 38); ctx.quadraticCurveTo(30, 66, 16, 82);
    ctx.lineTo(4, 76); ctx.quadraticCurveTo(16, 58, 6, 38); ctx.closePath(); ctx.fill();
  } else if (acc === 'monocle') {
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(18, -4, 12, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, 8); ctx.quadraticCurveTo(34, 28, 28, 42); ctx.stroke();
  } else if (acc === 'halo') {
    ctx.strokeStyle = hexToRgba(cfg.accent, 0.9); ctx.lineWidth = 4;
    ctx.shadowColor = cfg.accent; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(0, -70, 30, 9, 0, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (acc === 'vr') {
    ctx.fillStyle = 'rgba(8,12,26,0.92)';
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-40, -18, 80, 30, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cfg.accent;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(s * 18, -3, 7, 0, TAU); ctx.fill();
    }
  } else if (acc === 'veil') {
    ctx.fillStyle = hexToRgba(cfg.accent, 0.18);
    ctx.strokeStyle = hexToRgba(cfg.accent, 0.5); ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-40, -30); ctx.quadraticCurveTo(-58, 26, -30, 68);
    ctx.quadraticCurveTo(0, 82, 30, 68);
    ctx.quadraticCurveTo(58, 26, 40, -30);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (acc === 'chain') {
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 34, 26, 0.2, Math.PI - 0.2); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = 0.5 + i * 0.52;
      ellipse(ctx, Math.cos(a) * 26, 34 + Math.sin(a) * 26, 3, 3, cfg.accent);
    }
  } else if (acc === 'star') {
    const px = 30, py = -44;
    ctx.fillStyle = cfg.accent;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU;
      const r = i % 2 ? 4 : 9;
      const x = px + Math.cos(a) * r, y = py + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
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
function stretchArm(pts, arm) {
  if (!arm || arm === 1) return pts;
  const [bx, by] = pts[0];
  return pts.map(([x, y], i) => i === 0 ? [x, y] : [bx + (x - bx) * arm, by + (y - by) * arm]);
}

function poseHands(dir, t, singing, arm = 1, motion = {}) {
  const sway = Math.sin(t * 2.6 * (motion.speed || 1)) * 2.5 * (motion.sway ? motion.sway / 2.2 : 1);
  let hands;
  switch (dir) {
    case 0:
      hands = { L: [[-30, -140], [-62, -138], [-84, -120]], R: [[30, -140], [48, -126], [26, -110]] };
      break;
    case 3:
      hands = { L: [[-30, -140], [-46, -128], [-18, -108]], R: [[30, -140], [64, -140], [88, -122]] };
      break;
    case 1:
      hands = { L: [[-30, -140], [-44, -116], [-12, -94]], R: [[30, -140], [48, -118], [22, -92]] };
      break;
    case 2:
      hands = { L: [[-30, -140], [-54, -172], [-48, -206 + sway]], R: [[30, -140], [56, -176], [54, -212 - sway]] };
      break;
    default:
      hands = { L: [[-30, -140], [-42, -112], [-40 + sway, -84]], R: [[30, -140], [44, -114], [42 - sway, -86]] };
  }
  return { L: stretchArm(hands.L, arm), R: stretchArm(hands.R, arm) };
}

function victoryHands(kind, t, arm = 1, motion = {}) {
  const sway = Math.sin(t * 3.2 * (motion.speed || 1)) * 4;
  if (kind > 0) {
    return {
      L: stretchArm([[-30, -140], [-58, -172], [-46 + sway, -214]], arm),
      R: stretchArm([[30, -140], [58, -172], [46 - sway, -214]], arm),
    };
  }
  return {
    L: stretchArm([[-30, -140], [-46, -104], [-32 + sway * 0.5, -72]], arm),
    R: stretchArm([[30, -140], [46, -104], [32 - sway * 0.5, -72]], arm),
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
  const motion = cfg.motion || {};
  const mSpeed = motion.speed || 1;
  const mSway = motion.sway || 2.2;
  const mHop = motion.hop || 9;
  const victoryHop = victory > 0 ? Math.abs(Math.sin(t * 5.4 * mSpeed)) * mHop : 0;
  const bob = Math.sin(t * 2.7 * mSpeed + seed * 6) * mSway + bounce * 4 + victoryHop + (victory < 0 ? -5 : 0);
  const lean = (dir === 0 ? -0.05 : dir === 3 ? 0.05 : 0) + Math.sin(t * 1.9 * mSpeed + seed) * 0.012
    + victory * 0.035 + (victory < 0 ? -0.08 : 0);
  const shakeX = hurt > 0 ? Math.sin(t * 46) * 4 * hurt : 0;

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
  const legSwing = Math.sin(t * 5.4 + seed) * 3 + (bounce * 2);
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
  } else if (cfg.outfit === 'suit') {
    outlinedRound(ctx, -34, -150, 68, 88, 18, cfg.shirt);
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-34, -146); ctx.lineTo(-4, -130); ctx.lineTo(-16, -64); ctx.lineTo(-34, -60); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(34, -146); ctx.lineTo(4, -130); ctx.lineTo(16, -64); ctx.lineTo(34, -60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = cfg.accent;
    ctx.beginPath(); ctx.moveTo(0, -126); ctx.lineTo(9, -108); ctx.lineTo(0, -62); ctx.lineTo(-9, -108); ctx.closePath(); ctx.fill();
    ctx.fillStyle = cfg.shirt2; ctx.fillRect(-34, -78, 68, 9);
  } else if (cfg.outfit === 'kimono') {
    ctx.beginPath();
    ctx.moveTo(-28, -148);
    ctx.quadraticCurveTo(-38, -104, -46, -58);
    ctx.quadraticCurveTo(0, -44, 46, -58);
    ctx.quadraticCurveTo(38, -104, 28, -148);
    ctx.closePath(); ctx.fillStyle = cfg.shirt; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-46, -76); ctx.lineTo(46, -76); ctx.lineTo(44, -64); ctx.lineTo(-44, -64); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22, -146); ctx.lineTo(0, -98); ctx.lineTo(22, -146); ctx.stroke();
    ctx.fillStyle = hexToRgba(cfg.accent, 0.35);
    for (let i = 0; i < 4; i++) ellipse(ctx, -26 + i * 17, -118 + (i % 2) * 12, 4, 4, cfg.accent);
  } else if (cfg.outfit === 'punk') {
    outlinedRound(ctx, -35, -150, 70, 90, 16, cfg.shirt);
    ctx.fillStyle = cfg.shirt2;
    ctx.fillRect(-35, -146, 15, 82);
    ctx.fillRect(20, -146, 15, 82);
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(0, -66); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cfg.accent;
      ctx.beginPath();
      ctx.moveTo(-38, -140 + i * 18); ctx.lineTo(-48, -134 + i * 18); ctx.lineTo(-38, -128 + i * 18); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(38, -140 + i * 18); ctx.lineTo(48, -134 + i * 18); ctx.lineTo(38, -128 + i * 18); ctx.fill();
    }
  } else if (cfg.outfit === 'royal') {
    ctx.beginPath();
    ctx.moveTo(-30, -150);
    ctx.lineTo(-40, -96); ctx.lineTo(-46, -58);
    ctx.lineTo(46, -58); ctx.lineTo(40, -96); ctx.lineTo(30, -150);
    ctx.closePath(); ctx.fillStyle = cfg.shirt; ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = cfg.shirt2;
    ctx.beginPath(); ctx.moveTo(-28, -142); ctx.lineTo(28, -142); ctx.lineTo(24, -104); ctx.lineTo(0, -94); ctx.lineTo(-24, -104); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cfg.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-44, -62); ctx.lineTo(44, -62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-20, -146); ctx.lineTo(0, -116); ctx.lineTo(20, -146); ctx.stroke();
    ellipse(ctx, 0, -108, 6, 6, cfg.accent);
  } else if (cfg.outfit === 'ghost') {
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(-30, -148);
    ctx.quadraticCurveTo(-42, -90, -38, -40);
    ctx.quadraticCurveTo(-20, -30, 0, -40);
    ctx.quadraticCurveTo(20, -30, 38, -40);
    ctx.quadraticCurveTo(42, -90, 30, -148);
    ctx.closePath(); ctx.fillStyle = cfg.shirt; ctx.fill();
    ctx.strokeStyle = hexToRgba(cfg.accent, 0.65); ctx.lineWidth = 3; ctx.stroke();
    ctx.globalAlpha = 1;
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
  const armScale = motion.arm || 1;
  const hands = victory > 0 ? victoryHands(1, t, armScale, motion) : victory < 0 ? victoryHands(-1, t, armScale, motion) : poseHands(dir, t, sing, armScale, motion);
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
