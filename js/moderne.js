/* European Empire — époque contemporaine : plongée et détection des sous-marins, avions, transports de troupes dans les airs et sur terre. Aucune dépendance à l'affichage. */
'use strict';
const SOL_SEUL = { shell: 1, rock: 1, bomb: 1, torpille: 1 }; // tirs qui ne peuvent pas atteindre un avion en vol
const REPERE = 6.5; // distance à laquelle un navire de guerre, un hélicoptère ou un drone repère un sous-marin
const T_CHUTE = 2.2; // durée d'une descente en parachute
const placesDe = (v) => (v && v.u && UD(v).places) || 0;

Object.assign(Sim.prototype, {
  /* ---------- plongée ---------- */
  detecte(e, o) { return !UNITS[e.t].sm || e.o === o || !!(((e.vu || 0) >> o) & 1) || this.rel[e.o]?.[o] === 2; }, // o voit-il ce sous-marin ?
  cachee(e, o) { return !!e.u && !this.detecte(e, o); },
  sonar() { // qui repère quel sous-marin ; un tir le trahit pendant trois secondes
    const n = this.players.length, S = []; for (const u of this.units.values()) if (UNITS[u.t].sm) S.push(u); if (!S.length) return;
    const P = [...this.blds.values()].filter((b) => b.t === 'port' && b.p >= 1);
    for (const u of S) {
      if (u.tir !== undefined && this.t - u.tir < 3) { u.vu = 255; continue; } let m = 0;
      this.near(u.x, u.z, REPERE, (e) => { if (e.o === u.o || (m >> e.o) & 1) return; const c = UNITS[e.t]; if (!(e.t === 'aeronef' || e.t === 'drone' || (c.cls === 'nav' && c.atk))) return; if (MM.hypot(e.x - u.x, e.z - u.z) <= REPERE) m |= 1 << e.o; });
      for (const b of P) if (b.o !== u.o && this.dist(u, b) < 5) m |= 1 << b.o;
      if (m) for (let a = 0; a < n; a++) if ((m >> a) & 1) for (let b = 0; b < n; b++) if (b !== u.o && this.rel[a][b] === 2) m |= 1 << b; u.vu = m; // les alliés partagent leurs repérages
    }
  },
  /* ---------- radars : ils guident les missiles antiaériens de leur camp ---------- */
  guide() {
    const R = []; for (const u of this.units.values()) if (UNITS[u.t].radar) R.push(u);
    for (const u of this.units.values()) if (UNITS[u.t].ciel) u.rd = R.some((r) => (r.o === u.o || this.rel[r.o][u.o] === 2) && MM.hypot(r.x - u.x, r.z - u.z) <= UNITS[r.t].radar) ? 1 : 0;
  },
  /* cible impossible : sous-marin non repéré, avion hors d'atteinte des canons, troupes à terre pour une torpille */
  horsAtteinte(u, d, e) { if (d.ciel) return !e.u || UD(e).cls !== 'air'; if (!e.u) return false; if (d.sol && UD(e).cls === 'air') return true; if (this.cachee(e, u.o)) return true; if (d.sm && !estNavire(e)) return true; return !!UNITS[e.t].avion && !!SOL_SEUL[d.proj]; },
  /* ---------- transport de troupes dans les airs et sur terre ---------- */
  monteur(u, v) { // u peut-il monter dans v ?
    if (!u || !v || u === v || u.o !== v.o || !placesDe(v) || UD(u).cls === 'air' || UD(u).cls === 'nav' || (u.cg && u.cg.length)) return false; if (v.t !== 'blinde') return true;
    const d = UD(u); return !d.eng && ['work', 'inf', 'arch', 'heal'].includes(d.cls); // un transport blindé n'emmène que des gens à pied
  },
  monter(us, v, queue) {
    const w = this.world; let c = this.charge(v); const T = us.filter((u) => this.monteur(u, v)).filter((u) => { const q = UD(u).pop || 1; if (c + q > placesDe(v)) return false; c += q; return true; }); if (!T.length) return;
    let x = v.x, z = v.z; if (v.t === 'cargo') { const s = w.versTerre(v.x, v.z, w.zoneAt(T[0].x, T[0].z), 24); if (!s) return; x = s[0]; z = s[1]; if (MM.hypot(x - v.x, z - v.z) > 0.8) this.give(v, { k: 'move', x, z }); else this.give(v, { k: 'idle' }); } else this.give(v, { k: 'idle' });
    T.forEach((u) => this.give(u, { k: 'embarque', id: v.id, x, z }, queue));
  },
  /* pose les passagers autour d'un point ; renvoie ceux qui ont trouvé une place */
  poser(u, x, z, R) {
    const w = this.world, prises = new Set(), reste = [], L = []; for (const c of u.cg) { const gros = (UD(c).pop || 1) > 1, s = w.proche(x, z, R, (k) => !prises.has(k) && !!w.pass(k, u.o, this.own)); if (!s) { reste.push(c); continue; } const k = Math.floor(s[1]) * w.n + Math.floor(s[0]); for (const e of gros ? [0, 1, -1, w.n, -w.n] : [0]) prises.add(k + e); c.x = c.px = s[0]; c.z = c.pz = s[1]; c.ord = { k: 'idle' }; c.path = null; c.stuck = 0; c.dir = u.dir; this.units.set(c.id, c); L.push(c); }
    u.cg = reste; return L;
  },
  deposer(u, o, st) {
    if (!u.cg || !u.cg.length) { this.done(u); return; } u.act = 0; const air = UD(u).cls === 'air';
    if (o.hx === undefined) { o.hx = u.x; o.hz = u.z; } if (!u.path) this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0);
    if (!this.step(u, st.speed) && MM.hypot(u.x - o.x, u.z - o.z) > (air ? 0.7 : 1.2)) return;
    const L = this.poser(u, u.x, u.z, 7); if (!L.length) { this.ev.push({ k: 'pasterre', o: u.o, x: u.x, z: u.z }); this.done(u); return; }
    if (air) L.forEach((c, i) => { c.chute = this.t + T_CHUTE + (i % 5) * 0.16; }); this.ev.push({ k: air ? 'para' : 'terre', o: u.o, x: u.x, z: u.z });
    if (air && !(u.next && u.next.length) && MM.hypot(u.x - o.hx, u.z - o.hz) > 4) this.set(u, { k: 'move', x: o.hx, z: o.hz }); else this.done(u); // largage fait, l'avion rentre
  },
  /* un avion chargé que l'on envoie sur la terre ferme y parachute ses passagers */
  largue(u, ord, queue) {
    if (u.t !== 'cargo' || !u.cg || !u.cg.length || (ord.k !== 'move' && ord.k !== 'amove')) return false;
    const w = this.world, s = w.proche(ord.x, ord.z, 3, (k) => !!w.pass(k, u.o, this.own)); if (!s) return false; this.give(u, { k: 'depose', x: s[0], z: s[1] }, queue); return true;
  },
});
