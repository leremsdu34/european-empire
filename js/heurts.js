/* European Empire — escarmouches : un accrochage limité entre deux pays en paix, sans guerre générale (parties v >= V_HEURT).
   Un accrochage oppose deux peuples autour d'un lieu, le temps que durent les coups. Le reste des deux pays demeure en paix, et les alliés n'entrent pas en jeu.
   Chaque peuple garde une tension envers les autres (players[i].ten) : elle monte avec les pertes subies, retombe avec le temps. Au-dessus de son seuil, un dirigeant déclare la guerre.
   À charger après combat, ai et essai. */
'use strict';
const V_HEURT = 34;
const HEURT = { max: 12, rayon: 13, calme: 20, chaud: 8, debut: 5, soldat: 4, civil: 8, legers: 4, fort: 12, bat: 15, baisse: 6, repar: 180, raid: 75, pause: 100 };
const heurtInterdit = (e) => !e.u && (e.t === 'halle' || e.t === 'grandcairn'); // s'en prendre au cœur d'un pays, c'est la guerre
const heurtEntre = (S, a, b) => S.heurts.find((h) => (h.p === a && h.q === b) || (h.p === b && h.q === a));
const tension = (S, i, j) => (S.players[i].ten && S.players[i].ten[j]) || 0; // ce que i a sur le cœur contre j
const seuilGuerre = (S, i, j) => Math.round(clamp(60 - leaderOf(S.players[i]).agress * 40 + S.players[i].op[j] * 0.2, 20, 70));
/* un tort fait par a à b : la tension monte, l'opinion baisse. La guerre éventuelle se décide dans tickHeurts. */
function incident(S, a, b, pts, x, z) {
  if (!S.heurtsOk || a === b || a < 0 || b < 0 || S.rel[a][b] !== 1) return; const p = S.players[b], T = p.ten || (p.ten = S.players.map(() => 0));
  if (p.treaty[a] > S.t) pts *= 2; T[a] = Math.min(100, (T[a] || 0) + pts); addOp(S, b, a, -pts * 0.4);
}
{
  const P = Sim.prototype, damage = P.damage;
  Object.defineProperty(P, 'heurtsOk', { get() { return this.o.v >= V_HEURT || !!this.o.sh; } });
  Object.assign(P, {
    /* e est-il une cible permise pour le peuple o ? auto : seuls soldats et défenses sont visés sans ordre, jamais un civil ni une maison */
    heurte(o, e, auto) {
      if (e.o === o) return false; const h = heurtEntre(this, o, e.o); if (!h || this.rel[o][e.o] !== 1) return false;
      if (!auto && h.ci.includes(e.id) && (h.a === o || h.a < 0)) return true; if (!h.on) return false;
      if (auto) { if (e.u ? !UD(e).atk || UD(e).cls === 'work' : !BUILDINGS[e.t].atk || e.p < 1) return false; } else if (heurtInterdit(e)) return false;
      return e.heu > this.t || MM.hypot(e.x - h.x, e.z - h.z) <= HEURT.rayon;
    },
    /* o envoie quelques soldats contre e. Renvoie leur nombre. */
    escarmouche(o, ids, id) {
      const e = this.get(id); if (!this.heurtsOk || this.enPaix() || !e || e.o === o || this.rel[o][e.o] !== 1 || heurtInterdit(e)) return 0;
      let h = heurtEntre(this, o, e.o); const deja = h ? h.us.filter((i) => { const u = this.units.get(i); return u && u.o === o && u.ord.k === 'atk' && !ids.includes(i); }).length : 0;
      const us = ids.map((i) => this.units.get(i)).filter((u) => { if (!u || u.o !== o) return false; const d = UD(u); return d.atk && d.cls !== 'work' && d.cls !== 'air' && !UNITS[u.t].nb && !(d.onlyBld && e.u) && !this.horsAtteinte(u, d, e); }).sort((a, b) => this.dist(a, e) - this.dist(b, e) || a.id - b.id).slice(0, Math.max(0, HEURT.max - deja));
      if (!us.length) return 0;
      if (!h) this.heurts.push((h = { p: o, q: e.o, a: o, on: 0, x: e.x, z: e.z, t0: this.t, fin: 0, ci: [], us: [] })); else if (h.a !== o && !this.heurte(o, e)) h.a = h.on ? -1 : o; // la victime rend les coups ailleurs : chacun répond des siens
      if (!h.ci.includes(id)) h.ci.push(id); for (const u of us) { if (!h.us.includes(u.id)) h.us.push(u.id); this.give(u, { k: 'atk', id }); } return us.length;
    },
    damage(src, e, ...r) {
      const o = src ? src.o : -1; if (!e || o < 0 || o === e.o || !this.heurtsOk || this.foe(o, e.o)) return damage.call(this, src, e, ...r);
      const h = heurtEntre(this, o, e.o); if (!h || this.rel[o][e.o] !== 1) return; if (e.hp <= 0) return; // un tir parti avant le retour au calme ne blesse plus
      const v = e.o; if (!h.on) { h.on = 1; h.t0 = this.t; incident(this, o, v, HEURT.debut, e.x, e.z); this.ev.push({ k: 'heurt', f: 'debut', a: o, b: v, x: e.x, z: e.z }); }
      h.x = e.x; h.z = e.z; h.fin = this.t + HEURT.calme; if (src.id && src.hp > 0) src.heu = this.t + HEURT.chaud;
      damage.call(this, src, e, ...r); if (e.hp > 0 || h.a === v) return; // l'agresseur ne se plaint pas de ses pertes
      const D = e.u ? UD(e) : BUILDINGS[e.t]; incident(this, o, v, e.u ? (D.atk && D.cls !== 'work' ? HEURT.soldat * (D.pop || 1) : HEURT.civil) : D.wall || D.gate || D.flat ? HEURT.legers : D.atk ? HEURT.fort : HEURT.bat, e.x, e.z);
    },
    tickHeurts() { // une fois par seconde
      if (!this.heurtsOk) return;
      for (const h of this.heurts) {
        if (this.rel[h.p][h.q] !== 1 || !this.players[h.p].alive || !this.players[h.q].alive) { h.out = 1; continue; }
        h.ci = h.ci.filter((i) => { const e = this.get(i); return e && e.hp > 0; }); const V = h.us.map((i) => this.units.get(i)).filter(Boolean), n0 = h.us.length;
        if (!h.on) { if (!V.some((u) => u.ord.k === 'atk' && h.ci.includes(u.ord.id))) h.out = 1; continue; } // en marche vers la cible
        const p = h.a >= 0 ? this.players[h.a] : null; if (p && p.ai && !h.r && (this.t - h.t0 > HEURT.raid || V.length * 3 <= n0)) { h.r = 1; h.ci = []; const s = this.world.starts[p.i]; if (V.length) this.order(V.map((u) => u.id), { k: 'move', x: s.x, z: s.z + 5 }); } // l'ordinateur se retire
        if (this.t > h.fin) { h.out = 1; this.ev.push({ k: 'heurt', f: 'fin', a: h.p, b: h.q, x: h.x, z: h.z }); }
      }
      if (this.heurts.some((h) => h.out)) this.heurts = this.heurts.filter((h) => !h.out);
      for (const p of this.players) { if (!p.ten || !p.alive) continue;
        for (const q of this.players) { const j = q.i; if (!p.ten[j]) continue; if (this.rel[p.i][j] !== 1 || !q.alive) { p.ten[j] = 0; continue; } const T = p.ten[j], M = seuilGuerre(this, p.i, j);
          if (p.ai && !p.garde && !this.enPaix()) {
            if (T >= M && DIFF[this.o.diff].attaque) { p.ten[j] = 0; p.warT = this.t; declareWar(this, p.i, j); if (!q.ai) mail(this, p.i, j, 'war', 'war'); continue; }
            if (T >= M / 2 && !q.ai) { const R = p.rep || (p.rep = {}); if (!(R[j] > this.t) && mail(this, p.i, j, 'repar', 'heurt', { res: 'gold', amt: 60 + 30 * p.era })) R[j] = this.t + HEURT.repar; }
          }
          p.ten[j] = Math.max(0, T - 1 / HEURT.baisse); } }
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_HEURT) S.o.sh = 1; return S; }; // sauvegardes solo
}
/* réponse à une demande de réparation */
function repare(S, m, H, ok) {
  const p = S.players[m.from], me = S.players[H], T = p.ten || (p.ten = S.players.map(() => 0));
  if (ok && me[m.res] >= m.amt) { me[m.res] -= m.amt; p[m.res] += m.amt; T[H] = 0; addOp(S, m.from, H, 10); const h = heurtEntre(S, H, m.from); if (h) { S.heurts = S.heurts.filter((x) => x !== h); S.ev.push({ k: 'heurt', f: 'fin', a: h.p, b: h.q, x: h.x, z: h.z }); } return dipSay(S, p, 'yes', H); }
  if (S.rel[H][m.from] === 1) T[H] = Math.min(100, (T[H] || 0) + 6); addOp(S, m.from, H, -6); return dipSay(S, p, 'cold', H);
}
/* L'ordinateur qui cherche querelle commence par un coup de main. Vrai : il s'en tient là pour l'instant ; faux : il passe à la guerre. */
function aiHeurt(S, p, q) {
  if (!S.heurtsOk || q.wonder > 0 || q.rich > 0 || S.rel[p.i][q.i] !== 1 || p.op[q.i] < -60) return false;
  if (S.heurts.some((h) => h.a === p.i) || S.t < (p.hT || 0)) return true; const N = p.hn || (p.hn = {}); if ((N[q.i] || 0) >= (DIFF[S.o.diff].eco > 1 ? 1 : 2)) { N[q.i] = 0; return false; }
  const W = S.world, h = W.starts[p.i], s = W.starts[q.i], us = [...S.units.values()].filter((u) => u.o === p.i && u.ord.k === 'idle' && UD(u).atk && ['inf', 'arch', 'cav'].includes(UD(u).cls) && u.t !== 'eclaireur').sort((a, b) => MM.hypot(a.x - s.x, a.z - s.z) - MM.hypot(b.x - s.x, b.z - s.z) || a.id - b.id); const n = Math.min(6, Math.floor(us.length * 0.6)); if (n < 3) return false;
  if (MAPS[S.o.map].europe && !aiAtteint(S, us[0], q)) return false; let e = null, bd = 1e9; // un bâtiment à l'écart, sans défense
  for (const b of S.blds.values()) { const D = BUILDINGS[b.t]; if (b.o !== q.i || b.p < 1 || D.wall || D.gate || D.flat || D.mer || D.atk || heurtInterdit(b)) continue; const d = MM.hypot(b.x - h.x, b.z - h.z) - Math.min(24, MM.hypot(b.x - s.x, b.z - s.z)) * 0.6; if (d < bd) { bd = d; e = b; } }
  if (!e || !S.escarmouche(p.i, us.slice(0, n).map((u) => u.id), e.id)) return false; N[q.i] = (N[q.i] || 0) + 1; p.hT = S.t + HEURT.pause; return true;
}
