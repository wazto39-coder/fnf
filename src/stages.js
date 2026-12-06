import { TAU, mulberry32, hashString, clamp, hexToRgba, shade } from './util.js';
import { drawCharacter, drawCharacterHead, CHARACTERS } from './characters.js';
import { EXPANSION_STAGES } from './expansion.js';

export const STAGES = {
  neon: {
    id: 'neon', name: 'Neon City Rooftops', songId: 'neon-dawn', tag: 'SYNTHWAVE',
    a: '#0a0b30', b: '#3a0e5c', glow: '#ff3d8b', accent: '#35e4ff',
  },
  candy: {
    id: 'candy', name: 'Sugar Carnival', songId: 'sugar-rush', tag: 'BUBBLE POP',
    a: '#3b1552', b: '#ff87bd', glow: '#ffe15c', accent: '#6fffe9',
  },
  arena: {
    id: 'arena', name: 'Thunder Circuit', songId: 'thunder-circuit', tag: 'ELECTRO',
    a: '#07101e', b: '#0d3b4f', glow: '#ff8a1f', accent: '#35e4ff',
  },
  garden: {
    id: 'garden', name: 'Moonlit Garden', songId: 'midnight-bloom', tag: 'FUTURE BASS',
    a: '#061326', b: '#123f4c', glow: '#b6fffa', accent: '#8d7bff',
  },
  eclipse: {
    id: 'eclipse', name: 'Eclipse Spire', songId: 'final-eclipse', tag: 'DRUM & BASS',
    a: '#12040f', b: '#3b0a20', glow: '#ff3d5e', accent: '#ffb03a',
  },
  arcade: {
    id: 'arcade', name: 'Static Arcade', songId: 'static-dreams', tag: 'CHIPTUNE',
    a: '#080a20', b: '#1b2a6b', glow: '#7dff8e', accent: '#35e4ff',
  },
  haunt: {
    id: 'haunt', name: 'Orpheum Theatre', songId: 'phantom-phrase', tag: 'SPOOKY',
    a: '#0a0612', b: '#241033', glow: '#a86bff', accent: '#7dff8e',
  },
};

Object.assign(STAGES, EXPANSION_STAGES);

export const STAGE_LIST = Object.values(STAGES);

/* ---------------- cached scenery ---------------- */
function makeStars(seed, count, maxY = 0.7) {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    x: rng(), y: rng() * maxY, r: 0.4 + rng() * 1.7, p: rng() * TAU, s: 0.5 + rng() * 1.8,
  }));
}
function makeBuildings(seed, count, minH, maxH) {
  const rng = mulberry32(seed);
  const out = [];
  let x = -0.05;
  for (let i = 0; i < count; i++) {
    const w = 0.04 + rng() * 0.1;
    const h = minH + rng() * (maxH - minH);
    const windows = [];
    const cols = Math.max(1, Math.floor(w * 40));
    const rows = Math.max(2, Math.floor(h * 26));
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      if (rng() < 0.34) windows.push({ x: (c + 0.35) / cols, y: (r + 0.3) / rows, w: 0.32 / cols, h: 0.28 / rows, on: rng() < 0.7, hue: rng() });
    }
    out.push({ x, w, h, windows, roof: rng() < 0.3 });
    x += w + 0.004;
  }
  return out;
}

const SCENERY = {
  neonBuildingsFar: makeBuildings(101, 22, 0.16, 0.38),
  neonBuildingsNear: makeBuildings(202, 16, 0.22, 0.5),
  neonStars: makeStars(303, 90),
  neonSigns: (() => {
    const rng = mulberry32(404);
    return Array.from({ length: 7 }, () => ({
      x: 0.03 + rng() * 0.94, y: 0.35 + rng() * 0.35, h: 0.08 + rng() * 0.14,
      color: ['#ff3d8b', '#35e4ff', '#ffd23f', '#8dff9a'][Math.floor(rng() * 4)], flip: rng() < 0.5,
    }));
  })(),
  candyStars: makeStars(505, 55, 0.5),
  candyTrees: (() => {
    const rng = mulberry32(606);
    return Array.from({ length: 8 }, () => ({ x: rng(), y: 0.52 + rng() * 0.18, s: 0.5 + rng() * 0.7, c: rng() }));
  })(),
  gardenFireflies: (() => {
    const rng = mulberry32(707);
    return Array.from({ length: 34 }, () => ({ x: rng(), y: 0.25 + rng() * 0.6, p: rng() * TAU, s: 0.5 + rng() }));
  })(),
  gardenFlowers: (() => {
    const rng = mulberry32(808);
    return Array.from({ length: 20 }, () => ({ x: rng(), y: 0.72 + rng() * 0.22, s: 0.4 + rng() * 0.9, c: rng() }));
  })(),
  eclipseRocks: (() => {
    const rng = mulberry32(909);
    return Array.from({ length: 11 }, () => ({ x: rng(), y: 0.18 + rng() * 0.5, s: 0.2 + rng() * 0.9, p: rng() * TAU, v: 0.3 + rng() }));
  })(),
  arcadeCabinets: (() => {
    const rng = mulberry32(111);
    return Array.from({ length: 7 }, () => ({ x: rng(), y: 0.55 + rng() * 0.14, s: 0.6 + rng() * 0.7, c: rng() }));
  })(),
  arenaSparks: (() => {
    const rng = mulberry32(222);
    return Array.from({ length: 30 }, () => ({ x: rng(), y: rng(), p: rng() * TAU, s: 0.4 + rng() }));
  })(),
  hauntDust: (() => {
    const rng = mulberry32(4242);
    return Array.from({ length: 38 }, () => ({ x: rng(), y: rng() * 0.75, p: rng() * TAU, s: 0.4 + rng() * 1.2 }));
  })(),
  hauntMasks: (() => {
    const rng = mulberry32(5151);
    return Array.from({ length: 5 }, () => ({ x: 0.08 + rng() * 0.84, y: 0.12 + rng() * 0.3, s: 0.7 + rng() * 0.7, p: rng() * TAU }));
  })(),
};

function glowCircle(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexToRgba(color, alpha));
  g.addColorStop(0.5, hexToRgba(color, alpha * 0.35));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

function drawStars(ctx, stars, w, h, t, color = '#ffffff', maxY = 0.7) {
  for (const s of stars) {
    const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
    ctx.globalAlpha = tw * 0.85;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBuildings(ctx, list, w, h, baseY, color, t, windowColor, alpha = 1) {
  for (const b of list) {
    const x = b.x * w, bw = b.w * w, bh = b.h * h;
    ctx.fillStyle = color;
    ctx.fillRect(x, baseY - bh, bw, bh);
    if (b.roof) {
      ctx.fillRect(x + bw * 0.2, baseY - bh - h * 0.02, bw * 0.6, h * 0.02);
      ctx.fillRect(x + bw * 0.44, baseY - bh - h * 0.06, bw * 0.08, h * 0.06);
    }
    for (const win of b.windows) {
      if (!win.on) continue;
      const flick = 0.55 + 0.45 * Math.sin(t * 1.4 + win.hue * 20);
      ctx.globalAlpha = alpha * flick * (0.55 + win.hue * 0.4);
      ctx.fillStyle = win.hue > 0.75 ? '#ff7ab8' : windowColor;
      ctx.fillRect(x + win.x * bw, baseY - bh + win.y * bh, win.w * bw, win.h * bh);
    }
    ctx.globalAlpha = 1;
  }
}

function drawNeon(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#060820');
  sky.addColorStop(0.5, '#1c0b40');
  sky.addColorStop(1, '#54124f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, SCENERY.neonStars, w, h, t, '#cfe9ff', 0.72);

  // moon
  const mx = w * 0.78, my = h * 0.2, mr = Math.min(w, h) * 0.085;
  glowCircle(ctx, mx, my, mr * 3.4, '#ff7eb6', 0.28);
  const moon = ctx.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
  moon.addColorStop(0, '#fff3d8'); moon.addColorStop(0.6, '#ffc6dd'); moon.addColorStop(1, '#ff78b7');
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = moon; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.3, my + mr * 0.25, mr * 0.12, 0, TAU); ctx.fill();

  // far skyline
  drawBuildings(ctx, SCENERY.neonBuildingsFar, w, h, h * 0.84, '#100d33', t, '#9bd8ff', 0.6);
  // haze
  const haze = ctx.createLinearGradient(0, h * 0.45, 0, h * 0.85);
  haze.addColorStop(0, 'rgba(255,61,139,0)');
  haze.addColorStop(1, 'rgba(255,61,139,0.22)');
  ctx.fillStyle = haze; ctx.fillRect(0, h * 0.45, w, h * 0.4);

  // signs
  for (const s of SCENERY.neonSigns) {
    const sx = s.x * w, sy = s.y * h, sh = s.h * h, sw = sh * 0.3;
    ctx.save();
    ctx.globalAlpha = 0.7 + Math.sin(t * 2 + s.x * 10) * 0.2;
    ctx.strokeStyle = s.color; ctx.lineWidth = 3;
    ctx.shadowColor = s.color; ctx.shadowBlur = 18;
    ctx.strokeRect(sx, sy, sw, sh);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const yy = sy + sh * (0.16 + i * 0.2);
      ctx.moveTo(sx + sw * 0.2, yy);
      ctx.lineTo(sx + sw * 0.8, yy);
      if (i === 1) { ctx.moveTo(sx + sw * 0.5, yy); ctx.lineTo(sx + sw * 0.5, yy + sh * 0.1); }
    }
    ctx.stroke();
    ctx.restore();
  }

  // near skyline
  drawBuildings(ctx, SCENERY.neonBuildingsNear, w, h, h * 0.88, '#08071f', t, '#6ee8ff', 0.8);

  // rooftop
  ctx.fillStyle = '#09061a';
  ctx.fillRect(0, h * 0.86, w, h * 0.14);
  ctx.fillStyle = '#151034';
  ctx.fillRect(0, h * 0.86, w, h * 0.018);
  // railing
  ctx.strokeStyle = 'rgba(120,180,255,0.25)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, h * 0.86); ctx.lineTo(x, h * 0.82); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, h * 0.82); ctx.lineTo(w, h * 0.82); ctx.stroke();
  // neon strip
  ctx.strokeStyle = `rgba(255,61,139,${0.45 + beat * 0.35})`; ctx.lineWidth = 3;
  ctx.shadowColor = '#ff3d8b'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(0, h * 0.872); ctx.lineTo(w, h * 0.872); ctx.stroke();
  ctx.shadowBlur = 0;

  // floating dust
  if (!reduced) {
    for (let i = 0; i < 14; i++) {
      const px = ((i * 97 + t * (12 + i)) % (w + 40)) - 20;
      const py = h * 0.55 + Math.sin(t * 0.7 + i) * h * 0.08;
      ctx.globalAlpha = 0.25 + Math.sin(t + i) * 0.15;
      ctx.fillStyle = i % 2 ? '#35e4ff' : '#ff7eb6';
      ctx.beginPath(); ctx.arc(px, py, 1.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawCandy(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2a1050');
  sky.addColorStop(0.45, '#7b2f91');
  sky.addColorStop(0.75, '#ff9ac6');
  sky.addColorStop(1, '#ffd0e3');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, SCENERY.candyStars, w, h, t, '#fff0ff', 0.5);

  // striped sun
  const sx = w * 0.22, sy = h * 0.2, sr = Math.min(w, h) * 0.075;
  glowCircle(ctx, sx, sy, sr * 3, '#ffe15c', 0.4);
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.clip();
  ctx.fillStyle = '#ffe15c'; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  ctx.fillStyle = '#ff9ac6';
  for (let i = -4; i < 5; i++) ctx.fillRect(sx - sr, sy + i * sr * 0.28, sr * 2, sr * 0.12);
  ctx.restore();
  ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();

  // clouds
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 0.3 + t * 0.004) % 1.2) * w - w * 0.1;
    const cy = h * (0.16 + i * 0.07);
    ctx.fillStyle = 'rgba(255, 235, 250, 0.55)';
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.arc(cx + j * 26 - 40, cy + Math.sin(j) * 5, 22 + (j % 2) * 10, 0, TAU);
      ctx.fill();
    }
  }

  // candy hills
  const hill1 = ctx.createLinearGradient(0, h * 0.6, 0, h);
  hill1.addColorStop(0, '#ff86be'); hill1.addColorStop(1, '#c33f86');
  ctx.fillStyle = hill1;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  for (let x = 0; x <= w; x += w / 8) ctx.quadraticCurveTo(x + w / 16, h * (0.66 + Math.sin(x * 0.01) * 0.03), x + w / 8, h * 0.76);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  const hill2 = ctx.createLinearGradient(0, h * 0.72, 0, h);
  hill2.addColorStop(0, '#a52d72'); hill2.addColorStop(1, '#5c1552');
  ctx.fillStyle = hill2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.88);
  for (let x = 0; x <= w; x += w / 6) ctx.quadraticCurveTo(x + w / 12, h * (0.8 + Math.sin(x * 0.013 + 2) * 0.035), x + w / 6, h * 0.88);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  // lollipop trees
  for (const tr of SCENERY.candyTrees) {
    const x = tr.x * w, y = tr.y * h, s = tr.s * Math.min(w, h) * 0.09;
    ctx.strokeStyle = '#ffe8f2'; ctx.lineWidth = Math.max(3, s * 0.13);
    ctx.beginPath(); ctx.moveTo(x, y + s * 1.7); ctx.lineTo(x, y); ctx.stroke();
    const col = tr.c > 0.5 ? '#6fffe9' : '#ff6aa8';
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.clip();
    ctx.fillStyle = '#fff6fb'; ctx.fillRect(x - s, y - s, s * 2, s * 2);
    ctx.strokeStyle = col; ctx.lineWidth = s * 0.22;
    ctx.beginPath();
    for (let a = 0; a < 14; a += 0.2) {
      const rr = s * 0.12 * a;
      ctx.lineTo(x + Math.cos(a + t * 0.2) * rr, y + Math.sin(a + t * 0.2) * rr);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ff9ac6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.stroke();
  }

  // ferris wheel
  const fx = w * 0.84, fy = h * 0.52, fr = Math.min(w, h) * 0.16;
  ctx.strokeStyle = 'rgba(255, 240, 255, 0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = t * 0.12 + (i / 8) * TAU;
    const ex = fx + Math.cos(a) * fr, ey = fy + Math.sin(a) * fr;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#6fffe9' : '#ffe15c';
    ctx.fillRect(ex - 6, ey - 6, 12, 12);
  }
  ctx.fillStyle = '#ff6aa8';
  ctx.beginPath(); ctx.arc(fx, fy, fr * 0.12, 0, TAU); ctx.fill();

  // sparkles
  if (!reduced) {
    for (let i = 0; i < 16; i++) {
      const x = (i * 0.13 * w + Math.sin(t * 0.4 + i) * 30) % w;
      const y = h * (0.35 + ((i * 37) % 55) / 100);
      ctx.globalAlpha = 0.35 + Math.sin(t * 2 + i) * 0.3;
      ctx.fillStyle = '#fff4c2';
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawArena(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#050a14');
  sky.addColorStop(0.55, '#0a1a2b');
  sky.addColorStop(1, '#0e2a3a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  // portal
  const cx = w * 0.5, cy = h * 0.44, cr = Math.min(w, h) * 0.2;
  glowCircle(ctx, cx, cy, cr * 2.2, '#35e4ff', 0.16 + beat * 0.06);
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? '#ff8a1f' : '#35e4ff';
    ctx.globalAlpha = 0.55 - i * 0.1;
    ctx.lineWidth = 4 - i;
    ctx.beginPath();
    ctx.arc(0, 0, cr * (0.7 + i * 0.16), t * (0.25 + i * 0.12), t * (0.25 + i * 0.12) + 4.4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // hex wall
  ctx.strokeStyle = 'rgba(53, 228, 255, 0.12)'; ctx.lineWidth = 2;
  const hr = Math.min(w, h) * 0.055;
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 15; col++) {
      const hx = col * hr * 1.7 + (row % 2 ? hr * 0.85 : 0);
      const hy = row * hr * 1.5;
      if (hy > h * 0.72) continue;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + Math.PI / 6;
        const px = hx + Math.cos(a) * hr, py = hy + Math.sin(a) * hr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
    }
  }

  // spotlights
  for (let i = 0; i < 3; i++) {
    const lx = w * (0.18 + i * 0.32);
    const grad = ctx.createLinearGradient(lx, 0, lx, h);
    grad.addColorStop(0, i === 1 ? 'rgba(255,138,31,0.16)' : 'rgba(53,228,255,0.14)');
    grad.addColorStop(1, 'rgba(53,228,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx - 10, 0); ctx.lineTo(lx + 10, 0);
    ctx.lineTo(lx + w * 0.16 + Math.sin(t * 0.4 + i) * 40, h * 0.78);
    ctx.lineTo(lx - w * 0.16 + Math.sin(t * 0.4 + i) * 40, h * 0.78);
    ctx.closePath(); ctx.fill();
  }

  // floor grid
  const horizon = h * 0.66;
  ctx.strokeStyle = 'rgba(53, 228, 255, 0.18)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const y = horizon + (h - horizon) * Math.pow(i / 10, 1.8);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(w / 2 + i * w * 0.055, horizon); ctx.lineTo(w / 2 + i * w * 0.24, h); ctx.stroke();
  }
  // horizon glow
  ctx.strokeStyle = `rgba(255,138,31,${0.4 + beat * 0.4})`; ctx.lineWidth = 3;
  ctx.shadowColor = '#ff8a1f'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
  ctx.shadowBlur = 0;

  // side screens
  for (const s of [-1, 1]) {
    const x = s === -1 ? w * 0.04 : w * 0.8;
    ctx.fillStyle = 'rgba(10, 20, 34, 0.9)';
    ctx.fillRect(x, h * 0.18, w * 0.16, h * 0.16);
    ctx.strokeStyle = 'rgba(53,228,255,0.5)'; ctx.lineWidth = 2;
    ctx.strokeRect(x, h * 0.18, w * 0.16, h * 0.16);
    ctx.fillStyle = `rgba(53,228,255,${0.2 + Math.abs(Math.sin(t * 2 + s)) * 0.35})`;
    for (let i = 0; i < 5; i++) {
      const bh = h * (0.02 + Math.abs(Math.sin(t * 3 + i + s)) * 0.09);
      ctx.fillRect(x + w * 0.01 + i * w * 0.028, h * 0.34 - bh, w * 0.018, bh);
    }
  }

  if (!reduced) {
    for (const sp of SCENERY.arenaSparks) {
      const y = ((sp.y + t * 0.05 * sp.s) % 1) * h;
      ctx.globalAlpha = 0.25 + Math.sin(t * 2 + sp.p) * 0.2;
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(sp.x * w, h - y, 2, 6);
    }
    ctx.globalAlpha = 1;
  }
}

function drawGarden(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#040d1e');
  sky.addColorStop(0.55, '#0b2536');
  sky.addColorStop(1, '#154b4c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, SCENERY.neonStars, w, h, t, '#c8f7ff', 0.6);

  // moon
  const mx = w * 0.68, my = h * 0.2, mr = Math.min(w, h) * 0.11;
  glowCircle(ctx, mx, my, mr * 3.5, '#b6fffa', 0.3);
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU);
  ctx.fillStyle = '#eafffb'; ctx.fill();
  ctx.fillStyle = 'rgba(120, 210, 220, 0.3)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.1, mr * 0.16, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.1, 0, TAU); ctx.fill();

  // distant hills
  ctx.fillStyle = '#082532';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  for (let x = 0; x <= w; x += w / 7) ctx.quadraticCurveTo(x + w / 14, h * (0.63 + Math.sin(x * 0.006) * 0.05), x + w / 7, h * 0.72);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

  // pond
  const py = h * 0.86;
  const pond = ctx.createLinearGradient(0, py - 30, 0, h);
  pond.addColorStop(0, 'rgba(120, 240, 235, 0.3)');
  pond.addColorStop(1, 'rgba(8, 40, 60, 0.8)');
  ctx.fillStyle = pond;
  ctx.beginPath(); ctx.ellipse(w * 0.5, py, w * 0.62, h * 0.12, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = `rgba(182,255,250,${0.2 + beat * 0.25})`; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(w * 0.5, py + 8 + i * 12, w * (0.3 + i * 0.07), h * 0.02, 0, 0, Math.PI); ctx.stroke();
  }

  // flowers
  for (const f of SCENERY.gardenFlowers) {
    const x = f.x * w, y = f.y * h, s = f.s * Math.min(w, h) * 0.028;
    ctx.strokeStyle = '#2d7a63'; ctx.lineWidth = Math.max(1.5, s * 0.18);
    ctx.beginPath(); ctx.moveTo(x, y + s * 2.2); ctx.quadraticCurveTo(x - s, y + s, x, y); ctx.stroke();
    const col = f.c > 0.66 ? '#ff9ec7' : f.c > 0.33 ? '#b6fffa' : '#c8a6ff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.sin(t * 0.5 + f.c * 9) * 0.1;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.75, s * 0.42, a, 0, TAU);
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, TAU); ctx.fillStyle = '#ffe9a8'; ctx.fill();
  }

  // willow vines
  ctx.strokeStyle = 'rgba(60, 130, 110, 0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const x = w * (0.06 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 20, h * 0.2, x + 30, h * 0.38, x - 10, h * 0.56);
    ctx.stroke();
  }

  // fireflies
  if (!reduced) {
    for (const f of SCENERY.gardenFireflies) {
      const x = f.x * w + Math.sin(t * 0.5 + f.p) * 24;
      const y = f.y * h + Math.cos(t * 0.4 + f.p) * 18;
      ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2 + f.p));
      glowCircle(ctx, x, y, 9 * f.s, '#d9ff9e', 0.5);
      ctx.fillStyle = '#f4ffc4';
      ctx.beginPath(); ctx.arc(x, y, 1.6 * f.s, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawEclipse(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0a0208');
  sky.addColorStop(0.55, '#240617');
  sky.addColorStop(1, '#541026');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, SCENERY.candyStars, w, h, t, '#ffb0b0', 0.55);

  // eclipse
  const cx = w * 0.5, cy = h * 0.32, cr = Math.min(w, h) * 0.17;
  glowCircle(ctx, cx, cy, cr * 3.6, '#ff3d5e', 0.4 + beat * 0.12);
  ctx.beginPath(); ctx.arc(cx, cy, cr * 1.12, 0, TAU);
  ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 3;
  ctx.shadowColor = '#ffb03a'; ctx.shadowBlur = 30; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, TAU); ctx.fillStyle = '#060208'; ctx.fill();
  // corona spikes
  ctx.strokeStyle = 'rgba(255, 176, 58, 0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + t * 0.05;
    const r1 = cr * (1.14 + Math.sin(t * 2 + i) * 0.02);
    const r2 = cr * (1.3 + Math.abs(Math.sin(t * 1.5 + i)) * 0.18);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
  }

  // beams
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + Math.sin(t * 0.18 + i * 2) * 0.7;
    const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * w, cy + Math.sin(a) * h);
    grad.addColorStop(0, 'rgba(255,61,94,0.12)');
    grad.addColorStop(1, 'rgba(255,61,94,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a - 0.06) * w, cy + Math.sin(a - 0.06) * h);
    ctx.lineTo(cx + Math.cos(a + 0.06) * w, cy + Math.sin(a + 0.06) * h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // floating monoliths
  for (const r of SCENERY.eclipseRocks) {
    const x = r.x * w + Math.sin(t * 0.25 * r.v + r.p) * 12;
    const y = r.y * h + Math.cos(t * 0.3 * r.v + r.p) * 14;
    const s = r.s * Math.min(w, h) * 0.045;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.2 + r.p) * 0.15);
    ctx.fillStyle = '#170815';
    ctx.strokeStyle = 'rgba(255, 61, 94, 0.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-s, s * 0.7); ctx.lineTo(-s * 0.5, -s); ctx.lineTo(s * 0.6, -s * 0.7);
    ctx.lineTo(s, s * 0.5); ctx.lineTo(0, s); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // horizon city
  ctx.fillStyle = '#0b030c';
  ctx.fillRect(0, h * 0.82, w, h * 0.18);
  ctx.fillStyle = 'rgba(255, 61, 94, 0.5)';
  for (let i = 0; i < 40; i++) {
    const x = (i / 40) * w;
    const bh = h * (0.02 + ((i * 37) % 13) / 100);
    ctx.fillRect(x, h * 0.82 - bh, w / 44, bh);
  }
  ctx.strokeStyle = `rgba(255, 61, 94, ${0.5 + beat * 0.4})`; ctx.lineWidth = 2;
  ctx.shadowColor = '#ff3d5e'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.moveTo(0, h * 0.82); ctx.lineTo(w, h * 0.82); ctx.stroke();
  ctx.shadowBlur = 0;

  // embers
  if (!reduced) {
    for (let i = 0; i < 22; i++) {
      const x = ((i * 71 + Math.sin(t + i) * 30) % w + w) % w;
      const y = ((h - (t * (20 + i * 3) + i * 90)) % h + h) % h;
      ctx.globalAlpha = 0.3 + Math.sin(t * 2 + i) * 0.25;
      ctx.fillStyle = i % 3 ? '#ff7a4d' : '#ff3d5e';
      ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawHaunt(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#05030a');
  sky.addColorStop(0.45, '#160a25');
  sky.addColorStop(1, '#2b1036');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  // dusty spotlight wash
  glowCircle(ctx, w * 0.5, h * 0.34, Math.min(w, h) * 0.55, '#a86bff', 0.13 + beat * 0.05);
  glowCircle(ctx, w * 0.5, h * 0.62, Math.min(w, h) * 0.4, '#7dff8e', 0.05 + beat * 0.03);

  // proscenium arch
  const archX = w * 0.06, archW = w * 0.88, archTop = h * 0.05, archBottom = h * 0.8;
  ctx.strokeStyle = '#24102f';
  ctx.lineWidth = Math.max(14, w * 0.025);
  ctx.beginPath();
  ctx.moveTo(archX, archBottom);
  ctx.lineTo(archX, archTop + h * 0.08);
  ctx.quadraticCurveTo(w / 2, archTop - h * 0.04, archX + archW, archTop + h * 0.08);
  ctx.lineTo(archX + archW, archBottom);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 176, 58, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(archX + w * 0.02, archBottom);
  ctx.lineTo(archX + w * 0.02, archTop + h * 0.1);
  ctx.quadraticCurveTo(w / 2, archTop, archX + archW - w * 0.02, archTop + h * 0.1);
  ctx.lineTo(archX + archW - w * 0.02, archBottom);
  ctx.stroke();

  // back wall panels
  ctx.fillStyle = 'rgba(30, 14, 46, 0.45)';
  for (let i = 0; i < 5; i++) {
    const pw = w * 0.13;
    const px = w * 0.18 + i * pw * 1.15;
    ctx.fillRect(px, h * 0.18, pw * 0.9, h * 0.56);
  }

  // chandelier
  ctx.save();
  ctx.translate(w * 0.5, h * 0.02);
  ctx.strokeStyle = 'rgba(255, 176, 58, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, h * 0.09); ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    const x = i * w * 0.022;
    ctx.beginPath(); ctx.moveTo(0, h * 0.09); ctx.quadraticCurveTo(x * 1.6, h * 0.13, x, h * 0.15); ctx.stroke();
    const flick = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 7 + i * 2.3));
    glowCircle(ctx, x, h * 0.15, w * 0.012, '#ffcf7a', 0.25 * flick);
    ctx.fillStyle = '#ffe6a8';
    ctx.beginPath(); ctx.arc(x, h * 0.15, Math.max(1.2, w * 0.0028), 0, TAU); ctx.fill();
  }
  ctx.restore();

  // velvet curtains
  const curtain = (side) => {
    const cw = w * 0.3;
    const x0 = side < 0 ? 0 : w;
    const sway = reduced ? 0 : Math.sin(t * 0.7 + side) * w * 0.004;
    const grad = ctx.createLinearGradient(x0, 0, x0 + side * -cw, 0);
    grad.addColorStop(0, '#2b0a24');
    grad.addColorStop(0.5, '#5c1235');
    grad.addColorStop(1, '#21081e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 - side * cw, 0);
    ctx.quadraticCurveTo(x0 - side * cw * 0.7, h * 0.42, x0 - side * (cw * 0.32 + sway), h * 0.7);
    ctx.quadraticCurveTo(x0 - side * cw * 0.18, h * 0.8, x0, h * 0.86);
    ctx.closePath(); ctx.fill();
    // folds
    ctx.strokeStyle = 'rgba(255, 120, 160, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      const fx = x0 - side * cw * (i / 5);
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.quadraticCurveTo(fx - side * cw * 0.06, h * 0.4, x0 - side * (cw * 0.3 + sway), h * 0.66);
      ctx.stroke();
    }
    // gold tie
    ctx.strokeStyle = 'rgba(255, 176, 58, 0.5)';
    ctx.lineWidth = Math.max(2, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(x0 - side * cw * 0.22, h * 0.57);
    ctx.quadraticCurveTo(x0 - side * cw * 0.42, h * 0.6, x0 - side * cw * 0.5, h * 0.66);
    ctx.stroke();
  };
  curtain(-1);
  curtain(1);

  // floating masks
  for (const m of SCENERY.hauntMasks) {
    const x = m.x * w + Math.sin(t * 0.4 + m.p) * (reduced ? 0 : 10);
    const y = m.y * h + Math.cos(t * 0.5 + m.p) * (reduced ? 0 : 8);
    const s = m.s * Math.min(w, h) * 0.018;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 0.3 + m.p) * 0.2);
    ctx.fillStyle = 'rgba(240, 232, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 1.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a0a20';
    ctx.beginPath(); ctx.arc(-s * 0.32, -s * 0.18, s * 0.16, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.18, s * 0.16, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(26, 10, 32, 0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  // stage floor
  const floorY = h * 0.78;
  const floor = ctx.createLinearGradient(0, floorY, 0, h);
  floor.addColorStop(0, '#1c0d24');
  floor.addColorStop(1, '#090410');
  ctx.fillStyle = floor; ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = 'rgba(255, 176, 58, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath(); ctx.moveTo(w / 2 + (x - w / 2) * 0.2, floorY); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let i = 1; i <= 4; i++) {
    const y = floorY + (h - floorY) * (i / 5) * (i / 5);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // ghost light on a stand
  const gx = w * 0.5, gy = h * 0.62;
  const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.4));
  glowCircle(ctx, gx, gy, Math.min(w, h) * 0.13 * pulse, '#7dff8e', 0.22 + beat * 0.08);
  ctx.strokeStyle = 'rgba(220, 255, 220, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx, gy + h * 0.04); ctx.lineTo(gx, h * 0.78); ctx.stroke();
  ctx.fillStyle = 'rgba(190, 255, 200, 0.8)';
  ctx.beginPath(); ctx.ellipse(gx, gy, w * 0.014, h * 0.022, 0, 0, TAU); ctx.fill();

  // footlights
  for (let i = 0; i < 9; i++) {
    const x = w * (0.12 + i * 0.095);
    const flick = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7);
    glowCircle(ctx, x, h * 0.785, w * 0.02, i % 2 ? '#ffb03a' : '#a86bff', 0.18 + flick * 0.12);
    ctx.fillStyle = i % 2 ? '#ffd98a' : '#d8b6ff';
    ctx.beginPath(); ctx.arc(x, h * 0.785, Math.max(1.5, w * 0.0025), 0, TAU); ctx.fill();
  }

  // dust motes
  if (!reduced) {
    for (const d of SCENERY.hauntDust) {
      const x = ((d.x * w + Math.sin(t * 0.25 * d.s + d.p) * w * 0.03) % w + w) % w;
      const y = ((d.y * h - t * 8 * d.s) % (h * 0.8) + h * 0.8) % (h * 0.8);
      ctx.globalAlpha = 0.15 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.5 + d.p));
      ctx.fillStyle = '#e9d8ff';
      ctx.beginPath(); ctx.arc(x, y, 1 + d.s, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawArcade(ctx, w, h, t, beat, reduced) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#05061a');
  sky.addColorStop(0.6, '#0b1440');
  sky.addColorStop(1, '#182a6b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

  // pixel stars
  const rng = mulberry32(333);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rng() * 60) / 60 * w;
    const y = Math.floor(rng() * 40) / 40 * h * 0.7;
    ctx.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2 + i));
    ctx.fillStyle = i % 4 === 0 ? '#7dff8e' : '#a9d4ff';
    const s = i % 5 === 0 ? 3 : 2;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;

  // retro sun
  const sx = w * 0.5, sy = h * 0.4, sr = Math.min(w, h) * 0.13;
  glowCircle(ctx, sx, sy, sr * 3, '#ff5cf0', 0.28);
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.clip();
  const sg = ctx.createLinearGradient(0, sy - sr, 0, sy + sr);
  sg.addColorStop(0, '#ffe15c'); sg.addColorStop(0.5, '#ff5cf0'); sg.addColorStop(1, '#5a7bff');
  ctx.fillStyle = sg; ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  ctx.fillStyle = 'rgba(5,6,26,0.85)';
  for (let i = 0; i < 6; i++) ctx.fillRect(sx - sr, sy + i * sr * 0.17, sr * 2, sr * 0.045);
  ctx.restore();

  // grid floor
  const horizon = h * 0.66;
  ctx.strokeStyle = 'rgba(125, 255, 142, 0.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const y = horizon + (h - horizon) * Math.pow(i / 12, 2);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath(); ctx.moveTo(w / 2 + i * w * 0.04, horizon); ctx.lineTo(w / 2 + i * w * 0.26, h); ctx.stroke();
  }
  ctx.strokeStyle = `rgba(53,228,255,${0.35 + beat * 0.4})`; ctx.lineWidth = 2;
  ctx.shadowColor = '#35e4ff'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
  ctx.shadowBlur = 0;

  // cabinets
  for (const c of SCENERY.arcadeCabinets) {
    const x = c.x * w, y = c.y * h, s = c.s * Math.min(w, h) * 0.11;
    ctx.fillStyle = '#070b1c';
    ctx.strokeStyle = c.c > 0.5 ? '#ff5cf0' : '#7dff8e'; ctx.lineWidth = 2;
    ctx.fillRect(x, y, s * 0.7, s * 1.2); ctx.strokeRect(x, y, s * 0.7, s * 1.2);
    ctx.fillStyle = `rgba(53,228,255,${0.25 + Math.sin(t * 2 + c.c * 10) * 0.2})`;
    ctx.fillRect(x + s * 0.1, y + s * 0.12, s * 0.5, s * 0.4);
    ctx.fillStyle = c.c > 0.5 ? '#ff5cf0' : '#7dff8e';
    ctx.fillRect(x + s * 0.14, y + s * 0.7, s * 0.42, s * 0.08);
  }

  // floating pixel blocks
  if (!reduced) {
    for (let i = 0; i < 12; i++) {
      const x = ((i * 0.11 * w + t * (8 + i)) % (w + 40)) - 20;
      const y = h * (0.2 + ((i * 29) % 40) / 100);
      ctx.globalAlpha = 0.25 + Math.sin(t + i) * 0.2;
      ctx.fillStyle = i % 2 ? '#35e4ff' : '#7dff8e';
      ctx.fillRect(x, y, 5, 5);
    }
    ctx.globalAlpha = 1;
  }

  // scanlines
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#000';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
  ctx.globalAlpha = 1;
}

/* Expansion stage painter: one shared engine, eleven distinct motifs/palettes. */
function drawExpansionStage(ctx, stage, w, h, t, beat, reduced) {
  const rng = mulberry32(hashString(stage.id));
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, stage.a);
  sky.addColorStop(0.55, stage.b);
  sky.addColorStop(1, shade(stage.b, -28));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  const motif = stage.motif;

  if (motif === 'aurora') {
    drawStars(ctx, makeStars(hashString(stage.id), 70), w, h, t, '#dff8ff', 0.72);
    for (let band = 0; band < 5; band++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 18) {
        const y = h * (0.16 + band * 0.07) + Math.sin(x / w * 5 + t * (0.5 + band * 0.08) + band) * h * 0.07;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hexToRgba(band % 2 ? stage.glow : stage.accent, 0.22 + beat * 0.12);
      ctx.lineWidth = 18 + band * 5;
      ctx.shadowColor = band % 2 ? stage.glow : stage.accent;
      ctx.shadowBlur = 28;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = '#eaf8ff';
    ctx.beginPath(); ctx.moveTo(0, h * 0.82);
    for (let x = 0; x <= w; x += w / 7) ctx.quadraticCurveTo(x + w / 14, h * (0.76 + Math.sin(x * 0.01) * 0.03), x + w / 7, h * 0.82);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hexToRgba(stage.glow, 0.4 + beat * 0.4); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.84); ctx.lineTo(w, h * 0.84); ctx.stroke();
  } else if (motif === 'meadow') {
    const sun = { x: w * 0.76, y: h * 0.2, r: Math.min(w, h) * 0.075 };
    glowCircle(ctx, sun.x, sun.y, sun.r * 3, '#fff3a8', 0.45);
    ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, TAU); ctx.fillStyle = '#fff3a8'; ctx.fill();
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 0.26 + t * 0.006) % 1.2) * w - w * 0.1;
      const cy = h * (0.14 + i * 0.055);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let j = 0; j < 4; j++) {
        ctx.beginPath(); ctx.arc(cx + j * 22 - 34, cy + Math.sin(j + i) * 4, 18 + (j % 2) * 9, 0, TAU); ctx.fill();
      }
    }
    const hill = ctx.createLinearGradient(0, h * 0.56, 0, h);
    hill.addColorStop(0, '#7acb7c'); hill.addColorStop(1, '#2f6a48');
    ctx.fillStyle = hill;
    ctx.beginPath(); ctx.moveTo(0, h * 0.72);
    for (let x = 0; x <= w; x += w / 6) ctx.quadraticCurveTo(x + w / 12, h * (0.63 + Math.sin(x * 0.012) * 0.035), x + w / 6, h * 0.72);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    // picnic blanket
    ctx.fillStyle = 'rgba(255,244,220,0.24)';
    ctx.beginPath(); ctx.moveTo(w * 0.12, h * 0.87); ctx.lineTo(w * 0.42, h * 0.8); ctx.lineTo(w * 0.58, h * 0.9); ctx.lineTo(w * 0.25, h * 0.97); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 24; i++) {
      const x = rng() * w, y = h * (0.72 + rng() * 0.25), s = 2 + rng() * 4;
      ctx.fillStyle = i % 3 ? '#ffe15c' : '#ff8fbf';
      for (let p = 0; p < 5; p++) {
        const a = p / 5 * TAU + t * 0.1;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.7, 0, TAU); ctx.fill();
      }
    }
  } else if (motif === 'circuit') {
    ctx.strokeStyle = hexToRgba(stage.glow, 0.2); ctx.lineWidth = 1;
    const horizon = h * 0.62;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath(); ctx.moveTo(w / 2 + i * w * 0.035, horizon); ctx.lineTo(w / 2 + i * w * 0.18, h); ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const y = horizon + Math.pow(i / 7, 2) * (h - horizon);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const x = ((i * 0.09 + t * 0.02) % 1.1) * w - w * 0.05;
      const y = h * (0.15 + (i * 37 % 40) / 100);
      ctx.strokeStyle = i % 2 ? hexToRgba(stage.glow, 0.5) : hexToRgba(stage.accent, 0.45);
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 24 + (i % 4) * 8, 14 + (i % 3) * 6);
    }
    ctx.strokeStyle = hexToRgba(stage.glow, 0.45 + beat * 0.4); ctx.lineWidth = 2;
    ctx.shadowColor = stage.glow; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(w, horizon); ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (motif === 'harbor') {
    drawStars(ctx, makeStars(hashString(stage.id), 55), w, h, t, '#dff8ff', 0.5);
    const mx = w * 0.24, my = h * 0.2, mr = Math.min(w, h) * 0.08;
    glowCircle(ctx, mx, my, mr * 3, '#dff8ff', 0.28);
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = '#f3fbff'; ctx.fill();
    const water = ctx.createLinearGradient(0, h * 0.58, 0, h);
    water.addColorStop(0, shade(stage.b, 10)); water.addColorStop(1, stage.a);
    ctx.fillStyle = water; ctx.fillRect(0, h * 0.58, w, h * 0.42);
    for (let i = 0; i < 22; i++) {
      const y = h * (0.6 + i * 0.018);
      ctx.strokeStyle = hexToRgba(i % 2 ? stage.glow : '#ffffff', 0.08 + beat * 0.1);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(w * (0.05 + Math.sin(i + t) * 0.02), y); ctx.lineTo(w * (0.95 + Math.cos(i + t) * 0.02), y); ctx.stroke();
    }
    // lighthouse
    ctx.fillStyle = '#0a1620';
    ctx.beginPath(); ctx.moveTo(w * 0.82, h * 0.7); ctx.lineTo(w * 0.86, h * 0.24); ctx.lineTo(w * 0.9, h * 0.24); ctx.lineTo(w * 0.94, h * 0.7); ctx.closePath(); ctx.fill();
    glowCircle(ctx, w * 0.88, h * 0.23, 26, stage.accent, 0.55 + beat * 0.25);
    ctx.fillStyle = stage.accent; ctx.beginPath(); ctx.arc(w * 0.88, h * 0.23, 8, 0, TAU); ctx.fill();
    // dock
    ctx.fillStyle = '#070d12'; ctx.fillRect(0, h * 0.76, w, h * 0.07);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 38) { ctx.beginPath(); ctx.moveTo(x, h * 0.76); ctx.lineTo(x, h * 0.83); ctx.stroke(); }
    for (let i = 0; i < 7; i++) {
      const x = ((i * 0.17 + t * 0.01) % 1.2) * w - w * 0.1;
      ctx.fillStyle = hexToRgba('#dff8ff', 0.05 + Math.sin(t + i) * 0.02);
      ctx.beginPath(); ctx.ellipse(x, h * (0.4 + i * 0.03), w * 0.22, h * 0.08, 0, 0, TAU); ctx.fill();
    }
  } else if (motif === 'crypt') {
    drawStars(ctx, makeStars(hashString(stage.id), 45), w, h, t, '#b9f5ff', 0.55);
    const mx = w * 0.7, my = h * 0.18, mr = Math.min(w, h) * 0.075;
    glowCircle(ctx, mx, my, mr * 3.2, '#9b6bff', 0.3);
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = '#d9c9ff'; ctx.fill();
    // dead trees
    ctx.strokeStyle = '#05020a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const x = w * (0.08 + i * 0.2), base = h * 0.84;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + (i % 2 ? 10 : -8), h * 0.5); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, h * 0.62); ctx.lineTo(x - 24, h * 0.54); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, h * 0.58); ctx.lineTo(x + 28, h * 0.48); ctx.stroke();
      ctx.lineWidth = 8;
    }
    // graves
    for (let i = 0; i < 10; i++) {
      const x = rng() * w, y = h * (0.74 + rng() * 0.15), s = 12 + rng() * 20;
      ctx.fillStyle = '#0b0612'; ctx.strokeStyle = hexToRgba(stage.glow, 0.35); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, y - s, s * 0.8, s, 4); ctx.fill(); ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = ((i * 0.13 + t * 0.012) % 1.2) * w - w * 0.1;
      const y = h * (0.3 + Math.sin(t * 0.7 + i) * 0.06);
      glowCircle(ctx, x, y, 14, stage.accent, 0.4);
      ctx.fillStyle = stage.accent; ctx.fillRect(x - 1, y - 1, 3, 6);
    }
    ctx.fillStyle = 'rgba(155,107,255,0.06)';
    ctx.fillRect(0, h * 0.55, w, h * 0.2);
  } else if (motif === 'void') {
    const cx = w * 0.5, cy = h * 0.42;
    glowCircle(ctx, cx, cy, Math.min(w, h) * 0.42, stage.glow, 0.2 + beat * 0.12);
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = hexToRgba(i % 2 ? stage.glow : stage.accent, 0.35 - i * 0.04);
      ctx.lineWidth = 3 + i * 2;
      ctx.beginPath(); ctx.ellipse(cx, cy, w * (0.12 + i * 0.08), h * (0.05 + i * 0.035), t * 0.05 + i * 0.2, 0, TAU); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.1, 0, TAU); ctx.fillStyle = '#010003'; ctx.fill();
    ctx.strokeStyle = hexToRgba(stage.glow, 0.8); ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const a = rng() * TAU + t * 0.05;
      const r = Math.min(w, h) * (0.16 + rng() * 0.34);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.55;
      ctx.fillStyle = hexToRgba(i % 3 ? stage.accent : '#ffffff', 0.25 + Math.sin(t + i) * 0.18);
      ctx.beginPath(); ctx.arc(x, y, 1.5 + rng() * 2.5, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = hexToRgba(stage.glow, 0.16); ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const x = rng() * w;
      ctx.beginPath(); ctx.moveTo(x, h * 0.62); ctx.lineTo(x + (rng() - 0.5) * 80, h); ctx.stroke();
    }
  } else if (motif === 'throne') {
    for (let i = 0; i < 6; i++) {
      const x = w * (0.06 + i * 0.18);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(x, h * 0.12, w * 0.06, h * 0.72);
      ctx.strokeStyle = hexToRgba(stage.accent, 0.18); ctx.lineWidth = 2;
      ctx.strokeRect(x, h * 0.12, w * 0.06, h * 0.72);
    }
    // throne
    ctx.fillStyle = '#08040e';
    ctx.beginPath(); ctx.moveTo(w * 0.38, h * 0.8); ctx.lineTo(w * 0.4, h * 0.34); ctx.lineTo(w * 0.46, h * 0.24); ctx.lineTo(w * 0.54, h * 0.24); ctx.lineTo(w * 0.6, h * 0.34); ctx.lineTo(w * 0.62, h * 0.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hexToRgba(stage.glow, 0.5); ctx.lineWidth = 2; ctx.stroke();
    // static crown
    ctx.strokeStyle = stage.glow; ctx.lineWidth = 3; ctx.shadowColor = stage.glow; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(w * 0.44, h * 0.28); ctx.lineTo(w * 0.46, h * 0.2); ctx.lineTo(w * 0.49, h * 0.25); ctx.lineTo(w * 0.5, h * 0.16); ctx.lineTo(w * 0.51, h * 0.25); ctx.lineTo(w * 0.54, h * 0.2); ctx.lineTo(w * 0.56, h * 0.28); ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 10; i++) {
      const x = rng() * w, y = h * (0.08 + rng() * 0.2);
      ctx.fillStyle = hexToRgba(stage.accent, 0.5);
      ctx.fillRect(x, y, 20 + rng() * 40, 2);
    }
  } else if (motif === 'core') {
    const cx = w * 0.5, cy = h * 0.4;
    glowCircle(ctx, cx, cy, Math.min(w, h) * 0.36, stage.glow, 0.28 + beat * 0.2);
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.14);
    core.addColorStop(0, '#ffffff'); core.addColorStop(0.3, stage.glow); core.addColorStop(1, 'rgba(53,228,255,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.14, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = hexToRgba(i % 2 ? stage.accent : stage.glow, 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, w * (0.18 + i * 0.06), h * (0.07 + i * 0.025), t * 0.08 + i * 0.6, 0, TAU); ctx.stroke();
    }
    // cables
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * w * 0.18, cy + Math.sin(a) * h * 0.08);
      ctx.lineTo(cx + Math.cos(a) * w * 0.5, h); ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const x = ((i * 0.07 + t * 0.02) % 1.1) * w - w * 0.05;
      ctx.fillStyle = hexToRgba(stage.accent, 0.3 + Math.sin(t * 2 + i) * 0.2);
      ctx.fillRect(x, h * (0.12 + (i % 5) * 0.14), 3, 22);
    }
  } else if (motif === 'ember') {
    const glow = ctx.createLinearGradient(0, h * 0.4, 0, h);
    glow.addColorStop(0, 'rgba(255,138,31,0)'); glow.addColorStop(1, 'rgba(255,61,30,0.35)');
    ctx.fillStyle = glow; ctx.fillRect(0, h * 0.4, w, h * 0.6);
    ctx.fillStyle = '#140406';
    ctx.beginPath(); ctx.moveTo(0, h * 0.76);
    for (let x = 0; x <= w; x += w / 6) ctx.quadraticCurveTo(x + w / 12, h * (0.66 + Math.sin(x * 0.02) * 0.04), x + w / 6, h * 0.76);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = hexToRgba(stage.glow, 0.6 + beat * 0.3); ctx.lineWidth = 2; ctx.shadowColor = stage.glow; ctx.shadowBlur = 14;
    for (let i = 0; i < 7; i++) {
      const x = rng() * w;
      ctx.beginPath(); ctx.moveTo(x, h * 0.78);
      ctx.quadraticCurveTo(x + 18, h * 0.9, x - 10, h); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 0.11 + t * 0.03) % 1.2) * w - w * 0.1;
      const y = h * (0.15 + ((i * 37) % 55) / 100) - (t * 12 % 40);
      ctx.globalAlpha = 0.35 + Math.sin(t + i) * 0.25;
      ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff7a2f';
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (motif === 'desert') {
    const sun = { x: w * 0.3, y: h * 0.28, r: Math.min(w, h) * 0.09 };
    glowCircle(ctx, sun.x, sun.y, sun.r * 3.4, '#ffd6a5', 0.4);
    ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, TAU); ctx.fillStyle = '#ffd6a5'; ctx.fill();
    for (let d = 0; d < 3; d++) {
      ctx.fillStyle = d % 2 ? '#8a5a7a' : '#5c3d62';
      ctx.beginPath(); ctx.moveTo(0, h * (0.62 + d * 0.1));
      for (let x = 0; x <= w; x += w / 5) ctx.quadraticCurveTo(x + w / 10, h * (0.55 + d * 0.1 + Math.sin(x * 0.01 + d) * 0.04), x + w / 5, h * (0.62 + d * 0.1));
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const x = w * (0.1 + rng() * 0.8), y = h * (0.55 + rng() * 0.2), s = 12 + rng() * 30;
      ctx.fillStyle = hexToRgba(stage.accent, 0.22 + Math.sin(t + i) * 0.08);
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.5, y + s); ctx.lineTo(x - s * 0.5, y + s); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = hexToRgba('#ffffff', 0.08); ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = h * (0.45 + i * 0.045);
      ctx.beginPath(); ctx.moveTo(0, y + Math.sin(t + i) * 4); ctx.lineTo(w, y + Math.cos(t + i) * 4); ctx.stroke();
    }
  } else if (motif === 'sunrise') {
    const sun = { x: w * 0.5, y: h * 0.58, r: Math.min(w, h) * 0.16 };
    glowCircle(ctx, sun.x, sun.y, sun.r * 3, '#ffe15c', 0.45);
    ctx.save();
    ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, TAU); ctx.clip();
    const sg = ctx.createLinearGradient(0, sun.y - sun.r, 0, sun.y + sun.r);
    sg.addColorStop(0, '#fff3a8'); sg.addColorStop(1, '#ff8a4d');
    ctx.fillStyle = sg; ctx.fillRect(sun.x - sun.r, sun.y - sun.r, sun.r * 2, sun.r * 2);
    ctx.restore();
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = hexToRgba('#ffe15c', 0.12 + beat * 0.1); ctx.lineWidth = 10;
      const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 1.8;
      ctx.beginPath(); ctx.moveTo(sun.x + Math.cos(a) * sun.r * 1.2, sun.y + Math.sin(a) * sun.r * 1.2);
      ctx.lineTo(sun.x + Math.cos(a) * w, sun.y + Math.sin(a) * w); ctx.stroke();
    }
    ctx.fillStyle = '#24143a';
    for (let i = 0; i < 14; i++) {
      const bw = w * (0.03 + rng() * 0.06), bh = h * (0.06 + rng() * 0.16), x = rng() * w;
      ctx.fillRect(x, h * 0.78 - bh, bw, bh);
    }
    ctx.fillStyle = '#1a0e2b'; ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.strokeStyle = hexToRgba(stage.accent, 0.35 + beat * 0.3); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, h * 0.78); ctx.lineTo(w, h * 0.78); ctx.stroke();
  }
}

export function drawStage(ctx, stageId, w, h, time = 0, beat = 0, reduced = false) {
  const id = STAGES[stageId] ? stageId : 'neon';
  ctx.save();
  if (id === 'neon') drawNeon(ctx, w, h, time, beat, reduced);
  else if (id === 'candy') drawCandy(ctx, w, h, time, beat, reduced);
  else if (id === 'arena') drawArena(ctx, w, h, time, beat, reduced);
  else if (id === 'garden') drawGarden(ctx, w, h, time, beat, reduced);
  else if (id === 'eclipse') drawEclipse(ctx, w, h, time, beat, reduced);
  else if (id === 'haunt') drawHaunt(ctx, w, h, time, beat, reduced);
  else if (id === 'arcade') drawArcade(ctx, w, h, time, beat, reduced);
  else if (STAGES[id]?.motif) drawExpansionStage(ctx, STAGES[id], w, h, time, beat, reduced);
  else drawArcade(ctx, w, h, time, beat, reduced);

  // stage floor shade for readability
  const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
  floor.addColorStop(0, 'rgba(5, 2, 15, 0)');
  floor.addColorStop(1, 'rgba(5, 2, 15, 0.55)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.restore();
}

/* ---------- small cover art ---------- */
export function drawCoverArt(canvas, song, w, h) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStage(ctx, song.stage, w, h, 3.2, 0.3, true);
  // darken edges
  const v = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.1, w * 0.5, h * 0.5, w * 0.7);
  v.addColorStop(0, 'rgba(10,5,25,0)');
  v.addColorStop(1, 'rgba(10,5,25,0.8)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  // diagonal bars
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#fff';
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.1 + i * w * 0.14, h);
    ctx.lineTo(w * 0.22 + i * w * 0.14, h);
    ctx.lineTo(w * 0.34 + i * w * 0.14, 0);
    ctx.lineTo(w * 0.22 + i * w * 0.14, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // character head
  const cfg = CHARACTERS[song.opponent] || CHARACTERS.vex;
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawCharacterHead(ctx, cfg.id, w * 0.8, h * 0.52, Math.min(w, h) / 155, 1.2, { sing: 0.25, dir: 3 });
  ctx.restore();
  // bottom fade
  const fade = ctx.createLinearGradient(0, h * 0.6, 0, h);
  fade.addColorStop(0, 'rgba(8,4,20,0)');
  fade.addColorStop(1, 'rgba(8,4,20,0.8)');
  ctx.fillStyle = fade; ctx.fillRect(0, h * 0.6, w, h * 0.4);
}

/* ---------- menu scene ---------- */
export function drawMenuScene(ctx, w, h, stageId, playerId, opponentId, time, beat, reduced, stageImage = null) {
  if (stageImage) ctx.drawImage(stageImage, 0, 0, w, h);
  else drawStage(ctx, stageId, w, h, time, beat, reduced);
  // equalizer bars behind characters
  ctx.save();
  ctx.globalAlpha = 0.18;
  const bw = w / 48;
  for (let i = 0; i < 48; i++) {
    const bh = (0.04 + Math.abs(Math.sin(time * 2.2 + i * 0.7)) * 0.12) * h;
    ctx.fillStyle = i % 3 === 0 ? '#35e4ff' : i % 3 === 1 ? '#ff3d8b' : '#7dff8e';
    ctx.fillRect(i * bw, h * 0.88 - bh, bw * 0.62, bh);
  }
  ctx.restore();
  // characters
  const scale = Math.min(w, h) / 600;
  drawCharacter(ctx, opponentId, w * 0.82, h * 0.995, scale * 1.05, -1, {
    time: time + 0.8, dir: (Math.floor(time * 1.8) % 8 === 0) ? 1 : -1, sing: 0.35 + Math.sin(time * 4.4) * 0.25, bounce: beat * 0.4,
  });
  drawCharacter(ctx, playerId, w * 0.18, h * 0.995, scale * 1.07, 1, {
    time, dir: (Math.floor(time * 2.1) % 7 === 0) ? 2 : -1, sing: 0.3 + Math.sin(time * 4.1 + 1) * 0.22, bounce: beat * 0.4,
  });
  // floating notes
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 9; i++) {
    const x = ((i * 0.14 + time * 0.012 * (i % 3 + 1)) % 1.15) * w - w * 0.07;
    const y = h * (0.2 + ((i * 31) % 50) / 100) + Math.sin(time * 0.9 + i) * 18;
    ctx.fillStyle = i % 2 ? '#ff9ccb' : '#a5f0ff';
    ctx.font = `${18 + (i % 3) * 6}px ${'Arial Black'}`;
    ctx.fillText(i % 2 ? '♪' : '♫', x, y);
  }
  ctx.restore();
  // vignette
  const vg = ctx.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, 'rgba(5,2,15,0.45)');
  vg.addColorStop(0.35, 'rgba(5,2,15,0.05)');
  vg.addColorStop(1, 'rgba(5,2,15,0.65)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}
