import { safeStorageGet, safeStorageSet, clamp } from './util.js';
import { SONGS, DIFFICULTIES } from './songs.js';

const KEY = 'rhythm-legends-save-v1';

export const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.75,
  sfx: 0.7,
  speed: 1,
  offset: 0,
  downscroll: false,
  auto: false,
  touch: 'auto',
  controlSize: 1,
  reduceMotion: false,
  hitSound: false,
  voices: true,
  muted: false,
};

export function defaultSave() {
  return {
    version: 2,
    settings: { ...DEFAULT_SETTINGS },
    scores: {},
    story: { completed: 0, seen: [] },
    characters: ['riff'],
    selectedCharacter: 'riff',
    selectedStage: 'auto',
    customSongs: [],
    achievements: [],
    bossClears: [],
    coins: 0,
    plays: 0,
    createdAt: Date.now(),
  };
}

export function loadSave() {
  const raw = safeStorageGet(KEY);
  if (!raw) return defaultSave();
  try {
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    const save = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      story: { ...base.story, ...(parsed.story || {}) },
      scores: parsed.scores || {},
      characters: Array.isArray(parsed.characters) ? parsed.characters : ['riff'],
      customSongs: Array.isArray(parsed.customSongs) ? parsed.customSongs : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      bossClears: Array.isArray(parsed.bossClears) ? parsed.bossClears : [],
    };
    if (!save.characters.includes('riff')) save.characters.unshift('riff');
    if (!save.characters.includes(save.selectedCharacter)) save.selectedCharacter = 'riff';
    save.settings.speed = clamp(Number(save.settings.speed) || 1, 0.6, 2.2);
    save.settings.offset = clamp(Number(save.settings.offset) || 0, -200, 200);
    save.settings.controlSize = clamp(Number(save.settings.controlSize) || 1, 0.7, 1.5);
    save.coins = Math.max(0, Number(save.coins) || 0);
    save.plays = Math.max(0, Number(save.plays) || 0);
    return save;
  } catch {
    return defaultSave();
  }
}

export function persist(save) {
  safeStorageSet(KEY, JSON.stringify(save));
}

export function scoreKey(songId, diff) { return `${songId}|${diff}`; }

export function getBest(save, songId, diff) {
  return save.scores[scoreKey(songId, diff)] || null;
}

export function songStars(save, songId) {
  let stars = 0;
  for (const d of DIFFICULTIES) {
    const b = getBest(save, songId, d);
    if (b) stars = Math.max(stars, b.stars || 0);
  }
  return stars;
}

export function totalStars(save) {
  let n = 0;
  for (const s of SONGS) n += songStars(save, s.id);
  return n;
}

export function totalNotesCleared(save) {
  let n = 0;
  for (const k in save.scores) n += save.scores[k].notes || 0;
  return n;
}

export function recordResult(save, songId, diff, result) {
  const key = scoreKey(songId, diff);
  const prev = save.scores[key];
  const newBest = !prev || result.score > prev.score || (result.score === prev.score && result.accuracy > (prev.accuracy || 0));
  const stars = Math.max(result.stars || 0, prev?.stars || 0);
  const record = {
    score: Math.max(result.score, prev?.score || 0),
    accuracy: Math.max(result.accuracy, prev?.accuracy || 0),
    maxCombo: Math.max(result.maxCombo, prev?.maxCombo || 0),
    rank: newBest ? result.rank : (prev?.rank || result.rank),
    stars,
    fullCombo: (prev?.fullCombo || false) || !!result.fullCombo,
    notes: Math.max(result.notes || 0, prev?.notes || 0),
    date: Date.now(),
    auto: false,
  };
  save.scores[key] = record;
  return { newBest, record };
}

export function unlockCharacter(save, id) {
  if (!id || save.characters.includes(id)) return false;
  save.characters.push(id);
  return true;
}

export function isCharacterUnlocked(save, id) {
  return save.characters.includes(id);
}

export function upsertCustomSong(save, custom) {
  const i = save.customSongs.findIndex(c => c.id === custom.id);
  if (i >= 0) save.customSongs[i] = custom;
  else save.customSongs.unshift(custom);
  return custom;
}

export function deleteCustomSong(save, id) {
  save.customSongs = save.customSongs.filter(c => c.id !== id);
  for (const k of Object.keys(save.scores)) {
    if (k.startsWith(`custom:${id}|`)) delete save.scores[k];
  }
}

export function resetSave() {
  const fresh = defaultSave();
  persist(fresh);
  return fresh;
}

export function getSettings(save) { return save.settings; }

export function hasAchievement(save, id) {
  return (save.achievements || []).includes(id);
}

export function grantAchievement(save, id, reward = 0) {
  if (!id || hasAchievement(save, id)) return false;
  save.achievements = save.achievements || [];
  save.achievements.push(id);
  if (reward > 0) save.coins += reward;
  return true;
}

export function clearedDifficulties(save, songId) {
  return DIFFICULTIES.filter(d => !!getBest(save, songId, d));
}

export function difficultyStats(save) {
  const stats = {};
  for (const d of DIFFICULTIES) {
    let cleared = 0, score = 0, bestRank = '—';
    const rankOrder = { S: 6, A: 5, B: 4, C: 3, D: 2, F: 1 };
    for (const key in save.scores) {
      if (!key.endsWith(`|${d}`)) continue;
      const rec = save.scores[key];
      if (!rec) continue;
      cleared++;
      score += rec.score || 0;
      if ((rankOrder[rec.rank] || 0) > (rankOrder[bestRank] || 0)) bestRank = rec.rank;
    }
    stats[d] = { cleared, score, bestRank };
  }
  return stats;
}

export function applySettingsToDOM(save, $) {
  const s = save.settings;
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v; };
  setVal('opt-master', Math.round(s.master * 100));
  setVal('opt-music', Math.round(s.music * 100));
  setVal('opt-sfx', Math.round(s.sfx * 100));
  setVal('opt-speed', Math.round(s.speed * 100));
  setVal('opt-offset', s.offset);
  setVal('opt-ctrl', Math.round(s.controlSize * 100));
  const touch = $('#opt-touch'); if (touch) touch.value = s.touch;
  const toggle = (id, on) => { const el = $(id); if (el) el.setAttribute('aria-checked', on ? 'true' : 'false'); };
  toggle('opt-downscroll', s.downscroll);
  toggle('opt-auto', s.auto);
  toggle('opt-motion', s.reduceMotion);
  toggle('opt-hitsound', s.hitSound);
  toggle('opt-voices', s.voices !== false);
}
