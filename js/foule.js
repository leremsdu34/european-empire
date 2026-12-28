/* European Empire — grandes armées (parties v >= 9) : combien d'hommes selon le nombre de peuples, et des chemins calculés sans à-coup.
   Tout ceci fait partie de la simulation : même résultat sur tous les appareils, et l'état (file, routes, echecs) voyage avec la photo de la partie. */
'use strict';
/* Population permise à chacun, selon le nombre de peuples au départ. Mesuré (outils/essais_v18) : toutes les armées au combat, une partie pleine
   demande moins de calcul qu'une ancienne partie à 8 joueurs de 100, et l'affichage d'une grande bataille autant de triangles qu'avant à 100. */
const QUOTA = [400, 400, 400, 280, 220, 180, 150, 130, 120];
const quotaPop = (n) => QUOTA[Math.min(n, 8)];
/* le joueur peut choisir une autre population avant la partie, même au-dessus du conseil (v >= 10) ; à la v 9, le conseil était un plafond */
const popMaxDe = (o, n) => (o.v >= 10 ? regle(o, 'pop') || quotaPop(n) : o.v >= 9 ? Math.min(regle(o, 'pop') || 999, quotaPop(n)) : regle(o, 'pop') || 100);
const popChoix = (n) => [...REGLES.pop.o.slice(1).filter((e) => e[0] !== quotaPop(n)), [0, quotaPop(n) + ' (conseillée)']].sort((a, b) => (a[0] || quotaPop(n)) - (b[0] || quotaPop(n)));
const popMot = (v, n) => { const q = quotaPop(n); return !v || v === q ? 'Le meilleur choix à ' + n + ' joueurs' : v < q ? 'Armées réduites, jeu plus léger' : 'Peut ralentir le jeu, conseil : ' + q; };
/* un logis abrite plus de monde quand la ville grandit : hutte 6, immeuble 14, résidence 16 */
const LOGIS = [6, 6, 8, 9, 10, 12, 14, 16];
const placesLogis = (S, b) => (b.t === 'chaumiere' && S.o.v >= 9 ? LOGIS[S.players[b.o].era] : BUILDINGS[b.t].pop || 0);
/* l'ordinateur voit plus grand quand la population permise dépasse 100 : 1 à 100, 4 à 400 */
const ampleur = (S) => (S.o.v >= 9 ? Math.max(1, S.popMax() / 100) : 1);
/* place que prend une unité (v >= 12) : au repos, en marche, au combat ; assez pour distinguer chaque groupe et le toucher du doigt */
const ECART_AMPLE = { inf: [1.3, 1.15, 1.15], arch: [1.4, 1.2, 1.25], heal: [1, 0.9, 0.9], cav: [1.6, 1.35, 1.25], siege: [1.8, 1.4, 1.7], work: [0.5, 0.45, 0.45] };
const ecartAmple = (u, d, m = u.act ? 2 : u.mv ? 1 : 0) => (d.avion ? (u.t === 'drone' ? 1.6 : 2.3) : u.t === 'eclaireur' ? 0.9 : d.eng ? [2.1, 1.7, 1.9][m] : ECART_AMPLE[d.cls]?.[m] || 0.55);
const PAS_EFFORT = 5000; // cases examinées au plus par pas pour chercher des chemins ; les autres troupes attendent leur tour, en ordre
Object.assign(Sim.prototype, {
  chemins() { // au début du pas : ceux qui attendent un chemin, dans l'ordre d'arrivée
    this.effort = PAS_EFFORT; const F = this.file; let n = 0;
    while (n < F.length && this.effort > 0) {
      const u = this.units.get(F[n++]), r = u && u.req; if (!r) continue; u.req = null; if (!u.path) continue;
      const P = r.m ? this.routeMer(u, r.r, r.p, r.f) : this.route(u, r.r, r.p, r.b), o = u.ord; if (!P.ok) { u.path = null; u.prio = 1; continue; } // l'unité refait sa demande et réagit elle-même à l'échec
      if (o.k === 'move') { if (P.length) P[P.length - 1] = [o.x, o.z]; else P.push([o.x, o.z]); } else if (o.k === 'farm' && !u.ret) P.push([o.gx, o.gz]);
      u.path = P; u.pi = 0;
    }
    if (n) F.splice(0, n);
    if (this.tickN % 20 === 0) { this.routes = this.routes.filter((q) => this.t - q.t < (q.m ? 180 : 4)); for (const k in this.echecs) if (this.echecs[k] < this.t) delete this.echecs[k]; }
  },
  demande(u, rect, reach, breach) { // goto des troupes à terre
    if (!u.prio && (this.effort <= 0 || (this.file.length && !(u.ord.k === 'atk' || u.sub)))) { if (!u.req) this.file.push(u.id); u.req = { r: rect, p: reach, b: breach ? 1 : 0 }; if (!u.path) u.path = []; u.path.ok = true; u.pi = 0; return true; }
    u.req = null; u.prio = 0; u.path = this.route(u, rect, reach, breach); u.pi = 0; return u.path.ok;
  },
  route(u, rect, reach, breach) {
    const w = this.world, n = w.n, seul = reach < 1 && rect[0] === rect[2] && rect[1] === rect[3], b = !!breach; let [gi, gj] = rect;
    if (seul && w.inside(gi, gj) && !w.pass(gj * n + gi, u.o, this.own) && !w.wall[gj * n + gi]) { const Z = w.zones(), zu = w.zoneAt(u.x, u.z), s = w.proche(gi + 0.5, gj + 0.5, 6, (k) => Z[k] === zu); if (s) { gi = Math.floor(s[0]); gj = Math.floor(s[1]); rect = [gi, gj, gi, gj]; } } // point bouché : la case libre la plus proche
    const gx = (rect[0] + rect[2] + 1) / 2, gz = (rect[1] + rect[3] + 1) / 2, moi = [u.x, u.z], fini = (P, ok, c) => { P.ok = ok; this.effort -= c; return P; };
    if (seul && Math.abs(gx - u.x) + Math.abs(gz - u.z) < 14 && w.clear(moi, [gx, gz], u.o, this.own)) return fini([[gx, gz]], true, 25);
    let vu = 0; for (let q = this.routes.length - 1; q >= 0 && vu < 6; q--) { // un compagnon vient de trouver la route : on la suit
      const R = this.routes[q]; if (R.m || R.o !== u.o || R.b !== b || R.p !== reach || Math.abs(R.x - u.x) + Math.abs(R.z - u.z) > 12) continue;
      const pareil = R.r[0] === rect[0] && R.r[1] === rect[1] && R.r[2] === rect[2] && R.r[3] === rect[3]; if (!pareil && (!seul || !R.ok || Math.abs(R.gx - gx) + Math.abs(R.gz - gz) > 16)) continue;
      vu++; const P = R.P, L = P.length, fin = pareil ? L - 1 : L - 2; if (!pareil && !w.clear(P[fin], [gx, gz], u.o, this.own)) continue;
      for (let i = Math.min(2, fin); i >= 0; i--) if (w.clear(moi, P[i], u.o, this.own)) { const T = P.slice(i, fin + 1); if (!pareil) T.push([gx, gz]); return fini(T, R.ok, 60); }
    }
    const k = [u.o, b ? 1 : 0, reach, ...rect, w.zoneAt(u.x, u.z)].join(), e0 = w.effort || 0, P = w.path(u.x, u.z, rect, reach, u.o, this.own, b, false, this.echecs[k] ? 1000 : 1e9), c = w.effort - e0, ok = P.ok;
    if (!ok && c > 1000) this.echecs[k] = this.t + 8; // but hors d'atteinte : inutile de fouiller toute la carte à chaque essai
    if (P.length > 1) { this.routes.push({ o: u.o, b, p: reach, x: u.x, z: u.z, gx, gz, r: rect, P: P.slice(), ok, t: this.t }); this.oublie(); }
    return fini(P, ok, c + 40);
  },
  /* Ordre de bataille (v >= 12) : des lignes plus larges que profondes, face au but. Mêlée devant, puis tireurs selon leur portée, soigneurs, engins et canons au fond. */
  lignes(us, ord, queue) {
    if (us.some((u) => estNavire(u) || UD(u).cls === 'air') || us.every((u) => u.t === 'colon')) return false;
    const w = this.world, L = [[], [], [], [], []], cx = us.reduce((a, u) => a + u.x, 0) / us.length, cz = us.reduce((a, u) => a + u.z, 0) / us.length, a = MM.atan2(ord.x - cx, ord.z - cz), s = MM.sin(a), c = MM.cos(a);
    for (const u of us) { const d = UD(u); L[d.cls === 'work' || d.cls === 'heal' ? 3 : d.cls === 'siege' && d.range > 2 ? 4 : d.range < 2.5 || (d.cls === 'cav' && (d.eng || d.proj)) ? 0 : d.cls === 'arch' ? 2 : 1].push(u); } // chars et blindés ouvrent la marche
    const pas = L.map((l) => l.reduce((m, u) => Math.max(m, ecartAmple(u, UD(u), 0)), 0)), large = clamp(Math.sqrt(us.length * 3) * 1.25, 4, 26); // front, en cases
    const pied = us.filter((u) => UD(u).cls !== 'siege'), v = ord.k === 'amove' && pied.length ? pied.reduce((m, u) => Math.min(m, this.stats(u).speed), 99) : 0; // on marche au pas du plus lent, sauf les canons qui suivent
    const zone = w.zoneAt(us[0].x, us[0].z), Z = w.zones(), prises = new Set(); let rec = 0;
    L.forEach((l, q) => {
      if (!l.length) return; const e = pas[q], col = Math.max(1, Math.floor(large / e)), rangs = Math.ceil(l.length / col);
      l.sort((p, r) => (p.x - r.x) * c - (p.z - r.z) * s || p.id - r.id); // chacun garde son côté : les files ne se croisent pas
      for (let r = 0; r < rangs; r++) { const T = l.filter((_, i) => i % rangs === r); T.forEach((u, i) => {
        const lx = (i - (T.length - 1) / 2) * e + (r % 2 ? e * 0.25 : 0), lz = -rec - r * e; let x = clamp(ord.x + lx * c + lz * s, 0.5, this.n - 0.5), z = clamp(ord.z - lx * s + lz * c, 0.5, this.n - 0.5), k = Math.floor(z) * this.n + Math.floor(x);
        if (!w.pass(k, u.o, this.own) || (Z[k] !== zone && Z[Math.floor(ord.z) * this.n + Math.floor(ord.x)] === zone)) { const p = w.proche(x, z, 7, (m) => Z[m] === zone && !prises.has(m)); if (p) { x = p[0]; z = p[1]; k = Math.floor(z) * this.n + Math.floor(x); prises.add(k); } else { x = ord.x; z = ord.z; } }
        this.give(u, v ? { k: ord.k, x, z, a, v: UD(u).cls === 'siege' ? 0 : v } : { k: ord.k, x, z, a }, queue); }); }
      rec += rangs * e + 0.5;
    });
    return true;
  },
  oublie() { if (this.routes.length > 90) this.routes.splice(this.routes.findIndex((q) => !q.m || this.routes.length > 120), 1); },
  demandeMer(u, rect, reach, ok) { // ok : le but touche l'eau de ce navire ; sinon on s'en approche seulement
    if (!u.prio && (this.effort <= 0 || this.file.length)) { if (!u.req) this.file.push(u.id); u.req = { r: rect, p: reach, m: 1, f: ok ? 1 : 0 }; if (!u.path) u.path = []; u.path.ok = true; u.pi = 0; return true; }
    u.req = null; u.prio = 0; u.path = this.routeMer(u, rect, reach, ok); u.pi = 0; return u.path.ok;
  },
  routeMer(u, rect, reach, ok) { // les navires refont sans cesse les mêmes routes : on garde celles des trois dernières minutes
    const w = this.world, moi = [u.x, u.z];
    for (let q = this.routes.length - 1; q >= 0; q--) { const R = this.routes[q]; if (!R.m || R.p !== reach || Math.abs(R.x - u.x) + Math.abs(R.z - u.z) > 10 || R.r[0] !== rect[0] || R.r[1] !== rect[1] || R.r[2] !== rect[2] || R.r[3] !== rect[3]) continue;
      for (let i = Math.min(2, R.P.length - 1); i >= 0; i--) if (w.clear(moi, R.P[i], u.o, this.own, true)) { const T = R.P.slice(i); T.ok = R.ok && !!ok; this.effort -= 60; return T; } }
    const e0 = w.effort || 0, P = w.path(u.x, u.z, rect, reach, u.o, this.own, false, 2), c = w.effort - e0; this.effort -= Math.min(c, PAS_EFFORT * 3) + 40;
    if (P.length > 1) { this.routes.push({ m: 1, o: u.o, p: reach, x: u.x, z: u.z, r: rect, P: P.slice(), ok: P.ok, t: this.t }); this.oublie(); }
    P.ok = P.ok && !!ok; return P;
  },
  tient(u, e) { // le chemin en cours mène-t-il encore à la cible ?
    if (!this.file || !u.path || u.req || !u.path.ok || u.pi >= u.path.length || UD(u).cls === 'air' || estNavire(u)) return false; if (!e.u) return true;
    const f = u.path[u.path.length - 1]; return Math.abs(f[0] - e.x) + Math.abs(f[1] - e.z) < 1.4 + 0.12 * (Math.abs(u.x - e.x) + Math.abs(u.z - e.z));
  },
});
