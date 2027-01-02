/* European Empire — missile à longue portée (parties v >= V_LONG, constante dans data.js ; une partie solo plus ancienne le reçoit quand on la reprend, o.lg).
   Tiré par la frégate multimission ou par le lance-missiles (unité lanceur). Cher, et trois au plus par pays.
   Batteries antiaériennes de missiles, fixes et mobiles : elles tirent sur les missiles à longue portée et de croisière qui passent à leur portée.
   u.ml : missiles à bord ; u.lt : instant où le prochain sera prêt ; b.ic : instant où la batterie peut de nouveau intercepter.
   À charger après armes, solair, savoirs et ai. */
'use strict';
const LONGUE = { gold: 600, petrole: 180, T: 75, bord: 1, total: 3, atk: 1100, zone: 2.6, vitesse: 15, rayon: 2.4 }; // rayon : par rapport au missile de croisière
const PARADE = { long: 0.55, croisiere: 0.65, radar: 0.2, courte: 0.3, recharge: 4, vol: 0.55 }; // chances d'une batterie, plus sous un radar ; courte : missiles de courte portée de l'Autriche
const AI_LONGUE = { tresdifficile: 800, extreme: 540 }; // secondes entre deux tirs d'un ordinateur ; rien aux autres niveaux
const V_TOUS = 60, AI_LONGUE2 = { tresfacile: 900, facile: 1200, normal: 1050, difficile: 930, ...AI_LONGUE }, aTous = (o) => o.v >= V_TOUS || !!o.lt; // tous les niveaux ; en Très facile, seulement en riposte à un missile à longue portée reçu (p.a.lgV)
{
  const P = Sim.prototype, { tickShots } = P;
  Object.defineProperty(P, 'longOk', { get() { return aLong(this.o); } });
  Object.assign(P, {
    tireurLong(u) { return this.longOk && (u.t === 'lanceur' || this.fregate(u)); },
    rayonLong() { return Math.round(this.rayonCrois() * LONGUE.rayon); },
    missilesLong(u) { return (u.ml || 0) + (u.lt && this.t >= u.lt ? 1 : 0); },
    stockLong(o) { let n = 0; for (const u of this.units.values()) if (u.o === o && this.tireurLong(u)) n += this.missilesLong(u) + (u.lt > this.t ? 1 : 0); return n; },
    prixLong() { return this.cles ? { gold: LONGUE.gold, petrole: LONGUE.petrole } : { gold: LONGUE.gold + 150 }; },
    armerLong(u) {
      const p = this.players[u.o]; if (!this.tireurLong(u) || this.sansMissile(p) || u.lt > this.t || this.missilesLong(u) >= LONGUE.bord || this.stockLong(u.o) >= LONGUE.total) return 'no';
      const c = this.prixLong(); if (!this.can(p, c)) return 'res'; this.pay(p, c); u.ml = this.missilesLong(u); u.lt = this.t + LONGUE.T; return 'ok';
    },
    tirLong(u, x, z, e) { // vers un lieu ou une cible à terre
      const n = this.tireurLong(u) ? this.missilesLong(u) : 0; if (!n) return 'no'; if (e) { x = e.x; z = e.z; } const L = MM.hypot(x - u.x, z - u.z); if (L > this.rayonLong() || (!e && this.world.water[Math.floor(z) * this.n + Math.floor(x)])) return 'loin';
      if (!e) { let bd = 2; for (const b of this.blds.values()) { if (!this.foe(b.o, u.o)) continue; const d = MM.hypot(b.x - x, b.z - z) - b.s / 2; if (d < bd) { bd = d; e = b; } } if (e) { x = e.x; z = e.z; } }
      u.ml = n - 1; if (u.lt && this.t >= u.lt) u.lt = 0;
      this.shots.push({ id: this.nextId++, k: 'rocket', crois: 1, lg: 1, x: u.x, z: u.z, y: 0.4, tx: x, tz: z, tid: e ? e.id : 0, sid: u.id, so: u.o, sx: u.x, sz: u.z, t: 0, T: Math.max(1.5, L / LONGUE.vitesse), atk: LONGUE.atk, cls: 'siege', bonus: { arme: 'croisiere' }, splash: LONGUE.zone });
      this.ev.push({ k: 'shoot', p: 'rocket', x: u.x, z: u.z, tx: x, tz: z, y: 0.5, big: true, id: u.id, fl: 0 }); const b = e || this.blds.get(this.world.occ[Math.floor(z) * this.n + Math.floor(x)]); this.ev.push({ k: 'missile', f: 'tir', o: u.o, v: b ? b.o : -1, x, z }); const w = b && this.players[b.o]; if (w && w.ai && w.a && aTous(this.o) && w.a.lgV === undefined) w.a.lgV = u.o; return 'ok';
    },
    /* ---------- interception ---------- */
    chanceParade(b, s) { // 0 : cette batterie ne peut rien contre un missile
      if (!(b.hp > 0) || b.sol) return 0; const p = this.players[b.o], court = p.f === 'autriche'; if (b.u ? !(UNITS[b.t].ciel && b.e > 6) : !(b.t === 'solair' && b.p >= 1 && p.era > 6 && !FLAK[p.f])) return 0;
      return (court ? PARADE.courte : s.lg ? PARADE.long : PARADE.croisiere) + (b.rd ? PARADE.radar : 0);
    },
    interceptions() {
      const M = this.shots.filter((s) => s.crois); if (!M.length) return; let D = null;
      for (const s of M) {
        if (s.fin) { if (this.t >= s.fin) { s.dead = true; const q = s.t / s.T; this.ev.push({ k: 'missile', f: 'pare', o: s.so, v: s.par, lg: s.lg, x: s.sx + (s.tx - s.sx) * q, z: s.sz + (s.tz - s.sz) * q, h: s.ph }); } continue; }
        if (s.T - s.t < PARADE.vol + 0.1) continue; if (!D) { D = []; for (const u of this.units.values()) if (UNITS[u.t].ciel) D.push(u); for (const b of this.blds.values()) if (b.t === 'solair') D.push(b); } if (!D.length) return;
        const q = s.t / s.T, x = s.sx + (s.tx - s.sx) * q, z = s.sz + (s.tz - s.sz) * q;
        for (const b of D) {
          if (!this.foe(b.o, s.so) || (b.ic || 0) > this.t || (s.es && s.es.includes(b.id))) continue; const c = this.chanceParade(b, s); if (!c || MM.hypot(b.x - x, b.z - z) > this.stats(b).range + (b.s || 0) / 2) continue;
          (s.es || (s.es = [])).push(b.id); b.ic = this.t + PARADE.recharge; const ok = this.rng.next() < c, q2 = Math.min(1, (s.t + PARADE.vol) / s.T), L = MM.hypot(s.tx - s.sx, s.tz - s.sz), h = 0.5 + 0.36 * L * q2 * (1 - q2), d = ok ? 0 : 1.6, tx = s.sx + (s.tx - s.sx) * q2 + d, tz = s.sz + (s.tz - s.sz) * q2 + d;
          this.shots.push({ id: this.nextId++, k: 'rocket', x: b.x, z: b.z, y: 0.9, tx, tz, tid: 0, sid: b.id, so: b.o, sx: b.x, sz: b.z, t: 0, T: PARADE.vol, atk: 0, cls: '', splash: 0, haut: h }); this.ev.push({ k: 'shoot', p: 'rocket', x: b.x, z: b.z, tx, tz, y: 0.9, big: true, id: b.id, fl: 0 });
          if (ok) { s.fin = this.t + PARADE.vol - TICK / 2; s.par = b.o; s.ph = h; break; }
        }
      }
      if (M.some((s) => s.dead)) this.shots = this.shots.filter((s) => !s.dead);
    },
    tickShots() { if (this.longOk) this.interceptions(); tickShots.call(this); },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_LONG) S.o.lg = 1; if (S && S.o.v < V_TOUS) S.o.lt = 1; return S; }; // sauvegardes solo
}
/* ---------- ordinateurs ---------- */
{
  const ciel = aiCiel; aiCiel = function (S, p, army, B) { // deux batteries au moins quand un ennemi possède de quoi tirer ces missiles
    const r = ciel(S, p, army, B); if (r || !S.longOk) return r; let n = 0; for (const u of S.units.values()) if (S.foe(u.o, p.i) && (S.tireurLong(u) || (S.croiseur(u) && u.t !== 'trebuchet'))) { n = 1; break; } if (!n) return null;
    return army.filter((u) => u.t === 'sam').length + B.reduce((s, b) => s + b.q.filter((q) => q.k === 'u' && q.id === 'sam').length, 0) < 2 ? 'sam' : null;
  };
  const air = aiAir; aiAir = function (S, p, U, B, spare, home) {
    air(S, p, U, B, spare, home); const T = (aTous(S.o) ? AI_LONGUE2 : AI_LONGUE)[S.o.diff], A = p.a, rip = S.o.diff === 'tresfacile'; if (!T || !S.longOk || p.era < 7 || S.t < (A.lgN || 0)) return; if (rip ? A.lgV === undefined : A.lgN === undefined) { if (rip) return; A.lgN = S.t + T * 0.5; return; }
    const foes = S.players.filter((q) => q.alive && S.foe(q.i, p.i) && (!rip || q.i === A.lgV)); if (!foes.length || S.enPaix()) return; const L = U.filter((u) => S.tireurLong(u));
    if (!L.length) { if (aTous(S.o) && B.some((q) => q.q.some((w) => w.k === 'u' && w.id === 'lanceur'))) return; const b = B.find((q) => q.p >= 1 && !q.q.length && formable(S.o, 'lanceur', q.t, p.era)); if (b && spare(S.cost(p, 'u', 'lanceur'))) S.train(b, 'lanceur'); return; }
    const pret = L.find((u) => S.missilesLong(u)); if (!pret) { const u = L.find((q) => !(q.lt > S.t)); if (u && spare(S.prixLong())) S.armerLong(u); return; }
    const c = aiCibleAir(S, p.i, pret, foes.map((q) => q.i), S.rayonLong() - 1, true); if (c && S.tirLong(pret, c.x, c.z, c) === 'ok') { A.lgN = S.t + T; delete A.lgV; }
  };
}
