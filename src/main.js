import { clamp, formatNumber } from './util.js';
import { audio } from './audio.js';
import { CHARACTERS, CHARACTER_LIST, drawCharacterPortrait } from './characters.js';
import { STAGES, STAGE_LIST, drawStage, drawCoverArt, drawMenuScene } from './stages.js';
import {
  SONGS, SONG_BY_ID, DIFFICULTIES, DIFFICULTY_META,
  buildSong, buildCustomSong, buildMenuTheme,
} from './songs.js';
import {
  loadSave, persist, resetSave, totalStars, songStars, getBest,
  recordResult, upsertCustomSong, deleteCustomSong, applySettingsToDOM,
  grantAchievement, hasAchievement, clearedDifficulties, difficultyStats,
} from './save.js';
import { STORY_WEEKS } from './story.js';
import { RhythmGame } from './game.js';
import { BeatmapEditor } from './editor.js';
import { ACHIEVEMENTS, CREDITS_SECTIONS } from './expansion.js';
import { loadAudioBuffer, deleteAudioRecord } from './audio-import.js';

const $ = (id) => document.getElementById(id);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* Canvas roundRect fallback for older browsers. */
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const radii = Array.isArray(r) ? r : [r, r, r, r];
    const [tl = 0, tr = tl, br = tl, bl = tl] = radii;
    const max = Math.min(Math.abs(w) / 2, Math.abs(h) / 2);
    const a = Math.min(tl, max), b = Math.min(tr, max), c = Math.min(br, max), d = Math.min(bl, max);
    this.beginPath();
    this.moveTo(x + a, y);
    this.lineTo(x + w - b, y);
    this.arcTo(x + w, y, x + w, y + b, b);
    this.lineTo(x + w, y + h - c);
    this.arcTo(x + w, y + h, x + w - c, y + h, c);
    this.lineTo(x + d, y + h);
    this.arcTo(x, y + h, x, y + h - d, d);
    this.lineTo(x, y + a);
    this.arcTo(x, y, x + a, y, a);
    this.closePath();
    return this;
  };
}


const CHAR_COSTS = { vex: 900, glitch: 800, gold: 1200 };
const BONUS_STARS = 6;
const MENU_SCREENS = new Set(['title', 'menu', 'story', 'freeplay', 'editor', 'legends', 'options', 'practice', 'credits']);

const state = {
  save: loadSave(),
  screen: 'title',
  game: null,
  editor: null,
  audioMode: 'idle',
  menuToken: 0,
  menuTheme: null,
  menuStage: 'neon',
  menuStageCache: null,
  menuStageCacheKey: '',
  lastFrame: performance.now(),
  lastMenuDraw: 0,
  dialogue: null,
  lastConfig: null,
  lastResult: null,
  lastSummary: null,
  freeplaySongId: 'neon-dawn',
  freeplayDiff: 'normal',
  freeplayFilter: 'all',
  practiceSongId: 'neon-dawn',
  practiceDiff: 'normal',
  legendTab: 'characters',
  songCache: new Map(),
  toastTimer: null,
};

/* Opt-in debug handle: append ?debug to the URL to inspect app state. */
if (new URLSearchParams(window.location.search).has('debug')) {
  window.__rhythmLegends = state;
}

/* ============================================================
   tiny DOM helpers
   ============================================================ */
function setText(id, text) {
  const el = $(id);
  if (el) el.textContent = text;
}

function setSwitch(el, on) {
  if (el) el.setAttribute('aria-checked', on ? 'true' : 'false');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function toast(message, gold = false) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('gold', gold);
  el.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function confirmDialog(title, text) {
  return new Promise((resolve) => {
    const modal = $('confirm-modal');
    const ok = $('confirm-ok');
    const cancel = $('confirm-cancel');
    setText('confirm-title', title);
    setText('confirm-text', text);
    modal.classList.remove('hidden');
    const finish = (value) => {
      modal.classList.add('hidden');
      ok.onclick = null;
      cancel.onclick = null;
      resolve(value);
    };
    ok.onclick = () => finish(true);
    cancel.onclick = () => finish(false);
    modal.onclick = (e) => { if (e.target === modal) finish(false); };
  });
}

/* ============================================================
   settings + audio
   ============================================================ */
function applyAudioSettings() {
  const s = state.save.settings;
  audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
  audio.setMuted(!!s.muted);
  refreshMuteIcon();
}

function refreshMuteIcon() {
  const btn = $('btn-mute');
  if (!btn) return;
  const use = btn.querySelector('use');
  if (use) use.setAttribute('href', state.save.settings.muted ? '#i-mute' : '#i-volume');
}

function applyMotionClass() {
  document.documentElement.classList.toggle('reduce-motion', !!state.save.settings.reduceMotion);
}

/* ============================================================
   menu music lifecycle
   ============================================================ */
async function startMenuMusic() {
  if (state.audioMode === 'menu' && audio.active) return;
  if (!audio.ctx || state.game) return;
  const token = ++state.menuToken;
  await audio.ensure();
  if (token !== state.menuToken || state.game) return;
  if (!state.menuTheme) state.menuTheme = buildMenuTheme();
  audio.startSong(state.menuTheme.events, { loopMs: state.menuTheme.loopMs, leadIn: 0.05 });
  state.audioMode = 'menu';
}

function stopMenuMusic() {
  state.menuToken++;
  if (state.audioMode === 'menu') {
    audio.stop();
    state.audioMode = 'idle';
  }
}

/* ============================================================
   screen navigation
   ============================================================ */
function hideAllScreens() {
  $$('.screen').forEach((el) => el.classList.remove('active'));
}

function showScreen(name) {
  if (state.screen === 'editor' && name !== 'editor' && state.editor) state.editor.hide();
  hideAllScreens();
  const el = $(`screen-${name}`);
  if (el) el.classList.add('active');
  state.screen = name;

  if (name === 'menu') refreshMenu();
  if (name === 'story') renderStory();
  if (name === 'freeplay') renderFreeplay();
  if (name === 'legends') renderLegends();
  if (name === 'options') renderOptions();
  if (name === 'practice') renderPractice();
  if (name === 'credits') renderCredits();
  if (name === 'editor' && state.editor) {
    state.editor.show();
    requestAnimationFrame(() => state.editor.draw());
  }

  if (MENU_SCREENS.has(name)) startMenuMusic();
  else stopMenuMusic();
}

/* ============================================================
   menu / stats
   ============================================================ */
const TIPS = [
  'Chain perfect hits to fill your combo and keep the crowd on your side.',
  'Hold notes glow gold — keep the lane pressed until the tail passes.',
  'A full combo keeps your health high. Missing arrows drains the crowd.',
  'Try a slower note speed in Options if the Expert charts feel too fast.',
  'Every legend has a different stage. Pick your favourite in Legends.',
  'Earn stars in Story Mode to unlock new playable legends.',
  'The bonus track appears once you collect enough stars across the set.',
];

function refreshStats() {
  const save = state.save;
  const stars = totalStars(save);
  setText('menu-stars', stars);
  setText('menu-coins', save.coins);
  setText('story-stars', stars);
  setText('freeplay-stars', stars);
  setText('legends-coins', save.coins);
  const completed = Math.min(save.story.completed, STORY_WEEKS.length);
  setText('menu-progress', `${completed} / ${STORY_WEEKS.length}`);
  const fill = $('menu-progress-fill');
  if (fill) fill.style.width = `${(completed / STORY_WEEKS.length) * 100}%`;
  const count = $('editor-count');
  if (count) count.textContent = String((save.customSongs || []).length);
  refreshMuteIcon();
}

function refreshMenu() {
  refreshStats();
  const char = CHARACTERS[state.save.selectedCharacter] || CHARACTERS.riff;
  setText('menu-char-name', char.name);
  setText('menu-char-tag', char.tag);
  const tip = $('menu-tip');
  if (tip) tip.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
}

/* ============================================================
   story screen
   ============================================================ */
function storyCardArt(canvas, week) {
  const w = 200, h = 256;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawStage(ctx, week.stage, w, h, 2.2, 0.35, true);
  const v = ctx.createRadialGradient(w * 0.5, h * 0.45, h * 0.1, w * 0.5, h * 0.5, w * 0.7);
  v.addColorStop(0, 'rgba(8,4,20,0)');
  v.addColorStop(1, 'rgba(8,4,20,0.75)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  const headCfg = CHARACTERS[week.opponent] || CHARACTERS.vex;
  const g = ctx.createLinearGradient(0, h * 0.6, 0, h);
  g.addColorStop(0, 'rgba(8,4,20,0)');
  g.addColorStop(1, 'rgba(8,4,20,0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);
  ctx.fillStyle = headCfg.accent || '#35e4ff';
  ctx.globalAlpha = 0.85;
  ctx.font = '900 18px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', w / 2, h * 0.3);
  ctx.globalAlpha = 1;
}

function renderStory() {
  const map = $('story-map');
  if (!map) return;
  refreshStats();
  map.innerHTML = '';
  STORY_WEEKS.forEach((week, index) => {
    const unlocked = index <= state.save.story.completed;
    const cleared = index < state.save.story.completed;
    const current = index === state.save.story.completed;
    const card = document.createElement('button');
    card.className = `story-card${unlocked ? '' : ' locked'}${current ? ' current' : ''}`;
    card.type = 'button';
    const stars = songStars(state.save, week.songId);
    const best = getBest(state.save, week.songId, 'normal');
    card.innerHTML = `
      <div class="story-card-art" style="--card-a:${week.accent};--card-b:#101a3a">
        <canvas width="200" height="256"></canvas>
        <span class="week-no">${week.chapter}</span>
        ${cleared ? '<span class="clear-ribbon">CLEARED</span>' : unlocked ? '' : '<span class="lock-ribbon"><svg><use href="#i-lock"/></svg>LOCKED</span>'}
      </div>
      <div class="story-card-body">
        <span class="chapter">${week.chapter} · ${week.tagline}</span>
        <h4>${week.title}</h4>
        <span class="vs">Riff vs ${CHARACTERS[week.opponent]?.name || week.opponent}</span>
        <div class="story-card-meta">
          <span class="mini">${DIFFICULTY_META.normal.label}</span>
          <span class="story-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
          ${best ? `<span class="mini">${formatNumber(best.score)}</span>` : ''}
        </div>
      </div>
      ${unlocked ? '<span class="play-cue"><svg><use href="#i-play"/></svg></span>' : ''}`;
    const canvas = card.querySelector('canvas');
    if (canvas) storyCardArt(canvas, week);
    card.onclick = () => {
      if (!unlocked) {
        toast(`Clear Week ${Math.max(1, index)} first`, true);
        return;
      }
      audio.sfx('click');
      startStoryWeek(index);
    };
    map.appendChild(card);
  });
}

function startStoryWeek(index) {
  const week = STORY_WEEKS[index];
  if (!week) return;
  const config = {
    mode: 'story',
    weekIndex: index,
    songId: week.songId,
    diff: 'normal',
    auto: !!state.save.settings.auto,
  };
  state.menuStage = week.stage;
  showScreen('story');
  openDialogue(week.intro, {
    player: 'riff',
    opponent: week.opponent,
    onDone: () => beginBattle(config),
  });
}

/* ============================================================
   freeplay
   ============================================================ */
function customSongDef(custom) {
  return {
    id: `custom:${custom.id}`,
    title: custom.title || 'Untitled Anthem',
    artist: 'You vs Glitch',
    opponent: 'glitch',
    stage: custom.stage || 'arcade',
    bpm: custom.bpm || 120,
    genre: 'Custom',
    tag: 'CUSTOM',
    custom: true,
    desc: 'A chart from your own Beatmap Studio.',
  };
}

function freeplayEntries() {
  const list = SONGS.map((def) => ({ type: 'builtin', def, id: def.id }));
  for (const custom of state.save.customSongs || []) {
    list.push({ type: 'custom', custom, def: customSongDef(custom), id: `custom:${custom.id}` });
  }
  return list;
}

function filteredFreeplayEntries() {
  const all = freeplayEntries();
  const filter = state.freeplayFilter;
  if (!filter || filter === 'all') return all;
  if (filter === 'boss') return all.filter(e => e.def.boss);
  return all.filter(e => e.def.characterId === filter || e.def.opponent === filter);
}

function entryById(id) {
  return freeplayEntries().find((e) => e.id === id) || null;
}

function songLocked(entry) {
  return !!entry?.def?.bonus && totalStars(state.save) < BONUS_STARS;
}

function renderSongFilter() {
  const select = $('song-filter');
  if (!select) return;
  const current = state.freeplayFilter;
  const chars = CHARACTER_LIST.filter(c => SONGS.some(s => s.characterId === c.id || s.opponent === c.id));
  select.innerHTML = [
    '<option value="all">All songs</option>',
    '<option value="boss">Boss acts</option>',
    ...chars.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`),
  ].join('');
  select.value = chars.some(c => c.id === current) || current === 'boss' || current === 'all' ? current : 'all';
  state.freeplayFilter = select.value;
}

function renderFreeplay() {
  refreshStats();
  renderSongFilter();
  const list = $('song-list');
  if (!list) return;
  const entries = filteredFreeplayEntries();
  if (!entries.some((e) => e.id === state.freeplaySongId)) state.freeplaySongId = entries[0]?.id || 'neon-dawn';
  const count = $('song-filter-count');
  if (count) count.textContent = `${entries.length} track${entries.length === 1 ? '' : 's'}`;
  list.innerHTML = '';
  for (const entry of entries) {
    const locked = songLocked(entry);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `song-card${entry.id === state.freeplaySongId ? ' selected' : ''}${locked ? ' locked' : ''}`;
    const stars = songStars(state.save, entry.id);
    card.innerHTML = `
      <canvas width="184" height="140"></canvas>
      <div class="song-card-copy">
        <b>${escapeHtml(entry.def.title)}</b>
        <small>${escapeHtml(entry.def.tag || entry.def.genre || 'ORIGINAL')} · ${entry.def.bpm} BPM</small>
        <span class="song-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
      </div>
      ${locked ? '<span class="song-lock"><svg><use href="#i-lock"/></svg></span>' : ''}
      ${entry.type === 'custom' ? '<span class="custom-badge">CUSTOM</span>' : ''}`;
    const canvas = card.querySelector('canvas');
    drawCoverArt(canvas, entry.def, 184, 140);
    card.onclick = () => {
      state.freeplaySongId = entry.id;
      state.menuStage = entry.def.stage;
      audio.sfx('click');
      renderFreeplay();
      if (window.matchMedia('(max-width: 900px)').matches) {
        $('song-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    list.appendChild(card);
  }
  renderFreeplayDetail();
}

function renderFreeplayDetail() {
  const entry = entryById(state.freeplaySongId);
  if (!entry) return;
  const def = entry.def;
  const locked = songLocked(entry);
  setText('detail-title', def.title);
  setText('detail-artist', def.artist || 'Riff vs Vex');
  setText('detail-bpm', def.bpm);
  setText('detail-tag', def.tag || def.genre || 'ORIGINAL');
  setText('detail-char-label', CHARACTERS[state.save.selectedCharacter]?.name || 'Riff');

  const cover = $('detail-cover');
  if (cover) {
    requestAnimationFrame(() => {
      const w = cover.clientWidth || 440;
      const h = cover.clientHeight || 220;
      if (w > 4 && h > 4) drawCoverArt(cover, def, w, h);
    });
  }

  const custom = entry.type === 'custom' ? entry.custom : null;
  const available = (d) => !custom || (custom.charts?.[d] || []).length > 0;
  if (!available(state.freeplayDiff)) {
    state.freeplayDiff = DIFFICULTIES.find(available) || 'normal';
  }

  const tabs = $('diff-tabs');
  if (tabs) {
    tabs.innerHTML = '';
    for (const d of DIFFICULTIES) {
      const meta = DIFFICULTY_META[d];
      const best = getBest(state.save, entry.id, d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `diff-tab${d === state.freeplayDiff ? ' active' : ''}`;
      btn.disabled = !available(d);
      btn.innerHTML = `${meta.label}${best ? `<span class="tab-rank">${best.rank}</span>` : ''}`;
      btn.onclick = () => {
        state.freeplayDiff = d;
        audio.sfx('click');
        renderFreeplayDetail();
      };
      tabs.appendChild(btn);
    }
  }

  const best = getBest(state.save, entry.id, state.freeplayDiff);
  setText('detail-best', best ? formatNumber(best.score) : '—');
  setText('detail-rank', best ? best.rank : '—');
  const starWrap = $('detail-stars');
  if (starWrap) {
    const stars = best?.stars || 0;
    starWrap.innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
  }

  const auto = $('auto-toggle');
  setSwitch(auto, state.save.settings.auto);

  const play = $('btn-play');
  if (play) {
    play.disabled = locked || !available(state.freeplayDiff);
    const label = play.querySelector('span');
    if (label) label.textContent = locked ? 'Locked' : 'Play';
  }

  const lock = $('detail-lock');
  if (lock) {
    lock.classList.toggle('hidden', !locked);
    if (locked) {
      const span = lock.querySelector('span');
      if (span) span.textContent = `Collect ${BONUS_STARS} total stars to unlock this bonus signal.`;
    }
  }
}

function playFreeplay() {
  const entry = entryById(state.freeplaySongId);
  if (!entry) return;
  if (songLocked(entry)) {
    toast(`Collect ${BONUS_STARS} total stars to unlock this track`, true);
    return;
  }
  const diff = state.freeplayDiff;
  if (entry.type === 'custom') {
    const custom = JSON.parse(JSON.stringify(entry.custom));
    if (!(custom.charts?.[diff] || []).length) {
      toast('That difficulty has no notes yet — open Beatmap Studio to add some');
      return;
    }
    beginBattle({ mode: 'custom', songId: entry.id, diff, custom, auto: !!state.save.settings.auto });
  } else {
    beginBattle({ mode: 'freeplay', songId: entry.id, diff, auto: !!state.save.settings.auto });
  }
}

function startPractice(songId, diff) {
  const entry = entryById(songId);
  if (!entry) return;
  if (songLocked(entry)) {
    toast('That track is still locked', true);
    return;
  }
  if (entry.type === 'custom') {
    const custom = JSON.parse(JSON.stringify(entry.custom));
    if (!(custom.charts?.[diff] || []).length) {
      toast('That difficulty has no notes yet');
      return;
    }
    beginBattle({ mode: 'practice', songId: entry.id, diff, custom, practice: true, auto: false });
  } else {
    beginBattle({ mode: 'practice', songId: entry.id, diff, practice: true, auto: false });
  }
}

function renderPractice() {
  const songSelect = $('practice-song');
  const diffSelect = $('practice-diff');
  if (!songSelect || !diffSelect) return;
  const entries = freeplayEntries().filter(e => !songLocked(e));
  if (!entries.some(e => e.id === state.practiceSongId)) state.practiceSongId = entries[0]?.id || 'neon-dawn';
  songSelect.innerHTML = entries.map(e => `<option value="${e.id}">${escapeHtml(e.def.title)} · ${escapeHtml(e.def.tag || e.def.genre || 'ORIGINAL')}</option>`).join('');
  songSelect.value = state.practiceSongId;
  diffSelect.innerHTML = DIFFICULTIES.map(d => `<option value="${d}">${DIFFICULTY_META[d].label}</option>`).join('');
  if (!DIFFICULTIES.includes(state.practiceDiff)) state.practiceDiff = 'normal';
  diffSelect.value = state.practiceDiff;
  const entry = entryById(state.practiceSongId);
  const char = CHARACTERS[state.save.selectedCharacter] || CHARACTERS.riff;
  setText('practice-char', `${char.name} · ${char.tag}`);
  setText('practice-song-meta', entry ? `${entry.def.bpm} BPM · ${entry.def.tag || entry.def.genre || 'ORIGINAL'}` : '—');
  const best = entry ? getBest(state.save, entry.id, state.practiceDiff) : null;
  setText('practice-best', best ? `${best.rank} · ${formatNumber(best.score)}` : 'No record — practice never saves one');
  const btn = $('practice-start');
  if (btn) btn.disabled = !entry;
}

function startPracticeFromScreen() {
  const songId = $('practice-song')?.value || state.practiceSongId;
  const diff = $('practice-diff')?.value || state.practiceDiff;
  state.practiceSongId = songId;
  state.practiceDiff = diff;
  audio.sfx('confirm');
  startPractice(songId, diff);
}

function renderCredits() {
  const wrap = $('credits-body');
  if (!wrap) return;
  wrap.innerHTML = CREDITS_SECTIONS.map(section => `
    <div class="option-card">
      <h3>${escapeHtml(section.title)}</h3>
      ${section.lines.map(line => `<p class="option-note">${escapeHtml(line)}</p>`).join('')}
    </div>`).join('');
}

/* ============================================================
   legends
   ============================================================ */
function charUnlockInfo(id) {
  if (state.save.characters.includes(id)) return { unlocked: true };
  if (CHAR_COSTS[id]) return { unlocked: false, type: 'coins', cost: CHAR_COSTS[id] };
  const week = STORY_WEEKS.find((w) => w.unlock === id);
  if (week) return { unlocked: false, type: 'story', week };
  const char = CHARACTERS[id];
  return { unlocked: false, type: 'coins', cost: char?.cost || 900 };
}

function renderLegends() {
  refreshStats();
  const grid = $('legend-grid');
  if (!grid) return;
  grid.innerHTML = '';
  $$('#legend-tabs .tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === state.legendTab));

  if (state.legendTab === 'characters') {
    for (const char of CHARACTER_LIST) {
      const info = charUnlockInfo(char.id);
      const selected = state.save.selectedCharacter === char.id;
      const card = document.createElement('div');
      card.className = `legend-card${selected ? ' selected' : ''}${info.unlocked ? '' : ' locked'}`;
      let action = '';
      if (info.unlocked) {
        action = `<button class="btn ${selected ? 'selected-label' : 'btn-ghost'}" data-act="select" ${selected ? 'disabled' : ''}>${selected ? 'Selected' : 'Select'}</button>`;
      } else if (info.type === 'coins') {
        action = `<button class="btn btn-primary" data-act="buy"><svg><use href="#i-coin"/></svg>Unlock · ${info.cost}</button>`;
      } else {
        action = `<button class="btn btn-ghost" data-act="story" disabled>Clear ${info.week.chapter}</button>`;
      }
      card.innerHTML = `
        <div class="legend-card-art">
          <canvas width="300" height="380"></canvas>
          ${info.unlocked ? '' : `<div class="lock-overlay"><svg><use href="#i-lock"/></svg><span>${info.type === 'coins' ? `${info.cost} coins` : `Story ${info.week.chapter}`}</span></div>`}
        </div>
        <div class="legend-card-body">
          <b>${escapeHtml(char.name)}</b>
          <small>${escapeHtml(char.tag)}</small>
          <span class="legend-req">${info.unlocked ? (selected ? 'On stage now' : 'Ready to perform') : info.type === 'coins' ? 'Coin unlock' : `Clear ${info.week.title}`}</span>
          ${action}
        </div>`;
      const canvas = card.querySelector('canvas');
      if (canvas) drawCharacterPortrait(canvas, char.id, 1, 1.3, { sing: 0.18, dir: -1 });
      const select = card.querySelector('[data-act="select"]');
      if (select) select.onclick = () => selectCharacter(char.id);
      const buy = card.querySelector('[data-act="buy"]');
      if (buy) buy.onclick = () => buyCharacter(char.id, info.cost);
      grid.appendChild(card);
    }
    setText('legend-hint', 'Earn stars in Story Mode to unlock new playable legends. Coins unlock the rarest acts.');
  } else if (state.legendTab === 'stages') {
    const stageEntries = [{ id: 'auto', name: 'Auto Stage', tag: 'Follow the song', accent: '#b9aee0' }, ...STAGE_LIST];
    for (const stage of stageEntries) {
      const selected = state.save.selectedStage === stage.id;
      const card = document.createElement('div');
      card.className = `legend-card${selected ? ' selected' : ''}`;
      card.innerHTML = `
        <div class="legend-card-art"><canvas width="300" height="380"></canvas></div>
        <div class="legend-card-body">
          <b>${escapeHtml(stage.name)}</b>
          <small>${escapeHtml(stage.tag || 'Stage')}</small>
          <span class="legend-req">${selected ? 'Selected for freeplay' : 'Tap to set the scene'}</span>
          <button class="btn ${selected ? 'selected-label' : 'btn-ghost'}" data-act="stage" ${selected ? 'disabled' : ''}>${selected ? 'Selected' : 'Use stage'}</button>
        </div>`;
      const canvas = card.querySelector('canvas');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        drawStage(ctx, stage.id === 'auto' ? 'neon' : stage.id, 300, 380, 1.6, 0.4, true);
        if (stage.id === 'auto') {
          ctx.fillStyle = 'rgba(8,4,20,0.55)';
          ctx.fillRect(0, 0, 300, 380);
          ctx.fillStyle = '#f8f4ff';
          ctx.font = '900 28px "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('AUTO', 150, 180);
          ctx.font = '700 13px "Trebuchet MS", sans-serif';
          ctx.fillStyle = '#b9aee0';
          ctx.fillText('USE THE SONG STAGE', 150, 212);
        }
      }
      const btn = card.querySelector('[data-act="stage"]');
      if (btn) btn.onclick = () => {
        state.save.selectedStage = stage.id;
        if (stage.id !== 'auto') state.menuStage = stage.id;
        persist(state.save);
        audio.sfx('confirm');
        renderLegends();
        toast(stage.id === 'auto' ? 'Stage set to follow each song' : `${stage.name} selected`, true);
      };
      grid.appendChild(card);
    }
    setText('legend-hint', 'Pick the stage for Freeplay and Beatmap Studio tracks. Auto follows the song artwork.');
  } else if (state.legendTab === 'collections') {
    for (const char of CHARACTER_LIST) {
      const songs = SONGS.filter(s => s.characterId === char.id || s.opponent === char.id);
      const stars = songs.reduce((n, s) => n + songStars(state.save, s.id), 0);
      const maxStars = songs.length * 3;
      const cleared = songs.filter(s => clearedDifficulties(state.save, s.id).length > 0).length;
      const info = charUnlockInfo(char.id);
      const card = document.createElement('div');
      card.className = `legend-card${info.unlocked ? '' : ' locked'}`;
      card.innerHTML = `
        <div class="legend-card-art"><canvas width="300" height="380"></canvas></div>
        <div class="legend-card-body">
          <b>${escapeHtml(char.name)}</b>
          <small>${escapeHtml(char.tag)} · ${songs.length} songs</small>
          <span class="legend-req">${cleared} / ${songs.length} cleared · ${stars} / ${maxStars} ★</span>
          <button class="btn btn-ghost" data-act="collection">Open collection</button>
        </div>`;
      const canvas = card.querySelector('canvas');
      if (canvas) drawCharacterPortrait(canvas, char.id, 1, 1.3, { sing: 0.12, dir: -1 });
      card.querySelector('[data-act="collection"]').onclick = () => {
        state.freeplayFilter = char.id;
        state.freeplaySongId = songs[0]?.id || state.freeplaySongId;
        audio.sfx('click');
        showScreen('freeplay');
      };
      grid.appendChild(card);
    }
    setText('legend-hint', 'Collections show every song tied to a legend. Open one to jump straight into its Freeplay set.');
  } else if (state.legendTab === 'achievements') {
    for (const a of ACHIEVEMENTS) {
      const unlocked = hasAchievement(state.save, a.id);
      const card = document.createElement('div');
      card.className = `legend-card${unlocked ? '' : ' locked'}`;
      card.innerHTML = `
        <div class="legend-card-art achievement-art" style="--ach:${unlocked ? '#ffd23f' : '#5b4a7a'}">
          <span class="achievement-icon">${escapeHtml(a.icon)}</span>
        </div>
        <div class="legend-card-body">
          <b>${escapeHtml(a.name)}</b>
          <small>${escapeHtml(a.desc)}</small>
          <span class="legend-req">${unlocked ? 'Unlocked' : `Reward · ${a.reward} coins`}</span>
          <span class="legend-req">${unlocked ? '★ Collected' : 'Locked'}</span>
        </div>`;
      grid.appendChild(card);
    }
    setText('legend-hint', 'Achievements are awarded once. Each one adds bonus coins to your total.');
  } else if (state.legendTab === 'records') {
    const stats = difficultyStats(state.save);
    for (const d of DIFFICULTIES) {
      const meta = DIFFICULTY_META[d];
      const s = stats[d];
      const card = document.createElement('div');
      card.className = 'legend-card';
      card.innerHTML = `
        <div class="legend-card-art record-art" style="--rec:${meta.color}">
          <b>${escapeHtml(meta.label.toUpperCase())}</b>
          <span>${s.cleared}</span>
          <small>charts cleared</small>
        </div>
        <div class="legend-card-body">
          <b>${escapeHtml(meta.label)} ranking</b>
          <small>${s.cleared} records · best rank ${s.bestRank}</small>
          <span class="legend-req">Total score · ${formatNumber(s.score)}</span>
          <span class="legend-req">Rating · ${meta.rating} / 7</span>
        </div>`;
      grid.appendChild(card);
    }
    setText('legend-hint', 'Difficulty rankings are built from your saved best records. Practice runs never appear here.');
  }
}

function selectCharacter(id) {
  if (!state.save.characters.includes(id)) return;
  state.save.selectedCharacter = id;
  persist(state.save);
  audio.sfx('confirm');
  refreshMenu();
  renderLegends();
  toast(`${CHARACTERS[id]?.name || id} is ready to perform`, true);
}

async function buyCharacter(id, cost) {
  if (state.save.characters.includes(id)) return;
  if (state.save.coins < cost) {
    toast(`You need ${cost - state.save.coins} more coins`, true);
    return;
  }
  const char = CHARACTERS[id];
  const ok = await confirmDialog(`Unlock ${char?.name || id}?`, `Spend ${cost} coins to add ${char?.name || id} to your roster.`);
  if (!ok) return;
  if (state.save.coins < cost) return;
  state.save.coins -= cost;
  state.save.characters.push(id);
  state.save.selectedCharacter = id;
  persist(state.save);
  audio.sfx('unlock');
  refreshStats();
  renderLegends();
  refreshMenu();
  toast(`${char?.name || id} unlocked!`, true);
}

/* ============================================================
   options
   ============================================================ */
function renderOptions() {
  applySettingsToDOM(state.save, $);
  const s = state.save.settings;
  setText('val-master', `${Math.round(s.master * 100)}%`);
  setText('val-music', `${Math.round(s.music * 100)}%`);
  setText('val-sfx', `${Math.round(s.sfx * 100)}%`);
  setText('val-speed', `${s.speed.toFixed(1)}×`);
  setText('val-offset', `${s.offset} ms`);
  setText('val-ctrl', `${Math.round(s.controlSize * 100)}%`);
  setSwitch($('opt-downscroll'), s.downscroll);
  setSwitch($('opt-auto'), s.auto);
  setSwitch($('opt-motion'), s.reduceMotion);
  setSwitch($('opt-hitsound'), s.hitSound);
  setSwitch($('opt-voices'), s.voices !== false);
  const touch = $('opt-touch');
  if (touch) touch.value = s.touch;
  applyMotionClass();
}

function bindSlider(id, key, onChange) {
  const el = $(id);
  if (!el) return;
  el.addEventListener('input', () => {
    onChange(Number(el.value));
    persist(state.save);
  });
}

function bindSwitch(id, key, onChange) {
  const el = $(id);
  if (!el) return;
  el.addEventListener('click', () => {
    state.save.settings[key] = !state.save.settings[key];
    setSwitch(el, state.save.settings[key]);
    persist(state.save);
    audio.sfx('click');
    if (onChange) onChange(state.save.settings[key]);
  });
}

/* ============================================================
   dialogue
   ============================================================ */
function openDialogue(lines, opts = {}) {
  if (!Array.isArray(lines) || !lines.length) {
    if (opts.onDone) opts.onDone();
    return;
  }
  const player = opts.player || 'riff';
  const opponent = opts.opponent || 'vex';
  state.dialogue = {
    lines,
    index: 0,
    player,
    opponent,
    onDone: opts.onDone || (() => {}),
    typing: false,
    full: '',
    timer: null,
    charIndex: 0,
  };
  $('dialogue').classList.remove('hidden');
  renderDialogueLine();
}

function renderDialogueLine() {
  const d = state.dialogue;
  if (!d) return;
  const line = d.lines[d.index];
  if (!line) { closeDialogue(true); return; }
  const who = line.who || 'narrator';
  const name = who === 'narrator' ? 'NEON CITY' : (CHARACTERS[who]?.name || who).toUpperCase();
  setText('dialogue-name', name);
  const textEl = $('dialogue-text');
  const full = line.text || '';
  d.full = full;
  d.charIndex = 0;
  d.typing = true;
  if (textEl) textEl.textContent = '';
  clearInterval(d.timer);
  d.timer = setInterval(() => {
    if (!state.dialogue || state.dialogue !== d) return;
    d.charIndex += 2;
    if (textEl) textEl.textContent = full.slice(0, d.charIndex);
    if (d.charIndex >= full.length) {
      d.typing = false;
      clearInterval(d.timer);
      d.timer = null;
    }
  }, 16);

  const left = $('dialogue-left');
  const right = $('dialogue-right');
  if (left) left.classList.toggle('dim', who === d.opponent || who === 'narrator');
  if (right) right.classList.toggle('dim', who !== d.opponent || who === 'narrator');

  const next = $('dialogue-next');
  if (next) next.innerHTML = d.index >= d.lines.length - 1 ? 'Finish <span>›</span>' : 'Next <span>›</span>';
}

function dialogueAdvance() {
  const d = state.dialogue;
  if (!d) return;
  if (d.typing) {
    d.typing = false;
    clearInterval(d.timer);
    d.timer = null;
    const textEl = $('dialogue-text');
    if (textEl) textEl.textContent = d.full;
    return;
  }
  d.index++;
  if (d.index >= d.lines.length) closeDialogue(true);
  else renderDialogueLine();
}

function closeDialogue(runCallback = false) {
  const d = state.dialogue;
  if (!d) return;
  clearInterval(d.timer);
  state.dialogue = null;
  $('dialogue').classList.add('hidden');
  if (runCallback && d.onDone) d.onDone();
}

function drawDialoguePortraits() {
  const d = state.dialogue;
  if (!d) return;
  const line = d.lines[d.index];
  const who = line?.who || 'narrator';
  const t = performance.now() / 1000;
  const leftActive = who !== 'narrator' && who !== d.opponent;
  const rightActive = who === d.opponent;
  const left = $('dialogue-left');
  const right = $('dialogue-right');
  if (left) {
    drawCharacterPortrait(left, d.player, 1, t, {
      sing: leftActive ? 0.5 + Math.sin(t * 7) * 0.22 : 0.05,
      dir: leftActive ? (Math.floor(t * 3) % 4) : -1,
      bounce: leftActive ? 0.25 : 0,
    });
  }
  if (right) {
    drawCharacterPortrait(right, d.opponent, 1, t + 0.7, {
      sing: rightActive ? 0.5 + Math.sin(t * 6.4 + 1) * 0.22 : 0.05,
      dir: rightActive ? (Math.floor(t * 2.7 + 2) % 4) : -1,
      bounce: rightActive ? 0.25 : 0,
    });
  }
}

/* ============================================================
   battle lifecycle
   ============================================================ */
function builtSong(id) {
  if (!state.songCache.has(id)) {
    const def = SONG_BY_ID[id];
    if (!def) return null;
    state.songCache.set(id, buildSong(def));
  }
  return state.songCache.get(id);
}

function cleanupGame(stopAudio = true) {
  if (state.game && !state.game.destroyed) state.game.destroy();
  state.game = null;
  if (stopAudio) {
    audio.stop();
    state.audioMode = 'idle';
  }
  $('game-root').classList.add('hidden');
  $('pause-overlay').classList.add('hidden');
  $('game-overlay').classList.add('hidden');
  $('touch-controls').classList.add('hidden');
}

async function beginBattle(config) {
  state.lastConfig = config;
  state.menuToken++;
  if (state.game) cleanupGame();
  if (state.editor) state.editor.stopPreview();
  closeDialogue(false);
  hideAllScreens();
  $('game-root').classList.remove('hidden');

  await audio.ensure();
  applyAudioSettings();
  audio.stop();
  state.audioMode = 'game';

  let song;
  if (config.custom) {
    song = buildCustomSong(config.custom, config.diff);
    if (config.custom.audioId) {
      const buffer = await loadAudioBuffer(config.custom.audioId);
      if (buffer) song.audioBuffer = buffer;
      else toast('Imported audio is missing — using the synth backing track');
    }
  } else {
    song = builtSong(config.songId);
  }
  if (!song) {
    toast('Could not load that song');
    cleanupGame();
    showScreen('freeplay');
    return;
  }

  const week = config.mode === 'story' ? STORY_WEEKS[config.weekIndex] : null;
  const stageId = week
    ? week.stage
    : (state.save.selectedStage !== 'auto' ? state.save.selectedStage : song.def.stage);
  const playerChar = config.mode === 'story' ? 'riff' : (state.save.selectedCharacter || 'riff');
  const auto = config.auto ?? state.save.settings.auto;
  state.menuStage = stageId;

  state.game = new RhythmGame({
    canvas: $('game-canvas'),
    audio,
    settings: state.save.settings,
    song,
    difficulty: config.diff,
    story: config.mode === 'story' ? week : null,
    auto,
    practice: !!config.practice,
    playerChar,
    stageId,
    toast,
    onFinish: (result) => onBattleFinish(result, config),
    onQuit: () => onBattleQuit(config),
    onRestart: () => onBattleRestart(config),
  });
  state.game.start();
}

function onBattleFinish(result, config) {
  cleanupGame();
  if (config.mode === 'story') {
    const week = STORY_WEEKS[config.weekIndex];
    if (result.won) {
      const summary = processResult(config, result);
      showScreen('story');
      openDialogue(week.win, {
        player: 'riff',
        opponent: week.opponent,
        onDone: () => showResults(result, summary),
      });
    } else {
      const summary = processResult(config, result);
      showResults(result, summary);
    }
  } else {
    const summary = processResult(config, result);
    showResults(result, summary);
  }
}

function onBattleQuit(config) {
  cleanupGame();
  const target = config.mode === 'story'
    ? 'story'
    : config.mode === 'practice'
      ? 'practice'
      : (config.fromEditor ? 'editor' : 'freeplay');
  showScreen(target);
}

function onBattleRestart(config) {
  cleanupGame();
  beginBattle(config);
}

function evaluateAchievements(config, result, summary) {
  const save = state.save;
  const def = SONG_BY_ID[result.songId] || null;
  const awards = [];
  const award = (id) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (grantAchievement(save, id, a?.reward || 0)) awards.push(a?.name || id);
  };
  if (result.won) award('first-encore');
  if (result.fullCombo) award('full-combo');
  if (result.rank === 'S') award('s-rank');
  if (result.won && def?.boss) award('boss-slayer');
  if (result.won && config.diff === 'extreme') award('extreme-clear');
  if (clearedDifficulties(save, result.songId).length === DIFFICULTIES.length) award('seven-heavens');
  if (save.characters.length >= 10) award('collector');
  if (totalStars(save) >= 100) award('star-bar');
  const toured = new Set(
    SONGS.filter((s) => s.characterId && clearedDifficulties(save, s.id).length)
      .map((s) => s.characterId),
  );
  if (toured.size >= 5) award('world-tour');
  if (save.plays >= 20) award('night-owl');
  summary.achievements = awards;
  return awards;
}

function processResult(config, result) {
  const save = state.save;
  const summary = {
    coins: 0, auto: !!result.auto, newBest: false, unlocked: null,
    firstClear: false, practice: false, achievements: [], bossClear: false,
  };

  // Practice is deliberately ephemeral: no score, stars, coins or records.
  if (config.mode === 'practice' || result.practice) {
    summary.practice = true;
    return summary;
  }

  if (config.mode === 'story') {
    const week = STORY_WEEKS[config.weekIndex];
    if (result.won) {
      summary.firstClear = config.weekIndex >= save.story.completed;
      save.story.completed = Math.max(save.story.completed, config.weekIndex + 1);
      if (!save.story.seen.includes(week.id)) save.story.seen.push(week.id);
      if (week.unlock && !save.characters.includes(week.unlock)) {
        save.characters.push(week.unlock);
        summary.unlocked = week.unlockName;
      }
      if (!result.auto) {
        const rec = recordResult(save, config.songId, config.diff, result);
        summary.newBest = rec.newBest;
        summary.coins = Math.round(result.score / 1400) + 10 + (summary.firstClear ? 40 : 0);
      }
    }
  } else if (result.won && !result.auto) {
    const rec = recordResult(save, config.songId, config.diff, result);
    summary.newBest = rec.newBest;
    summary.coins = Math.round(result.score / 1400) + 5 + (result.stars || 0) * 4;
  }
  if (summary.coins > 0) save.coins += summary.coins;
  save.plays++;
  if (!result.auto) {
    const def = SONG_BY_ID[result.songId] || null;
    if (result.won && def?.boss) {
      save.bossClears = save.bossClears || [];
      summary.bossClear = !save.bossClears.includes(result.songId);
      if (summary.bossClear) save.bossClears.push(result.songId);
    }
    evaluateAchievements(config, result, summary);
  }
  persist(save);
  refreshStats();
  if (state.screen === 'menu') refreshMenu();
  return summary;
}

function showResults(result, summary) {
  state.lastResult = result;
  state.lastSummary = summary;
  cleanupGame();
  hideAllScreens();
  const screen = $('screen-results');
  if (screen) screen.classList.add('active');
  state.screen = 'results';
  stopMenuMusic();

  const won = !!result.won;
  const practice = !!(summary?.practice || result.practice);
  const diffLabel = DIFFICULTY_META[result.difficulty]?.label || 'Normal';
  setText('res-rank', practice ? '—' : (result.rank || (won ? 'S' : 'F')));
  setText('res-kicker', practice ? 'Practice complete' : won ? (result.story ? 'Week cleared' : 'Song cleared') : 'Song failed');
  setText('res-title', result.title || 'Rhythm Legends');
  setText('res-sub', `${result.artist || 'Rhythm Legends'} · ${diffLabel}`);
  const starEl = $('res-stars');
  if (starEl) {
    const stars = practice ? 0 : (result.stars || 0);
    starEl.innerHTML = [0, 1, 2].map((i) => `<span class="${i < stars ? '' : 'off'}">★</span>`).join('');
  }
  setText('res-score', formatNumber(result.score || 0));
  setText('res-acc', `${(result.accuracy || 0).toFixed(1)}%`);
  setText('res-combo', formatNumber(result.maxCombo || 0));
  const best = getBest(state.save, result.songId, result.difficulty);
  setText('res-best', formatNumber(Math.max(result.maxCombo || 0, best?.maxCombo || 0)));

  const judges = $('res-judges');
  if (judges) {
    const counts = result.counts || {};
    judges.innerHTML = [
      ['sick', 'Sick', counts.sick || 0],
      ['great', 'Great', counts.great || 0],
      ['good', 'Good', counts.good || 0],
      ['bad', 'Bad', counts.bad || 0],
      ['miss', 'Miss', counts.miss || 0],
    ].map(([cls, label, n]) => `<span class="judge-chip ${cls}">${label}<b>${n}</b></span>`).join('');
  }

  const reward = $('res-reward');
  if (reward) {
    if (practice) {
      reward.className = 'results-reward practice';
      reward.textContent = 'PRACTICE · no score, stars, coins or records were saved';
    } else if (result.auto) {
      reward.className = 'results-reward auto';
      const bits = ['AUTO PLAY · progress only, scores are not saved'];
      if (summary?.unlocked) bits.push(`${summary.unlocked} unlocked!`);
      reward.textContent = bits.join(' · ');
    } else {
      reward.className = 'results-reward';
      const bits = [];
      if (summary?.coins > 0) bits.push(`+${summary.coins} coins`);
      if (summary?.newBest) bits.push('New best score!');
      if (summary?.unlocked) bits.push(`${summary.unlocked} unlocked!`);
      if (summary?.bossClear) bits.push('Boss act cleared!');
      if (summary?.achievements?.length) bits.push(`Achievement: ${summary.achievements.join(', ')}`);
      reward.textContent = bits.length ? bits.join(' · ') : (won ? 'Keep the chorus alive!' : 'No reward this time');
    }
  }

  const cont = $('res-continue');
  if (cont) cont.textContent = practice ? 'Back to Practice' : result.story ? 'Back to Story' : (state.lastConfig?.fromEditor ? 'Back to Studio' : 'Continue');
  const list = $('res-list');
  if (list) list.textContent = practice ? 'Practice List' : 'Song List';
  refreshStats();
}

/* ============================================================
   beatmap studio
   ============================================================ */
function saveCustomDraft(draft) {
  try {
    const copy = JSON.parse(JSON.stringify(draft));
    if (!copy.id) copy.id = `custom-${Date.now().toString(36)}`;
    copy.title = (copy.title || 'Untitled Anthem').slice(0, 28);
    copy.bpm = clamp(Number(copy.bpm) || 120, 60, 220);
    copy.bars = clamp(Number(copy.bars) || 16, 4, 64);
    copy.style = copy.style || 'synthwave';
    copy.stage = copy.stage || 'arcade';
    copy.charts = copy.charts || {};
    for (const d of DIFFICULTIES) {
      copy.charts[d] = (copy.charts[d] || [])
        .filter((n) => n && Number.isFinite(Number(n.step)) && Number.isFinite(Number(n.lane)))
        .map((n) => ({ step: Math.max(0, Math.round(Number(n.step))), lane: clamp(Math.round(Number(n.lane)), 0, 3), len: Math.max(0, Math.round(Number(n.len) || 0)) }))
        .sort((a, b) => a.step - b.step || a.lane - b.lane);
    }
    upsertCustomSong(state.save, copy);
    persist(state.save);
    refreshStats();
    return true;
  } catch {
    return false;
  }
}

function setupEditor() {
  state.editor = new BeatmapEditor({
    audio,
    getSave: () => state.save,
    onSave: (draft) => saveCustomDraft(draft),
    onDelete: (id) => {
      const removed = (state.save.customSongs || []).find((s) => s.id === id);
      if (removed?.audioId) deleteAudioRecord(removed.audioId);
      deleteCustomSong(state.save, id);
      if (state.freeplaySongId === `custom:${id}`) state.freeplaySongId = 'neon-dawn';
      if (state.practiceSongId === `custom:${id}`) state.practiceSongId = 'neon-dawn';
      persist(state.save);
      refreshStats();
    },
    onTest: (draft, diff) => {
      const custom = JSON.parse(JSON.stringify(draft));
      beginBattle({ mode: 'custom', songId: `custom:${custom.id}`, diff, custom, auto: !!state.save.settings.auto, fromEditor: true });
    },
    toast,
    confirm: confirmDialog,
  });
  const originalToggle = state.editor.togglePreview.bind(state.editor);
  state.editor.togglePreview = async () => {
    state.audioMode = 'preview';
    state.menuToken++;
    await originalToggle();
    if (!state.editor.playing && state.screen === 'editor') {
      state.audioMode = 'idle';
      startMenuMusic();
    }
  };
}

/* ============================================================
   background canvas
   ============================================================ */
function buildMenuStageCache(stageId, w, h, dpr) {
  const key = `${stageId}|${w}x${h}@${dpr}`;
  if (state.menuStageCache && state.menuStageCacheKey === key) return state.menuStageCache;
  const c = state.menuStageCache || document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  drawStage(g, stageId, w, h, 0, 0.35, true);
  state.menuStageCache = c;
  state.menuStageCacheKey = key;
  return c;
}

function drawMenuFrame(now) {
  if (now - state.lastMenuDraw < 32) return;
  state.lastMenuDraw = now;
  const canvas = $('menu-canvas');
  if (!canvas) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const t = now / 1000;
  const stage = state.save.selectedStage !== 'auto' ? state.save.selectedStage : (state.menuStage || 'neon');
  const stageSong = SONG_BY_ID[STAGES[stage]?.songId];
  const opponent = stageSong?.opponent || 'vex';
  const player = CHARACTERS[state.save.selectedCharacter] ? state.save.selectedCharacter : 'riff';
  const beat = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 1.7);
  const stageImage = buildMenuStageCache(stage, w, h, dpr);
  drawMenuScene(ctx, w, h, stage, player, opponent, t, beat, !!state.save.settings.reduceMotion, stageImage);

  if ($('screen-menu')?.classList.contains('active')) {
    const avatar = $('menu-avatar');
    if (avatar) {
      drawCharacterPortrait(avatar, player, 1, t, {
        sing: 0.2 + Math.max(0, Math.sin(t * 3.4)) * 0.2,
        dir: Math.floor(t * 1.3) % 9 === 0 ? 2 : -1,
      });
    }
  }
}

/* ============================================================
   main loop
   ============================================================ */
function frame(now) {
  const dt = Math.min((now - state.lastFrame) / 1000, 0.05);
  state.lastFrame = now;
  audio.tick();

  if (state.game) {
    state.game.update(dt);
    state.game.draw();
  } else if (state.screen !== 'results') {
    drawMenuFrame(now);
  }

  if (state.screen === 'editor' && state.editor?.active) state.editor.update();
  if (state.dialogue) drawDialoguePortraits();
  requestAnimationFrame(frame);
}

/* ============================================================
   wiring
   ============================================================ */
function wireNavigation() {
  $$('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.sfx('click');
      showScreen(btn.dataset.go);
    });
  });

  const start = $('btn-start');
  if (start) start.addEventListener('click', async () => {
    await audio.ensure();
    applyAudioSettings();
    audio.sfx('confirm');
    showScreen('menu');
  });
}

function wireFreeplay() {
  const filter = $('song-filter');
  if (filter) filter.addEventListener('change', () => {
    state.freeplayFilter = filter.value || 'all';
    audio.sfx('click');
    renderFreeplay();
  });

  const practiceSong = $('practice-song');
  if (practiceSong) practiceSong.addEventListener('change', () => {
    state.practiceSongId = practiceSong.value;
    audio.sfx('click');
    renderPractice();
  });
  const practiceDiff = $('practice-diff');
  if (practiceDiff) practiceDiff.addEventListener('change', () => {
    state.practiceDiff = practiceDiff.value;
    audio.sfx('click');
    renderPractice();
  });
  const practiceStart = $('practice-start');
  if (practiceStart) practiceStart.addEventListener('click', () => {
    startPracticeFromScreen();
  });
}

function wireMenu() {
  const mute = $('btn-mute');
  if (mute) mute.addEventListener('click', () => {
    state.save.settings.muted = !state.save.settings.muted;
    applyAudioSettings();
    persist(state.save);
    audio.sfx('click');
    toast(state.save.settings.muted ? 'Sound muted' : 'Sound on');
  });

  const auto = $('auto-toggle');
  if (auto) auto.addEventListener('click', () => {
    state.save.settings.auto = !state.save.settings.auto;
    setSwitch(auto, state.save.settings.auto);
    persist(state.save);
    audio.sfx('click');
    toast(state.save.settings.auto ? 'AI Auto Player enabled' : 'AI Auto Player disabled');
  });

  const play = $('btn-play');
  if (play) play.addEventListener('click', () => {
    audio.sfx('confirm');
    playFreeplay();
  });

  const charBtn = $('btn-detail-char');
  if (charBtn) charBtn.addEventListener('click', () => {
    state.legendTab = 'characters';
    audio.sfx('click');
    showScreen('legends');
  });

  $$('#legend-tabs .tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.legendTab = tab.dataset.tab || 'characters';
      audio.sfx('click');
      renderLegends();
    });
  });
}

function wireOptions() {
  bindSlider('opt-master', 'master', (v) => {
    state.save.settings.master = v / 100;
    setText('val-master', `${Math.round(v)}%`);
    applyAudioSettings();
  });
  bindSlider('opt-music', 'music', (v) => {
    state.save.settings.music = v / 100;
    setText('val-music', `${Math.round(v)}%`);
    applyAudioSettings();
  });
  bindSlider('opt-sfx', 'sfx', (v) => {
    state.save.settings.sfx = v / 100;
    setText('val-sfx', `${Math.round(v)}%`);
    applyAudioSettings();
  });
  bindSlider('opt-speed', 'speed', (v) => {
    state.save.settings.speed = clamp(v / 100, 0.6, 2.2);
    setText('val-speed', `${state.save.settings.speed.toFixed(1)}×`);
  });
  bindSlider('opt-offset', 'offset', (v) => {
    state.save.settings.offset = clamp(Math.round(v), -200, 200);
    setText('val-offset', `${state.save.settings.offset} ms`);
  });
  bindSlider('opt-ctrl', 'controlSize', (v) => {
    state.save.settings.controlSize = clamp(v / 100, 0.7, 1.5);
    setText('val-ctrl', `${Math.round(v)}%`);
  });

  bindSwitch('opt-downscroll', 'downscroll');
  bindSwitch('opt-auto', 'auto', (v) => {
    const auto = $('auto-toggle');
    setSwitch(auto, v);
  });
  bindSwitch('opt-motion', 'reduceMotion', () => applyMotionClass());
  bindSwitch('opt-hitsound', 'hitSound');
  bindSwitch('opt-voices', 'voices');

  const touch = $('opt-touch');
  if (touch) touch.addEventListener('change', () => {
    state.save.settings.touch = touch.value;
    persist(state.save);
  });

  const reset = $('btn-reset');
  if (reset) reset.addEventListener('click', async () => {
    const ok = await confirmDialog('Reset all progress?', 'Scores, stars, coins, unlocks and custom charts will be deleted from this device.');
    if (!ok) return;
    state.save = resetSave();
    state.freeplaySongId = 'neon-dawn';
    state.freeplayDiff = 'normal';
    state.freeplayFilter = 'all';
    state.practiceSongId = 'neon-dawn';
    state.practiceDiff = 'normal';
    state.legendTab = 'characters';
    applyAudioSettings();
    applyMotionClass();
    refreshStats();
    renderOptions();
    showScreen('menu');
    toast('Progress reset', true);
  });

  const fs = $('btn-fullscreen');
  if (fs) fs.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      toast('Fullscreen is not available here');
    }
  });
}

function wireResults() {
  const retry = $('res-retry');
  if (retry) retry.addEventListener('click', () => {
    if (!state.lastConfig) { showScreen('freeplay'); return; }
    audio.sfx('confirm');
    beginBattle(state.lastConfig);
  });
  const list = $('res-list');
  if (list) list.addEventListener('click', () => {
    audio.sfx('click');
    showScreen(state.lastSummary?.practice || state.lastResult?.practice ? 'practice' : 'freeplay');
  });
  const cont = $('res-continue');
  if (cont) cont.addEventListener('click', () => {
    audio.sfx('click');
    if (state.lastSummary?.practice || state.lastResult?.practice) showScreen('practice');
    else if (state.lastResult?.story) showScreen('story');
    else if (state.lastConfig?.fromEditor) showScreen('editor');
    else showScreen('freeplay');
  });
}

function wireDialogue() {
  const next = $('dialogue-next');
  if (next) next.addEventListener('click', () => {
    audio.sfx('click');
    dialogueAdvance();
  });
  const skip = $('dialogue-skip');
  if (skip) skip.addEventListener('click', () => {
    audio.sfx('back');
    closeDialogue(true);
  });
  const text = $('dialogue-text');
  if (text) text.addEventListener('click', () => dialogueAdvance());
}

function boot() {
  setupEditor();
  wireNavigation();
  wireFreeplay();
  wireMenu();
  wireOptions();
  wireResults();
  wireDialogue();

  applyAudioSettings();
  applyMotionClass();
  refreshStats();
  renderOptions();
  renderStory();
  renderFreeplay();
  renderLegends();
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => {
    state.lastMenuDraw = 0;
    if (state.screen === 'editor') state.editor?.draw();
  });

  document.addEventListener('keydown', (e) => {
    if (state.dialogue && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      dialogueAdvance();
    }
  });

  window.addEventListener('beforeunload', () => persist(state.save));
}

boot();
