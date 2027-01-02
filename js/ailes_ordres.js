/* European Empire — missions des appareils : ordre du joueur. À charger après ordres. */
'use strict';
ORDRES.mission = (S, o, ids, k, x, z) => { if (!Array.isArray(ids) || !['', 'chasse', 'ronde'].includes(k)) return 0; if (k === 'chasse' && (x === undefined || x === null)) return S.missionner(o, ids.slice(0, 300), k); if (k) { if (!nombre(x) || !nombre(z)) return 0; x = clamp(x, 1.5, S.n - 1.5); z = clamp(z, 1.5, S.n - 1.5); } return S.missionner(o, ids.slice(0, 300), k, x, z); };
{ const f = ORDRES.lancer; ORDRES.lancer = (S, o, id, ids, ord) => { const n = f(S, o, id, ids, ord); if (n && ord.k !== 'move') S.offensive(S.units.get(id), ids, ord); return n; }; }
