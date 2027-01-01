/* European Empire — missions des appareils : ordre du joueur. À charger après ordres. */
'use strict';
ORDRES.mission = (S, o, ids, k, x, z) => { if (!Array.isArray(ids) || !['', 'chasse', 'ronde'].includes(k)) return 0; if (k === 'ronde') { if (!nombre(x) || !nombre(z)) return 0; x = clamp(x, 1.5, S.n - 1.5); z = clamp(z, 1.5, S.n - 1.5); } return S.missionner(o, ids.slice(0, 300), k, x, z); };
