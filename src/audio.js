import { clamp, midiToFreq } from './util.js';

/* ============================================================
   RHYTHM LEGENDS — live synthesizer
   No audio files: every kick, bassline, pad and vocal lead is
   generated with oscillators and shaped noise in real time.
   ============================================================ */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.reverb = null;
    this.reverbSend = null;
    this.delaySend = null;
    this.noiseBuffer = null;
    this.sources = new Set();
    this.events = [];
    this.nextIndex = 0;
    this.loopIteration = 0;
    this.loopMs = 0;
    this.startAt = 0;
    this.active = false;
    this.paused = false;
    this.volumes = { master: 0.8, music: 0.75, sfx: 0.7 };
    this.muted = false;
    this.lastSongTime = 0;
    this.token = 0;
    this.bufferSource = null;
    this.usingBuffer = false;
    this.bufferDuration = 0;
  }

  async ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.buildGraph();
      this.setVolumes(this.volumes);
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch {}
    }
    return true;
  }

  buildGraph() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 20;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);

    // generated reverb impulse
    const len = Math.floor(ctx.sampleRate * 1.9);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.7);
        data[i] = (Math.random() * 2 - 1) * env * 0.6;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = impulse;
    const revGain = ctx.createGain();
    revGain.gain.value = 0.42;
    conv.connect(revGain);
    revGain.connect(this.master);
    this.reverb = conv;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.5;
    this.reverbSend.connect(conv);

    // dotted delay
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.27;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    delay.connect(fb); fb.connect(delay);
    delay.connect(wet); wet.connect(this.master);
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.35;
    this.delaySend.connect(delay);

    // noise
    const nlen = Math.floor(ctx.sampleRate * 2);
    this.noiseBuffer = ctx.createBuffer(1, nlen, ctx.sampleRate);
    const nd = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1;
  }

  setVolumes(v) {
    this.volumes = { ...this.volumes, ...v };
    if (!this.ctx) return;
    const m = this.muted ? 0 : clamp(this.volumes.master, 0, 1);
    this.master.gain.setTargetAtTime(m, this.ctx.currentTime, 0.02);
    this.musicBus.gain.setTargetAtTime(clamp(this.volumes.music, 0, 1), this.ctx.currentTime, 0.02);
    this.sfxBus.gain.setTargetAtTime(clamp(this.volumes.sfx, 0, 1), this.ctx.currentTime, 0.02);
  }

  setMuted(m) {
    this.muted = m;
    this.setVolumes(this.volumes);
  }

  now() { return this.ctx ? this.ctx.currentTime : 0; }

  startSong(events, opts = {}) {
    if (!this.ctx) return;
    this.stop();
    this.events = events;
    this.nextIndex = 0;
    this.loopIteration = 0;
    this.loopMs = opts.loopMs || 0;
    this.startAt = this.ctx.currentTime + (opts.leadIn ?? 0.12);
    this.active = true;
    this.paused = false;
    this.usingBuffer = false;
    this.lastSongTime = 0;
    this.token++;
  }

  startBuffer(buffer, opts = {}) {
    if (!this.ctx || !buffer) return false;
    this.stop();
    this.events = [];
    this.nextIndex = 0;
    this.loopMs = 0;
    this.startAt = this.ctx.currentTime + (opts.leadIn ?? 0.12);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.musicBus);
    src.start(this.startAt);
    this.bufferSource = src;
    this.bufferDuration = buffer.duration;
    this.usingBuffer = true;
    this.active = true;
    this.paused = false;
    this.lastSongTime = 0;
    this.token++;
    this.track(src);
    return true;
  }

  async decodeAudio(arrayBuffer) {
    if (!(await this.ensure())) return null;
    try {
      return await this.ctx.decodeAudioData(arrayBuffer);
    } catch {
      return null;
    }
  }

  getSongTime() {
    if (!this.ctx) return 0;
    if (!this.active) return this.lastSongTime;
    const t = (this.ctx.currentTime - this.startAt) * 1000;
    this.lastSongTime = t;
    return t;
  }

  isPlaying() { return this.active && !this.paused; }

  tick() {
    if (!this.ctx || !this.active || this.paused || this.usingBuffer || this.ctx.state !== 'running') return;
    const horizon = (this.ctx.currentTime - this.startAt) + 0.38;
    let guard = 0;
    while (guard++ < 600) {
      if (!this.events.length) break;
      if (this.nextIndex >= this.events.length) {
        if (this.loopMs) { this.nextIndex = 0; this.loopIteration++; }
        else break;
      }
      const ev = this.events[this.nextIndex];
      const evTime = ev.t / 1000 + (this.loopMs ? this.loopIteration * this.loopMs / 1000 : 0);
      if (evTime > horizon) break;
      if (evTime >= -0.06) this.playEvent(ev, this.startAt + evTime);
      this.nextIndex++;
    }
  }

  pause() {
    if (!this.ctx || !this.active) return;
    this.paused = true;
    try { this.ctx.suspend(); } catch {}
  }

  async resume() {
    if (!this.ctx) return;
    this.paused = false;
    try { await this.ctx.resume(); } catch {}
  }

  stop() {
    this.active = false;
    this.paused = false;
    for (const src of this.sources) {
      try { src.stop(); } catch {}
    }
    this.sources.clear();
    this.bufferSource = null;
    this.usingBuffer = false;
    this.bufferDuration = 0;
    this.events = [];
    this.nextIndex = 0;
  }

  track(src) {
    this.sources.add(src);
    src.onended = () => this.sources.delete(src);
    return src;
  }

  busFor(type) {
    return type === 'sfx' ? this.sfxBus : this.musicBus;
  }

  route(node, { pan = 0, reverb = 0, delay = 0, bus = 'music' } = {}) {
    const ctx = this.ctx;
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    node.connect(panner);
    panner.connect(this.busFor(bus));
    if (reverb > 0) {
      const send = ctx.createGain();
      send.gain.value = reverb;
      panner.connect(send);
      send.connect(this.reverbSend);
    }
    if (delay > 0) {
      const send = ctx.createGain();
      send.gain.value = delay;
      panner.connect(send);
      send.connect(this.delaySend);
    }
  }

  perc(g, t, peak, decay, attack = 0.005) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }

  sustain(g, t, peak, attack, hold, release) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.setValueAtTime(Math.max(peak, 0.0002), t + Math.max(attack, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, hold) + release);
  }

  noise(t, dur, { type = 'highpass', freq = 6000, q = 0.7, gain = 0.2, attack = 0.004, decay = null } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    const g = ctx.createGain();
    this.perc(g, t, gain, decay ?? dur, attack);
    src.connect(filter); filter.connect(g);
    this.route(g);
    src.start(t); src.stop(t + dur + 0.1);
    this.track(src);
    return { src, filter, g };
  }

  osc(t, dur, freq, wave, gain, { attack = 0.006, release = 0.08, detune = 0, filter = 0, q = 0.7, pan = 0, reverb = 0, delay = 0, bus = 'music', vibrato = 0 } = {}) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    o.detune.setValueAtTime(detune, t);
    let node = o;
    if (filter > 0) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filter, t);
      f.Q.value = q;
      node.connect(f);
      node = f;
    }
    const g = ctx.createGain();
    this.sustain(g, t, gain, attack, dur, release);
    node.connect(g);
    this.route(g, { pan, reverb, delay, bus });
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 5.2;
      const lg = ctx.createGain();
      lg.gain.value = vibrato;
      lfo.connect(lg); lg.connect(o.detune);
      lfo.start(t); lfo.stop(t + dur + release + 0.05);
      this.track(lfo);
    }
    o.start(t); o.stop(t + dur + release + 0.05);
    this.track(o);
    return { o, g };
  }

  playEvent(ev, when) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = Math.max(when, ctx.currentTime + 0.001);
    const dur = Math.max((ev.dur || 80) / 1000, 0.02);
    const vel = clamp(ev.vel ?? 0.7, 0, 1.5);
    switch (ev.type) {
      case 'kick': {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(155, t);
        o.frequency.exponentialRampToValueAtTime(43, t + 0.11);
        const g = ctx.createGain();
        this.perc(g, t, 0.5 * vel, 0.22, 0.002);
        o.connect(g); this.route(g);
        o.start(t); o.stop(t + 0.26); this.track(o);
        this.noise(t, 0.05, { type: 'highpass', freq: 2500, gain: 0.05 * vel, decay: 0.04 });
        break;
      }
      case 'snare': {
        const n = this.noise(t, 0.18, { type: 'bandpass', freq: 1900, q: 0.9, gain: 0.22 * vel, decay: 0.16 });
        n.filter.frequency.exponentialRampToValueAtTime(900, t + 0.12);
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(190, t);
        o.frequency.exponentialRampToValueAtTime(140, t + 0.1);
        const g = ctx.createGain();
        this.perc(g, t, 0.16 * vel, 0.12);
        o.connect(g); this.route(g);
        o.start(t); o.stop(t + 0.15); this.track(o);
        break;
      }
      case 'clap': {
        for (let i = 0; i < 3; i++) {
          this.noise(t + i * 0.012, 0.09, { type: 'bandpass', freq: 1300, q: 1.4, gain: 0.11 * vel, decay: 0.07 });
        }
        break;
      }
      case 'hat':
        this.noise(t, 0.05, { type: 'highpass', freq: 7600, gain: 0.08 * vel, decay: 0.045 });
        break;
      case 'openhat':
        this.noise(t, 0.22, { type: 'highpass', freq: 7000, gain: 0.07 * vel, decay: 0.2 });
        break;
      case 'crash':
        this.noise(t, 1.1, { type: 'highpass', freq: 4200, gain: 0.11 * vel, decay: 1.05 });
        break;
      case 'bass': {
        const o = ctx.createOscillator();
        o.type = ev.wave || 'sawtooth';
        o.frequency.setValueAtTime(ev.freq, t);
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(620, t);
        f.frequency.exponentialRampToValueAtTime(180, t + Math.max(dur, 0.12));
        f.Q.value = 5;
        const g = ctx.createGain();
        this.sustain(g, t, 0.16 * vel, 0.006, dur * 0.8, 0.06);
        o.connect(f); f.connect(g); this.route(g);
        o.start(t); o.stop(t + dur + 0.1); this.track(o);
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(ev.freq / 2, t);
        const sg = ctx.createGain();
        this.sustain(sg, t, 0.1 * vel, 0.01, dur * 0.8, 0.06);
        sub.connect(sg); this.route(sg);
        sub.start(t); sub.stop(t + dur + 0.1); this.track(sub);
        break;
      }
      case 'lead':
      case 'leadAlt': {
        const wave = ev.wave || (ev.type === 'leadAlt' ? 'square' : 'sawtooth');
        const base = 0.085 * vel;
        this.osc(t, dur, ev.freq, wave, base, {
          attack: 0.012, release: 0.12, filter: 3200, q: 1.4,
          pan: ev.pan || 0, reverb: 0.28, delay: 0.16, vibrato: 4,
        });
        this.osc(t, dur, ev.freq * 1.005, wave, base * 0.55, {
          attack: 0.012, release: 0.12, filter: 2800, pan: (ev.pan || 0) * 0.5, reverb: 0.2, delay: 0.12,
        });
        this.osc(t, dur, ev.freq / 2, 'sine', base * 0.35, { attack: 0.01, release: 0.1, pan: ev.pan || 0 });
        break;
      }
      case 'pad': {
        for (let i = 0; i < 3; i++) {
          this.osc(t, dur, ev.freq * (1 + (i - 1) * 0.003), ev.wave || 'triangle', 0.035 * vel, {
            attack: 0.22, release: 0.35, filter: 1100, detune: (i - 1) * 7, reverb: 0.4,
          });
        }
        break;
      }
      case 'arp':
        this.osc(t, dur, ev.freq, ev.wave || 'square', 0.045 * vel, {
          attack: 0.004, release: 0.09, filter: 2200, pan: 0.15, reverb: 0.15, delay: 0.1,
        });
        break;
      case 'sparkle': {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(ev.freq, t);
        o.frequency.exponentialRampToValueAtTime(ev.freq * 2, t + 0.12);
        const g = ctx.createGain();
        this.perc(g, t, 0.04 * vel, 0.18, 0.002);
        o.connect(g); this.route(g, { reverb: 0.5, pan: 0.2 });
        o.start(t); o.stop(t + 0.22); this.track(o);
        break;
      }
      case 'riser': {
        const n = this.noise(t, dur, { type: 'bandpass', freq: 300, q: 2.2, gain: 0.1 * vel, attack: dur * 0.7, decay: dur });
        n.filter.frequency.exponentialRampToValueAtTime(5200, t + dur);
        break;
      }
      case 'click': {
        this.osc(t, 0.04, 1100, 'square', 0.05 * vel, { attack: 0.001, release: 0.03, bus: 'sfx' });
        break;
      }
      default: break;
    }
  }

  playVoice(voice, midi, when = 0, vel = 0.6, pan = 0) {
    if (!this.ctx || !voice) return;
    const ctx = this.ctx;
    const t = Math.max(when || ctx.currentTime + 0.001, ctx.currentTime + 0.001);
    const freq = midiToFreq(midi);
    const dur = 0.16;
    const base = 0.055 * (voice.gain ?? 0.8) * clamp(vel, 0, 1.5);
    const o = ctx.createOscillator();
    o.type = voice.wave || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    if (voice.vibrato > 0) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 4.6 + (voice.vibrato || 0) * 0.2;
      const lg = ctx.createGain();
      lg.gain.value = (voice.vibrato || 0) * 2.2;
      lfo.connect(lg); lg.connect(o.detune);
      lfo.start(t); lfo.stop(t + dur + 0.08);
      this.track(lfo);
    }
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(voice.filter || 1800, t);
    f.Q.value = 1.1;
    const g = ctx.createGain();
    this.perc(g, t, base, dur, 0.006);
    o.connect(f); f.connect(g);
    this.route(g, { pan, reverb: 0.12, bus: 'music' });
    o.start(t); o.stop(t + dur + 0.08);
    this.track(o);
    // a quiet octave harmonic gives each voice a little character
    const o2 = ctx.createOscillator();
    o2.type = voice.wave || 'triangle';
    o2.frequency.setValueAtTime(freq * 2, t);
    const g2 = ctx.createGain();
    this.perc(g2, t, base * 0.28, dur * 0.7, 0.004);
    o2.connect(g2);
    this.route(g2, { pan: pan * 0.6, reverb: 0.08, bus: 'music' });
    o2.start(t); o2.stop(t + dur * 0.75);
    this.track(o2);
  }

  sfx(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    const beep = (freq, dur, wave = 'triangle', gain = 0.08, delay = 0) => {
      this.osc(t + delay, dur, freq, wave, gain, { attack: 0.002, release: dur, bus: 'sfx', reverb: 0.1 });
    };
    if (name === 'click') beep(760, 0.05, 'square', 0.05);
    else if (name === 'back') { beep(520, 0.06, 'triangle', 0.06); beep(360, 0.08, 'triangle', 0.05, 0.05); }
    else if (name === 'confirm') { beep(660, 0.06, 'square', 0.06); beep(990, 0.1, 'square', 0.06, 0.06); }
    else if (name === 'hit') beep(1180, 0.025, 'sine', 0.035);
    else if (name === 'miss') { beep(180, 0.12, 'sawtooth', 0.06); beep(120, 0.16, 'sawtooth', 0.05, 0.06); }
    else if (name === 'star') { [880, 1100, 1320, 1760].forEach((f, i) => beep(f, 0.12, 'triangle', 0.05, i * 0.06)); }
    else if (name === 'unlock') { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.18, 'square', 0.05, i * 0.08)); }
    else if (name === 'count') beep(880, 0.08, 'square', 0.06);
    else if (name === 'go') beep(1320, 0.16, 'square', 0.07);
  }
}

export const audio = new AudioEngine();
