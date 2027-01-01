/* European Empire — veines profondes : une fois les « Mines profondes » développées, les zones d'or et de pierre deviennent des emplacements de mine, qui ne s'épuisent plus.
   Chaque zone suit le centre le plus proche : elle change quand ce peuple a la recherche ; tout le monde peut ensuite y bâtir. Une zone déjà vidée revit, le filon continue dessous.
   La pierre a sa propre mine, « minepierre ». Actif dans les parties v >= V_VEINES (o.sve pour une partie solo reprise). À charger après gisements, avant ai. */
'use strict';
const V_VEINES = 49, PAYS_VEINE = 50; // au-delà de 50 cases de tout centre, la zone reste telle quelle
Object.assign(BUILDINGS, { minepierre: { name: 'Mine de pierre', size: 2, era: 5, cost: { wood: 120, gold: 40 }, time: 26, hp: 1000, los: 5, h: 2.4, cle: 'stone', gar: 1, desc: 'Sur une ancienne zone de pierre, quand les mines profondes sont développées. Jusqu’à 5 villageois y taillent la pierre sans arrêt, à l’abri.' } });
BNAME.minepierre = Array(8).fill('Mine de pierre'); MINE.stone = 'minepierre'; CLE_FIN.stone = 7; DU.stone = 'de pierre'; PAR_MINEUR.minepierre = 0.3; MINES_FOND.minepierre = 1;
TECHS.foragemine.desc = 'Forage : des foreuses à vapeur creusent sous les mines de surface. Production de toutes tes mines +50 %. Les zones d’or et de pierre de ton pays deviennent des emplacements de mine, qui ne s’épuisent jamais.';
{
  const P = Sim.prototype, avant = {}; for (const k of ['canPlace', 'debit', 'tickCles']) avant[k] = P[k];
  Object.defineProperty(P, 'veineux', { get() { return this.petr && this.prof && (this.o.v >= V_VEINES || !!this.o.sve); } });
  Object.assign(P, {
    canPlace(t, o, i, j, vue) { return t === 'minepierre' && !this.veineux ? false : avant.canPlace.call(this, t, o, i, j, vue); },
    debit(b) { const d = avant.debit.call(this, b); return b.t === 'minepierre' ? d * (this.players[b.o].mods.g_stone || 1) : d; },
    ajouteVeine(i, j, c) { const w = this.world, gros = c.endsWith('+') ? 1 : 0, s = { cle: c.replace('+', ''), i, j, x: i + 1, z: j + 1, gros, neuf: 1, veine: 1, n: w.sites.length }; w.sites.push(s); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) w.siteAt[(j + b) * w.n + i + a] = w.sites.length; return s; },
    zonesMine() { // les zones d'or et de pierre de la carte, telles qu'elles étaient au départ
      if (this._zm) return this._zm; const Z = [], R = this.world.res.filter((r) => r && (r.kind === 'gold' || r.kind === 'stone')), vu = new Set();
      for (const r of R) { if (vu.has(r)) continue; const L = [r]; vu.add(r); for (let q = 0; q < L.length; q++) for (const s of R) if (!vu.has(s) && s.kind === r.kind && MM.hypot(s.x - L[q].x, s.z - L[q].z) < 2.9) { vu.add(s); L.push(s); } let x = 0, z = 0; for (const s of L) { x += s.x; z += s.z; } Z.push({ n: Z.length, cle: r.kind, L, x: x / L.length, z: z / L.length, fait: 0 }); } return (this._zm = Z);
    },
    placeVeine(q) { // le terrain de la zone, sinon juste à côté ; les blocs de la zone elle-même ne gênent pas
      const w = this.world, n = w.n, A = new Set(q.L.map((r) => r.id)); let best = null, bd = 1e9; const ci = Math.round(q.x - 1), cj = Math.round(q.z - 1);
      for (let j = cj - 7; j <= cj + 7; j++) for (let i = ci - 7; i <= ci + 7; i++) { const d = MM.hypot(i - ci, j - cj); if (d >= bd || i < 3 || j < 3 || i > n - 5 || j > n - 5) continue; let ok = true, lo = 99, hi = -99; for (let b = -1; b < 3 && ok; b++) for (let a = -1; a < 3; a++) { const k = (j + b) * n + i + a, dans = a >= 0 && a < 2 && b >= 0 && b < 2, r = w.resAt[k]; if (w.water[k] || w.occ[k] || (w.fleuve && w.fleuve[k]) || (dans && (w.siteAt[k] || (r ? !A.has(r) : w.solid[k])))) { ok = false; break; } if (dans) { const h = w.height(i + a + 0.5, j + b + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
        if (!ok || hi - lo > 0.9) continue; for (const c of w.cairns) if (MM.hypot(c.x - i - 1, c.z - j - 1) < 3.5) { ok = false; break; } if (ok) { bd = d; best = [i, j]; } } return best;
    },
    creuseVeines() {
      const T = this.players.map((p) => p.alive && p.tech.foragemine === 2); if (!T.includes(true)) return; const H = [...this.blds.values()].filter((b) => b.t === 'halle' && b.p >= 1 && this.players[b.o].alive), N = {}; if (!H.length) return;
      for (const q of this.zonesMine()) {
        if (q.fait) continue; let h = null, bd = PAYS_VEINE; for (const b of H) { const d = MM.hypot(b.x - q.x, b.z - q.z); if (d < bd || (d === bd && h && b.id < h.id)) { bd = d; h = b; } } if (!h || !T[h.o]) continue;
        if ((this.forees || []).some((f) => f[3] === q.n)) { q.fait = 1; continue; } // déjà changée avant une reprise
        const c = this.placeVeine(q); if (!c) continue; q.fait = 1; for (const r of q.L) if (r.amt > 0) { this.world.removeRes(r); this.ev.push({ k: 'deplete', r, x: r.x, z: r.z }); } const e = [c[0], c[1], q.cle + (q.L.length > 7 ? '+' : ''), q.n]; (this.forees = this.forees || []).push(e); const s = this.ajouteVeine(...e), m = (N[h.o] = N[h.o] || { k: 'veines', o: h.o, gold: 0, stone: 0, d: 1e9 }); m[q.cle]++; if (bd < m.d) { m.d = bd; m.x = s.x; m.z = s.z; }
      }
      for (const o in N) if (this.t > 2) this.ev.push(N[o]);
    },
    tickCles() { avant.tickCles.call(this); if (this.veineux && this.tickN % 100 === 0) this.creuseVeines(); },
  });
}
{ const f = aiMines; aiMines = function (S, p, B, work, home, wips, equipe, envoie) { // l'ordinateur ouvre une mine de pierre et jusqu'à trois mines d'or
  f(S, p, B, work, home, wips, equipe, envoie); if (!S.veineux || p.tech.foragemine !== 2 || wips > 1) return; const A = p.a, N = (t) => B.filter((b) => b.t === t).length, wk = Math.min(1, DIFF[S.o.diff].workers[7] / 38), t = work.length < 10 * wk ? '' : N('mineor') < 2 ? 'mineor' : !N('minepierre') ? 'minepierre' : N('mineor') < 3 && work.length > 24 * wk ? 'mineor' : '';
  if (!t || S.t <= (A.veB || 0) || !S.can(p, S.cost(p, 'b', t))) return; A.veB = S.t + 8; let best = null, bd = 40; for (const s of S.world.sites) { if (s.cle !== BUILDINGS[t].cle) continue; const d = MM.hypot(s.x - home.x, s.z - home.z); if (d >= bd || !S.canPlace(t, p.i, s.i, s.j)) continue; let sur = true; for (const e of S.blds.values()) if (e.o !== p.i && MM.hypot(e.x - s.x, e.z - s.z) < 10) { sur = false; break; } if (sur) { bd = d; best = s; } }
  if (best) { const us = equipe(best.x, best.z, 2), b = us.length && S.place(p.i, t, best.i, best.j, null); if (b && b.id) envoie(us, b); }
}; }
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.petr && S.o.v < V_VEINES) S.o.sve = 1; return S; }; } // sauvegardes solo
