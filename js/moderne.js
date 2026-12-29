/* European Empire — époque contemporaine : plongée et détection des sous-marins, avions, transports de troupes dans les airs et sur terre. Aucune dépendance à l'affichage. */
'use strict';
const SOL_SEUL = { shell: 1, rock: 1, bomb: 1, torpille: 1 }; // tirs qui ne peuvent pas atteindre un avion en vol
const REPERE = 6.5; // distance à laquelle un navire de guerre, un hélicoptère ou un drone repère un sous-marin
const SONAR = 9; // distance à laquelle un sous-marin en entend un autre (parties v >= 18)
CLE_UNITE.abatteuse = { 7: ['petrole', 30] };
const T_CHUTE = 2.2; // durée d'une descente en parachute
const placesDe = (v) => (v && v.u && UD(v).places) || 0;

Object.assign(Sim.prototype, {
  /* ---------- plongée ---------- */
  detecte(e, o) { return !UNITS[e.t].sm || e.o === o || (this.o.v >= 18 && !e.pl) || !!(((e.vu || 0) >> o) & 1) || this.rel[e.o]?.[o] === 2; }, // o voit-il ce sous-marin ?
  cachee(e, o) { return !!e.u && !this.detecte(e, o); },
  plonge(u, oui) { if (!UNITS[u.t].sm || !!u.pl === !!oui) return; u.pl = oui ? 1 : 0; u.vu = 0; this.ev.push({ k: 'plonge', o: u.o, x: u.x, z: u.z, id: u.id, bas: u.pl }); }, // parties v >= 18
  sonar() { // qui repère quel sous-marin ; un tir le trahit pendant trois secondes
    const n = this.players.length, S = []; for (const u of this.units.values()) if (UNITS[u.t].sm) S.push(u); if (!S.length) return;
    const P = [...this.blds.values()].filter((b) => b.t === 'port' && b.p >= 1);
    for (const u of S) {
      if (this.o.v >= 18) { let m = 0; if (u.pl) { this.near(u.x, u.z, SONAR, (e) => { if (e.o !== u.o && UNITS[e.t].sm && MM.hypot(e.x - u.x, e.z - u.z) <= SONAR) m |= 1 << e.o; }); if (m) for (let a = 0; a < n; a++) if ((m >> a) & 1) for (let b = 0; b < n; b++) if (b !== u.o && this.rel[a][b] === 2) m |= 1 << b; } u.vu = m; continue; } // en plongée, seul un autre sous-marin l'entend
      if (u.tir !== undefined && this.t - u.tir < 3) { u.vu = 255; continue; } let m = 0;
      this.near(u.x, u.z, REPERE, (e) => { if (e.o === u.o || (m >> e.o) & 1) return; const c = UNITS[e.t]; if (!(e.t === 'aeronef' || e.t === 'drone' || (c.cls === 'nav' && c.atk))) return; if (MM.hypot(e.x - u.x, e.z - u.z) <= REPERE) m |= 1 << e.o; });
      for (const b of P) if (b.o !== u.o && this.dist(u, b) < 5) m |= 1 << b.o;
      if (m) for (let a = 0; a < n; a++) if ((m >> a) & 1) for (let b = 0; b < n; b++) if (b !== u.o && this.rel[a][b] === 2) m |= 1 << b; u.vu = m; // les alliés partagent leurs repérages
    }
  },
  /* ---------- radars : ils guident les missiles antiaériens de leur camp ---------- */
  guide() {
    const R = []; for (const u of this.units.values()) if (UNITS[u.t].radar) R.push(u);
    for (const b of this.blds.values()) if (BUILDINGS[b.t].radar && b.p >= 1) R.push(b); // le radar fixe
    for (const u of this.units.values()) if (UNITS[u.t].ciel) u.rd = R.some((r) => (r.o === u.o || this.rel[r.o][u.o] === 2) && MM.hypot(r.x - u.x, r.z - u.z) <= (r.u ? UNITS : BUILDINGS)[r.t].radar) ? 1 : 0;
  },
  /* cible impossible : sous-marin non repéré, avion hors d'atteinte des canons, troupes à terre pour une torpille */
  portee(u, st, d) { return d.mis ? d.mis + st.range - d.range : st.range; }, // un sous-marin tire plus loin vers la terre que contre les navires (v >= 22)
  horsAtteinte(u, d, e) { if (e.gar && this.abrite(e)) return true; if (d.ciel) return !e.u || UD(e).cls !== 'air'; if (!e.u) return false; if (d.sol && UD(e).cls === 'air') return true; if (this.cachee(e, u.o)) return true; if (d.mis) return UD(e).cls === 'air'; if (d.sm && !estNavire(e)) return !(this.o.v >= 18 && UD(e).cls === 'air'); return !!UNITS[e.t].avion && !!SOL_SEUL[d.proj]; },
  /* ---------- transport de troupes dans les airs et sur terre ---------- */
  monteur(u, v) { // u peut-il monter dans v ?
    if (!u || !v || u === v || u.o !== v.o || !placesDe(v) || UD(u).cls === 'air' || UD(u).cls === 'nav' || (u.cg && u.cg.length)) return false; if (v.t !== 'blinde') return true;
    const d = UD(u); return !d.eng && ['work', 'inf', 'arch', 'heal'].includes(d.cls); // un transport blindé n'emmène que des gens à pied
  },
  monter(us, v, queue) {
    const w = this.world; let c = this.charge(v); const T = us.filter((u) => this.monteur(u, v)).filter((u) => { const q = UD(u).pop || 1; if (c + q > placesDe(v)) return false; c += q; return true; }); if (!T.length) return;
    let x = v.x, z = v.z; if (v.t === 'cargo') { const s = this.atterrir(v, T); if (!s) return; x = s[0]; z = s[1]; } else this.give(v, { k: 'idle' });
    T.forEach((u) => this.give(u, { k: 'embarque', id: v.id, x, z }, queue));
  },
  /* ---------- l'avion de transport se pose pour charger ----------
     ordre 'pose' : ax, az point d'où commence l'approche (absent si l'avion est déjà assez loin) ; v.sol : 1 quand il est à terre, rampe ouverte */
  degage(x, z, o) { // assez de place à plat pour poser l'avion ?
    const w = this.world, i0 = Math.floor(x), j0 = Math.floor(z), h = w.height(x, z); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (i * i + j * j > 6) continue; const k = (j0 + j) * w.n + i0 + i; if (!w.inside(i0 + i, j0 + j) || !w.pass(k, o, this.own) || w.occ[k] || Math.abs(w.height(i0 + i + 0.5, j0 + j + 0.5) - h) > 0.55) return false; } return true;
  },
  atterrir(v, T) {
    const w = this.world, n = T.length, cx = T.reduce((a, u) => a + u.x, 0) / n, cz = T.reduce((a, u) => a + u.z, 0) / n, d = MM.hypot(v.x - cx, v.z - cz) || 1;
    if (this.o.v >= V_CROIS && !v.gar && (v.sol || (v.ord.k === 'pose' && v.ord.fixe))) { const p = v.sol ? [v.x, v.z] : [v.ord.x, v.ord.z]; if (w.zoneAt(p[0], p[1]) === w.zoneAt(T[0].x, T[0].z)) { if (v.sol) this.give(v, { k: 'idle' }); return p; } } // posé là où le joueur l'a voulu : il n'en bouge plus, les troupes viennent à lui
    if (v.sol && !v.gar && d < 16) { this.give(v, { k: 'idle' }); return [v.x, v.z]; }
    const zone = w.zoneAt(T[0].x, T[0].z), Z = w.zones(), k = Math.min(1, 4 / d), s = w.proche(cx + (v.x - cx) * k, cz + (v.z - cz) * k, 22, (m) => Z[m] === zone && this.degage((m % w.n) + 0.5, Math.floor(m / w.n) + 0.5, v.o)) || w.versTerre(v.x, v.z, zone, 24); if (!s) return null;
    const o = { k: 'pose', x: s[0], z: s[1] }, q = MM.hypot(s[0] - v.x, s[1] - v.z); if (q < 9) { const a = q > 1 ? MM.atan2(v.x - s[0], v.z - s[1]) : v.dir + Math.PI; o.ax = clamp(s[0] + MM.sin(a) * 11, 2, this.n - 2); o.az = clamp(s[1] + MM.cos(a) * 11, 2, this.n - 2); } this.give(v, o); return s;
  },
  sePoser(u, o, st) {
    u.act = 0; if (u.sol) return this.done(u); if (o.ax !== undefined) { u.path = [[o.ax, o.az]]; u.path.ok = true; u.pi = 0; if (this.step(u, st.speed) || MM.hypot(o.ax - u.x, o.az - u.z) < 1) o.ax = undefined; return; }
    const d = MM.hypot(o.x - u.x, o.z - u.z); if (d < 0.2) { u.x = o.x; u.z = o.z; o.t = (o.t || 0) + TICK; if (o.t > 0.7) { u.sol = 1; this.ev.push({ k: 'touche', o: u.o, x: u.x, z: u.z }); this.done(u); } return; }
    u.path = [[o.x, o.z]]; u.path.ok = true; u.pi = 0; this.step(u, st.speed * Math.min(1, 0.22 + d / 10));
  },
  tickCargo(u, st) { // au sol tant qu'on ne lui demande rien d'autre ; il reprend de la vitesse en décollant
    const o = u.ord, part = u.sol && o.k !== 'idle' && !(o.k === 'pose' && !(this.o.v >= V_CROIS)) && !(o.k === 'depose' && MM.hypot(o.x - u.x, o.z - u.z) < 0.7); if (!part) u.pa = undefined; else if (this.retient(u)) st.speed = 0; else { u.sol = 0; u.dec = this.t; u.pa = undefined; }
    if (this.o.v >= V_CROIS && !u.sol && !u.gar && !u.base && o.k === 'idle' && !u.act && (this.tickN + u.id) % 20 === 0 && this.degage(u.x, u.z, u.o) && ((u.cg && u.cg.length) || !this.baseProche(u, 7))) { let g = 0; this.near(u.x, u.z, 1.5, (e) => { if (e !== u && UD(e).cls !== 'air' && MM.hypot(e.x - u.x, e.z - u.z) < 1.5) g = 1; }); if (!g) u.sol = 1; } // au repos sur un terrain dégagé, il est posé pour de bon : on y monte sans qu'il redécolle
    if (u.dec !== undefined && this.t - u.dec < 2.4) st.speed *= 0.2 + (this.t - u.dec) / 3;
  },
  monterRampe(u, v, o, st) { // les troupes attendent à l'écart, puis montent une à une par la rampe arrière
    if (!v.sol) { if (v.ord.k === 'idle' && !o.w) { o.w = 1; this.atterrir(v, [u]); if (v.ord.k === 'pose') { o.x = v.ord.x; o.z = v.ord.z; } } if (MM.hypot(o.x - u.x, o.z - u.z) < ((UD(u).pop || 1) > 1 ? 4.8 : 3.6)) { u.path = null; u.mv = 0; this.face(u, v); return; } if (!u.path) this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); this.step(u, st.speed); u.att = (u.att || 0) + TICK; if (u.att > 90) { u.att = 0; this.done(u); } return; }
    const x = v.x - MM.sin(v.dir) * 1.9, z = v.z - MM.cos(v.dir) * 1.9; if (!o.r) { o.r = 1; o.x = x; o.z = z; u.path = null; u.fail = 0; u.att = 0; } const q = MM.hypot(x - u.x, z - u.z);
    if (q < 0.8 || (q < 2.4 && u.att > 5) || (this.o.v >= V_CROIS && u.att > 3 && MM.hypot(v.x - u.x, v.z - u.z) < 4.5)) { /* arrière de l'avion contre un mur ou un arbre : on monte quand même */ u.path = null; u.mv = 0; if (v.mt !== undefined && this.t - v.mt < 0.4) return; v.mt = this.t; u.ord = { k: 'idle' }; u.next = null; u.carry = 0; u.att = 0; (v.cg = v.cg || []).push(u); this.units.delete(u.id); this.ev.push({ k: 'bord', o: u.o, x: u.x, z: u.z, v: v.t }); return; }
    if (!u.path) this.goto(u, [Math.floor(x), Math.floor(z), Math.floor(x), Math.floor(z)], 0); if (this.step(u, st.speed)) u.path = null; u.att = (u.att || 0) + TICK; if (u.att > (this.o.v >= V_CROIS ? 240 : 45)) { u.att = 0; this.done(u); }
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
    if (u.sol) { this.ev.push({ k: 'terre', o: u.o, x: u.x, z: u.z }); this.done(u); return; } // déjà à terre : ils descendent par la rampe
    if (air) L.forEach((c, i) => { c.chute = this.t + T_CHUTE + (i % 5) * 0.16; }); this.ev.push({ k: air ? 'para' : 'terre', o: u.o, x: u.x, z: u.z });
    if (air && !(u.next && u.next.length) && MM.hypot(u.x - o.hx, u.z - o.hz) > 4) this.set(u, { k: 'move', x: o.hx, z: o.hz }); else this.done(u); // largage fait, l'avion rentre
  },
  /* un avion chargé que l'on envoie sur la terre ferme y parachute ses passagers */
  largue(u, ord, queue) {
    if (u.t !== 'cargo' || !u.cg || !u.cg.length || (ord.k !== 'move' && ord.k !== 'amove')) return false;
    const w = this.world, s = w.proche(ord.x, ord.z, 3, (k) => !!w.pass(k, u.o, this.own)); if (!s) return false; this.give(u, { k: 'depose', x: s[0], z: s[1] }, queue); return true;
  },
  /* ---------- porte-avions ----------
     v.pont : avions à bord ; v.ms : mission en cours, { k: 'atk', id } ou { k: 'zone', x, z } ; v.ord.ap : le navire se rapproche de lui-même d'une cible trop lointaine.
     Chaque avion en vol garde base (son navire), mun (tirs restants) et tv (temps de vol). */
  rayonPont() { return this.n > 400 ? 90 : 45; },
  avionsEnVol(v) { const L = []; for (const u of this.units.values()) if (u.base === v.id) L.push(u); return L; },
  avionNeuf(v) { const u = this.addUnit('avionpont', v.o, v.x, v.z); this.units.delete(u.id); u.base = v.id; u.rt = 0; v.pont.push(u); },
  mission(v, ms) { v.ms = ms; for (const u of this.avionsEnVol(v)) if (u.mun > 0) this.set(u, ms.k === 'atk' ? { k: 'atk', id: ms.id } : { k: 'amove', x: ms.x, z: ms.z }); },
  rappel(v) { v.ms = null; v.calme = this.t + 15; if (v.ord.ap) this.set(v, { k: 'idle' }); for (const u of this.avionsEnVol(v)) this.set(u, { k: 'apponte' }); },
  tickPont(v) {
    const nb = UNITS[v.t].nb; if (!v.pont) { v.pont = []; for (let i = 0; i < nb; i++) this.avionNeuf(v); }
    const P = v.pont; for (const j of P) { const mx = this.maxHp(j); j.hp = Math.min(mx, j.hp + (mx * TICK) / 12); if (j.rt > 0) j.rt -= TICK; } if (v.cat > 0) v.cat -= TICK;
    if ((this.tickN + v.id) % 20 === 0) { // une fois par seconde : avions perdus à remplacer, ennemi qui approche
      if (P.length + this.avionsEnVol(v).length < nb) { v.neuf = (v.neuf || 0) + 1; const p = this.players[v.o], c = UNITS.avionpont.cost; if (v.neuf >= UNITS.avionpont.time && this.can(p, c)) { this.pay(p, c); v.neuf = 0; this.avionNeuf(v); } } else v.neuf = 0;
      const j = P[0]; if (!v.ms && j && !(v.calme > this.t)) { j.x = v.x; j.z = v.z; const e = this.findEnemy(j, 16, UD(j)); if (e && e.u) v.ms = { k: 'atk', id: e.id }; }
    }
    const m = v.ms; if (!m) return; const c = m.k === 'atk' ? this.get(m.id) : m, fin = () => { v.ms = null; if (v.ord.ap) this.set(v, { k: 'idle' }); };
    if (m.k === 'atk' && (!c || c.hp <= 0 || !this.foe(c.o, v.o) || this.cachee(c, v.o))) return fin();
    if (MM.hypot(c.x - v.x, c.z - v.z) > this.rayonPont()) { // trop loin : le navire s'approche d'abord, trois tentatives au plus
      if (v.ord.k !== 'idle') return; const w = this.world, d0 = MM.hypot(c.x - v.x, c.z - v.z), q = (m.n || 0) < 3 && w.versEau(c.x, c.z, w.nzoneAt(v.x, v.z), this.rayonPont() - 2); m.n = (m.n || 0) + 1;
      if (!q || MM.hypot(q[0] - v.x, q[1] - v.z) < 3 || MM.hypot(q[0] - c.x, q[1] - c.z) > d0) { this.ev.push({ k: 'portee', o: v.o, x: v.x, z: v.z }); return fin(); } this.set(v, { k: 'move', x: q[0], z: q[1], ap: 1 }); return;
    }
    if (v.ord.ap) this.set(v, { k: 'idle' }); if (v.cat > 0) return;
    const i = P.findIndex((j) => !(j.rt > 0) && j.hp >= this.maxHp(j) * 0.98); if (i < 0) { if (m.k === 'zone' && m.parti) v.ms = null; return; }
    const u = P.splice(i, 1)[0]; v.cat = 0.9; m.parti = 1; u.x = u.px = v.x + MM.sin(v.dir) * 2; u.z = u.pz = v.z + MM.cos(v.dir) * 2; u.dir = v.dir; u.tv = 0; u.mun = 8; u.cd = 0; u.vz = undefined; u.e = v.e; this.units.set(u.id, u);
    this.set(u, m.k === 'atk' ? { k: 'atk', id: m.id } : { k: 'amove', x: m.x, z: m.z }); this.ev.push({ k: 'envol', o: v.o, x: v.x, z: v.z });
  },
  tickVol(u) { // vrai quand l'avion rentre : le reste du temps, il se bat comme les autres
    u.tv = (u.tv || 0) + TICK; let v = this.units.get(u.base);
    if (!v) { for (const q of this.units.values()) if (UNITS[q.t].nb && q.o === u.o && q.pont && q.pont.length + this.avionsEnVol(q).length < UNITS[q.t].nb) { v = q; u.base = q.id; break; } if (!v) { if (u.tv > 90) { this.kill(u, null); return true; } if (u.ord.k === 'apponte') this.set(u, { k: 'idle' }); return false; } } // navire coulé : un autre l'accueille, sinon il vole jusqu'à la panne sèche
    if (u.ord.k !== 'apponte') { if (u.ord.k !== 'idle' && u.mun > 0 && u.tv < 80) return false; this.set(u, { k: 'apponte' }); }
    u.act = 0; if (MM.hypot(v.x - u.x, v.z - u.z) < 0.9) { this.units.delete(u.id); u.ord = { k: 'idle' }; u.next = null; u.path = null; u.rt = 6; v.pont.push(u); this.ev.push({ k: 'pose', o: u.o, x: v.x, z: v.z }); return true; }
    u.path = [[v.x, v.z]]; u.path.ok = true; u.pi = 0; this.step(u, this.stats(u).speed); return true;
  },
});
/* adversaire ordinateur : un porte-avions, qui se poste à portée du rival le plus proche et lance ses avions par vagues */
function aiPont(S, p, navs, port) {
  const A = p.a, w = S.world, foes = S.players.filter((q) => q.alive && S.foe(q.i, p.i)), Z = w.ntaille[S.zonePort(port)]; const a = navs.some((u) => UNITS[u.t].nb) || port.q.some((q) => q.id === 'porteavions');
  if (!a && A.expT === undefined && Z >= 400 && foes.length && S.t > 120) { // il met de côté, peu à peu, de quoi le payer
    const C = S.cost(p, 'u', 'porteavions'), E = (A.caisse = A.caisse || {}); let ok = true; for (const k in C) { const r = C[k] - (E[k] || 0); if (r > 0 && p[k] > (k === 'petrole' ? 9 : 60)) { const v = Math.min(r, Math.ceil(p[k] * 0.2)); p[k] -= v; E[k] = (E[k] || 0) + v; } if ((E[k] || 0) < C[k]) ok = false; }
    if (ok && port.q.length < 3) { for (const k in E) p[k] += E[k]; A.caisse = null; if (S.train(port, 'porteavions') === 'ok') port.q.unshift(port.q.pop()); }
  }
  if (!DIFF[S.o.diff].attaque || S.enPaix() || S.t < A.next) return; const R = S.rayonPont();
  for (const v of navs) if (UNITS[v.t].nb && !v.ms && v.ord.k === 'idle' && v.pont && v.pont.filter((j) => !(j.rt > 0)).length > 2 && S.t > (v.vague || 0)) {
    let c = null, bd = 1e9; for (const e of S.blds.values()) { const D = BUILDINGS[e.t]; if (!S.foe(e.o, p.i) || D.wall || D.flat) continue; const d = MM.hypot(e.x - v.x, e.z - v.z); if (d < bd) { bd = d; c = e; } } if (!c) return;
    v.vague = S.t + Math.max(60, DIFF[S.o.diff].rythme * 0.6); if (bd < R) { S.mission(v, { k: 'zone', x: c.x, z: c.z }); continue; }
    const q = w.versEau(c.x, c.z, w.nzoneAt(v.x, v.z), R - 4); if (q) { const d = MM.hypot(q[0] - v.x, q[1] - v.z), k = Math.min(1, Math.max(0, d - R * 0.6) / (d || 1)), m = w.versEau(v.x + (q[0] - v.x) * k, v.z + (q[1] - v.z) * k, w.nzoneAt(v.x, v.z)); if (m) S.give(v, { k: 'move', x: m[0], z: m[1] }); }
  }
}
