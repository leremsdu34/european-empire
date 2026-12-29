/* European Empire — sites anciens (dolmens à tenir, S.cairns) : en paix aussi, un site laissé sans soldat se prend.
   La prise ne déclenche pas la guerre : elle fâche seulement celui qui tenait le site, davantage si un traité courait.
   Jamais entre alliés, ni pendant la paix de départ. Un soldat, une tour ou un donjon tout proche suffit à protéger un site en paix.
   Actif dans les parties v >= V_ANCIENS ; une partie solo plus ancienne le reçoit quand on la reprend (o.sa). À charger après combat, avant ai. */
'use strict';
const V_ANCIENS = 33, GARDE_SITE = 3.2, TOUR_SITE = 7, REPIT_SITE = 300; // répit : après une prise en paix, les ordinateurs laissent ce site tranquille un moment
{
  const P = Sim.prototype, avant = P.tickCairns;
  Object.defineProperty(P, 'anciens', { get() { return this.o.v >= V_ANCIENS || !!this.o.sa; } });
  Object.assign(P, {
    surSite(c) { // peuples dont des soldats sont sur le site
      const n = new Set(); this.near(c.x, c.z, GARDE_SITE, (u) => { const k = UD(u).cls; if (k !== 'work' && k !== 'nav' && !UNITS[u.t].avion && MM.hypot(u.x - c.x, u.z - c.z) < GARDE_SITE) n.add(u.o); }); return n;
    },
    siteGarde(c) { // celui qui le tient le protège-t-il ?
      if (c.o < 0) return false; if (this.surSite(c).has(c.o)) return true; for (const b of this.blds.values()) if (b.o === c.o && b.p >= 1 && BUILDINGS[b.t].atk && MM.hypot(b.x - c.x, b.z - c.z) < TOUR_SITE) return true; return false;
    },
    sitePrenable(i, c) { // i peut-il prendre ce site, avec des soldats sur place ?
      if (c.o === i) return false; if (c.o < 0 || this.foe(c.o, i)) return true;
      return this.anciens && this.rel[i][c.o] === 1 && !this.enPaix() && !this.siteGarde(c);
    },
    siteConvoite(i, c) { // un ordinateur en paix s'y risque : jamais en Très facile ni en Facile, ni contre un ami ou un traité récent
      const p = this.players[i]; return this.anciens && c.o >= 0 && !!DIFF[this.o.diff].declare && p.treaty[c.o] <= this.t && p.op[c.o] < 30 && this.t - (c.pris ?? -1e9) > REPIT_SITE && this.sitePrenable(i, c);
    },
    tickCairns(dt) {
      if (!this.anciens) return avant.call(this, dt);
      for (const c of this.cairns) {
        const L = [...this.surSite(c)], i = L.length === 1 ? L[0] : -1; let ok = i >= 0 && this.sitePrenable(i, c);
        if (ok && c.o >= 0 && !this.foe(c.o, i) && this.players[i].ai && !this.siteConvoite(i, c)) ok = false; // un éclaireur de passage ne vole pas un voisin
        if (ok) {
          if (c.by !== i) { c.by = i; c.cap = 0; } if (!c.cap && c.o >= 0) this.ev.push({ k: 'cairnV', o: i, old: c.o, x: c.x, z: c.z }); c.cap += dt / 6;
          if (c.cap >= 1) {
            const old = c.o, paix = old >= 0 && !this.foe(old, i); c.o = i; c.cap = 0; c.by = -1; this.ev.push({ k: 'cairn', o: i, old, paix, x: c.x, z: c.z });
            if (paix) { c.pris = this.t; addOp(this, old, i, this.players[old].treaty[i] > this.t ? -25 : -12); if (typeof incident === 'function') incident(this, i, old, 8, c.x, c.z); } // heurts.js
          }
        } else c.cap = Math.max(0, c.cap - dt / 8);
        if (c.o >= 0) this.players[c.o].gold += 0.55 * dt;
      }
    },
  });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_ANCIENS) S.o.sa = 1; return S; }; } // sauvegardes solo
/* ce que dit un site quand on le touche */
function texteSite(S, c, i) {
  if (c.o < 0) return 'Site ancien : tiens-le avec des soldats, il rapporte de l’or'; if (c.o === i) return S.siteGarde(c) ? 'Ton site ancien, bien gardé' : 'Ton site ancien, sans protection : ' + (S.anciens ? 'laisse un soldat dessus, sinon un voisin peut le prendre' : 'laisse un soldat dessus');
  const nom = 'Site ancien tenu par : ' + stateName(S.players[c.o]); if (!S.anciens || S.foe(c.o, i)) return nom; if (S.rel[i][c.o] === 2) return nom + ', ton allié';
  if (S.enPaix()) return nom + '. Imprenable pendant la paix de départ'; return nom + (S.siteGarde(c) ? '. Protégé par des soldats ou une tour proche : ' + (S.heurtsOk ? 'touche ses gardes pour lancer une escarmouche, puis occupe le site' : 'tu ne peux pas le prendre en paix') : '. Sans protection : tes soldats peuvent le prendre sans déclarer la guerre');
}
