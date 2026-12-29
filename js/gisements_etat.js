/* European Empire — suite de gisements.js, après ordres et etat : l'ordre de prospection et la reprise exacte d'une partie en ligne. */
'use strict';
ORDRES.prospecterSeul = function (S, o, ids) { // un seul villageois y va : le plus disponible, sinon le plus proche du centre
  if (!S.facile || S.players[o].era < 5) return 'no'; const h = S.centres(o)[0]; if (!h) return 'no'; const M = Array.isArray(ids) ? ids.map((i) => S.units.get(i)).filter((u) => u && u.o === o && u.t === 'colon') : [], L = M.length ? M : [...S.units.values()].filter((u) => u.o === o && u.t === 'colon');
  const g = (u) => (u.ord.k === 'prospecte' ? 1e6 : 0) + (u.ord.k === 'idle' ? 0 : u.ord.k === 'build' || u.ord.k === 'garnir' ? 400 : 40) + MM.hypot(u.x - h.x, u.z - h.z), Q = L.filter((u) => u.ord.k !== 'prospecte').sort((a, b) => g(a) - g(b) || a.id - b.id); if (!Q.length) return 'no'; return S.prospecteSeul(Q[0]) ? 'ok' : 'vide';
};
{ const f = ORDRES.chercher; ORDRES.chercher = function (S, o, ids, arret) { if (!S.merFacile) return f(S, o, ids); let n = 0; for (const u of miens(S, o, ids)) if (u.t === 'navpetrole') { u.next = null; if (arret && S.sure) { S.set(u, { k: 'idle' }); n++; } else if (S.cherche(u, 1, S.sure ? 1 : 0)) n++; } return n ? 'ok' : 'no'; }; }
{ const f = degeler; degeler = function (d, human) { const S = f(d, human); if (S.forees) S.reprendGisements(); return S; }; }
