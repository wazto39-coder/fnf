import { clamp, TAU, formatNumber, fillRound, hexToRgba, shade } from './util.js';
import { drawCharacter, drawCharacterHead, LANE_COLORS, CHARACTER_VOICES } from './characters.js';
import { drawStage } from './stages.js';
import { DIFFICULTY_META } from './songs.js';

const WINDOWS = {
  sick: 45,
  great: 90,
  good: 130,
  bad: 180,
};
const JUDGE = {
  sick: { label: 'SICK!!', color: '#35e4ff', weight: 1, base: 350, health: 0.022 },
  great: { label: 'GREAT', color: '#7dff8e', weight: 0.9, base: 250, health: 0.015 },
  good: { label: 'GOOD', color: '#ffc93c', weight: 0.65, base: 150, health: 0.007 },
  bad: { label: 'BAD', color: '#ff9b55', weight: 0.25, base: 50, health: -0.008 },
  miss: { label: 'MISS', color: '#ff4d5e', weight: 0, base: 0, health: -0.055 },
};
const ARROW_ROT = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];

function arrowPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.52);
  ctx.lineTo(s * 0.46, -s * 0.07);
  ctx.lineTo(s * 0.17, -s * 0.07);
  ctx.lineTo(s * 0.17, s * 0.5);
  ctx.lineTo(-s * 0.17, s * 0.5);
  ctx.lineTo(-s * 0.17, -s * 0.07);
  ctx.lineTo(-s * 0.46, -s * 0.07);
  ctx.closePath();
}

function drawArrow(ctx, x, y, size, lane, opts = {}) {
  const col = LANE_COLORS[lane];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ARROW_ROT[lane]);
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.glow) {
    ctx.shadowColor = opts.color || col.main;
    ctx.shadowBlur = opts.glow;
  }
  arrowPath(ctx, size);
  ctx.fillStyle = opts.fill || col.main;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.stroke || 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(2, size * 0.055);
  ctx.stroke();
  // inner highlight
  arrowPath(ctx, size * 0.62);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.restore();
}

function drawArrowOutline(ctx, x, y, size, lane, opts = {}) {
  const col = LANE_COLORS[lane];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ARROW_ROT[lane]);
  ctx.globalAlpha = opts.alpha ?? 1;
  arrowPath(ctx, size);
  ctx.fillStyle = opts.fill || 'rgba(8,4,20,0.55)';
  ctx.fill();
  if (opts.glow) { ctx.shadowColor = col.main; ctx.shadowBlur = opts.glow; }
  ctx.strokeStyle = opts.stroke || col.main;
  ctx.lineWidth = Math.max(2.5, size * 0.075);
  ctx.stroke();
  ctx.shadowBlur = 0;
  arrowPath(ctx, size * 0.58);
  ctx.strokeStyle = hexToRgba(col.main, 0.35);
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  ctx.stroke();
  ctx.restore();
}

export class RhythmGame {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.audio = opts.audio;
    this.settings = opts.settings;
    this.song = opts.song;
    this.difficulty = opts.difficulty;
    this.def = opts.song.def;
    this.story = opts.story || null;
    this.onFinish = opts.onFinish || (() => {});
    this.onQuit = opts.onQuit || (() => {});
    this.onRestart = opts.onRestart || (() => {});
    this.toast = opts.toast || (() => {});
    this.playerChar = opts.playerChar || 'riff';
    this.stageId = opts.stageId || this.def.stage;
    this.auto = !!(opts.auto ?? this.settings.auto);
    this.practice = !!opts.practice;
    this.isBoss = !!this.def.boss;
    this.bossPhases = Array.isArray(this.def.bossPhases) ? this.def.bossPhases : null;
    this.bossPhase = -1;
    this.playerVoice = CHARACTER_VOICES[this.playerChar] || CHARACTER_VOICES.riff;
    this.opponentVoice = CHARACTER_VOICES[this.def.opponent] || CHARACTER_VOICES.vex;
    this.practiceHintShown = false;
    this.offsetMs = this.settings.offset || 0;
    this.speed = clamp(this.settings.speed || 1, 0.6, 2.2);
    this.travelMs = 1500 / this.speed;
    this.chart = this.song.chart[this.difficulty] || this.song.chart.normal || { player: [], opponent: [] };
    this.playerNotes = (this.chart.player || []).map((n, i) => ({
      ...n, id: i, hit: false, missed: false, holdActive: false, holdDone: false, hitAt: 0,
    })).sort((a, b) => a.t - b.t);
    this.opponentNotes = (this.chart.opponent || []).map((n, i) => ({
      ...n, id: i, hit: false, hitAt: 0,
    })).sort((a, b) => a.t - b.t);
    this.totalNotes = this.playerNotes.length;
    this.lastNoteTime = Math.max(
      this.playerNotes.reduce((m, n) => Math.max(m, n.t + (n.len || 0)), 0),
      this.opponentNotes.reduce((m, n) => Math.max(m, n.t + (n.len || 0)), 0),
    );
    this.firstNote = Math.min(
      this.playerNotes[0]?.t ?? Infinity,
      this.opponentNotes[0]?.t ?? Infinity,
    );
    if (!Number.isFinite(this.firstNote)) this.firstNote = 2000;
    this.duration = this.song.duration || (this.lastNoteTime + 3000);

    this.time = -200;
    this.paused = false;
    this.finished = false;
    this.destroyed = false;
    this.health = 1;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { sick: 0, great: 0, good: 0, bad: 0, miss: 0 };
    this.judged = 0;
    this.weighted = 0;
    this.laneDown = [false, false, false, false];
    this.lanePress = [0, 0, 0, 0];
    this.laneFlash = [0, 0, 0, 0];
    this.holds = [null, null, null, null];
    this.particles = [];
    this.rings = [];
    this.shake = 0;
    this.flash = 0;
    this.flashColor = '#ff4d5e';
    this.missCursor = 0;
    this.oppCursor = 0;
    this.finishedTimer = null;
    this.startCtxTime = 0;
    this.stageCache = null;
    this.stageCacheKey = '';
    this.glowSprites = null;
    this.arrowSprites = null;
    this.arrowSpriteKey = '';
    this.particleSprites = new Map();
    this.lastFrame = performance.now();
    this.playerAnim = { time: 0, dir: -1, sing: 0, hurt: 0, bounce: 0, lastDir: 0, lastSing: 0 };
    this.oppAnim = { time: 0, dir: -1, sing: 0, hurt: 0, bounce: 0, lastDir: 0, lastSing: 0 };
    this.isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

    this.el = {
      hud: document.getElementById('hud'),
      score: document.getElementById('hud-score'),
      acc: document.getElementById('hud-acc'),
      combo: document.getElementById('hud-combo'),
      comboNum: document.getElementById('hud-combo-num'),
      judge: document.getElementById('hud-judge'),
      healthFill: document.getElementById('health-fill'),
      healthWrap: document.querySelector('.health-wrap'),
      songTitle: document.getElementById('hud-song-title'),
      songMeta: document.getElementById('hud-song-meta'),
      autoBadge: document.getElementById('hud-auto'),
      practiceBadge: document.getElementById('hud-practice'),
      bossBadge: document.getElementById('hud-boss'),
      bossPhase: document.getElementById('hud-boss-phase'),
      pauseOverlay: document.getElementById('pause-overlay'),
      pauseSong: document.getElementById('pause-song'),
      pauseAuto: document.getElementById('pause-auto'),
      gameOverlay: document.getElementById('game-overlay'),
      overlayWord: document.getElementById('overlay-word'),
      overlaySub: document.getElementById('overlay-sub'),
      touch: document.getElementById('touch-controls'),
      facePlayer: document.getElementById('hud-face-player'),
      faceOpponent: document.getElementById('hud-face-opponent'),
      pauseBtn: document.getElementById('btn-pause'),
    };

    this.judgeTimer = null;
    this.comboTimer = null;
    this.resize = this.resize.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onVisibility = this.onVisibility.bind(this);
    this.onCanvasDown = this.onCanvasDown.bind(this);
    this.onCanvasUp = this.onCanvasUp.bind(this);
    this.padHandlers = [];
  }

  start() {
    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.canvas.addEventListener('pointerdown', this.onCanvasDown);
    this.canvas.addEventListener('pointerup', this.onCanvasUp);
    this.canvas.addEventListener('pointercancel', this.onCanvasUp);
    this.bindPads();
    this.bindPause();
    this.el.songTitle.textContent = (this.def.title || 'Untitled').toUpperCase();
    const meta = DIFFICULTY_META[this.difficulty] || DIFFICULTY_META.normal;
    this.el.songMeta.textContent = `${meta.label.toUpperCase()} · ${this.def.artist || 'RHYTHM LEGENDS'}`;
    this.el.autoBadge.classList.toggle('hidden', !this.auto);
    if (this.el.practiceBadge) {
      this.el.practiceBadge.classList.toggle('hidden', !this.practice);
      this.el.practiceBadge.textContent = 'PRACTICE · NO FAIL';
    }
    if (this.el.bossBadge) {
      this.el.bossBadge.classList.toggle('hidden', !this.isBoss);
      if (this.isBoss && this.el.bossPhase) {
        this.el.bossPhase.textContent = this.bossPhases?.[0] || 'BOSS';
      }
    }
    this.el.pauseSong.textContent = `${this.def.title} · ${meta.label}${this.practice ? ' · Practice' : ''}`;
    this.el.pauseAuto.setAttribute('aria-checked', this.auto ? 'true' : 'false');
    this.el.pauseOverlay.classList.add('hidden');
    this.el.gameOverlay.classList.add('hidden');
    this.el.healthWrap.classList.remove('low');
    this.el.hud.classList.remove('hidden');
    this.updateHUD(true);
    this.drawFaces();
    if (this.song.audioBuffer) this.audio.startBuffer(this.song.audioBuffer, { leadIn: 0.14 });
    else this.audio.startSong(this.song.events, { leadIn: 0.14 });
    this.startCtxTime = this.audio.now();
    this.lastFrame = performance.now();
    this.time = -140;
  }

  destroy() {
    this.destroyed = true;
    if (this.finishedTimer) clearTimeout(this.finishedTimer);
    if (this.judgeTimer) clearTimeout(this.judgeTimer);
    if (this.comboTimer) clearTimeout(this.comboTimer);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('pointerdown', this.onCanvasDown);
    this.canvas.removeEventListener('pointerup', this.onCanvasUp);
    this.canvas.removeEventListener('pointercancel', this.onCanvasUp);
    for (const { pad, down, up, cancel } of this.padHandlers) {
      pad.removeEventListener('pointerdown', down);
      pad.removeEventListener('pointerup', up);
      pad.removeEventListener('pointercancel', cancel);
      pad.removeEventListener('pointerleave', cancel);
      pad.classList.remove('active');
    }
    this.padHandlers = [];
    if (this.el.pauseBtn) this.el.pauseBtn.onclick = null;
    this.el.pauseOverlay.classList.add('hidden');
    this.el.gameOverlay.classList.add('hidden');
    this.el.touch.classList.add('hidden');
  }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.stageCache = null;
    this.stageCacheKey = '';
    this.highwayCache = null;
    this.highwayCacheKey = '';
    this.vignetteSprite = null;
    this.computeLayout();
    this.buildStageCache();
  }

  buildStageCache() {
    if (!this.layout) return;
    const key = `${this.stageId}|${this.w}x${this.h}@${this.dpr}`;
    if (this.stageCache && this.stageCacheKey === key) return;
    const c = this.stageCache || document.createElement('canvas');
    c.width = Math.round(this.w * this.dpr);
    c.height = Math.round(this.h * this.dpr);
    const g = c.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    drawStage(g, this.stageId, this.w, this.h, 0, 0.35, true);
    this.stageCache = c;
    this.stageCacheKey = key;
  }

  buildGlowSprites() {
    if (this.glowSprites) return;
    const make = (color) => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, hexToRgba(color, 0.26));
      grad.addColorStop(0.5, hexToRgba(color, 0.09));
      grad.addColorStop(1, hexToRgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      return c;
    };
    this.glowSprites = { player: make('#35e4ff'), opponent: make('#ff3d8b') };
  }

  buildVignette() {
    if (this.vignetteSprite) return;
    const c = document.createElement('canvas');
    c.width = Math.round(this.w * 0.5);
    c.height = Math.round(this.h * 0.5);
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.25, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.72);
    grad.addColorStop(0, 'rgba(255, 20, 60, 0)');
    grad.addColorStop(1, 'rgba(255, 20, 60, 1)');
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);
    this.vignetteSprite = c;
  }

  buildHighwayCache() {
    const L = this.layout;
    if (!L) return;
    const key = `${this.w}x${this.h}@${this.dpr}|${this.settings.downscroll ? 1 : 0}`;
    if (this.highwayCache && this.highwayCacheKey === key) return;
    const panelTop = this.settings.downscroll ? 0 : L.receptorY - L.laneW * 1.15;
    const panelBottom = this.settings.downscroll ? L.receptorY + L.laneW * 1.35 : this.h;
    const panelX = L.highwayX - L.laneW * 0.32;
    const panelW = L.highwayW + L.laneW * 0.64;
    const panelH = panelBottom - panelTop;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(panelW * this.dpr));
    c.height = Math.max(1, Math.round(panelH * this.dpr));
    const g = c.getContext('2d');
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const grad = g.createLinearGradient(0, 0, 0, panelH);
    grad.addColorStop(0, 'rgba(9, 5, 24, 0.58)');
    grad.addColorStop(0.5, 'rgba(9, 5, 24, 0.28)');
    grad.addColorStop(1, 'rgba(9, 5, 24, 0.55)');
    fillRound(g, 0, 0, panelW, panelH, 22, grad);
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(0, 0, panelW, panelH, 22);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.06)';
    g.lineWidth = 1;
    const innerX = L.highwayX - panelX;
    for (let i = 1; i < 4; i++) {
      const x = innerX + i * L.laneW;
      g.beginPath(); g.moveTo(x, 8); g.lineTo(x, panelH); g.stroke();
    }
    this.highwayCache = { canvas: c, panelX, panelTop, panelW, panelH };
    this.highwayCacheKey = key;
  }

  buildArrowSprites(size) {
    const key = `${Math.round(size)}@${this.dpr}`;
    if (this.arrowSprites && this.arrowSpriteKey === key) return this.arrowSprites;
    const pad = Math.max(16, size * 0.34);
    const side = Math.ceil(size + pad * 2);
    const make = (lane, opp) => {
      const col = LANE_COLORS[lane];
      const c = document.createElement('canvas');
      c.width = Math.round(side * this.dpr);
      c.height = Math.round(side * this.dpr);
      const g = c.getContext('2d');
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.translate(side / 2, side / 2);
      g.rotate(ARROW_ROT[lane]);
      if (opp) {
        arrowPath(g, size);
        g.fillStyle = shade(col.dark, -10);
        g.fill();
        g.strokeStyle = 'rgba(220, 205, 255, 0.5)';
        g.lineWidth = Math.max(2, size * 0.055);
        g.stroke();
      } else {
        g.shadowColor = col.main;
        g.shadowBlur = 12;
        arrowPath(g, size);
        g.fillStyle = col.main;
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = Math.max(2, size * 0.055);
        g.stroke();
        arrowPath(g, size * 0.62);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fill();
      }
      return { canvas: c, side };
    };
    const sprites = [];
    for (let lane = 0; lane < 4; lane++) sprites.push({ player: make(lane, false), opp: make(lane, true) });
    this.arrowSprites = sprites;
    this.arrowSpriteKey = key;
    return sprites;
  }

  particleSprite(color) {
    let c = this.particleSprites.get(color);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, hexToRgba(color, 0.85));
    grad.addColorStop(1, hexToRgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.particleSprites.set(color, c);
    return c;
  }

  computeLayout() {
    const w = this.w, h = this.h;
    const portrait = w < 820;
    const showTouch = this.settings.touch === 'on' || (this.settings.touch !== 'off' && (this.isTouch || portrait));
    this.showTouch = showTouch;
    this.el.touch.classList.toggle('hidden', !showTouch);
    const baseCtrl = portrait ? 66 : 74;
    const ctrl = Math.round(baseCtrl * (this.settings.controlSize || 1));
    document.documentElement.style.setProperty('--ctrl-size', `${ctrl}px`);

    let laneW, receptorY, spawnY, highwayTop, charFeet, charScale, playerX, oppX;
    if (portrait) {
      laneW = clamp((w - 20) / 4, 52, 92);
      if (this.settings.downscroll) {
        receptorY = h * (showTouch ? 0.71 : 0.78);
        spawnY = -laneW;
        highwayTop = 0;
      } else {
        receptorY = h * 0.53;
        spawnY = h + laneW;
        highwayTop = h * 0.46;
      }
      charFeet = h * 0.51;
      charScale = clamp(h * 0.4 / 230, 0.9, 1.9);
      playerX = w * 0.21;
      oppX = w * 0.79;
    } else {
      laneW = clamp(w * 0.066, 58, 92);
      if (this.settings.downscroll) {
        receptorY = h * (showTouch ? 0.7 : 0.78);
        spawnY = -laneW;
        highwayTop = 0;
      } else {
        receptorY = h * 0.145;
        spawnY = h + laneW;
        highwayTop = h * 0.035;
      }
      charFeet = h * 0.9;
      charScale = clamp(Math.min(h * 0.56 / 230, w * 0.3 / 230), 0.9, 2.7);
      playerX = w * 0.26;
      oppX = w * 0.74;
    }
    this.layout = {
      w, h, portrait, laneW,
      highwayW: laneW * 4,
      highwayX: w / 2 - laneW * 2,
      receptorY, spawnY, highwayTop,
      charFeet, charScale, playerX, oppX,
    };
  }

  bindPads() {
    const pads = document.querySelectorAll('.touch-pad');
    pads.forEach(pad => {
      const lane = Number(pad.dataset.lane);
      const down = (e) => {
        e.preventDefault();
        e.stopPropagation();
        try { pad.setPointerCapture(e.pointerId); } catch {}
        pad.classList.add('active');
        this.pressLane(lane);
      };
      const up = (e) => {
        e.preventDefault();
        pad.classList.remove('active');
        this.releaseLane(lane);
      };
      const cancel = () => { pad.classList.remove('active'); this.releaseLane(lane); };
      pad.addEventListener('pointerdown', down, { passive: false });
      pad.addEventListener('pointerup', up, { passive: false });
      pad.addEventListener('pointercancel', cancel);
      pad.addEventListener('pointerleave', cancel);
      this.padHandlers.push({ pad, down, up, cancel });
    });
  }

  bindPause() {
    if (this.el.pauseBtn) this.el.pauseBtn.onclick = () => this.pause();
    const resume = document.getElementById('pause-resume');
    const restart = document.getElementById('pause-restart');
    const quit = document.getElementById('pause-quit');
    if (resume) resume.onclick = () => this.resume();
    if (restart) restart.onclick = () => { this.destroy(); this.onRestart(); };
    if (quit) quit.onclick = () => { this.destroy(); this.onQuit(); };
    if (this.el.pauseAuto) this.el.pauseAuto.onclick = () => this.setAuto(!this.auto);
  }

  setAuto(v) {
    this.auto = !!v;
    this.el.autoBadge.classList.toggle('hidden', !this.auto);
    this.el.pauseAuto.setAttribute('aria-checked', this.auto ? 'true' : 'false');
    this.toast(this.auto ? 'AI Auto Player enabled' : 'AI Auto Player disabled');
    if (this.auto) {
      // instantly catch up on any notes already in range
      for (const n of this.playerNotes) {
        if (!n.hit && !n.missed && n.t < this.time && n.t > this.time - 500) {
          this.hitNote(n, 'sick', true);
        }
      }
    }
  }

  onVisibility() {
    if (document.hidden && !this.paused && !this.finished) this.pause();
  }

  pause() {
    if (this.paused || this.finished || this.destroyed) return;
    this.paused = true;
    this.audio.pause();
    this.laneDown = [false, false, false, false];
    document.querySelectorAll('.touch-pad.active').forEach(p => p.classList.remove('active'));
    // safely finish holds so pausing never punishes the player
    for (let l = 0; l < 4; l++) {
      if (this.holds[l]) { this.holds[l].note.holdDone = true; this.holds[l] = null; }
    }
    this.el.pauseOverlay.classList.remove('hidden');
    this.el.pauseAuto.setAttribute('aria-checked', this.auto ? 'true' : 'false');
  }

  async resume() {
    if (!this.paused) return;
    this.paused = false;
    this.el.pauseOverlay.classList.add('hidden');
    await this.audio.resume();
    this.lastFrame = performance.now();
  }

  onKeyDown(e) {
    if (this.destroyed) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.finished) return;
      if (this.paused) this.resume(); else this.pause();
      return;
    }
    if (this.paused) {
      if (e.code === 'KeyA') { e.preventDefault(); this.setAuto(!this.auto); }
      return;
    }
    if (this.finished) return;
    const map = {
      ArrowLeft: 0, KeyA: 0,
      ArrowDown: 1, KeyS: 1,
      ArrowUp: 2, KeyW: 2,
      ArrowRight: 3, KeyD: 3,
    };
    const lane = map[e.code];
    if (lane !== undefined) {
      e.preventDefault();
      if (!e.repeat) this.pressLane(lane);
    }
  }

  onKeyUp(e) {
    const map = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
    const lane = map[e.code];
    if (lane !== undefined) this.releaseLane(lane);
  }

  onCanvasDown(e) {
    if (this.paused || this.finished) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const L = this.layout;
    if (x < L.highwayX - L.laneW * 0.4 || x > L.highwayX + L.highwayW + L.laneW * 0.4) return;
    if (y < L.highwayTop || y > this.h) return;
    const lane = clamp(Math.floor((x - L.highwayX) / L.laneW), 0, 3);
    this.canvas.setPointerCapture?.(e.pointerId);
    this.pressLane(lane);
  }

  onCanvasUp() {
    this.laneDown = [false, false, false, false];
    for (let l = 0; l < 4; l++) if (this.holds[l]) this.releaseHold(l, false);
  }

  pressLane(lane) {
    if (this.paused || this.finished) return;
    this.laneDown[lane] = true;
    this.lanePress[lane] = 1;
    this.laneFlash[lane] = Math.max(this.laneFlash[lane], 0.35);
    if (this.auto) return;
    if (this.holds[lane]) return;
    const now = this.time;
    let best = null, bestDelta = Infinity;
    for (const n of this.playerNotes) {
      if (n.hit || n.missed) continue;
      if (n.lane !== lane) continue;
      const delta = Math.abs(n.t - now);
      if (delta <= WINDOWS.bad && delta < bestDelta) { best = n; bestDelta = delta; }
      if (n.t - now > WINDOWS.bad) break;
    }
    if (!best) return;
    const abs = Math.abs(best.t - now);
    let judge = 'bad';
    if (abs <= WINDOWS.sick) judge = 'sick';
    else if (abs <= WINDOWS.great) judge = 'great';
    else if (abs <= WINDOWS.good) judge = 'good';
    this.hitNote(best, judge, false);
  }

  releaseLane(lane) {
    this.laneDown[lane] = false;
    if (this.holds[lane]) this.releaseHold(lane, false);
  }

  releaseHold(lane, auto) {
    const hold = this.holds[lane];
    if (!hold) return;
    const n = hold.note;
    const end = n.t + (n.len || 0);
    if (this.time < end - 160 && !auto) {
      // broken hold
      n.holdDone = true;
      this.holds[lane] = null;
      this.combo = 0;
      this.health = clamp(this.health - 0.025, 0, 2);
      this.shake = Math.max(this.shake, 7);
      this.showJudge('HOLD BROKEN', '#ff9b55');
      this.el.combo.classList.add('hidden');
      this.playerAnim.hurt = 1;
      if (this.settings.hitSound) this.audio.sfx('miss');
    } else {
      n.holdDone = true;
      this.holds[lane] = null;
      this.score += 60;
      this.health = clamp(this.health + 0.012, 0, 2);
      this.spawnSplash(this.laneX(lane), this.layout.receptorY, lane, 4, 0.6);
    }
  }

  laneX(lane) { return this.layout.highwayX + this.layout.laneW * (lane + 0.5); }

  voiceMidi(note, voice) {
    const offsets = [0, 3, 7, 10];
    return (voice.root || 60) + offsets[note.lane % 4] + (note.bar % 2 ? 12 : 0);
  }

  hitNote(note, judge, auto) {
    if (note.hit || note.missed) return;
    note.hit = true;
    note.hitAt = this.time;
    const j = JUDGE[judge];
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.judged++;
    this.weighted += j.weight;
    const comboMult = 1 + Math.min(this.combo, 100) / 100 * 0.5;
    this.score += Math.round(j.base * comboMult);
    this.health = clamp(this.health + j.health, 0, 2);
    this.counts[judge]++;
    this.laneFlash[note.lane] = 1;
    this.lanePress[note.lane] = 1;
    this.showJudge(j.label, j.color);
    this.setCombo(this.combo);
    this.spawnSplash(this.laneX(note.lane), this.layout.receptorY, note.lane, judge === 'sick' ? 12 : 8, judge === 'sick' ? 1.2 : 0.8);
    this.rings.push({ x: this.laneX(note.lane), y: this.layout.receptorY, r: this.layout.laneW * 0.3, life: 0.4, maxLife: 0.4, color: LANE_COLORS[note.lane].main });
    this.playerAnim.dir = note.lane;
    this.playerAnim.lastDir = this.time;
    this.playerAnim.sing = 1;
    this.playerAnim.lastSing = this.time;
    this.playerAnim.bounce = 1;
    if (note.len > 0) {
      this.holds[note.lane] = { note, lastTick: this.time };
    }
    if (this.settings.hitSound) this.audio.sfx('hit');
    if (this.settings.voices !== false) {
      this.audio.playVoice(this.playerVoice, this.voiceMidi(note, this.playerVoice), 0, judge === 'sick' ? 0.8 : 0.55, -0.12);
    }
    if (judge === 'sick' && this.combo > 0 && this.combo % 50 === 0) {
      this.flash = 0.25; this.flashColor = '#ffd23f';
      this.spawnBurst(this.w / 2, this.h * 0.32, '#ffd23f', 24);
    }
  }

  missNote(note) {
    if (note.hit || note.missed) return;
    note.missed = true;
    this.counts.miss++;
    this.judged++;
    this.combo = 0;
    this.health = clamp(this.health + JUDGE.miss.health, 0, 2);
    this.shake = Math.max(this.shake, 11);
    this.flash = 0.16;
    this.flashColor = '#ff4d5e';
    this.showJudge('MISS', '#ff4d5e');
    this.el.combo.classList.add('hidden');
    this.playerAnim.hurt = 1;
    if (this.settings.hitSound) this.audio.sfx('miss');
  }

  updateOpponent() {
    while (this.oppCursor < this.opponentNotes.length && this.time >= this.opponentNotes[this.oppCursor].t) {
      const n = this.opponentNotes[this.oppCursor++];
      n.hit = true;
      n.hitAt = this.time;
      this.oppAnim.dir = n.lane;
      this.oppAnim.lastDir = this.time;
      this.oppAnim.sing = 1;
      this.oppAnim.lastSing = this.time;
      this.oppAnim.bounce = 1;
      if (this.settings.voices !== false) {
        this.audio.playVoice(this.opponentVoice, this.voiceMidi(n, this.opponentVoice), 0, 0.5, 0.15);
      }
      this.laneFlash[n.lane] = Math.max(this.laneFlash[n.lane], 0.5);
      this.spawnSplash(this.laneX(n.lane), this.layout.receptorY, n.lane, 5, 0.55, true);
    }
  }

  updateNotes(dt) {
    const now = this.time;
    // auto player
    if (this.auto) {
      for (const n of this.playerNotes) {
        if (n.hit || n.missed) continue;
        if (n.t - now > 18) break;
        if (now >= n.t - 18) this.hitNote(n, 'sick', true);
      }
      for (let l = 0; l < 4; l++) {
        const h = this.holds[l];
        if (!h) continue;
        const end = h.note.t + (h.note.len || 0);
        if (now >= end) {
          h.note.holdDone = true;
          this.holds[l] = null;
          this.score += 60;
        } else {
          h.lastTick = now;
        }
      }
    } else {
      // active holds
      for (let l = 0; l < 4; l++) {
        const h = this.holds[l];
        if (!h) continue;
        const end = h.note.t + (h.note.len || 0);
        if (now >= end) {
          h.note.holdDone = true;
          this.holds[l] = null;
          this.score += 60;
          this.health = clamp(this.health + 0.012, 0, 2);
          continue;
        }
        if (this.laneDown[l]) {
          if (now - h.lastTick > 90) {
            h.lastTick = now;
            this.score += 12;
            this.health = clamp(this.health + 0.002, 0, 2);
            this.spawnSplash(this.laneX(l), this.layout.receptorY, l, 1, 0.25);
            this.playerAnim.sing = 1;
            this.playerAnim.lastSing = now;
            this.playerAnim.dir = l;
            this.playerAnim.lastDir = now;
          }
        }
      }
    }

    // misses
    while (this.missCursor < this.playerNotes.length && this.playerNotes[this.missCursor].t < now - WINDOWS.bad) {
      const n = this.playerNotes[this.missCursor++];
      if (!n.hit && !n.missed) this.missNote(n);
    }
  }

  updateAnimations(dt) {
    const beatMs = this.song.beatMs || 500;
    const beatPulse = Math.pow(1 - ((this.time % beatMs) + beatMs) % beatMs / beatMs, 3);
    for (const anim of [this.playerAnim, this.oppAnim]) {
      anim.time = this.time / 1000;
      anim.bounce = beatPulse * 0.5;
      if (anim.sing > 0) {
        const since = this.time - anim.lastSing;
        anim.sing = clamp(1 - since / 170, 0, 1);
      }
      if (anim.dir >= 0 && this.time - anim.lastDir > 250) anim.dir = -1;
      if (anim.hurt > 0) anim.hurt = clamp(anim.hurt - dt * 1.6, 0, 1);
    }
  }

  updateEffects(dt) {
    this.shake = Math.max(0, this.shake - dt * 32);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    for (let i = 0; i < 4; i++) {
      this.laneFlash[i] = Math.max(0, this.laneFlash[i] - dt * 3.2);
      this.lanePress[i] = Math.max(0, this.lanePress[i] - dt * 6);
    }
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 720 * dt;
      p.vx *= 0.985;
      p.life -= dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const r of this.rings) { r.life -= dt; r.r += dt * 260; }
    this.rings = this.rings.filter(r => r.life > 0);
  }

  updateHUD(force = false) {
    if (!this.el.score) return;
    const scoreText = formatNumber(this.score);
    if (force || this.el.score.textContent !== scoreText) this.el.score.textContent = scoreText;
    const acc = this.judged ? (this.weighted / this.judged * 100) : 100;
    const accText = `${acc.toFixed(1)}%`;
    if (force || this.el.acc.textContent !== accText) this.el.acc.textContent = accText;
    const hp = clamp(this.health / 2 * 100, 0, 100);
    this.el.healthFill.style.width = `${hp}%`;
    this.el.healthWrap.classList.toggle('low', this.health < 0.55);
  }

  setCombo(n) {
    if (!this.el.combo) return;
    if (n < 2) { this.el.combo.classList.add('hidden'); return; }
    this.el.combo.classList.remove('hidden');
    this.el.comboNum.textContent = n;
    this.el.combo.classList.remove('pop');
    void this.el.combo.offsetWidth;
    this.el.combo.classList.add('pop');
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => this.el.combo.classList.remove('pop'), 90);
  }

  showJudge(text, color) {
    if (!this.el.judge) return;
    const el = this.el.judge;
    el.classList.remove('show');
    void el.offsetWidth;
    el.textContent = text;
    el.style.color = color;
    el.classList.add('show');
    clearTimeout(this.judgeTimer);
    this.judgeTimer = setTimeout(() => el.classList.remove('show'), 520);
  }

  spawnSplash(x, y, lane, count, power, opponent = false) {
    const col = opponent ? '#b9a6ff' : LANE_COLORS[lane].main;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random() * 0.5;
      const sp = (60 + Math.random() * 190) * power;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.4 + Math.random() * 0.35, maxLife: 0.75,
        size: 2 + Math.random() * 4, color: Math.random() < 0.35 ? '#ffffff' : col,
        glow: true,
      });
    }
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = 80 + Math.random() * 320;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 100,
        life: 0.6 + Math.random() * 0.6, maxLife: 1.2,
        size: 3 + Math.random() * 5, color: Math.random() < 0.4 ? '#ffffff' : color,
        glow: true,
      });
    }
  }

  finish(won) {
    if (this.finished) return;
    this.finished = true;
    if (this.practice) won = true;
    this.won = won;
    this.playerAnim.victory = won ? 1 : -1;
    this.oppAnim.victory = won ? -1 : 1;
    if (!won) {
      this.playerAnim.hurt = 1;
      this.oppAnim.sing = 1;
      this.oppAnim.lastSing = this.time;
    } else {
      this.playerAnim.sing = 1;
      this.playerAnim.lastSing = this.time;
      this.oppAnim.hurt = 0.6;
    }
    const acc = this.judged ? (this.weighted / this.judged * 100) : 100;
    const noNotes = this.judged === 0;
    let rank = 'F';
    if (won && !noNotes) {
      if (acc >= 95) rank = 'S';
      else if (acc >= 90) rank = 'A';
      else if (acc >= 80) rank = 'B';
      else if (acc >= 70) rank = 'C';
      else if (acc >= 60) rank = 'D';
      else rank = 'F';
    }
    const fullCombo = !noNotes && this.counts.miss === 0 && this.counts.bad === 0;
    const stars = won && !noNotes ? (acc >= 95 ? 3 : acc >= 85 ? 2 : 1) : 0;
    this.result = {
      won, score: this.score, accuracy: acc, maxCombo: this.maxCombo,
      counts: { ...this.counts }, notes: this.totalNotes,
      judged: this.judged, rank, stars, fullCombo, auto: this.auto,
      difficulty: this.difficulty, songId: this.def.id, title: this.def.title,
      artist: this.def.artist, playerChar: this.playerChar, stage: this.stageId,
      story: !!this.story, duration: this.song.duration, practice: this.practice,
    };
    if (this.el.gameOverlay) {
      this.el.gameOverlay.classList.remove('hidden');
      this.el.overlayWord.textContent = won ? 'CLEAR!' : 'DEFEAT';
      this.el.overlayWord.style.color = won ? '#fff' : '#ffb3ba';
      this.el.overlayWord.style.textShadow = won
        ? '0 0 34px #ffd23f, 5px 6px 0 #7a3a00'
        : '0 0 34px #ff3d5e, 5px 6px 0 #4a0a1e';
      this.el.overlaySub.textContent = won
        ? (fullCombo ? 'PERFECT CHAIN — the crowd is deafening!' : 'The crowd goes wild!')
        : 'The crowd goes quiet...';
    }
    this.el.combo.classList.add('hidden');
    this.finishedTimer = setTimeout(() => {
      if (!this.destroyed) this.onFinish(this.result);
    }, won ? 1450 : 1150);
  }

  updateBossPhase() {
    if (!this.isBoss || !this.bossPhases?.length || this.time < 0) return;
    const span = Math.max(1, this.duration);
    const idx = clamp(Math.floor((this.time / span) * this.bossPhases.length), 0, this.bossPhases.length - 1);
    if (idx === this.bossPhase) return;
    this.bossPhase = idx;
    const label = this.bossPhases[idx];
    if (this.el.bossPhase) this.el.bossPhase.textContent = label;
    if (idx > 0) {
      this.flash = 0.22;
      this.flashColor = '#ff2d55';
      this.shake = Math.max(this.shake, 9);
      this.showJudge(label, '#ff7eb6');
      this.spawnBurst(this.w * 0.5, this.h * 0.38, '#ff2d55', 28);
    }
  }

  update(dt) {
    if (this.destroyed) return;
    this.time = this.audio.getSongTime() - this.offsetMs;
    if (this.paused) {
      this.updateEffects(dt * 0.2);
      return;
    }
    if (this.finished) {
      this.updateEffects(dt);
      this.updateAnimations(dt);
      return;
    }
    this.updateBossPhase();
    this.updateOpponent();
    this.updateNotes(dt);
    this.updateAnimations(dt);
    this.updateEffects(dt);
    this.updateHUD();
    if (this.practice && this.health < 0.12) {
      this.health = 0.12;
      if (!this.practiceHintShown) {
        this.practiceHintShown = true;
        this.showJudge('NO FAIL', '#7dff8e');
        this.toast('Practice mode — keep going, the crowd will not boo you out');
      }
    }
    if (this.health <= 0) {
      this.health = 0;
      this.updateHUD(true);
      this.finish(false);
      return;
    }
    if (this.time > this.lastNoteTime + 1800 || this.time > this.duration) {
      this.finish(this.health > 0);
    }
  }

  draw() {
    const ctx = this.ctx;
    const L = this.layout;
    if (!L) return;
    const w = this.w, h = this.h;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const beatMs = this.song.beatMs || 500;
    const beatPulse = Math.pow(1 - (((this.time % beatMs) + beatMs) % beatMs) / beatMs, 3);
    const reduced = this.settings.reduceMotion;

    ctx.save();
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const zoom = reduced ? 1 : 1 + beatPulse * 0.004;
    ctx.translate(w / 2 + shakeX, h / 2 + shakeY);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);

    this.buildStageCache();
    ctx.drawImage(this.stageCache, 0, 0, w, h);

    // character glows (cached sprites)
    this.buildGlowSprites();
    ctx.drawImage(this.glowSprites.opponent, L.oppX - 260 * L.charScale, L.charFeet - 420 * L.charScale, 520 * L.charScale, 500 * L.charScale);
    ctx.drawImage(this.glowSprites.player, L.playerX - 260 * L.charScale, L.charFeet - 420 * L.charScale, 520 * L.charScale, 500 * L.charScale);

    drawCharacter(ctx, this.def.opponent, L.oppX, L.charFeet, L.charScale, -1, this.oppAnim);
    drawCharacter(ctx, this.playerChar, L.playerX, L.charFeet, L.charScale, 1, this.playerAnim);

    this.drawHighway(ctx, beatPulse);
    this.drawNotes(ctx);
    this.drawEffects(ctx);

    // low health vignette (cached sprite)
    if (this.health < 0.7) {
      const a = (1 - this.health / 0.7) * 0.5;
      this.buildVignette();
      ctx.globalAlpha = a;
      ctx.drawImage(this.vignetteSprite, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    // boss aura — a breathing crimson edge that intensifies with each phase
    if (this.isBoss && !reduced) {
      const phaseBoost = 1 + Math.max(0, this.bossPhase) * 0.35;
      const pulse = 0.1 + beatPulse * 0.1 * phaseBoost;
      const aura = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.25, w / 2, h * 0.45, Math.max(w, h) * 0.72);
      aura.addColorStop(0, 'rgba(255,45,85,0)');
      aura.addColorStop(0.72, `rgba(255,45,85,${pulse * 0.35})`);
      aura.addColorStop(1, `rgba(255,45,85,${pulse})`);
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
    }
    // flash
    if (this.flash > 0) {
      ctx.globalAlpha = this.flash;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    this.drawCountdown(ctx);
  }

  drawHighway(ctx, beatPulse) {
    const L = this.layout;
    const w = this.w, h = this.h;
    const panelTop = this.settings.downscroll ? 0 : L.receptorY - L.laneW * 1.15;
    const panelBottom = this.settings.downscroll ? L.receptorY + L.laneW * 1.35 : h;
    this.buildHighwayCache();
    if (this.highwayCache) {
      const c = this.highwayCache;
      ctx.drawImage(c.canvas, c.panelX, c.panelTop, c.panelW, c.panelH);
    }

    // lane flashes
    for (let i = 0; i < 4; i++) {
      const x = L.highwayX + i * L.laneW;
      const flash = this.laneFlash[i];
      if (flash > 0) {
        const lg = ctx.createLinearGradient(0, panelTop, 0, panelBottom);
        lg.addColorStop(0, hexToRgba(LANE_COLORS[i].main, 0));
        lg.addColorStop(0.5, hexToRgba(LANE_COLORS[i].main, 0.2 * flash));
        lg.addColorStop(1, hexToRgba(LANE_COLORS[i].main, 0));
        ctx.fillStyle = lg;
        ctx.fillRect(x, panelTop, L.laneW, panelBottom - panelTop);
      }
    }

    // receptors
    for (let lane = 0; lane < 4; lane++) {
      const x = this.laneX(lane);
      const pressed = this.lanePress[lane];
      const flash = this.laneFlash[lane];
      drawArrowOutline(ctx, x, L.receptorY, L.laneW * 0.72, lane, {
        alpha: 0.65 + pressed * 0.3,
        glow: 8 + flash * 26 + beatPulse * 4,
        stroke: LANE_COLORS[lane].main,
        fill: pressed > 0.1 ? hexToRgba(LANE_COLORS[lane].main, 0.25 + pressed * 0.35) : 'rgba(8,4,20,0.5)',
      });
      // little lane dot
      ctx.globalAlpha = 0.5 + flash * 0.5;
      ctx.fillStyle = LANE_COLORS[lane].light;
      ctx.beginPath(); ctx.arc(x, L.receptorY + L.laneW * 0.62, 2.2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  noteY(t) {
    const L = this.layout;
    if (this.settings.downscroll) {
      return L.receptorY - ((t - this.time) / this.travelMs) * (L.receptorY - L.spawnY);
    }
    return L.receptorY + ((t - this.time) / this.travelMs) * (L.spawnY - L.receptorY);
  }

  drawNotes(ctx) {
    const L = this.layout;
    const h = this.h;
    const size = L.laneW * 0.7;
    const all = [];
    for (const n of this.opponentNotes) {
      if (n.hit) continue;
      if (n.t < this.time - 250) continue;
      all.push({ n, opp: true });
    }
    for (const n of this.playerNotes) {
      if (n.missed) continue;
      if (n.hit && !(n.len > 0 && this.holds[n.lane]?.note === n)) continue;
      if (n.t < this.time - 260) continue;
      all.push({ n, opp: false });
    }
    all.sort((a, b) => a.n.t - b.n.t);

    // hold bodies first
    for (const { n, opp } of all) {
      if (!n.len || n.len < 40) continue;
      const headY = this.noteY(n.t);
      const tailY = this.noteY(n.t + n.len);
      const top = Math.min(headY, tailY);
      const bottom = Math.max(headY, tailY);
      if (bottom < -100 || top > h + 100) continue;
      const x = this.laneX(n.lane);
      const col = LANE_COLORS[n.lane];
      const alpha = opp ? 0.1 : (n.hit ? 0.34 : 0.24);
      const bw = L.laneW * 0.34;
      ctx.globalAlpha = alpha;
      fillRound(ctx, x - bw / 2, top, bw, bottom - top, bw * 0.5, col.main);
      ctx.globalAlpha = alpha + 0.14;
      ctx.strokeStyle = col.light;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - bw / 2, top, bw, bottom - top, bw * 0.5); ctx.stroke();
      // moving chevrons
      ctx.globalAlpha = opp ? 0.12 : 0.35;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      const dir = this.settings.downscroll ? -1 : 1;
      for (let yy = top + 14; yy < bottom; yy += 22) {
        const off = ((this.time * 0.12) % 22);
        ctx.beginPath();
        ctx.moveTo(x - 6, yy + off * dir);
        ctx.lineTo(x, yy + off * dir + 6 * dir);
        ctx.lineTo(x + 6, yy + off * dir);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // heads
    const sprites = this.buildArrowSprites(size);
    for (const { n, opp } of all) {
      let y = this.noteY(n.t);
      let alpha = 1;
      if (n.hit) {
        const fade = clamp(1 - (this.time - n.hitAt) / 160, 0, 1);
        if (fade <= 0) continue;
        alpha = fade;
        y += (1 - fade) * (this.settings.downscroll ? -10 : 10);
      }
      if (y < -80 || y > h + 80) continue;
      const sprite = opp ? sprites[n.lane].opp : sprites[n.lane].player;
      ctx.globalAlpha = (opp ? 0.52 : 1) * alpha;
      ctx.drawImage(sprite.canvas, this.laneX(n.lane) - sprite.side / 2, y - sprite.side / 2, sprite.side, sprite.side);
    }
    ctx.globalAlpha = 1;
  }

  drawEffects(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      if (p.glow) {
        const r = Math.max(1, p.size * a * 3.4);
        ctx.drawImage(this.particleSprite(p.color), p.x - r, p.y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, TAU); ctx.fill();
      }
    }
    for (const r of this.rings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * a;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawCountdown(ctx) {
    if (this.finished) return;
    const until = this.firstNote - this.time;
    if (until < -450 || until > (this.song.beatMs || 500) * 6) return;
    let text = '';
    let scale = 1;
    if (until > 0) {
      if (until <= (this.song.beatMs || 500) * 4) {
        text = String(Math.max(1, Math.ceil(until / (this.song.beatMs || 500))));
        scale = 1 + (1 - ((until % (this.song.beatMs || 500)) / (this.song.beatMs || 500))) * 0.3;
      } else {
        text = 'READY';
      }
    } else {
      text = 'GO!';
      scale = 1 + (-until / 450) * 0.4;
    }
    const w = this.w, h = this.h;
    ctx.save();
    ctx.translate(w / 2, h * (this.layout.portrait ? 0.32 : 0.36));
    ctx.scale(scale, scale);
    ctx.font = `900 ${Math.min(w * 0.11, 72)}px "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(8,4,20,0.85)';
    ctx.strokeText(text, 0, 0);
    ctx.lineWidth = 12;
    ctx.strokeStyle = until > 0 ? 'rgba(53,228,255,0.28)' : 'rgba(255,210,63,0.3)';
    ctx.strokeText(text, 0, 0);
    const g = ctx.createLinearGradient(0, -40, 0, 40);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, until > 0 ? '#35e4ff' : '#ffd23f');
    ctx.fillStyle = g;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  drawAutoHint(ctx) {
    if (!this.auto) return;
    const L = this.layout;
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(this.time / 240);
    ctx.fillStyle = '#d4c3ff';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AI AUTO PLAY', this.w / 2, L.receptorY + (this.settings.downscroll ? -L.laneW * 1.5 : L.laneW * 1.55));
    ctx.restore();
  }

  drawFaces() {
    const draw = (canvas, id) => {
      if (!canvas) return;
      const c = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 64;
      canvas.width = size * dpr; canvas.height = size * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      c.beginPath(); c.arc(size / 2, size / 2, size / 2 - 1, 0, TAU);
      c.fillStyle = '#1a1038'; c.fill();
      drawCharacterHead(c, id, size / 2, size / 2 + 2, 0.72, 1.2, { sing: 0.3, dir: -1 });
    };
    draw(this.el.facePlayer, this.playerChar);
    draw(this.el.faceOpponent, this.def.opponent);
  }
}
