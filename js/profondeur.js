/* European Empire — mines profondes, charbon devenu carburant, grand marché.
   Mines : une recherche de forage creuse un puits profond sous chaque mine de surface, déjà bâtie ou à venir ; elle produit davantage et change d'aspect.
   Charbon : au dernier âge, les houillères en tirent du pétrole de synthèse au lieu de ne plus servir.
   Depuis V_CHARBON, le charbon disparaît tout à fait à cette époque : gisements et houillères deviennent des gisements de pétrole et des derricks.
   Marché : plusieurs lots de 100 en un ordre, des prix qui bougent moins vite et qui reviennent peu à peu.
   Actif dans les parties v >= V_PROFOND. À charger après mineurs, avant ai. */
'use strict';
const V_PROFOND = 26; // numéro de règle des parties qui ont tout ceci
const V_CHARBON = 29; // plus de charbon à l'époque contemporaine ; une partie solo plus ancienne reçoit la même règle quand on la reprend (o.sc)
const MINES_FOND = { minefer: 1, mineor: 1, mineuranium: 1, houillere: 1 }, HOUILLE_PETROLE = 0.5; // pétrole par seconde, deux fois plus sur un gros gisement
const PRIX_BASE = { food: 100, wood: 100, stone: 130, fer: 120, charbon: 130, petrole: 150 }, LOTS_MAX = 200;
const fondT = (name, era, req, cost, time, k, desc) => ({ name, at: 'comptoir', era, req, cost, time, neuf: 1, prof: 1, fx: [['fond', k, 'mul']], desc });
Object.assign(TECHS, {
  foragemine: fondT('Mines profondes', 5, '', { wood: 150, gold: 160, fer: 60 }, 40, 1.5, 'Forage : des foreuses à vapeur creusent sous les mines de surface. Toutes tes mines d’or, de fer, de charbon et d’uranium deviennent des mines profondes : production +50 %.'),
  grandfond: fondT('Grande profondeur', 7, 'foragemine', { gold: 320, fer: 80 }, 50, 1.3, 'Un puits en béton et une machine qui creuse seule, à plus de mille mètres. Mines profondes : production +30 %.'),
});
{ const n = ['Houillère', 'Houillère', 'Houillère', 'Houillère', 'Houillère', 'Houillère', 'Houillère', 0]; Object.defineProperty(n, 7, { enumerable: true, get: () => (typeof G !== 'undefined' && G.S && G.S.prof ? 'Usine de carburant' : 'Houillère') }); BNAME.houillere = n; }
{
  const P = Sim.prototype, avant = {}; for (const k of ['techState', 'makePlayer', 'applyFx', 'debit', 'trade', 'tickCles', 'promote', 'canPlace']) avant[k] = P[k];
  Object.defineProperty(P, 'prof', { get() { return this.o.v >= V_PROFOND; } });
  Object.assign(P, {
    techState(p, id) { return TECHS[id].prof && !this.prof ? 'hidden' : avant.techState.call(this, p, id); },
    applyFx(p, fx) { if (p.mods.fond === undefined && fx.some(([k]) => k === 'fond')) p.mods.fond = 1; return avant.applyFx.call(this, p, fx); },
    profonde(b) { return this.prof && !!MINES_FOND[b.t] && this.players[b.o].tech.foragemine === 2; },
    carburant(b) { return this.prof && b.t === 'houillere' && this.players[b.o].era >= 7; },
    produit(b) { const k = BUILDINGS[b.t].cle; return this.carburant(b) ? 'petrole' : this.players[b.o].era > CLE_FIN[k] ? 'gold' : k; }, // ce qui sort vraiment de la mine
    debit(b) {
      if (!this.prof || !MINES_FOND[b.t]) return avant.debit.call(this, b); const m = this.players[b.o].mods, s = this.siteDe(b);
      return (this.carburant(b) ? HOUILLE_PETROLE * (s && s.gros ? 2 : 1) * m.eco : avant.debit.call(this, b)) * (m.fond || 1);
    },
    /* ---- plus de charbon ---- */
    mue(o) { // ce peuple voit-il du pétrole à la place du charbon ? à l'époque contemporaine, ou à l'ère moderne si un autre y est déjà : le charbon ne sert plus à aucun des deux
      const p = this.players[o]; return !!p && this.cles && (this.o.v >= V_CHARBON || !!this.o.sc) && (p.era >= 7 || (p.era === 6 && this.players.some((q) => q.era >= 7)));
    },
    sorte(s, o = this.human) { return s.cle === 'charbon' && this.mue(o) ? 'petrole' : s.cle; }, // ce que vaut un gisement pour ce peuple
    plusDeCharbon() { for (const b of this.blds.values()) if (b.t === 'houillere' && this.mue(b.o)) { const r = b.hp / this.maxHp(b); b.t = 'derrick'; b.hp = r * this.maxHp(b); } },
    promote(p, era) { avant.promote.call(this, p, era); this.plusDeCharbon(); },
    canPlace(t, o, i, j, vue) { if ((t === 'derrick' || t === 'houillere') && this.mue(o)) { if (t === 'houillere') return false; const s = this.world.siteEn(i, j); if (s && s.cle === 'charbon') t = 'houillere'; } return avant.canPlace.call(this, t, o, i, j, vue); }, // un derrick se pose sur l'ancien gisement de charbon
    /* ---- marché ---- */
    trade(o, r, achat) { if (!this.prof) return avant.trade.call(this, o, r, achat); const p = this.players[o], q = p.price[r], e = avant.trade.call(this, o, r, achat); if (e === 'ok') p.price[r] = achat ? Math.min(300, q + 2) : Math.max(20, q - 2); return e; },
    marchander(o, r, achat, n = 1) { // n lots de 100 ; s'arrête quand la bourse ou la réserve est vide
      n = this.prof && Number.isInteger(n) ? Math.max(1, Math.min(LOTS_MAX, n)) : 1; let e = 'no', k = 0; for (; k < n; k++) { e = this.trade(o, r, achat); if (e !== 'ok') break; } return k ? 'ok' : e;
    },
    devis(p, r, achat, n) { // [lots possibles, or total], au prix qui bouge à chaque lot
      let q = p.price[r], or = 0, k = 0; const t = 0.3 * p.mods.tax, d = this.prof ? 2 : 4; for (; k < n; k++) { if (achat) { const c = Math.round(q * (1 + t)); if (p.gold < or + c) break; or += c; q = Math.min(300, q + d); } else { if (p[r] < (k + 1) * 100) break; or += Math.round(q * (1 - t)); q = Math.max(20, q - d); } } return [k, or];
    },
    tickCles() { avant.tickCles.call(this); if (this.prof && this.tickN % 100 === 0) for (const p of this.players) for (const r in PRIX_BASE) { const q = p.price[r]; if (q !== undefined && q !== PRIX_BASE[r]) p.price[r] = q > PRIX_BASE[r] ? Math.max(PRIX_BASE[r], q - 1) : Math.min(PRIX_BASE[r], q + 1); } }, // toutes les 5 s, un pas vers le prix normal
  });
}
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.cles && S.o.v < V_CHARBON) S.o.sc = 1; if (S && S.cles) S.plusDeCharbon(); return S; }; } // sauvegardes solo
