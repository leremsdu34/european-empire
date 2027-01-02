/* European Empire — sons et musique : enregistrements libres du dossier sons/, repérés par js/sons.js.
   Rien ici ne touche à la partie : les tirages se font avec Math.random, jamais avec le Rng de la simulation. Un son absent ou en retard est simplement passé. */
'use strict';
const PEUPLE_MUS = { // tonique (note MIDI), mode, durée d'une croche
  france: [50, [0, 2, 3, 5, 7, 9, 10], 0.29, 6], angleterre: [52, [0, 2, 4, 5, 7, 9, 10], 0.27, 6], italie: [50, [0, 2, 4, 5, 7, 9, 11], 0.28, 8], allemagne: [48, [0, 2, 4, 5, 7, 9, 11], 0.31, 8], espagne: [52, [0, 1, 4, 5, 7, 8, 10], 0.26, 6],
  grece: [50, [0, 1, 3, 5, 7, 8, 10], 0.28, 8], autriche: [50, [0, 2, 4, 5, 7, 9, 11], 0.27, 6], russie: [48, [0, 2, 3, 5, 7, 8, 10], 0.32, 8], suede: [48, [0, 2, 3, 5, 7, 8, 10], 0.31, 6], pologne: [50, [0, 2, 4, 6, 7, 9, 11], 0.28, 6],
};
/* ch : chant ; re : réponse ; ac : accompagnement ; te : tenue ; ba : basse. Chaque rôle = [instrument, octave, volume]. p : tambours en paix, g : en guerre (numéro du tambour, volume), sur les croches de la mesure. */
const ORCHESTRES = [
  { ch: ['flute', 2, 0.5], re: ['lames', 1, 0.5], ac: ['lames', 0, 0.28], te: ['violoncelle', -1, 0.3], p: { 0: [0, 0.5], 3: [6, 0.18], 4: [1, 0.3] }, l: 1.25 },
  { ch: ['flute', 2, 0.5], re: ['harpe', 1, 0.6], ac: ['harpe', 0, 0.35], te: ['violoncelle', -1, 0.3], p: { 0: [0, 0.5], 3: [2, 0.2], 4: [1, 0.3] }, l: 1.15 },
  { ch: ['hautbois', 1, 0.45], re: ['harpe', 2, 0.6], ac: ['harpe', 1, 0.4], te: ['violoncelle', -1, 0.3], p: { 0: [3, 0.5], 2: [4, 0.18], 3: [4, 0.24], 4: [3, 0.3], 5: [5, 0.25] }, l: 1.05 },
  { ch: ['flute', 2, 0.45], re: ['luth', 1, 0.6], ac: ['luth', 1, 0.42], te: ['violoncelle', -1, 0.3], ba: ['luth', -1, 0.4], p: { 0: [0, 0.4], 3: [5, 0.3], 4: [2, 0.2], 5: [5, 0.2] }, l: 1 },
  { ch: ['hautbois', 1, 0.42], re: ['violoncelle', 0, 0.5], ac: ['luth', 1, 0.42], te: ['cordes', 0, 0.22], ba: ['luth', -1, 0.4], p: { 0: [1, 0.3], 4: [5, 0.22] }, l: 1 },
  { ch: ['cor', 1, 0.5], re: ['clarinette', 1, 0.48], ac: ['pizz', 1, 0.45], te: ['cordes', 0, 0.3], ba: ['violoncelle', -1, 0.4], p: { 0: [8, 0.35] }, l: 1 },
  { ch: ['clarinette', 1, 0.48], re: ['cordes', 1, 0.4], ac: ['piano', 1, 0.36], te: ['cordes', 0, 0.28], ba: ['piano', -1, 0.42], p: { 0: [8, 0.28] }, l: 1.08 },
  { ch: ['piano', 1, 0.55], re: ['cor', 1, 0.42], ac: ['piano', 0, 0.36], te: ['cordes', 0, 0.32], ba: ['piano', -1, 0.42], p: {}, l: 1.15 },
];
const GUERRES = [ // chant de guerre, martèlement, tambours
  { ch: ['violoncelle', 0, 0.55], os: ['violoncelle', -1, 0.4], g: { 0: [0, 1], 2: [1, 0.5], 3: [1, 0.7], 4: [0, 0.8], 5: [2, 0.4], 6: [1, 0.7], 7: [6, 0.35] } },
  { ch: ['cor', 0, 0.6], os: ['violoncelle', -1, 0.45], g: { 0: [0, 1], 1: [2, 0.4], 2: [1, 0.6], 3: [0, 0.6], 4: [0, 0.9], 5: [5, 0.35], 6: [1, 0.7], 7: [2, 0.4] } },
  { ch: ['trompette', 1, 0.62], os: ['cordes', 0, 0.42], g: { 0: [8, 0.7], 1: [7, 0.25], 2: [7, 0.4], 3: [7, 0.25], 4: [10, 0.5], 5: [7, 0.4], 6: [7, 0.4], 7: [7, 0.3] } },
];
const Snd = {
  on: true, music: true, ctx: null, last: {}, buf: {}, voix: 0, feu: 0,
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A || typeof SONS === 'undefined') return;
    try {
      const c = (this.ctx = new A()), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = 0.004; k.release.value = 0.18; const G = (v, d) => { const g = c.createGain(); g.gain.value = v; g.connect(d); return g; }, h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 45; k.connect(h); this.fin = G(0.62, c.destination); h.connect(this.fin); // le compresseur remonte le niveau : on garde de la marge
      this.m = G(1.5, k); const gr = c.createBiquadFilter(); gr.type = 'lowshelf'; gr.frequency.value = 170; gr.gain.value = -5; gr.connect(k); this.mu = G(1.15, gr); this.am = G(1, k); // effets, musique, ambiance
      const n = Math.floor(c.sampleRate * 2.2), r = c.createBuffer(2, n, c.sampleRate), v = c.createConvolver(); for (let j = 0; j < 2; j++) { const q = r.getChannelData(j); let b = 0; for (let i = Math.floor(c.sampleRate * 0.014); i < n; i++) { b += (Math.random() * 2 - 1 - b) * (0.55 - 0.4 * (i / n)); q[i] = b * Math.pow(10, (-2.8 * i) / n); } } // salle calculée
      v.buffer = r; this.sa = G(0.3, v); v.connect(this.mu); this.lit = {}; this.next = 0;
      this.charge('base').then(() => this.charge('guerre')).then(() => Object.keys(SONS.boucles).reduce((p, b) => p.then(() => this.charge(b)), Promise.resolve()));
    } catch (e) { this.ctx = null; }
  },
  charge(n) { // décodé une fois, à 32 kHz pour ménager la mémoire du téléphone
    return this.buf[n] || (this.buf[n] = fetch('sons/' + n + '.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c = this.ctx; try { c = new O(1, 32000, 32000); } catch (e) { /* taux refusé */ } const p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .then((b) => { const d = b.getChannelData(0), m = Math.floor(b.sampleRate * 0.25); let i = 0; while (i < m && Math.abs(d[i]) < 0.3) i++; this.buf[n].b = b; this.buf[n].t0 = i < m ? i / b.sampleRate : 0.05; }).catch(() => { this.buf[n].non = 1; }));
  },
  extrait(planche, q, v, o = {}) { // q : [début, durée]
    const B = this.buf[planche]; if (!B || !B.b) return null; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = B.b; s.playbackRate.value = o.r || 1; g.gain.value = v; let d = s; s.connect(g); d = g;
    if (o.loin > 0.35) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 9000 - 6500 * o.loin; d.connect(f); d = f; } if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -0.8, 0.8); d.connect(p); d = p; }
    d.connect(o.out || this.m); this.voix++; s.onended = () => { this.voix--; }; s.start(c.currentTime + (o.at || 0), B.t0 + q[0], q[1]); return g;
  },
  un(k, v = 1, o) { // une variante au hasard, jamais deux fois la même de suite
    const P = SONS.planches, n = P.base[k] ? 'base' : P.guerre[k] ? 'guerre' : null; if (!n) return; const L = P[n][k]; let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this.last['#' + k]) i = (i + 1) % L.length; this.last['#' + k] = i;
    return this.extrait(n, L[i], v, { r: 0.95 + Math.random() * 0.1, ...o });
  },
  ECART: { bois: 0.09, pierre: 0.09, or: 0.09, marteau: 0.1, epee: 0.07, bouclier: 0.09, bois_choc: 0.08, chair: 0.08, arc: 0.05, arbalete: 0.06, fusil: 0.05, mousquet: 0.05, rafale: 0.12, canon: 0.12, explosion: 0.14, rocher: 0.14, mort: 0.13, mort_cheval: 0.5, fleche_touche: 0.07, ecroule: 0.4, cri: 12, effort: 1.5, plume: 1.1, cor: 3, clairon: 3, alarme: 30, epoque: 5, baies: 0.25, champ: 3, tronconneuse: 4, abatteuse: 5, reaction: 2.5, outil: 0.3, mort_loin: 0.3, touche: 0.04 },
  MOTEURS: new Set(['moto', 'voiture', 'char', 'camion', 'abatteuse', 'tronconneuse', 'helico', 'helice', 'drone', 'dirigeable', 'reaction', 'navire', 'vapeur', 'moteur']),
  METIERS: new Set(['bois', 'pierre', 'or', 'marteau', 'burin', 'scie', 'baies', 'peche', 'viande', 'tronconneuse', 'abatteuse', 'depot_wood', 'depot_stone', 'depot_gold', 'depot_food']), use: {},
  lasse(k) { // un même travail répété se fait de plus en plus discret, pour ne jamais tourner en bruit de fond continu
    const n = this.ctx.currentTime, q = this.use[k] || (this.use[k] = { n: 0, t: n }); q.n *= Math.exp((q.t - n) * 0.12); q.t = n; if (Math.random() > 1 / (1 + q.n / 4)) return true; q.n++; return false;
  },
  machine(k, v = 1, o = {}) { // un seul moteur à la fois pour les réponses du joueur ; le précédent s'efface
    const n = this.ctx.currentTime, p = this.mot; if (p && p.k === k && n - p.t < 1.6) return; if (p) { p.g.gain.setTargetAtTime(0, n, 0.06); } const g = this.un(k, v, { r: 0.96 + Math.random() * 0.08, ...o }); this.mot = g ? { g, k, t: n } : null;
  },
  repond(k, v) { if (this.MOTEURS.has(k)) this.machine(k, v); else this.play(k, v); },
  play(k, v = 1, o = {}) { // sons du monde et de l'interface ; o.pan : -1 à gauche, 1 à droite
    if (!this.ctx || !this.on || this.ctx.state !== 'running' || v < 0.05 || !k) return; k = this.ALIAS[k] || k; if (k === 'ordre') return this.ordre(); const n = this.ctx.currentTime; if (n - (this.last[k] ?? -99) < (this.ECART[k] || 0.05) || (this.voix > 26 && v < 0.6) || this.voix > 40) return; if (this.METIERS.has(k) && this.lasse(k)) return; this.last[k] = n;
    this.un(k, v * v * 0.4 + v * 0.6, { loin: o.monde ? 1 - v : 0, ...o });
  },
  ALIAS: { tap: 'touche', no: 'non', done: 'bati', tech: 'savoir', order: 'ordre', alarm: 'alarme', win: 'victoire', lose: 'defaite', voice: 'plume', hammer: 'marteau', plouf: 'peche' },
  tocsin() { // la cloche battue à coups pressés
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const n = this.ctx.currentTime; if (n - (this.last.tocsin ?? -99) < 9) return; this.last.tocsin = n; for (let i = 0; i < 9; i++) this.un('cloche', i % 2 ? 0.5 : 0.62, { at: i * 0.42, r: i % 2 ? 1.16 : 1.22 });
  },
  annonce(era, v = 1) { this.play(era > 3 ? 'clairon' : 'cor', v); },
  /* ---------- réponses des troupes et des bâtiments ---------- */
  bruit(t, e, D) { // le bruit propre d'une machine, ou rien si l'unité n'en est pas une ; un engin nouveau et inconnu sonne comme un camion
    if (D.cls === 'nav') return D.sm ? 'sonar' : D.eng ? (e > 6 ? 'navire' : 'vapeur') : 'coque';
    if (D.cls === 'air') return t === 'drone' ? 'drone' : t === 'cargo' ? (/Il-/.test(D.name) ? 'reaction' : 'helice') : D.avion ? 'reaction' : e > 6 ? 'helico' : 'dirigeable';
    if (t === 'abatteuse') return 'abatteuse'; if (t === 'eclaireur') return e > 6 ? 'voiture' : e > 5 ? 'moto' : null; if (t === 'cavalier' || t === 'cuirassier') return e > 5 ? 'char' : D.eng ? 'voiture' : null;
    if (D.eng) return t === 'trebuchet' && e < 7 ? 'char' : 'camion'; if (D.cls === 'siege') return e > 3 ? 'piece' : 'engin'; return null;
  },
  genre(u) { const D = UD(u), b = this.bruit(u.t, u.e, D); return D.cls === 'nav' ? 'mer' : this.MOTEURS.has(b) ? 'moteur' : D.cls === 'siege' ? 'engin' : D.cls === 'cav' || D.attele ? 'cheval' : u.t === 'colon' ? 'colon' : D.cls === 'heal' ? 'soin' : D.cls === 'arch' || D.proj ? (u.e > 3 ? 'feu' : 'tir') : 'pied'; },
  germain(u) { const p = G.S.players[u.o]; return p.f === 'allemagne' && p.era < 3 && ['pied', 'tir', 'colon'].includes(this.genre(u)); }, // paroles en proto-germanique
  choix(L) { // le joueur touche ses unités ou un bâtiment
    if (!this.ctx || !this.on || !L.length) return; const e = L[0], S = G.S; if (e.o !== S.human) return this.play('touche'); this.troupe = null;
    if (!e.u) { const p = S.players[e.o]; return this.repond(e.p < 1 ? 'marteau' : { halle: p.era > 1 ? 'cloche' : 'maison', chaumiere: 'maison', grenier: 'depot_food', scierie: p.era > 6 ? 'tronconneuse' : 'scie', comptoir: 'pierre', minefer: 'pierre', houillere: 'pierre', derrick: 'moteur', raffinerie: 'moteur', mineor: 'pierre', minepierre: 'pierre', mineuranium: 'moteur', plateforme: 'coque', moulin: 'maison', roue: e.niv > 5 ? 'moteur' : 'scie', centrale: 'moteur', champ: 'poule', armes: p.era ? 'armure' : 'outil', tir: p.era > 3 ? 'fusil_pret' : 'carquois', haras: p.era > 5 ? 'char' : 'cheval', forge: 'forge', marche: 'marche', sanctuaire: 'priere', siege: p.era > 3 ? 'piece' : 'engin', port: 'coque', aerodrome: p.era > 6 ? 'reaction' : 'dirigeable', tour: 'maison', donjon: 'engin', porte: 'engin', grandcairn: 'cloche', muraille: 'burin', palissade: 'depot_wood' }[e.t] || 'touche', 0.9); }
    const c = L.find((u) => u.t !== 'colon') || e, g = this.genre(c), b = this.bruit(c.t, c.e, UD(c)); this.repond(b || { cheval: Math.random() < 0.45 ? 'cheval' : 'armure', colon: 'outil', soin: 'grelot', feu: 'fusil_pret', tir: 'carquois', pied: e.e ? 'armure' : 'outil' }[g], 0.9); if (this.germain(e)) this.play('germain_ici', 0.9, { at: 0.12 });
  },
  ordre() { // après un ordre : les pas, le galop, et la voix si l'on part à l'assaut
    const q = this.troupe; this.troupe = null; const n = this.ctx.currentTime; if (!q || n - q.t > 0.5) { this.un('pose', 0.7); return; } const L = q.ids.map((i) => G.S.units.get(i)).filter(Boolean), e = L.find((u) => u.t !== 'colon') || L[0]; if (!e || n - (this.last.ordre ?? -9) < 0.12) return; this.last.ordre = n;
    const g = this.genre(e), k = q.k, b = this.bruit(e.t, e.e, UD(e)); if (this.MOTEURS.has(b)) this.machine(b, 0.8); else this.un(b || (g === 'cheval' ? 'galop' : 'pas'), 0.85); if (e.t === 'colon' && k !== 'move') this.un('outil', 0.7, { at: 0.1 });
    if (this.germain(e)) this.un(k === 'atk' || k === 'amove' ? 'germain_guerre' : 'germain_oui', 0.9, { at: 0.08 }); else if ((k === 'atk' || k === 'amove') && ['pied', 'tir', 'feu', 'cheval'].includes(g)) { if (L.length > 6) this.play('cri', 0.8, { at: 0.1 }); else this.play('effort', 0.8, { at: 0.08 }); }
  },
  forme(t, era) { const S = G.S, D = UF(t, era, S.players[S.human].f); this.repond(this.bruit(t, era, D) || (D.cls === 'cav' || D.attele ? 'cheval' : t === 'colon' ? 'outil' : D.cls === 'heal' ? 'grelot' : era > 3 ? 'fusil_pret' : 'armure'), 0.75); },
  /* ---------- la bataille, d'après les événements de la partie ---------- */
  tir(e, S, v, o) {
    const u = S.units.get(e.id) || S.blds.get(e.id), era = u ? S.players[u.o].era : S.players[S.human].era, k = { rock: era > 3 ? 'canon' : 'catapulte', shell: 'canon', rocket: 'roquette', bomb: 'roquette', torpille: 'torpille', feu: 'feu', jav: 'jet', pebble: 'jet', bullet: era > 6 ? 'rafale' : era > 5 ? (Math.random() < 0.3 ? 'rafale' : 'fusil') : era > 4 ? 'fusil' : 'mousquet' }[e.p] || (u && u.u && UD(u).name && /arbal/i.test(UD(u).name) ? 'arbalete' : 'arc'); this.feu += v * 0.6; this.play(k, v, o);
  },
  coup(e, S, v, o) { this.feu += v; if (e.b) return this.play('coup_bat', v, o); const era = Math.max(...S.players.map((p) => p.era)), h = Math.random(); this.play(era < 1 ? (h < 0.65 ? 'bois_choc' : 'chair') : era < 6 ? (h < 0.62 ? 'epee' : h < 0.82 ? 'bouclier' : h < 0.92 ? 'bois_choc' : 'chair') : h < 0.5 ? 'chair' : 'bouclier', v, o); },
  mort(e, v, o) { this.feu += v; const g = this.genre(e); if (g === 'moteur' || (g === 'mer' && UD(e).eng)) return this.play('explosion', v * 0.8, o); if (g === 'engin') return this.play('coup_bat', v, o); if (g === 'cheval') this.play('mort_cheval', v, o); this.play('mort', v, o); },
  /* ---------- ambiance ---------- */
  monde(S, R, dt) { // S nul : on se tait (menu, pause, dialogue)
    if (!this.ctx || !this.lit) return; this.feu = Math.min(this.feu, 14) * Math.pow(0.55, dt); this.mt = (this.mt || 0) - dt; if (this.mt > 0) return; this.mt = 0.3; const c = this.ctx, V = {}, v = R && R.view;
    if (S && this.on) { let eau = 0, m = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = Math.floor(v.x + i * v.d * 0.13), z = Math.floor(v.z + j * v.d * 0.13); if (x >= 0 && z >= 0 && x < S.n && z < S.n) { m++; eau += S.world.water[z * S.n + x] ? 1 : 0; } } eau = m ? eau / m : 0; const h = R.hj || 0, soir = clamp((h - 0.66) / 0.24, 0, 1), haut = clamp(1.35 - v.d / 60, 0.45, 1), calme = 1 - 0.5 * Math.min(1, this.feu / 6);
      V['b-jour'] = (1 - soir) * (1 - eau * 0.6) * haut * calme; V['b-soir'] = soir * (1 - eau * 0.6) * haut * calme; V['b-mer'] = Math.min(1, eau * 2) * haut; V['b-vent'] = (['steppe', 'hauts', 'baltique'].includes(S.o && S.o.map) ? 0.8 : 0.25) * clamp(v.d / 45, 0.3, 1) * calme; V['b-bataille'] = clamp((this.feu - 3) / 9, 0, 1) * 0.9; this.vie(S, R, eau, soir); }
    for (const b in SONS.boucles) { const B = this.buf[b], x = (V[b] || 0) * this.souffle(b); let q = this.lit[b]; if (!q) { if (!B || !B.b || x < 0.02) continue; const s = c.createBufferSource(), g = c.createGain(); s.buffer = B.b; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + SONS.boucles[b]; g.gain.value = 0; s.connect(g); g.connect(this.am); s.start(0, Math.random() * SONS.boucles[b]); q = this.lit[b] = { s, g }; } { const n = c.currentTime, a = q.g.gain; a.cancelScheduledValues(n); a.setTargetAtTime(x, n, S ? 0.9 : 0.25); a.setTargetAtTime(0, n + 1.5, 0.4); } // sans nouvelle du jeu pendant une seconde et demie, la boucle s'éteint seule
      if (x > 0.02) q.z = 0; else if ((q.z = (q.z || 0) + 0.3) > 8) { q.s.stop(); delete this.lit[b]; } }
  },
  souffle(b) { // aucune ambiance ne reste en continu : elle vient un moment, puis laisse place au silence
    const n = this.ctx.currentTime, P = this.phase || (this.phase = {}), g = b === 'b-bataille'; let q = P[b]; if (!q) q = P[b] = { on: 1, f: n + (g ? 9 : 14 + Math.random() * 8) };
    if (n > q.f) { q.on = 1 - q.on; q.f = n + (q.on ? (g ? 9 : 14 + Math.random() * 8) : g ? 12 : 20 + Math.random() * 16); } return q.on;
  },
  vie(S, R, eau, soir) { // bêtes et travaux des champs autour de la vue
    this.bt = (this.bt ?? 4) - 0.3; const v = R.view, pres = (e) => this.place(e, S, v); if (Math.random() < 0.35) { const L = []; for (const u of S.units.values()) if (u.act && u.ord && u.ord.k === 'farm' && S.sees(u.x, u.z)) L.push(u); if (L.length) { const p = pres(L[Math.floor(Math.random() * L.length)]); this.play('champ', p.v * 0.8, p); } }
    if (this.bt > 0) return; this.bt = 7 + Math.random() * 11; if (this.feu > 2) return; const M = []; for (const b of S.blds.values()) if (b.p >= 1 && ['chaumiere', 'grenier', 'champ', 'halle', 'port', 'portmil'].includes(b.t) && S.sees(b.x, b.z)) { const p = pres(b); if (p.v > 0.2) M.push([b, p]); } const h = Math.random();
    if (eau > 0.18 && h < 0.6) return this.play('mouette', 0.7, { pan: Math.random() * 1.4 - 0.7 }); if (M.length && h < 0.85) { const [b, p] = M[Math.floor(Math.random() * M.length)]; return this.play(estPort(b.t) ? 'mouette' : b.t === 'champ' ? ['vache', 'mouton', 'poule'][Math.floor(Math.random() * 3)] : soir > 0.5 ? 'chien' : ['coq', 'poule', 'chien', 'mouton'][Math.floor(Math.random() * 4)], p.v * 0.85, p); } this.play('corbeau', 0.5, { pan: Math.random() * 1.4 - 0.7 });
  },
  place(e, S, v) { const x = e.x - v.x, z = e.z - v.z, k = v.d * 0.9, a = v.yaw || 0; return { v: S.sees(e.x, e.z) ? clamp(1.15 - Math.hypot(x, z) / k, 0, 1) : 0, pan: ((x * Math.cos(a) - z * Math.sin(a)) / k) * 0.9, monde: 1 }; },
  /* ---------- musique : des airs composés à la volée, joués par de vrais instruments ---------- */
  joue(ins, m, at, d, v) {
    const B = this.buf['i-' + ins], L = SONS.instruments[ins]; if (!B || !B.b || !L) return; const c = this.ctx, tam = ins === 'tambours'; let q = L[0]; if (tam) q = L[m]; else for (const x of L) if (Math.abs(x[0] - m) < Math.abs(q[0] - m)) q = x; const r = tam ? 0.98 + Math.random() * 0.04 : Math.pow(2, (m - q[0]) / 12), corde = tam || ['harpe', 'luth', 'pizz', 'piano', 'lames'].includes(ins), t = Math.max(c.currentTime, at + (Math.random() - 0.5) * 0.014), dm = Math.min(corde ? Math.max(d, 1.3) : d * 1.04, q[2] / r);
    const s = c.createBufferSource(), g = c.createGain(), V = v * (0.88 + Math.random() * 0.2), f = corde ? 0.12 : 0.14; s.buffer = B.b; s.playbackRate.value = r; g.gain.setValueAtTime(corde ? V : 0.0001, t); if (!corde) g.gain.linearRampToValueAtTime(V, t + Math.min(0.07, dm * 0.3)); g.gain.setValueAtTime(V, t + Math.max(0.08, dm - f)); g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.1, dm)); s.connect(g); g.connect(this.mu); if (this.sa) g.connect(this.sa); s.start(t, B.t0 + q[1], q[2]); s.stop(t + dm + 0.05);
  },
  compose(f, era) { // un air : deux phrases, A A B A, avec leurs accords
    const [ton, M, cr, pas] = PEUPLE_MUS[f] || PEUPLE_MUS.france, hz = (n) => (a) => a[Math.floor(Math.random() * a.length)], H = hz(), R8 = [[[0, 3], [3, 1], [4, 2], [6, 2]], [[0, 2], [2, 1], [3, 1], [4, 4]], [[0, 4], [4, 2], [6, 1], [7, 1]], [[0, 3], [3, 1], [4, 4]]], R6 = [[[0, 2], [2, 1], [3, 2], [5, 1]], [[0, 1], [1, 1], [2, 1], [3, 3]], [[0, 4], [4, 2]], [[0, 3], [3, 2], [5, 1]]], RY = pas === 8 ? R8 : R6;
    const deg = (d) => M[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), bon = (r) => (deg(r + 4) - deg(r) === 7 ? r : 0), A = H([[0, 3, 4, 0], [0, 5, 3, 0], [0, 6, 3, 0], [0, 4, 5, 0]]).map(bon), B = H([[3, 0, 5, 4], [2, 6, 3, 4], [5, 3, 0, 4]]).map(bon);
    const motif = () => { const r = H(RY); let p = H([0, 2, 4]); return r.map(([s, l], i) => { if (i) p += H([-2, -1, -1, 1, 1, 2]); p = clamp(p, -2, 6); if (s % (pas / 2) === 0) p = [0, 2, 4].reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a)); return [s, l, p]; }); };
    const phrase = (ac, m0, m1, fin) => ac.map((r, i) => (i === 3 ? (fin ? [[0, pas - 1, 0]] : [[0, pas / 2, 2], [pas / 2, pas / 2, 1]]) : i === 1 ? m1 : m0).map(([s, l, p]) => { let d = r + p; if (r > 3) d -= 7; if (d > 6) d -= 7; if (d < -3) d += 7; return [s, l, i === 3 && fin ? 0 : d]; }));
    const a = [motif(), motif()], b = [motif(), motif()], pa = phrase(A, ...a, 0), pf = phrase(A, ...a, 1), pb = phrase(B, ...b, 0), mes = []; const met = (P, ac, qui) => P.forEach((n, i) => mes.push({ n, r: ac[i], qui })); mes.push({ n: [], r: 0 }, { n: [], r: 0 }); met(pa, A, 'ch'); met(pf, A, 'ch'); met(pb, B, 're'); met(pf, A, 'ch'); met(pa, A, 're'); met(pf, A, 're'); met(pb, B, 'ch'); met(pf, A, 'ch'); mes.push({ n: [], r: 0, fin: 1 });
    return { f, era, ton, deg, cr, pas, mes, i: 0 };
  },
  tune(f, war, era = 3) {
    const c = this.ctx; if (!c || !this.music || c.state !== 'running') return; const O = ORCHESTRES[clamp(era, 0, 7)], W = GUERRES[era < 1 ? 0 : era < 4 ? 1 : 2]; let ok = 1; for (const q of ['ch', 're', 'ac', 'te', 'ba'].map((k) => O[k] && O[k][0]).concat('tambours', war ? [W.ch[0], W.os[0]] : [])) if (q) { const b = this.charge('i-' + q); if (!b.b && !b.non) ok = 0; } if (!ok) return;
    let P = this.air; if (P && (P.f !== f || P.era !== era) && !P.quitte) { P.quitte = 1; P.mes = P.mes.slice(0, P.i + 1); } if (war && !P) this.next = Math.min(this.next, c.currentTime + 0.1);
    if (this.next < c.currentTime) this.next = c.currentTime + 0.12;
    while (this.next < c.currentTime + 0.9) {
      if (!this.air) { if (this.next > c.currentTime + 0.5) return; P = this.air = this.compose(f, era); } P = this.air; const m = P.mes[P.i++], cr = P.cr * (war ? 0.82 : O.l), t0 = this.next, N = (d, o) => P.ton + P.deg(d) + 12 * o, J = (r, d, s, l, x = 1) => r && this.joue(r[0], N(d, r[1]), t0 + s * cr, l * cr, r[2] * x), dm = P.pas * cr;
      if (war) { for (let s = 0; s < P.pas; s++) { const g = W.g[s]; if (g) this.joue('tambours', g[0], t0 + s * cr, 1, g[1] * (era < 1 ? 0.7 : 0.45)); if (!(s % 2) || s === P.pas - 1) J(W.os, m.r > 3 ? m.r - 7 : m.r, s, 0.9, s % 4 ? 0.7 : 1); } for (const [s, l, d] of m.n) { J(W.ch, d, s, l, 1.35); J(O.ch, d, s, l, 0.8); } if (P.i % 4 === 1) J(O.te, m.r, 0, P.pas, 1); }
      else {
        const r = m.r > 3 ? m.r - 7 : m.r; J(O.te, r, 0, P.pas, 1); J(O.te, r + 4, 0, P.pas, 0.6); J(O.ba, r, 0, P.pas / 2); if (m.fin) { J(O.ac, 0, 0, P.pas); J(O.ac, 4, 1, P.pas); J(O.ac, 7, 2, P.pas); } else { const F = P.pas === 8 ? [0, 4, 7, 4, 9, 7, 4, 7] : [0, 4, 7, 9, 7, 4]; for (let s = 0; s < P.pas; s++) if (m.n.length || s % 2 === 0) J(O.ac, r + F[s], s, 1.6, s ? 0.75 : 1); for (const [s, l, d] of m.n) J(O[m.qui], d, s, l, 1); } for (const s in O.p) if (!m.fin && +s < P.pas) this.joue('tambours', O.p[s][0], t0 + s * cr, 1, O.p[s][1] * 0.8);
      }
      this.next = t0 + dm; if (P.i >= P.mes.length) { this.air = null; if (!war) this.next += P.quitte ? 1.5 : 12 + Math.random() * 16; } // entre deux airs, on entend le pays
    }
  },
};
