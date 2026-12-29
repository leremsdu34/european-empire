/* European Empire — défense sol-air fixe (parties v >= V_SOLAIR ; une partie solo plus ancienne la reçoit quand on la reprend, o.sd).
   Canon antiaérien à l'époque moderne, batterie de missiles à l'époque contemporaine. Elle ne tire que sur ce qui vole et porte un quart plus loin sous un radar.
   La batterie mobile est l'unité sam. À charger après combat, avant ai. */
'use strict';
const V_SOLAIR = 38, PORTEE_SOLAIR = { 6: 8, 7: 13 }, FLAK = { autriche: 9 }; // portée de base selon l'époque ; l'Autriche garde un canon à l'époque contemporaine, de portée plus courte
Object.assign(BUILDINGS, {
  solair: { name: 'Batterie sol-air fixe', size: 2, era: 6, v: V_SOLAIR, cost: { wood: 60, stone: 150, gold: 170 }, time: 38, hp: 1300, los: 18, atk: 46, range: 13, rate: 2.6, ciel: 1, h: 1.7, desc: 'Abat avions, hélicoptères et drones de très loin. Sans effet contre le sol. Porte un quart plus loin près d’un radar.' },
});
BNAME.solair = Array(8).fill('Batterie sol-air fixe');
{
  const N = { france: ['Canon de 75 antiaérien', 'Crotale NG'], angleterre: ['QF 3,7 pouces', 'Rapier'], italie: ['Cannone da 90/53', 'Spada'], allemagne: ['Flak de 88', 'Hawk'], espagne: ['Canon de 88 FT 44', 'Spada 2000'], grece: ['Canon Krupp de 88', 'Hawk'], autriche: ['Škoda de 8 cm', 'Canon double de 35 mm'], russie: ['Canon de 85 mm 52-K', 'S-125 Neva'] };
  for (const f in N) if (BNPEUPLE[f]) BNPEUPLE[f].solair = { 6: N[f][0], 7: N[f][1] };
  const P = Sim.prototype, { stats, guide, fire, tirVain } = P, canon = (S, b) => S.players[b.o].era < 7 || !!FLAK[S.players[b.o].f];
  Object.defineProperty(P, 'solairOk', { get() { return this.o.v >= V_SOLAIR || !!this.o.sd; } });
  Object.assign(P, {
    stats(e) {
      const s = stats.call(this, e); if (e.t !== 'solair') return s; const p = this.players[e.o], n = Math.min(7, Math.max(6, p.era));
      s.range = ((n > 6 && FLAK[p.f]) || PORTEE_SOLAIR[n]) * (AMPLE ? ALLONGE[n] : 1) * (e.rd ? 1.25 : 1); return s;
    },
    guide() {
      guide.call(this); const L = []; for (const b of this.blds.values()) if (b.t === 'solair' && b.p >= 1) L.push(b); if (!L.length) return;
      const R = []; for (const u of this.units.values()) if (UNITS[u.t].radar) R.push(u); for (const b of this.blds.values()) if (BUILDINGS[b.t].radar && b.p >= 1) R.push(b);
      for (const b of L) b.rd = R.some((r) => (r.o === b.o || this.rel[r.o][b.o] === 2) && MM.hypot(r.x - b.x, r.z - b.z) <= (r.u ? UNITS : BUILDINGS)[r.t].radar) ? 1 : 0;
    },
    tirVain(b, e) { return b.t === 'solair' && (!e.u || UD(e).cls !== 'air' || !!e.sol) ? true : tirVain.call(this, b, e); },
    fire(u, e, st, d) { // un canon tire des obus, pas des missiles
      fire.call(this, u, e, st, d); if (u.t !== 'solair') return; const s = this.shots[this.shots.length - 1], v = this.ev[this.ev.length - 1]; if (s.sid !== u.id) return;
      if (canon(this, u)) { s.k = 'bullet'; s.T = Math.max(0.06, MM.hypot(s.tx - s.x, s.tz - s.z) / 40); } if (v && v.k === 'shoot' && v.id === u.id) { v.p = s.k; v.big = true; }
    },
  });
  const load = Sim.load; Sim.load = function (...a) { const S = load.apply(this, a); if (S && S.o.v < V_SOLAIR) S.o.sd = 1; return S; }; // sauvegardes solo
}
