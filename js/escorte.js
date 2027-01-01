/* European Empire — protéger, se ranger, attaquer ensemble. Ordres militaires ajoutés à la simulation :
   escorte : suivre une unité, un bâtiment ou les convois d'une route, et n'attaquer que ce qui les menace ;
   rdv : rejoindre sa place dans le rassemblement, puis attendre les autres avant l'ordre suivant ;
   formations (u.fo) : ligne, colonne, carré, dispersé, deux ailes. Sans elles, l'ordre de bataille de foule.js reste tel quel.
   Aucune partie ne change tant que personne ne donne ces ordres : pas de règle v à tester ici.
   À charger après commerce et secours, avant ordres. */
'use strict';
const FORMATIONS = {
  ligne: ['Ligne', 'Large et peu profonde : la mêlée devant, les tireurs derrière, les canons au fond.'],
  colonne: ['Colonne', 'Étroite et longue : pour passer un pont, un gué ou un défilé.'],
  carre: ['Carré', 'La mêlée tout autour, les tireurs, les soigneurs et les canons à l’abri au milieu.'],
  large: ['Dispersé', 'Des troupes très espacées : l’artillerie en touche moins à la fois.'],
  ailes: ['Deux ailes', 'La mêlée se partage à gauche et à droite et avance la première, les tireurs tiennent le centre.'],
};
const RDV = { recul: 16, pres: 15, attente: 240, panne: 15 }; // cases avant la cible ; en deçà, l'attaque part tout de suite ; secondes d'attente au plus ; une troupe bloquée si longtemps n'est plus attendue
const ESC = { zone: 8, laisse: 7, lent: 0.6 }; // rayon surveillé autour du protégé ; écart permis ensuite ; un convoi ne descend pas sous cette part de sa vitesse
const gardien = (u) => { const d = UD(u); return d.cls !== 'work' && d.cls !== 'air' && u.t !== 'porteavions' && !u.gar && !!(d.atk || d.heal || UNITS[u.t].foi || d.cls === 'siege'); }; // qui peut escorter et se ranger
const rangDe = (d) => (d.cls === 'work' || d.cls === 'heal' ? 3 : d.cls === 'siege' && d.range > 2 ? 4 : d.range < 2.5 || (d.cls === 'cav' && (d.eng || d.proj)) ? 0 : d.cls === 'arch' ? 2 : 1); // mêmes lignes que foule.js
{
  const P = Sim.prototype, { lignes, tickUnit, tickRoutes, damage } = P;
  Object.assign(P, {
    /* ---------- formations ---------- */
    /* la place de chacun autour de (x, z), face à l'angle a : [[unité, x, z], …]. Sert à l'ordre comme à l'aperçu. */
    places(us, x, z, a, f) {
      const s = MM.sin(a), c = MM.cos(a), E = (l) => l.reduce((m, u) => Math.max(m, ecartAmple(u, UD(u), 0)), 0.5) * (f === 'large' ? 1.9 : 1), R = [], cote = (l) => l.sort((p, r) => (p.x - r.x) * c - (p.z - r.z) * s || p.id - r.id);
      const bloc = (l, large, cx, cz) => { // des rangs de gauche à droite, du front vers le fond ; rend la profondeur
        if (!l.length) return 0; const e = E(l), col = Math.max(1, Math.floor(large / e) + (f === 'colonne' ? 1 : 0)), rangs = Math.ceil(l.length / col); cote(l);
        for (let r = 0; r < rangs; r++) { const T = l.filter((_, i) => i % rangs === r); T.forEach((u, i) => R.push([u, cx + (i - (T.length - 1) / 2) * e + (r % 2 ? e * 0.25 : 0), cz - r * e])); } return rangs * e + 0.5;
      };
      const L = [[], [], [], [], []]; for (const u of us) L[rangDe(UD(u))].push(u); const n = us.length, W = clamp(Math.sqrt(n * 3) * 1.25, 4, 26);
      if (f === 'carre') {
        const q = [...L[0], ...L[1], ...L[2], ...L[4], ...L[3]], k = Math.ceil(Math.sqrt(n)), e = E(us), m = (k - 1) / 2, C = []; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) C.push([(i - m) * e, (m - j) * e, Math.max(Math.abs(i - m), Math.abs(j - m))]);
        C.sort((p, r) => r[2] - p[2] || r[1] - p[1] || p[0] - r[0]); q.forEach((u, i) => R.push([u, C[i][0], C[i][1]])); // les places vides restent au milieu
      } else if (f === 'ailes') {
        let M = [...L[0], ...L[1]], T = [L[2], L[3], L[4]]; if (M.length < 2) { M = us.slice(); T = []; } cote(M); const d = Math.ceil(M.length / 2), g = clamp(Math.sqrt(d * 2) * 1.3, 1.5, 12), nt = T.reduce((v, l) => v + l.length, 0), mi = nt ? clamp(Math.sqrt(nt * 3) * 1.25, 3, 18) : 3, o = mi / 2 + g / 2 + 1.6;
        bloc(M.slice(0, d), g, -o, 2); bloc(M.slice(d), g, o, 2); let p = 0; for (const l of T) p += bloc(l, mi, 0, -p);
      } else { let p = 0; for (const l of L) p += bloc(l, f === 'colonne' ? clamp(Math.sqrt(n) * 0.55, 1.5, 6) : f === 'large' ? W * 1.6 : W, 0, -p); }
      const w = this.world, Z = w.zones(), zo = w.zoneAt(us[0].x, us[0].z), prises = new Set();
      return R.map(([u, lx, lz]) => { let X = clamp(x + lx * c + lz * s, 0.5, this.n - 0.5), Y = clamp(z - lx * s + lz * c, 0.5, this.n - 0.5); const k = Math.floor(Y) * this.n + Math.floor(X); if (!w.pass(k, u.o, this.own) || Z[k] !== zo) { const p = w.proche(X, Y, 7, (m) => Z[m] === zo && !prises.has(m)); if (p) { X = p[0]; Y = p[1]; prises.add(Math.floor(Y) * this.n + Math.floor(X)); } else { X = x; Y = z; } } return [u, X, Y]; });
    },
    formeDe(us) { const f = us[0] && us[0].fo; return f && us.every((u) => u.fo === f) ? f : ''; },
    allure(us) { const q = us.filter((u) => UD(u).cls !== 'siege'); return (q.length ? q : us).reduce((m, u) => Math.min(m, this.stats(u).speed), 99); }, // au pas du plus lent, les canons à part
    lignes(us, ord, queue) { // un ordre de marche ordinaire garde la formation choisie
      const f = this.formeDe(us); if (!f || us.some((u) => !gardien(u) || estNavire(u))) return lignes.call(this, us, ord, queue);
      const a = MM.atan2(ord.x - us.reduce((t, u) => t + u.x, 0) / us.length, ord.z - us.reduce((t, u) => t + u.z, 0) / us.length); this.ranger2(us, ord.k, ord.x, ord.z, a, f, queue); return true;
    },
    ranger2(us, k, x, z, a, f, queue) { const v = this.allure(us); for (const [u, X, Y] of this.places(us, x, z, a, f)) this.give(u, { k, x: X, z: Y, a, v: UD(u).cls === 'siege' ? 0 : v }, queue); },
    /* ---------- attaque groupée ---------- */
    pointRdv(us, x, z) { // un lieu sur la route de la cible, hors de portée de ses défenses ; null si l'on est déjà tout près
      const n = us.length, cx = us.reduce((t, u) => t + u.x, 0) / n, cz = us.reduce((t, u) => t + u.z, 0) / n, w = this.world; if (MM.hypot(x - cx, z - cz) < RDV.pres) return null;
      const u = us.reduce((p, q) => (MM.hypot(q.x - cx, q.z - cz) < MM.hypot(p.x - cx, p.z - cz) ? q : p)), i = Math.floor(x), j = Math.floor(z), Q = [[u.x, u.z], ...w.path(u.x, u.z, [i, j, i, j], 1, u.o, this.own, true)];
      for (let q = Q.length - 1; q > 0; q--) { const A = Q[q], B = Q[q - 1], L = MM.hypot(A[0] - B[0], A[1] - B[1]), m = Math.max(1, Math.ceil(L)); for (let r = 0; r <= m; r++) { const X = A[0] + ((B[0] - A[0]) * r) / m, Y = A[1] + ((B[1] - A[1]) * r) / m; if (MM.hypot(X - x, Y - z) >= RDV.recul && this.free(X, Y, u.o)) return [X, Y]; } } return null;
    },
    assaut(us, x, z, e) { // tous se rassemblent, puis partent ensemble ; renvoie 'rdv', 'direct' ou 'no'
      const T = us.filter((u) => !estNavire(u)), N = us.filter(estNavire), vise = (L, file) => { if (e) { const A = L.filter((u) => { const d = UD(u); return (d.atk && !(d.onlyBld && e.u) && !this.horsAtteinte(u, d, e)) || UNITS[u.t].foi; }), B = L.filter((u) => !A.includes(u)); if (A.length) this.order(A.map((u) => u.id), { k: 'atk', id: e.id }, file); if (B.length) this.order(B.map((u) => u.id), { k: 'amove', x, z }, file); } else if (L.length) this.order(L.map((u) => u.id), { k: 'amove', x, z }, file); };
      if (N.length) vise(N); if (!T.length) return N.length ? 'direct' : 'no'; const p = T.length > 1 ? this.pointRdv(T, x, z) : null; if (!p) { vise(T); return 'direct'; }
      const a = MM.atan2(x - p[0], z - p[1]), f = this.formeDe(T) || 'ligne', g = this.nextId++; for (const [u, X, Y] of this.places(T, p[0], p[1], a, f)) this.give(u, { k: 'rdv', x: X, z: Y, a, g });
      const v = this.allure(T); if (e) vise(T, true); else for (const [u, X, Y] of this.places(T, x, z, a, f)) this.give(u, { k: 'amove', x: X, z: Y, a, v: UD(u).cls === 'siege' ? 0 : v }, true); return 'rdv';
    },
    tickRdv(u) { // marche comme un assaut, puis tient sa place jusqu'à l'arrivée de tous
      const o = u.ord; if (o.la) { // arrivé
        if ((o.w = (o.w || 0) - TICK) <= 0) { o.w = 0.5; let reste = false; if (this.t < o.fin) for (const q of this.units.values()) if (q.o === u.o && q.ord.k === 'rdv' && q.ord.g === o.g && !q.ord.la) { reste = true; break; } if (!reste) { this.done(u); return; } if (!u.sub) { const d = UD(u), e = d.atk && this.findEnemy(u, d.los * 0.95, d); if (e) { u.sub = e.id; u.path = null; u.repath = 0; } } }
        if (!u.sub && MM.hypot(u.x - o.x, u.z - o.z) < 1.6) { u.px = u.x; u.pz = u.z; u.mv = 0; u.act = 0; u.path = null; if (u.cd > 0) u.cd -= TICK; u.dir = turn(u.dir, o.a, 0.2); return; }
      }
      else if (u.sub && MM.hypot(u.x - o.x, u.z - o.z) < 6) { o.la = 1; o.fin = this.t + RDV.attente; } // il se bat déjà au rendez-vous : il ne retient pas les autres
      else if (u.sub || o.st === undefined || MM.hypot(u.x - o.sx, u.z - o.sz) > 1.5) { o.st = this.t; o.sx = u.x; o.sz = u.z; } else if (this.t - o.st > RDV.panne) { o.la = 1; o.fin = this.t + RDV.attente; } // bloqué : les autres ne l'attendent plus
      const n = u.next; u.next = null; o.k = 'amove'; tickUnit.call(this, u); o.k = 'rdv'; u.next = n; if (u.ord !== o) { u.ord = o; u.path = null; u.sub = 0; if (!o.la) { o.la = 1; o.fin = this.t + RDV.attente; } } // la marche est finie : on reste au rendez-vous
    },
    /* ---------- protéger ---------- */
    peutGarder(u, e) { return !!e && e.hp > 0 && e !== u && gardien(u) && !e.gar && (e.o === u.o || this.rel[u.o][e.o] === 2) && (estNavire(u) ? estNavire(e) || (!e.u && estPort(e.t)) : !estNavire(e)); },
    peutSuivre(u, r) { return !!r && gardien(u) && r.tp !== 'air' && estNavire(u) === (r.tp === 'mer') && [r.a, r.b].some((i) => i === u.o || this.rel[u.o][i] === 2); },
    escorter(us, e, r, queue) { // e : unité ou bâtiment, ou r : route commerciale ; renvoie le nombre de gardes
      const q = us.filter((u) => (r ? this.peutSuivre(u, r) : this.peutGarder(u, e))).sort((a, b) => rangDe(UD(a)) - rangDe(UD(b)) || a.id - b.id); q.forEach((u, i) => this.give(u, r ? { k: 'escorte', rt: r.id, cv: 0, i, n: q.length } : { k: 'escorte', id: e.id, i, n: q.length }, queue)); return q.length;
    },
    protege(u) { // ce que l'unité protège en ce moment : { x, z, v, dx, dz, r, e }, ou null si c'est fini
      const o = u.ord; if (o.rt === undefined) {
        const e = this.get(o.id); if (!this.peutGarder(u, e)) return null; if (!e.u) return { x: e.x, z: e.z, v: 0, dx: 0, dz: 0, r: e.s / 2 + 1.2, e };
        const v = e.mv ? this.stats(e).speed : 0; return { x: e.x, z: e.z, v, dx: MM.sin(e.dir), dz: MM.cos(e.dir), r: estNavire(e) ? 3.4 : UD(e).eng || UD(e).cls === 'siege' ? 2 : 1.6, e };
      }
      const r = (this.accords || []).find((q) => q.id === o.rt); if (!this.peutSuivre(u, r)) return null; if (!r.P || r.P.length < 2) return r.mort ? null : { x: u.x, z: u.z, v: 0, dx: 0, dz: 0, r: 0 };
      if (r.tp === 'rail') { if (o.P !== r.P.length) { o.P = r.P.length; let l = 0; for (let i = 1; i < r.P.length; i++) l += MM.hypot(r.P[i][0] - r.P[i - 1][0], r.P[i][1] - r.P[i - 1][1]); const [x, z, ux, uz] = posConvoi({ P: r.P, l, re: 0 }, (l * (o.i + 1)) / (o.n + 1)), h = MM.hypot(ux, uz) || 1; o.px = x + (uz / h) * 1.4; o.pz = z - (ux / h) * 1.4; } return r.mort && !r.cv.length ? null : { x: o.px, z: o.pz, v: 0, dx: 0, dz: 0, r: 0 }; } // un train ne s'accompagne pas à pied : chacun tient un poste le long de la voie
      let c = r.cv.find((q) => q.id === o.cv); if (!c && r.cv.length) { const N = {}; for (const q of this.units.values()) if (q.o === u.o && q.ord.k === 'escorte' && q.ord.rt === r.id && q.ord.cv) N[q.ord.cv] = (N[q.ord.cv] || 0) + 1; let bd = 1e9; for (const q of r.cv) { const [x, z] = posConvoi(q, q.s), d = MM.hypot(x - u.x, z - u.z) + 8 * (N[q.id] || 0); if (d < bd) { bd = d; c = q; } } o.cv = c.id; }
      if (!c) { o.cv = 0; return r.mort ? null : { x: r.P[0][0], z: r.P[0][1], v: 0, dx: 0, dz: 0, r: 2 }; } // entre deux voyages, on attend au point de départ
      const [x, z, ux, uz] = posConvoi(c, Math.min(c.l, c.s + Math.max(0, this.t - c.ts) * allure(c))), h = MM.hypot(ux, uz) || 1; return { x, z, v: allure(c), dx: ux / h, dz: uz / h, r: r.tp === 'mer' ? 3.2 : 1.6, c };
    },
    tickEscorte(u) {
      if (u.hp <= 0) return; u.px = u.x; u.pz = u.z; u.mv = 0; if (u.cd > 0) u.cd -= TICK; if (u.chute) { if (this.t < u.chute) return; u.chute = 0; }
      const o = u.ord, d = UD(u), st = this.stats(u), p = this.protege(u); if (!p) { if (o.rt === undefined && !this.get(o.id)) this.ev.push({ k: 'sansgarde', o: u.o, id: o.id, x: u.x, z: u.z }); this.done(u); return; }
      const e = p.e, zone = ESC.zone + (e && !e.u ? e.s / 2 : 0), loin = (q) => MM.hypot(q.x - p.x, q.z - p.z); if (e) e.esc = this.t; u.scan -= TICK; // e.esc : il est gardé, damage retient qui le frappe
      if (d.heal) { if (u.scan <= 0) { u.scan = 0.6; u.sub = e && e.u && organique(e) && e.hp < this.maxHp(e) * 0.98 ? e.id : this.findHurt(u, 6)?.id || 0; } const h = this.units.get(u.sub); if (h && loin(h) < zone && this.healing(u, h, st, d)) return; u.sub = 0; }
      else if (d.atk) {
        if (u.scan <= 0) { u.scan = 0.45; const a = e && e.agr && this.t - e.agt < 6 ? this.units.get(e.agr) : null, ok = (q) => q && q.hp > 0 && !(d.onlyBld && q.u) && !this.horsAtteinte(u, d, q); let q = null; if (a && this.hostile(u.o, a) && ok(a) && loin(a) < zone + ESC.laisse) q = a; else { const f = this.findEnemy(u, Math.max(st.range + 1.5, Math.min(d.los, zone)), d); if (f && (f.u ? loin(f) <= zone : this.dist(u, f) <= st.range)) q = f; } // l'agresseur d'abord, puis ce qui approche
          if (q && q.id !== u.sub && !(u.act && q !== a)) { u.sub = q.id; u.path = null; u.repath = 0; } }
        if (u.sub) { const q = this.get(u.sub); if (q && loin(u) <= zone + ESC.laisse && !this.engage(u, q, st, d)) return; u.sub = 0; u.path = null; u.scan = Math.max(u.scan, 0.3); } // il ne se laisse pas entraîner au loin
      }
      u.act = 0; const g = p.r ? estNavire(u) ? 6 : 8 : 1, t = Math.floor(o.i / g), k = Math.min(g, o.n - t * g), an = (o.i % g) * ((Math.PI * 2) / k) + t * 0.4 + 0.6, r = p.r && p.r + t * (estNavire(u) ? 2.4 : 1.3) + (d.cls === 'siege' || d.cls === 'cav' ? 0.5 : 0), av = Math.min(1.6, p.v * 0.7); let x = clamp(p.x + MM.sin(an) * r + p.dx * av, 0.5, this.n - 0.5), z = clamp(p.z + MM.cos(an) * r + p.dz * av, 0.5, this.n - 0.5);
      if (!this.libre(u, x, z)) { x = p.x; z = p.z; if (MM.hypot(x - u.x, z - u.z) < (e && !e.u ? e.s + 1.5 : 1.7)) { u.path = null; return; } } const D = MM.hypot(x - u.x, z - u.z); if (D < (u.path ? 0.5 : p.v ? 0.8 : 1.5)) { u.path = null; return; }
      u.repath = (u.repath || 0) - TICK; if (!u.path || (u.repath <= 0 && !u.req && (D < 14 || u.pi >= u.path.length || MM.hypot(o.gx - x, o.gz - z) > 3))) { u.repath = 0.6; o.gx = x; o.gz = z; const i = Math.floor(x), j = Math.floor(z); this.goto(u, [i, j, i, j], 0, true); if (!u.req && u.path.ok && u.path.length) u.path[u.path.length - 1] = [x, z]; }
      if (d.atk && this.breach(u, st, d)) return; if (this.step(u, D > 2.5 || !p.v ? st.speed : Math.min(st.speed, p.v * 1.25 + 0.2))) { u.path = null; if (u.fail > 4) { u.fail = 0; u.repath = 1.5; } }
    },
    tickUnit(u) { const k = u.ord.k; return k === 'escorte' ? this.tickEscorte(u) : k === 'rdv' && u.hp > 0 ? this.tickRdv(u) : tickUnit.call(this, u); },
    damage(src, e, ...r) { if (src && src.u && e && e.esc !== undefined && this.t - e.esc < 1 && src.o !== e.o) { e.agr = src.id; e.agt = this.t; } return damage.call(this, src, e, ...r); },
    tickRoutes() { // un convoi va au pas de ses gardes, sans jamais trop ralentir
      const V = {}; for (const u of this.units.values()) { const o = u.ord; if (o.k !== 'escorte' || !o.cv) continue; const r = this.accords.find((q) => q.id === o.rt), c = r && r.cv.find((q) => q.id === o.cv); if (!c) continue; const [x, z] = posConvoi(c, c.s); if (MM.hypot(x - u.x, z - u.z) < 7) V[c.id] = Math.min(V[c.id] || 99, this.stats(u).speed * 0.95); }
      for (const r of this.accords) if (r.tp === 'terre' || r.tp === 'mer') for (const c of r.cv) { if (V[c.id] === undefined && c.v0 === undefined) continue; if (c.v0 === undefined) c.v0 = c.v; c.v = V[c.id] === undefined ? c.v0 : clamp(V[c.id], c.v0 * ESC.lent, c.v0); } return tickRoutes.call(this);
    },
  });
}
