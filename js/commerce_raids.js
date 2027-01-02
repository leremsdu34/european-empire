/* European Empire — routes commerciales, suite : voies posées pour de bon, ponts, sabotage, pillage et réparation (parties v >= V_RAID ; une partie solo plus ancienne les reçoit à la reprise, o.sz).
   Une route de terre ou de fer garde son tracé. Des soldats peuvent la couper en un point : les convois s'arrêtent avant la brèche et aucun autre ne part.
   Des villageois de l'un des deux pays la réparent. Un convoi peut aussi être pris en chasse. r.br : brèches { id, x, z, s, n, par, t }, n de 0 (intacte) à 100 (coupée), ko : coupée.
   À charger après commerce, avant ordres. */
'use strict';
const V_RAID = 48;
const RAID = { portee: 2.6, force: 2, siege: 7, max: 12, refait: 9, delai: 300, pres: 7, pont: 6, cout: { terre: { wood: 30 }, rail: { wood: 60, gold: 30 } } };
const coupure = (r) => (r.br || []).find((b) => b.ko);
const routeSol = (r) => r.tp === 'terre' || r.tp === 'rail';
const longueur = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += MM.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
function surRoute(P, x, z) { // le point du tracé le plus proche : { x, z, s, d }
  let b = null, l = 0; for (let i = 1; i < P.length; i++) { const ax = P[i - 1][0], az = P[i - 1][1], dx = P[i][0] - ax, dz = P[i][1] - az, L = MM.hypot(dx, dz), t = L ? clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1) : 0, px = ax + dx * t, pz = az + dz * t, d = MM.hypot(px - x, pz - z); if (!b || d < b.d) b = { x: px, z: pz, s: l + L * t, d }; l += L; } return b;
}
/* o peut-il s'en prendre à cette route ? '' : oui ; sinon le motif */
function refusRaid(S, o, r) {
  if (!S.raidsOk || r.a === o || r.b === o) return 'C’est ta route'; if (S.rel[o][r.a] === 2 || S.rel[o][r.b] === 2) return 'Cette route est celle d’un allié'; if ((S.foe(o, r.a) || S.foe(o, r.b)) && (r.tp !== 'air' || S.cielOk)) return '';
  if (r.tp === 'air') return S.cielOk ? 'Il faut être en guerre avec l’un de ces deux pays pour abattre ses avions' : 'Ces avions sont hors d’atteinte'; return S.enPaix() ? 'La paix de départ vous lie encore' : S.heurtsOk ? '' : 'Tu es en paix avec ces deux pays';
}
const raidEnPaix = (S, o, r) => !S.foe(o, r.a) && !S.foe(o, r.b);
{
  const P = Sim.prototype, avant = {}; for (const k of ['trajet', 'departRoute', 'tickRoutes', 'tickUnit']) avant[k] = P[k];
  Object.defineProperty(P, 'raidsOk', { get() { return this.routesOk && (this.o.v >= V_RAID || !!this.o.sz); } });
  Object.assign(P, {
    /* passages où une voie peut franchir l'eau : de rive à rive, tout droit, une ligne sur quatre */
    passagesPont() {
      const W = this.world, n = W.n, F = W.fleuve, L = [], eau = (k) => W.solid[k] && (W.water[k] || (F && F[k])), terre = (k) => !W.solid[k] && !W.water[k] && !(F && F[k]);
      for (const [a, b] of [[1, n], [n, 1]]) for (let j = 2; j < n - 2; j += 4) for (let i = 1; i < n - 1; i++) {
        if (!eau(j * b + i * a) || !terre(j * b + (i - 1) * a)) continue; let e = i; while (e < n - 1 && e - i < RAID.pont && eau(j * b + e * a)) e++; if (terre(j * b + e * a)) for (let q = i; q < e; q++) L.push(j * b + q * a); i = e;
      } return L;
    },
    trajet(r) {
      if (!this.raidsOk || !routeSol(r)) return avant.trajet.call(this, r); if (r.P && this.voieLibre(r)) return r.P;
      if (r.tp !== 'rail') return avant.trajet.call(this, r); return typeof this.escales(r.a, r.b, r.tp) === 'string' ? null : this.avecPonts(() => avant.trajet.call(this, r)) || avant.trajet.call(this, r);
    },
    avecPonts(fn) { // le temps d'un calcul, l'eau étroite se traverse
      const W = this.world; W.zones(); /* les zones d'abord, sur la vraie carte */ const L = this.passagesPont().filter((k) => !W.occ[k]), vrai = L.map((k) => W.solid[k]); for (const k of L) W.solid[k] = 0; try { return fn(); } finally { L.forEach((k, i) => { W.solid[k] = vrai[i]; }); }
    },
    voieLibre(r) { // le tracé sert tant que rien n'est bâti dessus et que ses deux bouts tiennent debout
      const W = this.world, n = W.n, P = r.P, bout = (o, p) => { for (const b of this.blds.values()) if (b.o === o && b.p >= 1 && (b.t === 'marche' || b.t === 'halle') && MM.hypot(b.x - p[0], b.z - p[1]) < 8) return true; return false; }; if (!bout(r.a, P[0]) || !bout(r.b, P[P.length - 1])) return false;
      for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], m = Math.max(1, Math.ceil(MM.hypot(dx, dz) / 0.5)); for (let q = 0; q <= m; q++) { const k = Math.floor(P[i - 1][1] + (dz * q) / m) * n + Math.floor(P[i - 1][0] + (dx * q) / m), b = W.occ[k] && this.blds.get(W.occ[k]); if (b && !(BUILDINGS[b.t].gate && (b.o === r.a || b.o === r.b))) return false; } } return true;
    },
    departRoute(r) { if (this.raidsOk && coupure(r)) return; const P = r.P; avant.departRoute.call(this, r); if (r.P !== P) r.br = (r.br || []).filter((b) => { const q = surRoute(r.P, b.x, b.z); b.s = q.s; return q.d < 0.3; }); },
    tickRoutes() {
      if (this.raidsOk) for (const r of this.accords) for (const c of r.cv) { // il s'arrête devant la brèche
        c.lim = 99; if (!r.br || !r.br.length || !routeSol(r) || !r.P || Math.abs(c.l - longueur(r.P)) > 0.01) continue; const d = c.re ? c.l - c.s : c.s, k = c.re ? -1 : 1; for (const b of r.br) if (b.ko) { const m = r.tp === 'rail' ? 2.6 : 1.6, q = (b.s - d) * k - m; if (q > -m) c.lim = Math.min(c.lim, Math.max(0, q)); } }
      avant.tickRoutes.call(this); if (!this.raidsOk || !this.accords) return;
      for (const r of this.accords) if (r.br && r.br.length) { r.br = r.br.filter((b) => { if (b.ko || this.t - b.t < 20) return true; b.n -= 2; return b.n > 0; }); const b = coupure(r); if (b && this.t - b.tk > RAID.delai) { this.finRoute(r, 'coupee'); if (r.mort) { for (const c of r.cv) c.out = 1; r.cv = []; } } }
    },
    tickUnit(u) { avant.tickUnit.call(this, u); const k = u.ord.k; if (u.hp <= 0 || u.gar || (k !== 'sabote' && k !== 'raid' && k !== 'refait')) return; const o = u.ord, r = (this.accords || []).find((q) => q.id === o.r), st = this.stats(u); if (!r) { u.act = 0; this.done(u); } else if (k === 'refait') this.refaire(u, o, r, st); else this.saboter(u, o, r, st, k === 'raid'); },
    versPoint(u, x, z, st) { u.act = 0; u.repath = (u.repath || 0) - TICK; if (!u.path || u.repath <= 0) { u.repath = 1.5; this.goto(u, [Math.floor(x), Math.floor(z), Math.floor(x), Math.floor(z)], 1); } if (this.step(u, st.speed)) { u.path = null; u.repath = 0; u.fail = (u.fail || 0) + 1; } return u.fail > 8; },
    /* soldats : couper la route en un point, ou rattraper un convoi */
    saboter(u, o, r, st, raid) {
      const d = UD(u), c = raid && r.cv.find((q) => q.id === o.c); if (refusRaid(this, u.o, r) || (raid ? !c : r.mort) || d.cls === 'air') { u.act = 0; this.done(u); return; }
      u.scan = (u.scan || 0) - TICK; if (u.scan <= 0) { u.scan = 0.6; const e = this.findEnemy(u, Math.max(5, st.range + 1), d); if (e && e.u) { const f = u.next; this.set(u, { k: 'atk', id: e.id }); u.next = [o].concat(f || []); return; } } // l'escorte d'abord
      const [x, z] = raid ? posConvoi(c, c.s) : [o.x, o.z], q = MM.hypot(u.x - x, u.z - z); if (q > (raid ? Math.max(2.2, Math.min(4, st.range)) : Math.max(RAID.portee, Math.min(5, st.range)))) { if (this.versPoint(u, x, z, st)) this.done(u); return; }
      u.path = null; u.fail = 0; this.face(u, { x, z, u: 1 }); const paix = raidEnPaix(this, u.o, r);
      if (raid) { if (this.gardeRoute(r, x, z)) { u.act = 0; if (paix && !o.g) { o.g = 1; this.ev.push({ k: 'route', f: 'garde', r, par: u.o, x, z }); } if (paix) this.done(u); return; } this.tort(u, r, x, z, 18); this.butin(u.o, r, c); this.done(u); return; }
      u.act = 1; if (u.cd > 0) return; u.cd = 1; let b = (r.br = r.br || []).find((v) => MM.hypot(v.x - o.x, v.z - o.z) < 1.6); if (b && b.ko) { u.act = 0; this.done(u); return; }
      if (!b) { if (r.br.length >= 4) { this.done(u); return; } b = { id: this.nextId++, x: o.x, z: o.z, s: surRoute(r.P, o.x, o.z).s, n: 0, par: u.o, t: this.t, ko: 0 }; r.br.push(b); this.tort(u, r, x, z, 5); this.ev.push({ k: 'route', f: 'attaque', r, par: u.o, x, z }); }
      b.n = Math.min(100, b.n + (d.cls === 'siege' || d.onlyBld ? RAID.siege : RAID.force) * (r.tp === 'rail' ? 1 : 1.3)); b.t = this.t; b.par = u.o; this.calme(u, r, x, z); this.ev.push({ k: 'hammer', x, z, o: u.o });
      if (b.n >= 100) { b.ko = 1; b.tk = this.t; b.paye = 0; this.tort(u, r, x, z, 12); this.ev.push({ k: 'route', f: 'sabotee', r, b, par: u.o, x, z }); u.act = 0; this.done(u); }
    },
    gardeRoute(r, x, z) { let g = false; this.near(x, z, 5, (u) => { const D = UD(u); if (!g && (u.o === r.a || u.o === r.b) && D.atk && D.cls !== 'work' && D.cls !== 'air' && u.hp > 0 && !u.gar && MM.hypot(u.x - x, u.z - z) <= 5) g = true; }); return g; },
    butin(o, r, c) { const [x, z] = posConvoi(c, c.s); this.players[o][c.wr] += c.w; c.out = 1; r.cv = r.cv.filter((q) => q !== c); this.ev.push({ k: 'route', f: 'pille', r, par: o, w: c.w, res: c.wr, x, z }); },
    tort(u, r, x, z, pts) { for (const v of [r.a, r.b]) if (this.rel[u.o][v] === 1) { incident(this, u.o, v, pts, x, z); } this.calme(u, r, x, z); },
    calme(u, r, x, z) { // en paix, le coup de main est une escarmouche : les soldats des deux camps peuvent s'y affronter
      if (!this.heurtsOk) return; for (const v of [r.a, r.b]) if (this.rel[u.o][v] === 1) { let h = heurtEntre(this, u.o, v); if (!h) { this.heurts.push((h = { p: u.o, q: v, a: u.o, on: 1, x, z, t0: this.t, fin: 0, ci: [], us: [] })); this.ev.push({ k: 'heurt', f: 'debut', a: u.o, b: v, x, z }); } h.on = 1; h.x = x; h.z = z; h.fin = this.t + HEURT.calme; if (!h.us.includes(u.id)) h.us.push(u.id); }
      if (raidEnPaix(this, u.o, r)) u.heu = this.t + HEURT.chaud;
    },
    /* villageois : réparer une brèche */
    refaire(u, o, r, st) {
      const b = (r.br || []).find((q) => q.id === o.b); if (!b || u.t !== 'colon' || (u.o !== r.a && u.o !== r.b)) { u.act = 0; this.done(u); return; }
      if (MM.hypot(u.x - b.x, u.z - b.z) > RAID.portee) { if (this.versPoint(u, b.x, b.z, st)) this.done(u); return; } u.path = null; u.fail = 0; this.face(u, { x: b.x, z: b.z, u: 1 });
      if (b.ko && !b.paye) { const p = this.players[u.o], c = RAID.cout[r.tp]; if (!this.can(p, c)) { u.act = 0; this.ev.push({ k: 'route', f: 'sansrien', r, o: u.o }); this.done(u); return; } this.pay(p, c); b.paye = 1; }
      u.act = 1; b.n -= RAID.refait * TICK; if (b.n > 0) { b.t = this.t; u.sfx = (u.sfx || 0) - TICK; if (u.sfx <= 0) { u.sfx = 0.9; this.ev.push({ k: 'hammer', x: b.x, z: b.z, o: u.o }); } return; }
      r.br = r.br.filter((q) => q !== b); u.act = 0; if (b.ko) { if (!coupure(r)) r.next = Math.min(r.next, this.t + 3); this.ev.push({ k: 'route', f: 'reparee', r, o: u.o, x: b.x, z: b.z }); } this.done(u);
    },
    danger(o, x, z, R) { let g = false; this.near(x, z, R, (e) => { if (!g && e.hp > 0 && UD(e).atk && UD(e).cls !== 'work' && this.vise(o, e) && MM.hypot(e.x - x, e.z - z) < R) g = true; }); return g; },
    envoieReparer(o, r, n = 2) { // les villageois les plus proches, sans emploi de préférence
      const b = coupure(r) || (r.br || [])[0]; if (!b) return 0; const W = this.world, zone = W.zoneAt(r.P[0][0], r.P[0][1]), d = (u) => MM.hypot(u.x - b.x, u.z - b.z) + (u.ord.k === 'idle' ? 0 : 25), deja = [], L = []; for (const u of this.units.values()) if (u.o === o && u.t === 'colon' && !u.gar && u.hp > 0) { if (u.ord.k === 'refait' && u.ord.b === b.id) deja.push(u); else if (['idle', 'gather', 'farm', 'move'].includes(u.ord.k) && W.zoneAt(u.x, u.z) === zone) L.push(u); }
      L.sort((x, y) => d(x) - d(y) || x.id - y.id); let k = deja.length; for (const u of L) { if (k >= n) break; const q = u.ord; this.give(u, { k: 'refait', r: r.id, b: b.id }); if (q.k === 'gather' || q.k === 'farm') u.next = [q]; k++; } return k;
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_RAID) S.o.sz = 1; return S; }; // sauvegardes solo
}
/* ---------- ordinateur : réparer ses routes, couper celles de ses ennemis ---------- */
{
  const pense = dipThink;
  dipThink = function (S, p) {
    pense(S, p); if (!S.raidsOk || p.garde || S.o.essai || !S.accords) return;
    for (const r of routesDe(S, p.i)) { const b = coupure(r); if (!b || S.t - b.tk < 12 || S.danger(p.i, b.x, b.z, 8)) continue; const q = S.players[r.a === p.i ? r.b : r.a]; if (q.ai && p.i > q.i && S.t - b.tk < 60) continue; if (!q.ai && S.t - b.tk < 45) continue; if (b.paye || S.can(p, RAID.cout[r.tp])) S.envoieReparer(p.i, r, 2); } // face à un joueur, il lui laisse le temps d'agir
    aiRaid(S, p);
  };
}
function aiRaid(S, p) {
  if (!DIFF[S.o.diff].attaque || S.t < (p.rdT ?? (p.rdT = S.t + 60 + p.i * 17))) return; p.rdT = S.t + 110 + S.rng.range(0, 70);
  const W = S.world, L = [...S.units.values()].filter((u) => u.o === p.i && u.ord.k === 'idle' && !u.gar && UD(u).atk && ['inf', 'arch', 'cav'].includes(UD(u).cls) && u.t !== 'eclaireur'); const n = Math.min(5, Math.floor(L.length * 0.5)); if (n < 3) return;
  const R = (S.accords || []).filter((r) => !r.mort && r.a !== p.i && r.b !== p.i && routeSol(r) && r.P && !coupure(r) && !refusRaid(S, p.i, r) && !raidEnPaix(S, p.i, r)); if (!R.length) return; const r = S.rng.pick(R), h = L[0], zone = W.zoneAt(h.x, h.z), T = r.P.slice(1, -1).concat([[(r.P[0][0] + r.P[1][0]) / 2, (r.P[0][1] + r.P[1][1]) / 2]]).filter((q) => W.zoneAt(q[0], q[1]) === zone).sort((a, b) => MM.hypot(a[0] - h.x, a[1] - h.z) - MM.hypot(b[0] - h.x, b[1] - h.z)); if (!T.length) return;
  const t = T[Math.min(T.length - 1, 1)], q = surRoute(r.P, t[0], t[1]); L.sort((a, b) => MM.hypot(a.x - q.x, a.z - q.z) - MM.hypot(b.x - q.x, b.z - q.z) || a.id - b.id); for (const u of L.slice(0, n)) S.give(u, { k: 'sabote', r: r.id, x: q.x, z: q.z });
}
