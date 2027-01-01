/* European Empire — deuxième réglage des armes (parties v >= V_ARMES ; une partie solo plus ancienne le reçoit quand on la reprend, o.sw) :
   effet de chaque arme sur chaque cible, missiles de croisière achetés un à un, rivaux bien plus faibles en Très facile, attaques aériennes des ordinateurs.
   À charger juste après combat, avant solair et ai. */
'use strict';
const V_ARMES = 47;
/* mêmes colonnes que ARMES (combat.js) :
               pied cheval leger blinde siege nef acier hutte bat fort avion helico */
const ARMES2 = {
  lame:       [1, 1, 0.35, 0.03, 1.5, 0.8, 0.03, 1.4, 0.65, 0.14, 0, 0],
  charge:     [1.15, 1, 0.35, 0.03, 1.8, 0.7, 0.03, 0.8, 0.25, 0.06, 0, 0],
  pique:      [0.95, 3.6, 0.35, 0.03, 1.2, 0.7, 0.03, 0.9, 0.35, 0.08, 0, 0],
  javeline:   [1.1, 1.1, 0.1, 0.01, 0.6, 0.35, 0.01, 0.4, 0.08, 0.03, 0, 0],
  fleche:     [1.25, 1.1, 0.1, 0.01, 0.5, 0.35, 0.01, 0.4, 0.08, 0.03, 0, 0],
  feu:        [1.5, 1.5, 0.8, 0.1, 1.8, 2.6, 0.2, 2.4, 1, 0.15, 0, 0],
  balle:      [1.1, 1.2, 0.5, 0.03, 0.9, 0.2, 0.03, 0.5, 0.16, 0.04, 0, 0],
  precision:  [4.5, 4.5, 1.2, 0.05, 2, 0.2, 0.03, 0.5, 0.1, 0.03, 0, 0],
  mitraille:  [2.6, 2.8, 1.2, 0.05, 1.4, 0.5, 0.06, 0.9, 0.25, 0.05, 0, 1.4],
  debord:     [1.5, 1.6, 1.6, 0.15, 1.4, 0.8, 0.12, 1, 0.4, 0.08, 0, 1],
  grenade:    [1.3, 2, 1.6, 0.6, 2.6, 1, 0.25, 2, 1.5, 0.6, 0, 0],
  antichar:   [0.8, 1.6, 8, 7.5, 5, 3, 2, 3.5, 2, 1.1, 0, 0],
  portable:   [0.8, 1.6, 8, 7.5, 5, 3, 2, 3.5, 2, 1.1, 0, 4],
  char:       [1.8, 2.5, 4.2, 3.2, 3.5, 2.4, 0.9, 3.6, 2.4, 1.1, 0, 0],
  belier:     [1, 1, 1, 1, 1, 0.5, 0.3, 11, 10, 11, 0, 0],
  mortier:    [1, 1, 1, 1, 1, 1, 0.5, 13, 11, 8, 0, 0],
  pierre:     [1, 1, 1.2, 0.4, 1.4, 1.6, 0.3, 3, 2.2, 1.8, 0, 0],
  canon:      [1.3, 1.4, 1.8, 0.6, 1.9, 2.2, 0.6, 3.2, 2.7, 2.3, 0, 0],
  obus:       [1.6, 1.7, 2.4, 0.9, 2.4, 2.4, 1, 4, 3.3, 2.7, 0, 0],
  siege:      [1, 1, 1, 1, 1, 1, 1, 4, 4, 5, 0, 0],
  solsol:     [1, 1, 1, 1, 1, 1, 1, 6, 6, 6.5, 0, 0],
  bordee:     [0.9, 1, 1.2, 0.4, 1.5, 1.7, 0.35, 2, 1.5, 1, 0, 0],
  marine:     [1.3, 1.5, 2.2, 1.1, 2, 3.4, 1.5, 2.8, 2.1, 1.4, 1, 1.2],
  antinavire: [1.1, 1.3, 2.4, 1.6, 2.2, 4, 2.6, 2.8, 2, 1.4, 3, 3],
  torpille:   [0, 0, 0, 0, 0, 5, 3.2, 0, 0, 0, 0, 0],
  croisiere:  [1.4, 1.6, 3, 2.4, 3, 3, 1.6, 3.4, 2.6, 2, 0, 0],
  bombe:      [1.4, 1.6, 1.9, 0.7, 2.2, 2.2, 0.8, 5, 4.2, 2.4, 0, 0],
  helico:     [1.3, 1.6, 4.5, 3.4, 4, 2.6, 0.9, 2.2, 1.4, 0.5, 0, 2.5],
  drone:      [1.8, 2, 4.5, 3.5, 3.5, 2, 0.6, 1.8, 1.2, 0.4, 0, 0],
  chasse:     [1.2, 1.5, 3.6, 3.2, 4, 4, 2.4, 4, 3.4, 2.5, 4.4, 4.8],
  antiair:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3.9, 3.9],
  dcafixe:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.4, 2.6],
  dca:        [1.4, 1.5, 1.6, 0.5, 1.5, 1, 0.4, 1, 0.5, 0.2, 1.7, 2],
  batterie:   [1.4, 1.6, 2.6, 2, 2, 2, 1, 1.4, 0.8, 0.4, 3.4, 3.6],
};
const PIECE = { balle: 1.5, precision: 4, mitraille: 2.4, debord: 1.8, lame: 1.8, charge: 2.2, pique: 1.5, grenade: 3 }; // mortier ou canon tracté, servi par des hommes à découvert ; les autres armes : comme un engin de siège
const _coef2 = {}; for (const a in ARMES2) { const c = (_coef2[a] = {}); CIBLES.forEach((k, i) => { c[k] = ARMES2[a][i]; }); c.moyen = Math.round(Math.sqrt(c.leger * c.blinde) * 100) / 100; c.piece = PIECE[a] || c.siege; }
/* troisième réglage (v >= V_CALIBRE) : seulement ce qui change. Un projectile lourd fait toujours plus mal qu'une balle ; ce qui le freine, c'est sa cadence. */
const ARMES3 = {
  antichar: { pied: 2.6, cheval: 3 }, portable: { pied: 2.6, cheval: 3 }, // une roquette qui touche emporte le quart d'un groupe, mais la balle tire deux fois plus vite
  grenade: { pied: 1.9 }, antinavire: { pied: 1.6, cheval: 1.8 }, chasse: { pied: 1.7, cheval: 1.9 }, helico: { pied: 1.7, cheval: 1.9 },
  mitraille: { moyen: 0.8 }, // le gros calibre entame un transport blindé, pas un char
  mortier: { pied: 2.6, cheval: 2, leger: 1, blinde: 0.2, moyen: 0.45, siege: 1.6, piece: 1.6, nef: 0.6, acier: 0.3 },
  roquettes: { pied: 2.2, cheval: 2.2, leger: 3.2, blinde: 1.3, moyen: 2.1, siege: 3.2, piece: 3.2, nef: 2.8, acier: 1.4, hutte: 7.2, bat: 6, fort: 4.9, avion: 0, helico: 0 },
};
const _coef3 = { ..._coef2 }; for (const a in ARMES3) _coef3[a] = { ..._coef2[a], ...ARMES3[a] };
/* quatrième réglage (v >= V_BALISTIQUE) : mortier d'infanterie et canon automoteur ; le mortier de siège des époques 4 et 5 garde sa force contre les murs */
const ARMES4 = {
  mortier: { pied: 2.7, cheval: 2, hutte: 13, bat: 11, fort: 8 },
  mortierleger: { pied: 4.4, cheval: 3.3, leger: 1.8, moyen: 0.5, blinde: 0.2, siege: 3, piece: 3, nef: 0.8, acier: 0.3, hutte: 7, bat: 4.2, fort: 1.8, avion: 0, helico: 0 },
  lourd: { pied: 1.3, cheval: 1.4, leger: 1.9, moyen: 1.2, blinde: 0.8, siege: 2, piece: 2, nef: 1.8, acier: 1, hutte: 6, bat: 5.4, fort: 5.4, avion: 0, helico: 0 },
};
const _coef4 = { ..._coef3 }; for (const a in ARMES4) _coef4[a] = { ..._coef3[a], ...ARMES4[a] };
const SOUFFLE = 0.55; // part des dégâts au bord de l'explosion ; tout au centre
const coefDe = (S, a, c) => (S.armes4 ? _coef4 : S.armes3 ? _coef3 : S.armes2 ? _coef2 : _coef)[a][c];
function cible2(e, c) { if (c === 'siege' && e.e > 4) return 'piece'; return c === 'moyen' && e.e === 5 ? 'leger' : c; } // l'automobile blindée de 1910 n'a que quelques millimètres de tôle
const armure2 = (D, s) => (D.cls === 'siege' && !s.camp ? [Math.min(2, s.arm[0]), D.eng || D.proj && D.id === 'belier' ? Math.min(3, s.arm[1]) : s.arm[1]] : s.arm); // camions lanceurs et mortiers : aucun blindage
const GRAND_NAVIRE = 1.6; // plus de canons, plus de missiles : le grand navire frappe plus fort que le petit

/* coups portés et reçus par les ordinateurs face à un joueur */
const FORCE2 = { tresfacile: [0.25, 2.4], facile: [0.55, 1.55], normal: [0.85, 1.15], difficile: [1, 1], tresdifficile: [1.12, 0.92], extreme: [1.25, 0.82] };
const DIFF2 = { tresfacile: { ...DIFF.tresfacile, eco: 0.45, workers: [7, 8, 9, 10, 10, 10, 10, 10], armee: 0.2 } };
/* attaques aériennes : n appareils au plus par vague, t secondes entre deux vagues, m secondes entre deux missiles de croisière (0 : aucun) */
const AILES = { facile: { n: 2, t: 420, m: 0 }, normal: { n: 3, t: 280, m: 0 }, difficile: { n: 5, t: 190, m: 420 }, tresdifficile: { n: 7, t: 150, m: 300 }, extreme: { n: 9, t: 110, m: 200 } };
/* missiles de croisière : prix, secondes de préparation, nombre à bord, nombre par joueur, force par rapport à l'ancien missile sans prix */
const MISSILE = { gold: 320, petrole: 90, T: 40, bord: 2, total: 6, force: 3, sol: 1.47 };

{
  const P = Sim.prototype, { croiseur, croisiere } = P;
  Object.defineProperty(P, 'armes2', { get() { return this.o.v >= V_ARMES || !!this.o.sw; } });
  Object.defineProperty(P, 'armes3', { get() { return aCalibre(this.o); } });
  Object.defineProperty(P, 'armes4', { get() { return aBalistique(this.o); } });
  Object.assign(P, {
    souffle(s, u) { return this.armes4 ? 1 - (1 - SOUFFLE) * Math.min(1, MM.hypot(u.x - s.tx, u.z - s.tz) / s.splash) : 1; },
    reglage(p) { return (this.armes2 && this.machine(p.i) && DIFF2[this.o.diff]) || DIFF[this.o.diff]; },
    croiseur(u) { return croiseur.call(this, u) || (this.armes2 && u.t === 'trebuchet' && u.e > 6); }, // la batterie de missiles sol-sol en tire aussi : même un pays sans mer en dispose
    missiles(u) { return (u.mi ?? (u.t === 'trebuchet' ? 0 : 1)) + (u.mt && this.t >= u.mt ? 1 : 0); }, // un sous-marin ou une frégate sort du port avec un missile
    arsenalMissiles(o) { let n = 0; for (const u of this.units.values()) if (u.o === o && this.croiseur(u)) n += this.missiles(u) + (u.mt > this.t ? 1 : 0); return n; },
    prixMissile() { return this.cles ? { gold: MISSILE.gold, petrole: MISSILE.petrole } : { gold: MISSILE.gold + 80 }; },
    tirPret(u) { return !(u.cr > this.t) && (!this.armes2 || this.missiles(u) > 0); },
    armer(u) { // achète un missile pour ce lanceur
      if (!this.armes2 || !this.croiseur(u) || u.mt > this.t || this.missiles(u) >= MISSILE.bord || this.arsenalMissiles(u.o) >= MISSILE.total) return 'no';
      const p = this.players[u.o], c = this.prixMissile(); if (!this.can(p, c)) return 'res'; this.pay(p, c); u.mi = this.missiles(u); u.mt = this.t + MISSILE.T; return 'ok';
    },
    croisiere(u, x, z, e) {
      if (!this.armes2) return croisiere.call(this, u, x, z, e); if (!this.tirPret(u)) return 'no'; const n = this.missiles(u), r = croisiere.call(this, u, x, z, e); if (r !== 'ok') return r;
      if (u.mt && this.t >= u.mt) u.mt = 0; u.mi = n - 1; const s = this.shots[this.shots.length - 1]; s.atk = Math.round(s.atk * MISSILE.force * (u.t === 'trebuchet' ? MISSILE.sol / CROIS.navire : 1)); return r;
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_ARMES) { S.o.sw = 1; } if (S && S.o.v < V_CALIBRE) S.o.sk = 1; if (S && S.o.v < V_BALISTIQUE) { S.o.sj = 1; regime(S.o); } return S; }; // sauvegardes solo
}

/* ---------- l'aviation d'un ordinateur ---------- */
const APPAREILS = ['drone', 'chasseur', 'aeronef'];
const estAile = (u) => APPAREILS.includes(u.t) && !u.base;
function aiAir(S, p, U, B, spare, home) {
  const G = AILES[S.o.diff], A = p.a, W = S.world; if (!G || p.era < 6) return; const me = p.i, aile = U.filter(estAile), bases = B.filter((b) => b.t === 'aerodrome' && b.p >= 1);
  const sante = (u) => u.hp / S.maxHp(u), libre = (u) => u.ord.k === 'idle' || u.ord.k === 'gare';
  // formation : on complète l'escadre, un appareil à la fois
  if (A.expT === undefined) for (const b of bases) if (!b.q.length && aile.length + B.reduce((s, q) => s + q.q.filter((z) => z.k === 'u' && APPAREILS.includes(z.id)).length, 0) < G.n) {
    const n = (t) => aile.filter((u) => u.t === t).length, L = APPAREILS.filter((t) => UNITS[t].era <= p.era && formable(S.o, t, b.t, p.era) && UF(t, p.era, p.f).atk).sort((x, y) => n(x) - n(y)); for (const t of L) if (spare(S.cost(p, 'u', t)) && S.train(b, t) === 'ok') break;
  }
  const foes = S.players.filter((q) => q.alive && S.foe(q.i, me)); if (!foes.length || S.enPaix()) { if (A.raid) A.raid = null; return aiRentre(S, aile.filter((u) => u.ord.k === 'idle' && !u.gar), bases); }
  // défense : des avions ennemis ou une attaque près de la capitale
  if (p.alarm && S.t - p.alarm < 5 && MM.hypot(p.ax - home.x, p.az - home.z) < 26) { const L = aile.filter((u) => libre(u) && sante(u) > 0.4); if (L.length) S.order(L.map((u) => u.id), { k: 'amove', x: p.ax, z: p.az }); }
  // abîmé ou désœuvré : il rentre se faire réparer
  const R = A.raid; if (R) {
    const L = aile.filter((u) => R.ids.includes(u.id)), T = L.filter((u) => sante(u) < 0.35 && !u.gar && u.ord.k !== 'gare'); aiRentre(S, T, bases); const vifs = L.filter((u) => sante(u) >= 0.35);
    if (!vifs.length || S.t > R.fin) { aiRentre(S, vifs.filter((u) => !u.gar), bases); A.raid = null; }
    else { const r = vifs.filter((u) => libre(u) && !u.gar); if (r.length) { const c = aiCibleAir(S, me, r[0], [R.o], 18); if (c) S.order(r.map((u) => u.id), { k: 'atk', id: c.id }); else { aiRentre(S, r, bases); R.fin = Math.min(R.fin, S.t + 20); } } }
  } else aiRentre(S, aile.filter((u) => u.ord.k === 'idle' && !u.gar), bases);
  if (A.airN === undefined) A.airN = S.t + Math.min(150, G.t * 0.6);
  const prets = aile.filter((u) => libre(u) && sante(u) > 0.8);
  if (!A.raid && S.t > A.airN && prets.length >= Math.min(2, G.n) && (prets.length >= Math.ceil(G.n * 0.6) || S.t > A.airN + G.t * 0.5)) {
    const f = foes.reduce((a, b) => (MM.hypot(W.starts[b.i].x - home.x, W.starts[b.i].z - home.z) < MM.hypot(W.starts[a.i].x - home.x, W.starts[a.i].z - home.z) ? b : a)), c = aiCibleAir(S, me, prets[0], [f.i], 1e9) || aiCibleAir(S, me, prets[0], foes.map((q) => q.i), 1e9);
    if (c) { const L = prets.slice(0, G.n), d = MM.hypot(c.x - L[0].x, c.z - L[0].z); S.order(L.map((u) => u.id), { k: 'atk', id: c.id }); A.raid = { ids: L.map((u) => u.id), o: c.o, fin: S.t + 45 + d / 2 }; A.airN = S.t + G.t; S.ev.push({ k: 'raid', o: me, v: c.o, n: L.length }); }
  }
  // un missile de croisière de temps en temps, aux trois niveaux les plus durs
  if (!G.m || S.t < (A.misN || 0)) return; const L = U.filter((u) => S.croiseur(u)); if (!L.length) return; if (A.misN === undefined) { A.misN = S.t + G.m * 0.5; return; }
  const tir = L.filter((u) => S.tirPret(u)); if (!tir.length) { const u = L.find((q) => !(q.mt > S.t) && !S.missiles(q)); if (u && spare(S.prixMissile())) S.armer(u); return; }
  for (const u of tir) { const c = aiCibleAir(S, me, u, foes.map((q) => q.i), S.rayonCrois() - 1, true); if (c && S.croisiere(u, c.x, c.z, c) === 'ok') { A.misN = S.t + G.m; return; } }
}
function aiRentre(S, L, bases) { for (const u of L) if (bases.length) S.ranger([u], bases.reduce((a, b) => (MM.hypot(b.x - u.x, b.z - u.z) < MM.hypot(a.x - u.x, a.z - u.z) ? b : a))); }
const PRIX_CIBLE = { aerodrome: 16, basemil: 12, siege: 10, solair: 4, radarfixe: 10, armes: 6, haras: 6, tir: 6, marche: 5, halle: 4, portmil: 10, centrale: 10 };
function aiCibleAir(S, me, u, qui, r, missile) { // ce qui vaut le coup et que peu de batteries protègent
  const D = []; if (!missile) { for (const b of S.blds.values()) if (b.p >= 1 && S.foe(b.o, me) && (b.t === 'solair' || (DEFENSE_AIR.includes(b.t) && S.players[b.o].era > 5))) D.push([b.x, b.z, b.t === 'solair' ? 12 : 7]); for (const q of S.units.values()) if (UNITS[q.t].ciel && S.foe(q.o, me)) D.push([q.x, q.z, 10]); }
  let best = null, bs = 1e9; for (const b of S.blds.values()) { const T = BUILDINGS[b.t]; if (!qui.includes(b.o) || !S.foe(b.o, me) || T.wall || T.gate || T.flat) continue; const d = MM.hypot(b.x - u.x, b.z - u.z); if (d > r) continue; let s = d * 0.5 - (PRIX_CIBLE[b.t] || (BUILDINGS[b.t].cle ? 12 : 0)); for (const q of D) if (MM.hypot(q[0] - b.x, q[1] - b.z) < 11) s += q[2]; if (s < bs) { bs = s; best = b; } } return best;
}
