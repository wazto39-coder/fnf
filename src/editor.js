import { clamp, fillRound, hashString } from './util.js';
import { LANE_COLORS } from './characters.js';
import { buildCustomSong, DIFFICULTIES, DIFFICULTY_META } from './songs.js';
import { importLocalAudio, loadAudioBuffer } from './audio-import.js';

const $ = (id) => document.getElementById(id);
const LANE_GLYPH = ['◀', '▼', '▲', '▶'];
const STYLE_LABEL = {
  synthwave: 'Synthwave', pop: 'Bubble Pop', electro: 'Electro',
  future: 'Future Bass', dnb: 'Drum & Bass', chip: 'Chiptune',
};

export class BeatmapEditor {
  constructor(opts) {
    this.audio = opts.audio;
    this.getSave = opts.getSave;
    this.onSave = opts.onSave;
    this.onDelete = opts.onDelete;
    this.onTest = opts.onTest;
    this.toast = opts.toast || (() => {});
    this.confirm = opts.confirm || (async () => true);
    this.draft = null;
    this.diff = 'normal';
    this.hold = true;
    this.zoom = 2;
    this.scrollStep = 0;
    this.playing = false;
    this.previewSong = null;
    this.playhead = 0;
    this.active = false;
    this.gesture = null;
    this.dirty = false;
    this.canvas = $('editor-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.el = {
      home: $('editor-home'),
      workspace: $('editor-workspace'),
      list: $('custom-song-list'),
      name: $('ed-name'),
      bpm: $('ed-bpm'),
      bars: $('ed-bars'),
      style: $('ed-style'),
      diffs: $('ed-diffs'),
      play: $('ed-play'),
      hold: $('ed-hold'),
      clear: $('ed-clear'),
      noteCount: $('ed-note-count'),
      zoom: $('ed-zoom'),
      scroll: $('ed-scroll'),
      save: $('ed-save'),
      test: $('ed-test'),
      newBtn: $('btn-new-song'),
      count: $('editor-count'),
      audioFile: $('ed-audio-file'),
      importAudio: $('ed-import-audio'),
      audioInfo: $('ed-audio-info'),
      bpmNote: $('ed-bpm-note'),
    };
    this.bind();
  }

  bind() {
    if (this.el.newBtn) this.el.newBtn.onclick = () => this.newSong();
    if (this.el.importAudio && this.el.audioFile) this.el.importAudio.onclick = () => this.el.audioFile.click();
    if (this.el.audioFile) this.el.audioFile.onchange = () => this.importAudio();
    if (this.el.save) this.el.save.onclick = () => this.save();
    if (this.el.test) this.el.test.onclick = () => this.test();
    if (this.el.play) this.el.play.onclick = () => this.togglePreview();
    if (this.el.hold) this.el.hold.onclick = () => {
      this.hold = !this.hold;
      this.el.hold.classList.toggle('active', this.hold);
      this.toast(this.hold ? 'Hold tool: placing one-beat holds' : 'Tap tool: placing single arrows');
    };
    if (this.el.clear) this.el.clear.onclick = async () => {
      if (!this.draft) return;
      const ok = await this.confirm('Clear this difficulty?', `All ${DIFFICULTY_META[this.diff].label} notes will be removed.`);
      if (!ok) return;
      this.draft.charts[this.diff] = [];
      this.dirty = true;
      this.syncMeta();
      this.draw();
      this.toast('Chart cleared');
    };
    if (this.el.zoom) this.el.zoom.oninput = () => {
      this.zoom = Number(this.el.zoom.value);
      this.clampScroll();
      this.draw();
    };
    if (this.el.scroll) this.el.scroll.oninput = () => {
      this.scrollStep = Number(this.el.scroll.value);
      this.draw();
    };
    if (this.el.bars) this.el.bars.onchange = () => {
      if (!this.draft) return;
      this.draft.bars = Number(this.el.bars.value);
      const max = this.draft.bars * 16;
      for (const d of DIFFICULTIES) {
        this.draft.charts[d] = (this.draft.charts[d] || []).filter(n => n.step < max);
      }
      this.clampScroll(); this.syncMeta(); this.draw();
    };
    if (this.el.bpm) this.el.bpm.onchange = () => {
      if (!this.draft) return;
      this.draft.bpm = clamp(Number(this.el.bpm.value) || 120, 60, 220);
      this.draft.bpmSource = 'manual';
      this.el.bpm.value = this.draft.bpm;
      this.dirty = true;
      this.updateAudioInfo();
    };
    if (this.el.name) this.el.name.oninput = () => { if (this.draft) { this.draft.title = this.el.name.value; this.dirty = true; } };
    if (this.el.style) this.el.style.onchange = () => { if (this.draft) { this.draft.style = this.el.style.value; this.dirty = true; } };

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', (e) => this.pointerDown(e));
      this.canvas.addEventListener('pointermove', (e) => this.pointerMove(e));
      this.canvas.addEventListener('pointerup', () => { this.gesture = null; });
      this.canvas.addEventListener('pointercancel', () => { this.gesture = null; });
      this.canvas.addEventListener('pointerleave', () => { this.gesture = null; });
      this.canvas.addEventListener('wheel', (e) => {
        if (!this.draft) return;
        e.preventDefault();
        const dir = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        this.scrollStep = clamp(this.scrollStep + Math.sign(dir) * 4, 0, this.maxScroll());
        this.syncScroll();
        this.draw();
      }, { passive: false });
    }
  }

  show() {
    this.active = true;
    this.stopPreview();
    this.renderHome();
    if (this.el.home) this.el.home.classList.remove('hidden');
    if (this.el.workspace) this.el.workspace.classList.add('hidden');
  }

  hide() {
    this.active = false;
    this.stopPreview();
  }

  renderHome() {
    const save = this.getSave();
    const songs = save.customSongs || [];
    if (this.el.count) this.el.count.textContent = songs.length;
    if (!this.el.list) return;
    this.el.list.innerHTML = '';
    if (!songs.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No custom charts yet. Hit “New Song” and start placing arrows — your next legend is waiting.';
      this.el.list.appendChild(empty);
      return;
    }
    for (const song of songs) {
      const card = document.createElement('div');
      card.className = 'custom-card';
      const counts = DIFFICULTIES.map(d => (song.charts?.[d] || []).length);
      const total = counts.reduce((a, b) => a + b, 0);
      card.innerHTML = `
        <h4>${escapeHtml(song.title || 'Untitled Anthem')}</h4>
        <p>${song.bars} bars · ${STYLE_LABEL[song.style] || song.style} · ${total} notes</p>
        <div class="custom-meta">
          <span class="mini">${song.bpm} BPM</span>
          ${song.audioId ? '<span class="mini audio-badge">LOCAL AUDIO</span>' : ''}
          ${DIFFICULTIES.map((d, i) => `<span class="mini">${DIFFICULTY_META[d].label} ${counts[i]}</span>`).join('')}
        </div>
        <div class="custom-card-actions">
          <button class="btn btn-ghost" data-act="edit">Edit</button>
          <button class="btn btn-primary" data-act="test">Test</button>
          <button class="btn btn-ghost" data-act="delete" aria-label="Delete"><svg><use href="#i-trash"/></svg></button>
        </div>`;
      card.querySelector('[data-act="edit"]').onclick = () => this.edit(song);
      card.querySelector('[data-act="test"]').onclick = () => {
        const d = DIFFICULTIES.find(dd => (song.charts?.[dd] || []).length > 0);
        if (!d) { this.toast('Add some notes before testing'); return; }
        this.onTest(song, d);
      };
      card.querySelector('[data-act="delete"]').onclick = async () => {
        const ok = await this.confirm('Delete this chart?', `“${song.title}” and its scores will be removed from this device.`);
        if (!ok) return;
        this.onDelete(song.id);
        this.renderHome();
        this.toast('Chart deleted');
      };
      this.el.list.appendChild(card);
    }
  }

  newSong() {
    const n = (this.getSave().customSongs?.length || 0) + 1;
    const draft = {
      id: `custom-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
      title: `My Anthem ${n}`,
      bpm: 120, bars: 16, style: 'synthwave', stage: 'arcade',
      charts: Object.fromEntries(DIFFICULTIES.map((d) => [d, []])),
      createdAt: Date.now(),
    };
    this.openWorkspace(draft);
    this.toast('New chart created — tap the grid to place arrows');
  }

  edit(song) {
    const draft = JSON.parse(JSON.stringify(song));
    draft.charts = draft.charts || {};
    for (const d of DIFFICULTIES) if (!Array.isArray(draft.charts[d])) draft.charts[d] = [];
    this.openWorkspace(draft);
  }

  openWorkspace(draft) {
    this.stopPreview();
    this.draft = draft;
    this.diff = DIFFICULTIES.find(d => (draft.charts[d] || []).length > 0) || 'normal';
    this.scrollStep = 0;
    this.playing = false;
    this.dirty = false;
    this.el.home.classList.add('hidden');
    this.el.workspace.classList.remove('hidden');
    this.el.name.value = draft.title;
    this.el.bpm.value = draft.bpm;
    this.el.bars.value = String(draft.bars);
    this.el.style.value = draft.style;
    this.el.zoom.value = String(this.zoom);
    this.syncMeta();
    this.syncScroll();
    this.updateAudioInfo();
    requestAnimationFrame(() => { this.draw(); });
  }

  async importAudio() {
    if (!this.draft || !this.el.audioFile) return;
    const file = this.el.audioFile.files?.[0];
    this.el.audioFile.value = '';
    if (!file) return;
    this.toast('Analysing audio…');
    try {
      const info = await importLocalAudio(file);
      this.draft.audioId = info.id;
      this.draft.audioName = info.name;
      this.draft.audioDuration = info.duration;
      this.draft.bpm = Math.round(info.bpm);
      this.draft.bpmSource = 'analysed';
      this.draft.bpmConfidence = info.confidence;
      this.el.bpm.value = this.draft.bpm;
      // Fit the chart length to the imported track without losing existing notes.
      const barMs = 240000 / this.draft.bpm;
      const bars = clamp(Math.ceil((info.duration * 1000) / barMs), 4, 64);
      if (![...this.el.bars.options].some((o) => Number(o.value) === bars)) {
        const opt = document.createElement('option');
        opt.value = String(bars);
        opt.textContent = String(bars);
        this.el.bars.appendChild(opt);
      }
      this.draft.bars = bars;
      this.el.bars.value = String(bars);
      const max = bars * 16;
      for (const d of DIFFICULTIES) {
        this.draft.charts[d] = (this.draft.charts[d] || []).filter((n) => n.step < max);
      }
      this.dirty = true;
      this.syncMeta();
      this.updateAudioInfo();
      this.clampScroll();
      this.draw();
      if (info.confidence < 0.35) {
        this.toast('Low BPM confidence — tap the BPM field to override it manually');
      } else {
        this.toast(`Audio imported · ${this.draft.bpm} BPM (${Math.round(info.confidence * 100)}% confidence)`);
      }
    } catch (err) {
      this.toast(err?.message || 'Could not import that audio file');
    }
  }

  updateAudioInfo() {
    if (!this.el.audioInfo) return;
    if (!this.draft?.audioId) {
      this.el.audioInfo.textContent = 'No local audio — synthesized backing track';
      if (this.el.bpmNote) this.el.bpmNote.textContent = '';
      return;
    }
    const name = this.draft.audioName || 'Imported audio';
    this.el.audioInfo.textContent = `Audio: ${name}`;
    if (this.el.bpmNote) {
      if (this.draft.bpmSource === 'manual') {
        this.el.bpmNote.textContent = 'BPM: manual override';
      } else {
        const conf = Math.round((this.draft.bpmConfidence || 0) * 100);
        this.el.bpmNote.textContent = `BPM: auto-detected · ${conf}% confidence${conf < 35 ? ' · check manually' : ''}`;
      }
    }
  }

  syncMeta() {
    if (!this.draft) return;
    this.renderDiffs();
    const notes = this.draft.charts[this.diff] || [];
    if (this.el.noteCount) this.el.noteCount.textContent = `${notes.length} note${notes.length === 1 ? '' : 's'}`;
    this.syncScroll();
  }

  renderDiffs() {
    if (!this.el.diffs || !this.draft) return;
    this.el.diffs.innerHTML = '';
    for (const d of DIFFICULTIES) {
      const b = document.createElement('button');
      b.className = `diff-tab${d === this.diff ? ' active' : ''}`;
      b.textContent = DIFFICULTY_META[d].label;
      b.onclick = () => {
        if (this.playing) this.stopPreview();
        this.diff = d;
        this.syncMeta();
        this.draw();
      };
      this.el.diffs.appendChild(b);
    }
  }

  maxScroll() {
    if (!this.draft) return 0;
    const total = this.draft.bars * 16;
    return Math.max(0, total - this.visibleSteps());
  }

  visibleSteps() {
    return Math.max(16, Math.round(96 / this.zoom));
  }

  clampScroll() {
    this.scrollStep = clamp(this.scrollStep, 0, this.maxScroll());
    this.syncScroll();
  }

  syncScroll() {
    if (!this.el.scroll) return;
    const max = this.maxScroll();
    this.el.scroll.max = String(max);
    this.el.scroll.value = String(clamp(this.scrollStep, 0, max));
  }

  async togglePreview() {
    if (this.playing) { this.stopPreview(); return; }
    if (!this.draft) return;
    await this.audio.ensure();
    this.stopPreview();
    this.previewSong = buildCustomSong(this.draft, this.diff);
    const buffer = this.draft.audioId ? await loadAudioBuffer(this.draft.audioId) : null;
    if (buffer) {
      this.previewSong.audioBuffer = buffer;
      this.audio.startBuffer(buffer, { leadIn: 0.08 });
    } else {
      this.audio.startSong(this.previewSong.events, { leadIn: 0.08 });
    }
    this.playing = true;
    this.playhead = 0;
    this.el.play.classList.add('active');
    this.el.play.innerHTML = '<svg><use href="#i-pause"/></svg><span>Stop</span>';
    this.toast('Previewing chart — place notes when you stop');
  }

  stopPreview() {
    if (this.playing) this.audio.stop();
    this.playing = false;
    this.previewSong = null;
    this.playhead = 0;
    if (this.el.play) {
      this.el.play.classList.remove('active');
      this.el.play.innerHTML = '<svg><use href="#i-play"/></svg><span>Preview</span>';
    }
  }

  save() {
    if (!this.draft) return;
    this.collectFields();
    const ok = this.onSave(this.draft);
    this.dirty = false;
    this.toast(ok ? 'Chart saved to this device' : 'Could not save chart');
    this.renderHome();
  }

  collectFields() {
    if (!this.draft) return;
    this.draft.title = (this.el.name.value || '').trim() || 'Untitled Anthem';
    this.draft.bpm = clamp(Number(this.el.bpm.value) || 120, 60, 220);
    this.draft.bars = Number(this.el.bars.value) || 16;
    this.draft.style = this.el.style.value;
    this.el.name.value = this.draft.title;
    this.el.bpm.value = this.draft.bpm;
  }

  test() {
    if (!this.draft) return;
    this.collectFields();
    const notes = this.draft.charts[this.diff] || [];
    if (!notes.length) { this.toast('Place at least one arrow before testing'); return; }
    this.stopPreview();
    this.onSave(this.draft);
    this.onTest(this.draft, this.diff);
  }

  pointerCell(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const W = rect.width, H = rect.height;
    const padLeft = 38;
    const header = 26;
    const laneH = (H - header - 10) / 4;
    if (y < header || y > header + laneH * 4) return null;
    const visible = this.visibleSteps();
    const pxStep = (W - padLeft - 8) / visible;
    const step = Math.floor((x - padLeft) / pxStep + this.scrollStep);
    const lane = clamp(Math.floor((y - header) / laneH), 0, 3);
    if (step < 0 || step >= this.draft.bars * 16) return null;
    return { step, lane };
  }

  findNote(step, lane) {
    return (this.draft.charts[this.diff] || []).find(n => n.step === step && n.lane === lane);
  }

  addNote(step, lane) {
    const notes = this.draft.charts[this.diff];
    if (this.findNote(step, lane)) return false;
    const len = this.hold ? Math.min(4, this.draft.bars * 16 - step) : 0;
    notes.push({ step, lane, len });
    this.dirty = true;
    return true;
  }

  removeNote(step, lane) {
    const notes = this.draft.charts[this.diff];
    const i = notes.findIndex(n => n.step === step && n.lane === lane);
    if (i < 0) return false;
    notes.splice(i, 1);
    this.dirty = true;
    return true;
  }

  pointerDown(e) {
    if (!this.draft || this.playing) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    const cell = this.pointerCell(e);
    if (!cell) return;
    const exists = this.findNote(cell.step, cell.lane);
    this.gesture = { mode: exists ? 'remove' : 'add', last: `${cell.step}:${cell.lane}`, painted: new Set() };
    if (exists) this.removeNote(cell.step, cell.lane);
    else this.addNote(cell.step, cell.lane);
    this.syncMeta();
    this.draw();
  }

  pointerMove(e) {
    if (!this.gesture || !this.draft || this.playing) return;
    e.preventDefault();
    const cell = this.pointerCell(e);
    if (!cell) return;
    const key = `${cell.step}:${cell.lane}`;
    if (this.gesture.painted.has(key)) return;
    this.gesture.painted.add(key);
    if (this.gesture.mode === 'add') this.addNote(cell.step, cell.lane);
    else this.removeNote(cell.step, cell.lane);
    this.syncMeta();
    this.draw();
  }

  update() {
    if (!this.playing || !this.previewSong) return;
    const t = this.audio.getSongTime();
    const stepMs = this.previewSong.stepMs;
    this.playhead = (t - this.previewSong.leadIn) / stepMs;
    if (this.playhead > this.draft.bars * 16 + 4) {
      this.stopPreview();
      this.toast('Preview finished');
      return;
    }
    const visible = this.visibleSteps();
    const ph = Math.max(0, this.playhead);
    if (ph < this.scrollStep || ph > this.scrollStep + visible * 0.9) {
      this.scrollStep = clamp(Math.floor(ph - visible * 0.25), 0, this.maxScroll());
      this.syncScroll();
    }
    this.draw();
  }

  draw() {
    if (!this.canvas || !this.ctx || !this.draft) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = rect.width, H = rect.height;
    if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) {
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b0720';
    ctx.fillRect(0, 0, W, H);

    const padLeft = 38;
    const header = 26;
    const laneH = (H - header - 10) / 4;
    const visible = this.visibleSteps();
    const pxStep = (W - padLeft - 8) / visible;
    const total = this.draft.bars * 16;
    const xFor = (step) => padLeft + (step - this.scrollStep) * pxStep;

    // lane stripes
    for (let l = 0; l < 4; l++) {
      ctx.fillStyle = l % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(padLeft, header + l * laneH, W - padLeft, laneH);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padLeft, header + l * laneH); ctx.lineTo(W, header + l * laneH); ctx.stroke();
      // lane label
      ctx.fillStyle = LANE_COLORS[l].main;
      ctx.font = '700 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(LANE_GLYPH[l], padLeft / 2, header + l * laneH + laneH / 2);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.moveTo(padLeft, header + laneH * 4); ctx.lineTo(W, header + laneH * 4); ctx.stroke();

    // grid lines
    const startStep = Math.max(0, Math.floor(this.scrollStep) - 1);
    const endStep = Math.min(total, Math.ceil(this.scrollStep + visible) + 1);
    for (let s = startStep; s <= endStep; s++) {
      const x = xFor(s);
      if (x < padLeft - 2 || x > W) continue;
      const isBar = s % 16 === 0;
      const isBeat = s % 4 === 0;
      ctx.strokeStyle = isBar ? 'rgba(255,255,255,0.22)' : isBeat ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.04)';
      ctx.lineWidth = isBar ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(x, header); ctx.lineTo(x, header + laneH * 4); ctx.stroke();
      if (isBar) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '600 10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`BAR ${s / 16 + 1}`, x + 3, 5);
      }
    }

    // notes
    const notes = this.draft.charts[this.diff] || [];
    for (const n of notes) {
      const x = xFor(n.step);
      const w = Math.max(6, pxStep * (n.len > 0 ? n.len : 0.86));
      const y = header + n.lane * laneH + laneH * 0.18;
      const h = laneH * 0.64;
      if (x + w < padLeft || x > W) continue;
      const col = LANE_COLORS[n.lane];
      fillRound(ctx, x + 1, y, w, h, Math.min(7, h / 3), col.main);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(x + 1, y, w, h, Math.min(7, h / 3)); ctx.stroke();
      if (n.len > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + w - 5, y + 3, 2, h - 6);
      }
    }

    // playhead
    if (this.playing) {
      const px = xFor(Math.max(0, this.playhead));
      if (px >= padLeft && px <= W) {
        const g = ctx.createLinearGradient(px, header, px, header + laneH * 4);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, '#ff3d8b');
        g.addColorStop(1, '#ffffff');
        ctx.strokeStyle = g;
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff3d8b'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(px, header); ctx.lineTo(px, header + laneH * 4); ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // header / left border
    ctx.fillStyle = 'rgba(10,5,24,0.9)';
    ctx.fillRect(0, 0, padLeft, H);
    ctx.fillRect(0, 0, W, header);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.moveTo(padLeft, 0); ctx.lineTo(padLeft, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, header); ctx.lineTo(W, header); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '600 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('BEAT GRID', 6, header / 2);
    ctx.textAlign = 'right';
    ctx.fillText(`${DIFFICULTY_META[this.diff].label.toUpperCase()} · ${visible} STEPS`, W - 8, header / 2);
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
