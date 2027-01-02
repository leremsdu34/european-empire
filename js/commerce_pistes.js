/* European Empire — routes commerciales, suite : chemins prévus dès le début de la partie, et péages (parties v >= V_PISTE ; une partie solo plus ancienne les reçoit à la reprise, o.spi).
   S.pistes : un chemin par couple de pays que la terre relie, { a, b, P, t } avec a < b et P de a vers b (P nul : aucun passage). Une route de terre ou de fer signée plus tard le suit.
   S.peages : { o, a, b, t, x, z, non, dec, g, n, r } : o prélève t % de chaque convoi entre a et b au point x, z. non : joueurs qui refusent ; dec : choix des ordinateurs ; g : recettes ; n : passages payés ; r : passages en force.
   À charger après commerce_raids, avant ordres. */
'use strict';
const V_PISTE = 57;
const PEAGE = { portee: 14, taux: [0, 10, 20, 30], bout: 8, ecart: 3, tort: 7 }; // portee : cases entre un bâtiment et le chemin ; bout : pas de péage aux portes des deux pays
{
  const P = Sim.prototype, avant = {}; for (const k of ['trajet', 'tickHeurts', 'tickRoutes', 'canPlace', 'save']) avant[k] = P[k];
  const masques = new WeakMap(); // cases sous les chemins prévus : se déduit de S.pistes, ne voyage jamais
  Object.defineProperty(P, 'pistesOk', { get() { return this.raidsOk && (this.o.v >= V_PISTE || !!this.o.spi); } });
  Object.assign(P, {
    piste(a, b) { return (this.pistes || []).find((q) => q.a === Math.min(a, b) && q.b === Math.max(a, b)); },
    tracePiste(q) { // d'un centre (ou marché) à l'autre, ponts compris : le même chemin servira à la charrette et au train
      const r = { a: q.a, b: q.b, tp: 'terre' }; q.t = this.t; masques.delete(this); q.P = typeof this.escales(q.a, q.b, 'terre') === 'string' ? null : this.avecPonts(() => avant.trajet.call(this, r)) || avant.trajet.call(this, r);
    },
    pistesTick() { // une fois par seconde
      if (!this.pistes) { this.pistes = []; for (const p of this.players) for (const q of this.players) if (p.i < q.i && p.alive && q.alive) this.pistes.push({ a: p.i, b: q.i, P: null, t: -99 }); for (const q of this.pistes) this.tracePiste(q); }
      const L = this.pistes; if (!L.length) return; if (L.some((q) => !this.players[q.a].alive || !this.players[q.b].alive)) { this.pistes = L.filter((q) => this.players[q.a].alive && this.players[q.b].alive); masques.delete(this); }
      const q = this.pistes[Math.floor(this.t) % (this.pistes.length || 1)]; if (q && this.t - q.t > (q.P ? 15 : 60) && !(q.P && this.voieLibre(q))) this.tracePiste(q); // bâti dessus, ou centre déplacé : il contourne
      if (this.peages && Math.floor(this.t) % 5 === 0) this.peages = this.peages.filter((g) => { const v = this.players[g.o].alive && this.passage(g.o, g.a, g.b); if (v) { if (MM.hypot(v.x - g.x, v.z - g.z) > 2) { g.x = v.x; g.z = v.z; } return true; } if (this.players[g.o].alive) this.ev.push({ k: 'route', f: 'peage', q: 'perdu', g }); return false; });
    },
    tickHeurts() { if (this.pistesOk && !this.o.essai) this.pistesTick(); avant.tickHeurts.call(this); },
    trajet(r) {
      if (!this.pistesOk || !routeSol(r) || (r.P && this.voieLibre(r))) return avant.trajet.call(this, r); const q = this.piste(r.a, r.b); if (!q || typeof this.escales(r.a, r.b, r.tp) === 'string') return avant.trajet.call(this, r);
      if (!q.P || !this.voieLibre(q)) this.tracePiste(q); if (!q.P) return avant.trajet.call(this, r); return r.a === q.a ? q.P.slice() : q.P.slice().reverse();
    },
    canPlace(t, o, i, j, vue) { // un ordinateur ne bâtit pas en travers des chemins prévus
      if (!avant.canPlace.call(this, t, o, i, j, vue)) return false; if (vue || !this.pistes || !this.pistesOk || !this.players[o].ai || BUILDINGS[t].cle) return true;
      let M = masques.get(this); const n = this.n; if (!M) { M = new Uint8Array(n * n); masques.set(this, M); for (const q of this.pistes) if (q.P) { const l = longueur(q.P); let s = 0; for (let k = 1; k < q.P.length; k++) { const [x, z] = q.P[k - 1], dx = q.P[k][0] - x, dz = q.P[k][1] - z, L = MM.hypot(dx, dz), m = Math.max(1, Math.ceil(L / 0.4)); for (let e = 0; e <= m; e++) { const d = s + (L * e) / m; if (d < 4 || d > l - 4) continue; for (const [u, v] of [[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) M[Math.floor(z + (dz * e) / m + v) * n + Math.floor(x + (dx * e) / m + u)] = 1; } s += L; } } }
      const d = BUILDINGS[t].size; for (let b = 0; b < d; b++) for (let a = 0; a < d; a++) if (M[(j + b) * n + i + a]) return false; return true;
    },
    save() { const d = avant.save.call(this); if (this.pistes) d.pistes = this.pistes; if (this.peages) d.peages = this.peages; return d; },
    /* ---------- péages ---------- */
    passage(o, a, b) { // là où le chemin de a à b passe le plus près d'un bâtiment de o : { a, b, x, z, d, t }, ou null s'il passe trop loin
      const q = this.piste(a, b); if (!q || !q.P || o === q.a || o === q.b) return null; let m = null; for (const e of this.blds.values()) if (e.o === o && e.p >= 1 && !BUILDINGS[e.t].wall) { const v = surRoute(q.P, e.x, e.z); if (v.d <= PEAGE.portee && (!m || v.d < m.d)) m = { s: v.s, d: v.d, t: e.t, x: e.x, z: e.z }; } if (!m) return null;
      const l = longueur(q.P), W = this.world, B = PEAGE.bout; if (l < 2 * B + 2) return null; const s0 = clamp(m.s, B, l - B); for (let k = 0; k < 16; k++) { const s = s0 + (k & 1 ? 1 : -1) * ((k + 1) >> 1); if (s < B || s > l - B) continue; const [x, z] = posConvoi({ P: q.P, l, re: 0 }, s), c = Math.floor(z) * W.n + Math.floor(x); if (W.water[c] || W.solid[c] || (W.fleuve && W.fleuve[c]) || MM.hypot(x - m.x, z - m.z) > PEAGE.portee + 2) continue; return { a: q.a, b: q.b, x, z, d: m.d, t: m.t }; } return null;
    },
    passages(o) { return (this.pistes || []).map((q) => this.passage(o, q.a, q.b)).filter(Boolean); },
    peageLibre(o, a, b) { return this.rel[o][a] === 1 && this.rel[o][b] === 1; }, // un allié ne paie pas, un ennemi non plus
    posePeage(o, a, b, t) {
      const L = this.peages || (this.peages = []), g = L.find((q) => q.o === o && q.a === a && q.b === b), v = t ? this.passage(o, a, b) : null, de = g ? g.t : 0; if (t === de || (t && !v)) return 'no';
      for (const i of [a, b]) addOp(this, i, o, t > de ? -(t - de) / 4 : (de - t) / 8); if (!t) { this.peages = L.filter((q) => q !== g); this.ev.push({ k: 'route', f: 'peage', q: 'leve', g: { ...g } }); return 'ok'; }
      let h = g; if (h) { h.t = t; h.non = []; h.dec = {}; h.x = v.x; h.z = v.z; } else L.push((h = { o, a, b, t, x: v.x, z: v.z, non: [], dec: {}, g: {}, n: 0, r: 0 })); this.ev.push({ k: 'route', f: 'peage', q: 'pose', g: h, de }); return 'ok';
    },
    refusePeage(i, g) { // i fait-il passer ses convois sans payer ? L'ordinateur pèse le taux, son opinion et la force de celui qui demande
      if (!this.players[i].ai) return g.non.includes(i); if (g.dec[i] === undefined) { const f = (o) => { let n = 1; for (const u of this.units.values()) if (u.o === o && UD(u).atk && UD(u).cls !== 'work') n++; return n; }, op = this.players[i].op[g.o], L = leaderOf(this.players[i]); g.dec[i] = op + 60 - g.t * 2 - L.agress * 20 + (f(g.o) > f(i) * 1.5 ? 30 : 0) < 0 ? 1 : 0; } return !!g.dec[i];
    },
    tickRoutes() {
      if (!this.pistesOk || !this.peages || !this.peages.length) return avant.tickRoutes.call(this); const V = new Map(); for (const r of this.accords) if (routeSol(r)) for (const c of r.cv) V.set(c, [c.s, c.re]);
      avant.tickRoutes.call(this); for (const r of this.accords) if (routeSol(r)) for (const g of this.peages) {
        if (g.a !== Math.min(r.a, r.b) || g.b !== Math.max(r.a, r.b) || !this.peageLibre(g.o, g.a, g.b)) continue; for (const c of r.cv) { const q = V.get(c); if (!q || q[1] !== c.re) continue; const v = surRoute(c.P, g.x, g.z), d = c.re ? c.l - v.s : v.s; if (v.d > PEAGE.ecart || q[0] >= d || c.s < d) continue; this.encaisse(g, r, c, v); }
      }
    },
    encaisse(g, r, c, v) {
      const par = [g.a, g.b].find((i) => this.refusePeage(i, g)), e = { k: 'route', f: 'peage', g, r, x: v.x, z: v.z }; if (par !== undefined) { g.r++; incident(this, par, g.o, PEAGE.tort, v.x, v.z); this.ev.push({ ...e, q: 'force', par }); return; }
      const w = Math.floor((c.w * g.t) / 100); if (w <= 0) return; c.w -= w; const o = this.players[g.o], sert = RES.includes(c.wr) || cleUtile(o, c.wr), k = sert ? c.wr : 'gold', n = sert ? w : Math.max(1, Math.round((w * VALEUR[c.wr]) / VALEUR.gold)); // une matière qu'il n'utilise pas encore se paie en or
      o[k] += n; g.n++; g.g[k] = (g.g[k] || 0) + n; for (const i of [g.a, g.b]) addOp(this, i, g.o, -g.t / 60); this.ev.push({ ...e, q: 'paye', w: n, res: k });
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S) { if (a[0].pistes) S.pistes = a[0].pistes; if (a[0].peages) S.peages = a[0].peages; if (S.o.v < V_PISTE) S.o.spi = 1; } return S; }; // sauvegardes solo
  /* ordinateur : il fait payer les routes ouvertes qui longent ses terres, selon son caractère */
  const pense = dipThink;
  dipThink = function (S, p) {
    pense(S, p); if (!S.pistesOk || p.garde || S.o.essai || !S.pistes) return; if (p.pgT === undefined) p.pgT = S.t + 60 + p.i * 13; if (S.t < p.pgT) return; p.pgT = S.t + 70 + p.i * 3;
    const L = leaderOf(p), vif = (a, b) => routesDe(S, a).some((r) => routeSol(r) && (r.a === b || r.b === b)); for (const q of S.pistes) { if (!q.P || q.a === p.i || q.b === p.i) continue; const g = (S.peages || []).find((v) => v.o === p.i && v.a === q.a && v.b === q.b), ok = S.peageLibre(p.i, q.a, q.b) && vif(q.a, q.b); if (!ok && !g) continue;
      const op = Math.max(p.op[q.a], p.op[q.b]), t = !ok || L.greed < 0.4 || op > 50 ? 0 : L.greed > 0.6 && op < 15 ? 20 : 10; if (t !== (g ? g.t : 0) && (!t || S.passage(p.i, q.a, q.b))) S.posePeage(p.i, q.a, q.b, t); }
  };
}
