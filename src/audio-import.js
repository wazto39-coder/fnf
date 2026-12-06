import { clamp } from './util.js';
import { audio } from './audio.js';

/* ============================================================
   Local audio import
   - Audio blobs live in IndexedDB (too large for localStorage)
   - BPM is estimated from an onset envelope + autocorrelation
   - Manual BPM/offset overrides are always available in the editor
   ============================================================ */

const DB_NAME = 'rhythm-legends-audio';
const STORE = 'tracks';
const DB_VERSION = 1;

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

function tx(mode) {
  return openDb().then(db => db.transaction(STORE, mode).objectStore(STORE));
}

export async function saveAudioBlob(id, blob, meta = {}) {
  const store = await tx('readwrite');
  await new Promise((resolve, reject) => {
    const req = store.put({ id, blob, ...meta, savedAt: Date.now() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  return id;
}

export async function getAudioRecord(id) {
  if (!id) return null;
  try {
    const store = await tx('readonly');
    return await new Promise((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteAudioRecord(id) {
  if (!id) return false;
  try {
    const store = await tx('readwrite');
    await new Promise((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadAudioBuffer(id) {
  const rec = await getAudioRecord(id);
  if (!rec?.blob) return null;
  const arrayBuffer = await rec.blob.arrayBuffer();
  return audio.decodeAudio(arrayBuffer);
}

/* Estimate tempo from spectral-flux-like energy onsets. */
export function estimateBpmFromBuffer(buffer) {
  if (!buffer) return { bpm: 120, confidence: 0, duration: 0 };
  const sr = buffer.sampleRate;
  const data = buffer.getChannelData(0);
  const maxSamples = Math.min(data.length, sr * 75);
  const hop = Math.max(128, Math.floor(sr / 86)); // ~86 fps onset envelope
  const frames = Math.floor(maxSamples / hop);
  const energy = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    const start = f * hop;
    const end = Math.min(maxSamples, start + hop);
    for (let i = start; i < end; i++) sum += data[i] * data[i];
    energy[f] = Math.sqrt(sum / Math.max(1, end - start));
  }
  const flux = new Float32Array(frames);
  for (let f = 1; f < frames; f++) flux[f] = Math.max(0, energy[f] - energy[f - 1] * 0.92);
  // normalise
  let mean = 0;
  for (let f = 0; f < frames; f++) mean += flux[f];
  mean /= Math.max(1, frames);
  for (let f = 0; f < frames; f++) flux[f] = Math.max(0, flux[f] - mean * 0.5);

  const fps = sr / hop;
  const minLag = Math.floor(fps * 60 / 200); // 200 BPM
  const maxLag = Math.ceil(fps * 60 / 55);   // 55 BPM
  let bestLag = 0, bestScore = 0, total = 0, count = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let score = 0, norm = 0;
    for (let i = lag; i < frames; i++) {
      score += flux[i] * flux[i - lag];
      norm += flux[i] * flux[i];
    }
    const value = norm > 0 ? score / norm : 0;
    total += value; count++;
    if (value > bestScore) { bestScore = value; bestLag = lag; }
  }
  if (!bestLag) return { bpm: 120, confidence: 0, duration: buffer.duration };
  // Prefer the octave that lands in the common 70–180 BPM band.
  let bpm = 60 * fps / bestLag;
  while (bpm < 70) bpm *= 2;
  while (bpm > 180) bpm /= 2;
  const avg = count ? total / count : 0;
  const confidence = clamp((bestScore - avg) / Math.max(0.0001, bestScore) * 1.6, 0, 1);
  return {
    bpm: Math.round(bpm * 10) / 10,
    confidence,
    duration: buffer.duration,
  };
}

export async function importLocalAudio(file) {
  if (!file) throw new Error('No file selected');
  if (!/^audio\//.test(file.type) && !/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) {
    throw new Error('Choose an audio file (MP3, WAV, OGG, M4A, FLAC)');
  }
  await audio.ensure();
  const id = `audio-${Date.now().toString(36)}-${Math.floor(Math.random() * 9999)}`;
  const copy = file.slice(0, file.size, file.type);
  const arrayBuffer = await copy.arrayBuffer();
  const buffer = await audio.decodeAudio(arrayBuffer);
  if (!buffer) throw new Error('This browser could not decode that audio file');
  const analysis = estimateBpmFromBuffer(buffer);
  await saveAudioBlob(id, file, {
    name: file.name,
    bpm: analysis.bpm,
    confidence: analysis.confidence,
    duration: analysis.duration,
    size: file.size,
  });
  return {
    id,
    name: file.name,
    bpm: analysis.bpm,
    confidence: analysis.confidence,
    duration: analysis.duration,
    size: file.size,
  };
}
