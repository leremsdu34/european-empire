/* European Empire — routes aériennes : un avion-cargo peut être abattu (parties v >= V_CIEL ; une partie solo plus ancienne le reçoit à la reprise, o.cl).
   En guerre, la défense antiaérienne ennemie tire d'elle-même sur ceux qui passent à sa portée ; des chasseurs peuvent aussi les prendre en chasse (ordre 'chasse' { r, c }).
   Un convoi touché : c.pv, vie restante ; c.im : tirs en vol [instant, force, joueur]. La cargaison est perdue pour tous. À charger après commerce_raids et escorte, avant ordres. */
'use strict';
const V_CIEL = 53;
const CIEL = { vitesse: 4.6, arm: 2, haut: 0.9 }; // cases par seconde ; cuirasse ; altitude à partir de laquelle on peut le viser
const volConvoi = (c, t) => Math.min(c.l, c.s + Math.max(0, t - c.ts) * allure(c)); // distance parcourue à l'instant t
const altConvoi = (c, s) => { const k = clamp(Math.min(s, c.l - s) / 9, 0, 1); return 0.05 + 3.2 * k * k * (3 - 2 * k); };
const contreAvion = (S, e) => { const d = e.u ? UD(e) : BUILDINGS[e.t]; return !d.atk || d.onlyBld || d.sm || d.cls === 'work' ? 0 : coefDe(S, armeDe(S, e), 'avion'); };
const intercepteur = (S, u) => UD(u).cls === 'air' && contreAvion(S, u) > 0;
{
  const P = Sim.prototype, { departRoute, tickUnit, tick } = P;
  Object.defineProperty(P, 'cielOk', { get() { return this.raidsOk && (this.o.v >= V_CIEL || !!this.o.cl); } });
  Object.assign(P, {
    departRoute(r) { const n = r.cv.length; departRoute.call(this, r); if (this.cielOk && r.tp === 'air' && r.cv.length > n) r.cv[r.cv.length - 1].v = CIEL.vitesse; },
    tick(...a) { const q = tick.apply(this, a); if (this.accords && this.cielOk) this.tickCiel(); return q; },
    tickCiel() {
      for (const r of this.accords) if (r.tp === 'air' && r.cv.length) {
        for (const c of r.cv) if (c.im) { const L = c.im; c.im = L.filter((m) => m[0] > this.t); for (const m of L) if (m[0] <= this.t && !c.out) this.toucheConvoi(r, c, m[1], m[2]); }
        if (r.cv.some((c) => c.out)) r.cv = r.cv.filter((c) => !c.out); if (this.tickN % 10 === 0) for (const c of r.cv) this.dca(r, c);
      }
    },
    dca(r, c) { // tout ce qui défend le ciel chez l'ennemi, sans ordre
      const s = volConvoi(c, this.t); if (altConvoi(c, s) < CIEL.haut) return; const [x, z] = posConvoi(c, s), L = [], ennemi = (o) => this.foe(o, r.a) || this.foe(o, r.b);
      for (const b of this.blds.values()) if (b.p >= 1 && BUILDINGS[b.t].atk && ennemi(b.o)) L.push(b); this.near(x, z, 24, (u) => { if (ennemi(u.o) && u.hp > 0 && !u.gar && !u.act && !(u.cd > 0) && (u.ord.k === 'idle' || u.ord.k === 'escorte')) L.push(u); });
      for (const e of L) if (!(e.ca > this.t) && contreAvion(this, e) && MM.hypot(e.x - x, e.z - z) <= this.stats(e).range + (e.u ? 0 : e.s / 2)) this.tireConvoi(e, r, c);
    },
    tireConvoi(e, r, c) {
      const d = e.u ? UD(e) : BUILDINGS[e.t], st = this.stats(e), q = volConvoi(c, this.t), [x0, z0] = posConvoi(c, q), T = clamp(MM.hypot(x0 - e.x, z0 - e.z) / 14, 0.15, 1.2), s = volConvoi(c, this.t + T), [x, z] = posConvoi(c, s);
      e.ca = this.t + d.rate; if (e.u) { e.cd = d.rate; e.swing = this.t; if (e.mun) e.mun--; this.face(e, { x, z, u: 1 }); }
      this.shots.push({ id: this.nextId++, k: 'rocket', x: e.x, z: e.z, y: e.u ? (d.cls === 'air' ? 3 : 0.6) : d.h * 0.85, tx: x, tz: z, tid: 0, sid: e.id, so: e.o, sx: e.x, sz: e.z, t: 0, T, atk: 0, cls: d.cls || 'bld', splash: 0, haut: altConvoi(c, s) }); this.ev.push({ k: 'shoot', p: 'rocket', x: e.x, z: e.z, tx: x, tz: z, y: 0.5, big: true, id: e.id, fl: 0 });
      const k = st.atk * contreAvion(this, e), f = Math.max(k * 0.2, k - CIEL.arm) * this.rapport(e.o, r.a); (c.im = c.im || []).push([this.t + T, f, e.o]); if (!c.vis) { c.vis = 1; const [X, Z] = [x0, z0]; this.ev.push({ k: 'route', f: 'vise', r, par: e.o, x: X, z: Z }); }
    },
    toucheConvoi(r, c, f, o) {
      if (c.pv === undefined) c.pv = UF('cargo', 7, this.players[r.a].f).hp; c.pv -= f; if (c.pv > 0) return; c.out = 1; const s = volConvoi(c, this.t), [x, z] = posConvoi(c, s); this.players[o].st.kills++; this.ev.push({ k: 'route', f: 'abattu', r, par: o, w: c.w, res: c.wr, x, z, h: altConvoi(c, s) });
    },
    tickUnit(u) { tickUnit.call(this, u); if (u.ord.k === 'chasse' && u.hp > 0 && !u.gar && this.units.has(u.id)) this.chasser(u); },
    chasser(u) { // un chasseur se porte à la rencontre de l'avion, tire, puis rentre
      const o = u.ord, r = (this.accords || []).find((q) => q.id === o.r), c = r && r.cv.find((q) => q.id === o.c); u.act = 0;
      if (!c || !intercepteur(this, u) || refusRaid(this, u.o, r)) { const b = !(u.next && u.next.length) && !UNITS[u.t].pont && this.baseProche(u, 1e9); if (b) this.set(u, { k: 'gare', id: b.id }); else this.done(u); return; }
      const st = this.stats(u), s = volConvoi(c, this.t), [x, z] = posConvoi(c, s), D = MM.hypot(x - u.x, z - u.z); if (D <= st.range && altConvoi(c, s) >= CIEL.haut) { this.face(u, { x, z, u: 1 }); u.act = 1; if (!(u.cd > 0)) this.tireConvoi(u, r, c); if (D < st.range * 0.6) return; }
      const [X, Z] = posConvoi(c, Math.min(c.l, s + Math.min(6, D / st.speed) * allure(c))); u.path = [[X, Z]]; u.path.ok = true; u.pi = 0; this.step(u, st.speed);
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_CIEL) S.o.cl = 1; return S; }; // sauvegardes solo
  /* ordinateur en guerre : deux chasseurs au repos contre un avion-cargo ennemi */
  const pense = dipThink;
  dipThink = function (S, p) {
    pense(S, p); if (!S.cielOk || p.garde || S.o.essai || !S.accords || !DIFF[S.o.diff].attaque || S.t < (p.ciT || 0)) return; p.ciT = S.t + 75; let b = null, bd = 60;
    const A = [...S.units.values()].filter((u) => u.o === p.i && u.ord.k === 'idle' && u.t === 'chasseur' && u.hp > S.maxHp(u) * 0.7); if (!A.length) return; for (const r of S.accords) if (r.tp === 'air' && !refusRaid(S, p.i, r)) for (const c of r.cv) { const [x, z] = posConvoi(c, c.s), d = MM.hypot(x - A[0].x, z - A[0].z); if (d < bd) { bd = d; b = [r, c]; } } if (b) for (const u of A.slice(0, 2)) S.give(u, { k: 'chasse', r: b[0].id, c: b[1].id });
  };
}
