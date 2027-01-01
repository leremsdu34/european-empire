/* European Empire — mode « Temps commun » (réglage tps, éteint par défaut) : une horloge fait changer d'âge tous les pays au même moment, sans rien payer.
   Chacun garde ses ressources, ses bâtiments et ses savoirs : c'est là que se fait la différence. Les savoirs d'un âge passé coûtent moitié prix.
   L'horloge se lit sur le compte des pas (tickN) : elle est la même sur tous les appareils et s'arrête avec la partie. À charger après sim, avant ui. */
'use strict';
REGLES.tps = { t: 'Temps commun', d: 0, o: [[0, 'Non'], [3, '3 min par âge'], [5, '5 min par âge'], [8, '8 min par âge']], neuf: 1 }; // neuf : ne change pas en cours de partie
const TPS_ALERTE = 60; // secondes
const tpsMot = (c) => { const v = regle(c, 'tps'), e = (c.era || 0), n = ERA_MAX - e; return !v ? 'Chaque pays change d’âge à son rythme, en le payant.' : !n ? 'Sans effet : la partie commence au dernier âge.' : 'Tous les pays changent d’âge ensemble et gratuitement, toutes les ' + v + ' minutes. ' + ERAS[ERA_MAX].name + ' après ' + n * v + ' minutes. Les savoirs d’un âge passé coûtent moitié prix.'; };
{
  const P = Sim.prototype, pret = P.eraReady, cout = P.cost, pas = P.tick, avance = P.advance;
  Object.defineProperty(P, 'commun', { get() { return this.o.essai ? 0 : regle(this.o, 'tps') * 60 / TICK; } }); // pas de calcul par âge, 0 : mode éteint
  P.ageCommun = function (n = this.tickN) { return Math.min(ERA_MAX, (this.o.era || 0) + Math.floor(n / Math.round(this.commun))); };
  P.prochainAge = function () { // [âge suivant, secondes restantes], ou null
    if (!this.commun) return null; const e = this.ageCommun(); return e >= ERA_MAX ? null : [e + 1, (Math.round(this.commun) * (e + 1 - (this.o.era || 0)) - this.tickN) * TICK];
  };
  P.eraReady = function (p) { return !this.commun && pret.call(this, p); }; // personne n'épargne ni ne paie pour l'âge suivant
  P.advance = function (b) { return this.commun ? 'no' : avance.call(this, b); };
  P.cost = function (p, k, id) { const c = cout.call(this, p, k, id); if (k === 'tech' && this.commun && TECHS[id].era < p.era) for (const r in c) c[r] = Math.round(c[r] / 2); return c; };
  P.tick = function () {
    pas.call(this); if (!this.commun || this.over !== null) return; const q = this.tickN % 20;
    for (const p of this.players) if (p.i === q && p.alive && p.era < this.ageCommun(this.tickN - q)) { // un pays par pas (0,05 s d'écart) : le calcul ne tombe pas d'un bloc
      const e = p.era + 1, h = [...this.blds.values()].find((b) => b.o === p.i && b.t === 'halle') || [...this.units.values()].find((u) => u.o === p.i) || { x: 0, z: 0 };
      this.promote(p, e); this.don(p); this.ev.push({ k: 'era', o: p.i, e, x: h.x, z: h.z });
    }
  };
}
