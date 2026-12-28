/* European Empire — sons et musique synthétisés en direct. */
'use strict';
const Snd = {
  on: true, music: true, ctx: null, last: {},
  start() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { const c = (this.ctx = new A()); this.m = c.createGain(); this.m.gain.value = 0.5; const k = c.createDynamicsCompressor(); this.m.connect(k); k.connect(c.destination); this.mu = c.createGain(); this.mu.gain.value = 0.32; const d = c.createDelay(1), f = c.createGain(), l = c.createBiquadFilter(); d.delayTime.value = 0.31; f.gain.value = 0.36; l.frequency.value = 1900; this.mu.connect(k); this.mu.connect(d); d.connect(l); l.connect(f); f.connect(d); f.connect(k); const n = c.createBuffer(1, c.sampleRate, c.sampleRate), q = n.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; this.nz = n; this.next = c.currentTime + 0.4; this.beat = 0; } catch (e) { this.ctx = null; } },
  tone(f, t, v, type = 'triangle', slide = 0, at = 0, out) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), s = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), s + t); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + t); o.connect(g); g.connect(out || this.m); o.start(s); o.stop(s + t + 0.05); },
  noise(f, t, v, q = 1, at = 0, out) { const c = this.ctx, b = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(), s = c.currentTime + at; b.buffer = this.nz; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + t); b.connect(l); l.connect(g); g.connect(out || this.m); b.start(s, Math.random() * 0.5); b.stop(s + t + 0.05); },
  play(k, v = 1) {
    if (!this.ctx || !this.on || v < 0.04) return; const n = this.ctx.currentTime; if (n - (this.last[k] || 0) < (k === 'chop' || k === 'pick' || k === 'arrow' || k === 'gun' || k === 'clash' ? 0.07 : 0.03)) return; this.last[k] = n; const r = 0.92 + Math.random() * 0.16;
    switch (k) {
      case 'chop': this.noise(900 * r, 0.07, 0.35 * v, 2); this.tone(170 * r, 0.08, 0.3 * v, 'triangle', -70); break;
      case 'pick': this.tone(1900 * r, 0.09, 0.1 * v, 'square', -200); this.noise(3200, 0.04, 0.2 * v, 3); break;
      case 'hammer': this.tone(260 * r, 0.07, 0.22 * v, 'triangle', -90); this.noise(1500, 0.04, 0.2 * v, 2); break;
      case 'arrow': this.noise(2600 * r, 0.12, 0.16 * v, 1.5); break;
      case 'gun': this.noise(1300 * r, 0.09, 0.42 * v, 0.6); this.tone(150 * r, 0.07, 0.3 * v, 'square', -90); break;
      case 'cannon': this.tone(110 * r, 0.32, 0.6 * v, 'sine', -65); this.noise(520, 0.28, 0.6 * v, 0.6); break;
      case 'rocket': this.noise(1500 * r, 0.5, 0.35 * v, 0.8); this.tone(90, 0.3, 0.2 * v, 'sawtooth', 60); break;
      case 'clash': this.tone(1250 * r, 0.13, 0.08 * v, 'square', 260); this.tone(2310 * r, 0.16, 0.06 * v, 'sawtooth', -150); this.noise(4200, 0.05, 0.18 * v, 2); break;
      case 'boom': this.tone(85, 0.5, 0.7 * v, 'sine', -45); this.noise(300, 0.4, 0.6 * v, 0.7); break;
      case 'plouf': this.noise(620 * r, 0.22, 0.3 * v, 1.2); this.noise(1700 * r, 0.14, 0.16 * v, 1.5, 0.05); this.tone(210 * r, 0.12, 0.1 * v, 'sine', 160); break;
      case 'feu': this.noise(420 * r, 0.7, 0.5 * v, 0.7); this.noise(1500 * r, 0.5, 0.2 * v, 0.8, 0.05); break;
      case 'coule': this.noise(300, 0.9, 0.55 * v, 0.7); this.tone(120, 0.8, 0.35 * v, 'sine', -60); this.noise(900, 0.8, 0.2 * v, 1, 0.3); break;
      case 'die': this.tone(230 * r, 0.22, 0.14 * v, 'sawtooth', -130); break;
      case 'tap': this.tone(620, 0.05, 0.1, 'triangle'); break;
      case 'order': this.tone(392, 0.07, 0.13, 'triangle'); this.tone(523, 0.09, 0.12, 'triangle', 0, 0.06); break;
      case 'no': this.tone(196, 0.14, 0.18, 'square', -40); break;
      case 'done': [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 0.14, 'triangle', 0, i * 0.08)); break;
      case 'tech': [587, 740, 880, 1175].forEach((f, i) => this.tone(f, 0.35, 0.1, 'sine', 0, i * 0.07)); break;
      case 'horn': [[196, 0], [294, 0.35], [392, 0.7]].forEach(([f, a]) => { this.tone(f, 0.75, 0.2, 'sawtooth', 0, a); this.tone(f * 1.005, 0.75, 0.13, 'sawtooth', 0, a); }); break;
      case 'alarm': [440, 330, 440, 330].forEach((f, i) => this.tone(f, 0.16, 0.18, 'sawtooth', 0, i * 0.17)); break;
      case 'win': [392, 523, 659, 784, 1047].forEach((f, i) => { this.tone(f, 0.9, 0.18, 'sawtooth', 0, i * 0.18); this.tone(f / 2, 0.9, 0.16, 'triangle', 0, i * 0.18); }); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => this.tone(f, 0.9, 0.2, 'triangle', 0, i * 0.35)); break;
      case 'voice': this.tone((this.vp || 180) * (0.85 + Math.random() * 0.4), 0.06, 0.09, 'sawtooth', -20); break;
    }
  },
  tune(f, war) { // musique générative : bourdon, cordes pincées, percussions en guerre
    const c = this.ctx; if (!c || !this.music || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.1;
    const M = { france: [146.8, [0, 2, 3, 5, 7, 9, 10], 0.34], angleterre: [164.8, [0, 2, 4, 5, 7, 9, 10], 0.33], italie: [146.8, [0, 2, 4, 5, 7, 9, 11], 0.3], allemagne: [130.8, [0, 2, 4, 5, 7, 9, 11], 0.38], espagne: [164.8, [0, 1, 4, 5, 7, 8, 10], 0.28], grece: [146.8, [0, 1, 3, 5, 7, 8, 10], 0.32], autriche: [146.8, [0, 2, 4, 5, 7, 9, 11], 0.31], russie: [130.8, [0, 2, 3, 5, 7, 8, 11], 0.37], suede: [130.8, [0, 2, 3, 5, 7, 8, 10], 0.38], pologne: [146.8, [0, 2, 4, 6, 7, 9, 11], 0.31] }[f] || [146.8, [0, 2, 3, 5, 7, 9, 10], 0.36];
    while (this.next < c.currentTime + 0.5) {
      const at = this.next - c.currentTime, b = this.beat++, N = (d) => M[0] * Math.pow(2, (M[1][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12), bar = Math.floor(b / 8), root = [0, 0, 3, 4, 0, 5, 3, 4][bar % 8];
      if (b % 8 === 0) { this.tone(N(root) / 2, 3, 0.13, 'triangle', 0, at, this.mu); this.tone(N(root + 4) / 2, 3, 0.07, 'sine', 0, at, this.mu); }
      if (Math.random() < (b % 2 ? 0.35 : 0.72) && bar % 8 !== 7) { this.mel = clamp((this.mel ?? 7) + Math.floor(Math.random() * 5) - 2, 3, 13); const k = b % 8 === 0 ? root + 7 : this.mel; this.tone(N(k), 0.9, 0.13, 'triangle', 0, at, this.mu); this.tone(N(k) * 2, 0.3, 0.035, 'sine', 0, at, this.mu); }
      if (war) { if (b % 4 === 0) this.tone(72, 0.28, 0.5, 'sine', -30, at, this.mu); if (b % 8 === 3 || b % 8 === 6) this.noise(190, 0.14, 0.32, 1, at, this.mu); } else if (b % 8 === 0 && bar % 2) this.noise(150, 0.2, 0.13, 1, at, this.mu);
      this.next += war ? M[2] * 0.8 : M[2];
    }
  },
};
