/* European Empire — ouvriers : combien travaillent sur chaque ressource, et l'ordre « Remplir », qui n'envoie que les villageois inoccupés. À charger après ordres. */
'use strict';
function ouvriersDe(S, o) { // { food: { n, rec, champ, mine }, ..., libre, chantier, autre }
  const L = { libre: 0, chantier: 0, autre: 0 }, met = (k, q, n = 1) => { const r = (L[k] = L[k] || { n: 0, rec: 0, champ: 0, mine: 0 }); r.n += n; r[q] += n; }, W = S.world;
  for (const u of S.units.values()) {
    if (u.o !== o || !['colon', 'abatteuse', 'pecheur'].includes(u.t)) continue; const d = u.ord;
    if (d.k === 'idle') L.libre++; else if (d.k === 'farm') met('food', 'champ'); else if (d.k === 'build' || d.k === 'repair') L.chantier++;
    else if (d.k === 'gather') { const r = d.id && W.res[d.id], R = RESNODES[r ? r.kind : d.kind]; if (R) met(R.res, 'rec'); else L.autre++; }
    else if (d.k === 'garnir' && S.blds.get(d.id)) met(S.produit(S.blds.get(d.id)), 'mine'); else L.autre++;
  }
  if (S.petr) for (const b of S.blds.values()) if (b.o === o && b.gar && b.gar.length) met(S.produit(b), 'mine', b.gar.length); return L;
}
const minesACompleter = (S, o) => (S.petr ? [...S.blds.values()].filter((b) => b.o === o && S.garnison(b) && S.libres(b) > 0) : []);
const villageoisLibres = (S, o) => [...S.units.values()].filter((u) => u.o === o && u.t === 'colon' && u.ord.k === 'idle');
ORDRES.remplir = function (S, o, ids) { // mines et champs : les villageois sans travail les plus proches, jamais ceux qui sont occupés
  if (!Array.isArray(ids)) return 'no'; let V = villageoisLibres(S, o), n = 0;
  for (const id of ids.slice(0, 200)) {
    const b = mien(S, o, id); if (!b || b.u || !V.length) continue; const mine = S.petr && S.garnison(b), p = mine ? S.libres(b) : b.t === 'champ' && b.p >= 1 && S.fermes ? S.placesChamp(b) : 0; if (p < 1) continue;
    const Q = V.slice().sort((x, y) => MM.hypot(x.x - b.x, x.z - b.z) - MM.hypot(y.x - b.x, y.z - b.z) || x.id - y.id).slice(0, p); if (mine) S.envoieMine(Q, b); else S.envoieChamp(Q, b); n += Q.length; V = V.filter((u) => !Q.includes(u));
  } return n ? 'ok' : 'no';
};
