/* European Empire — mines à garnison : or, fer et uranium sortent de terre sans arrêt tant que des villageois y travaillent, cinq au plus.
   Une mine vide ne produit rien. Les mineurs sont à l'abri ; si la mine tombe, ils en ressortent. L'uranium nourrit les centrales nucléaires.
   Actif dans les parties v >= 21. À charger après energie, avant ai. */
'use strict';
const PLACES_MINE = 5, NUCLEAIRE = (f) => !NOMS_ROUE[f];
Object.assign(BUILDINGS, {
  mineor: { name: 'Mine d’or', size: 2, era: 1, cost: { wood: 120, stone: 40 }, time: 26, hp: 900, los: 5, h: 2.4, cle: 'gold', gar: 1, desc: 'Sur un gisement d’or, qui ne s’épuise jamais. Envoies-y jusqu’à 5 villageois : chaque mineur donne de l’or sans arrêt, à l’abri.' },
  mineuranium: { name: 'Mine d’uranium', size: 2, era: 7, cost: { wood: 120, stone: 150, gold: 150 }, time: 34, hp: 1200, los: 5, h: 2.6, cle: 'uranium', gar: 1, desc: 'Sur un gisement d’uranium, avec jusqu’à 5 mineurs. Sans uranium, une centrale nucléaire n’alimente que 12 bâtiments au lieu de 24.' },
});
BNAME.mineor = ['Mine d’or', 'Puits d’or', 'Mine d’or', 'Mine d’or', 'Mine d’or', 'Mine d’or', 'Mine d’or', 'Mine d’or'];
MINE.gold = 'mineor'; MINE.uranium = 'mineuranium'; CLE_FIN.gold = CLE_FIN.uranium = 7; DU.gold = 'd’or'; DU.uranium = 'd’uranium'; RES_NAME.uranium = 'Uranium';
const PAR_MINEUR = { minefer: 0.24, mineor: 0.34, mineuranium: 0.05 }, FAIM_CENTRALE = 0.1; // par seconde ; une mine pleine nourrit deux centrales

World.prototype.filons = function () { // or et uranium : un gisement près de chaque camp, de gros au loin
  const n = this.n, S = this.sites, rng = new Rng((this.o.seed ^ 0x3b9d25f) >>> 0), W = this.water, zones = this.starts.map((s) => this.zoneAt(s.x, s.z + 3));
  const bon = (i, j, e, zs) => {
    if (i < 3 || j < 3 || i > n - 5 || j > n - 5) return false; for (const s of S) if (MM.hypot(s.x - i - 1, s.z - j - 1) < e) return false; for (const s of this.starts) if (MM.hypot(s.x - i - 1, s.z - j - 1) < 7) return false; for (const c of this.cairns) if (MM.hypot(c.x - i - 1, c.z - j - 1) < 4.5) return false;
    let lo = 99, hi = -99; for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) { const k = (j + b) * n + i + a, dans = a >= 0 && a < 2 && b >= 0 && b < 2; if (W[k] || (dans && (this.solid[k] || this.resAt[k]))) return false; if (dans) { const h = this.height(i + a + 0.5, j + b + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } } return hi - lo <= 0.8 && zs.includes(this.zoneAt(i + 1, j + 1));
  }, pose = (cle, q, gros) => { S.push({ cle, i: q[0], j: q[1], x: q[0] + 1, z: q[1] + 1, gros }); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) this.siteAt[(q[1] + b) * n + q[0] + a] = S.length; };
  this.starts.forEach((s, w) => { for (const [cle, but] of [['gold', 11], ['uranium', 18]]) { let best = null, bs = 1e9; for (let t = 0; t < 600; t++) { const a = rng.range(0, 6.283), r = rng.range(8, 30), i = Math.round(s.x + MM.cos(a) * r - 1), j = Math.round(s.z + MM.sin(a) * r - 1), d = Math.abs(r - but); if (d < bs && bon(i, j, 3.2, [zones[w]])) { bs = d; best = [i, j]; } } if (best) pose(cle, best, 0); } });
  for (let q = 0; q < Math.max(1, Math.round(this.starts.length * 0.5)); q++) for (const cle of ['gold', 'uranium']) { let best = null, bs = -1; for (let t = 0; t < 140; t++) { const i = rng.int(4, n - 6), j = rng.int(4, n - 6); let d = 1e9; for (const s of this.starts) d = Math.min(d, MM.hypot(i + 1 - s.x, j + 1 - s.z)); if (d < 17 || d <= bs || !bon(i, j, 5, zones)) continue; bs = d; best = [i, j]; } if (best) pose(cle, best, 1); }
};
{
  const P = Sim.prototype, avant = {}; for (const k of ['canPlace', 'debit', 'fournit', 'tickCles', 'kill', 'promote', 'makePlayer', 'afterBuild', 'connu', 'place']) avant[k] = P[k];
  const aNous = (S, t, o) => t === 'mineor' || (t === 'mineuranium' && NUCLEAIRE(S.players[o].f));
  Object.assign(P, {
    makePlayer(f, i) { const p = avant.makePlayer.call(this, f, i); if (this.petr) p.uranium = 0; return p; },
    connu(s, o = this.human) { return s.cle === 'uranium' && o >= 0 ? this.players[o].era >= 6 && NUCLEAIRE(this.players[o].f) : avant.connu.call(this, s, o); },
    canPlace(t, o, i, j, vue) { return (t === 'mineor' || t === 'mineuranium') && (!this.petr || !aNous(this, t, o)) ? false : avant.canPlace.call(this, t, o, i, j, vue); },
    place(o, t, i, j, ids) { return (t === 'mineor' || t === 'mineuranium') && !this.petr ? null : avant.place.call(this, o, t, i, j, ids); },
    /* ---- garnison : b.gar, les villageois au fond ---- */
    garnison(b) { return this.petr && b.p >= 1 && !!PAR_MINEUR[b.t]; },
    mineurs(b) { return b.gar ? b.gar.length : 0; },
    enRoute(b) { let n = 0; for (const u of this.units.values()) if (u.o === b.o && u.ord.k === 'garnir' && u.ord.id === b.id) n++; return n; },
    libres(b) { return Math.max(0, PLACES_MINE - this.mineurs(b) - this.enRoute(b)); },
    envoieMine(us, b) { let n = this.libres(b); for (const u of us) { if (n <= 0) break; if (u.ord.k === 'garnir' && u.ord.id === b.id) continue; this.give(u, { k: 'garnir', id: b.id }); n--; } },
    appelle(b, k) { // les plus proches viennent : d'abord ceux qui n'ont rien à faire
      if (!this.garnison(b)) return 0; const n = Math.min(k, this.libres(b)), L = [...this.units.values()].filter((u) => u.o === b.o && u.t === 'colon' && ['idle', 'gather', 'farm'].includes(u.ord.k)).map((u) => [MM.hypot(u.x - b.x, u.z - b.z) + (u.ord.k === 'idle' ? 0 : 40) + (u.ret || u.carry > 4 ? 8 : 0), u]).sort((a, c) => a[0] - c[0] || a[1].id - c[1].id).slice(0, n); this.envoieMine(L.map((q) => q[1]), b); return L.length;
    },
    garnir(u, o, st) {
      const b = this.blds.get(o.id); if (!b || b.o !== u.o || !this.garnison(b) || this.mineurs(b) >= PLACES_MINE) { this.done(u); return; } if (!this.approach(u, b, st)) { if (u.fail > 5) this.done(u); return; }
      if (u.carry > 0) { const p = this.players[u.o]; p[u.ct] += u.carry * p.mods.eco; u.carry = 0; } u.ord = { k: 'idle' }; u.next = null; u.path = null; u.req = null; u.act = 0; u.ret = 0; (b.gar = b.gar || []).push(u); this.units.delete(u.id); this.ev.push({ k: 'descend', o: u.o, x: b.x, z: b.z, id: b.id });
    },
    sortir(b, k = PLACES_MINE) { const L = b.gar || []; let n = 0; while (L.length && n < k) { const u = L.pop(), s = this.freeSpot(b, b.rx ?? b.x + n * 0.6, b.rz ?? b.z + 5); u.x = u.px = s[0]; u.z = u.pz = s[1]; u.ord = { k: 'idle' }; u.path = null; u.stuck = 0; this.units.set(u.id, u); n++; } if (!L.length) delete b.gar; return n; },
    kill(e, src) { if (!e.u && e.gar) { const L = e.gar, vivant = this.players[e.o].alive; delete e.gar; avant.kill.call(this, e, src); L.forEach((u, i) => { u.x = u.px = e.i + 0.5 + (i % 2); u.z = u.pz = e.j + 0.5 + ((i >> 1) % 2); u.ord = { k: 'idle' }; u.path = null; this.units.set(u.id, u); if (!vivant) this.kill(u, null); }); return; } return avant.kill.call(this, e, src); },
    promote(p, era) { const L = []; if (this.petr) for (const b of this.blds.values()) if (b.o === p.i && b.gar) for (const u of b.gar) L.push([u, u.hp / this.maxHp(u)]); avant.promote.call(this, p, era); for (const [u, q] of L) { u.e = era; u.hp = q * this.maxHp(u); } },
    afterBuild(u, o, b) { if (b && !o.back && !(u.next && u.next.length) && this.garnison(b) && b.o === u.o && this.libres(b) > 0) return this.set(u, { k: 'garnir', id: b.id }); return avant.afterBuild.call(this, u, o, b); }, // les bâtisseurs descendent aussitôt au travail
    /* ---- production ---- */
    debit(b) { if (!this.petr || !PAR_MINEUR[b.t]) return avant.debit.call(this, b); const s = this.siteDe(b), m = this.players[b.o].mods; return this.mineurs(b) * PAR_MINEUR[b.t] * (s && s.gros ? 1.5 : 1) * m.eco * (b.t === 'mineor' ? m.g_gold : 1); },
    nucleaire(b) { return b.t === 'roue' && b.niv === 7 && NUCLEAIRE(this.players[b.o].f); },
    fournit(b) { if (b.t === 'roue' && b.niv === 7) return this.nucleaire(b) ? (this.players[b.o].uranium > 0 ? 24 : 12) : 18; return avant.fournit.call(this, b); },
    tickCles() { avant.tickCles.call(this); if (!this.petr) return; for (const b of this.blds.values()) if (b.p >= 1 && this.nucleaire(b)) { const p = this.players[b.o]; p.uranium = Math.max(0, p.uranium - FAIM_CENTRALE); } },
  });
}
function aiMines(S, p, B, work, home, wips, equipe, envoie) { // une mine d'or tôt, l'uranium pour le nucléaire, et des mineurs au fond
  const me = p.i, A = p.a, wk = Math.min(1, DIFF[S.o.diff].workers[7] / 38), N = (t) => B.filter((b) => b.t === t).length;
  const veut = p.era >= 7 && NUCLEAIRE(p.f) && B.some((b) => S.nucleaire(b)) && !N('mineuranium') ? 'mineuranium' : p.era >= 2 && !N('mineor') && work.length >= 16 * wk && wips < 2 ? 'mineor' : '';
  if (veut && S.t > (A.minB || 0) && S.can(p, S.cost(p, 'b', veut))) { A.minB = S.t + 8; let best = null, bd = 40; for (const s of S.world.sites) { if (s.cle !== BUILDINGS[veut].cle) continue; const d = MM.hypot(s.x - home.x, s.z - home.z); if (d >= bd || !S.canPlace(veut, me, s.i, s.j)) continue; let sur = true; for (const e of S.blds.values()) if (e.o !== me && MM.hypot(e.x - s.x, e.z - s.z) < 10) { sur = false; break; } if (sur) { bd = d; best = s; } } if (best) { const us = equipe(best.x, best.z, 2), b = us.length && S.place(me, veut, best.i, best.j, null); if (b && b.id) envoie(us, b); } }
  if (work.length > 9 * wk) for (const b of B) if (S.garnison(b)) { const k = b.t === 'minefer' ? (p.fer > 500 ? 1 : 4) : b.t === 'mineuranium' ? 5 : work.length > 18 * wk ? 5 : 3, n = S.mineurs(b); if (n + S.enRoute(b) < k) { S.appelle(b, 1); break; } if (n > k) { S.sortir(b, n - k); break; } }
}
