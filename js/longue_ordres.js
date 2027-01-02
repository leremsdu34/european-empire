/* European Empire — missile à longue portée : ordres du joueur. À charger après ordres. */
'use strict';
Object.assign(ORDRES, {
  armerLong(S, o, id) { const u = S.units.get(id); return u && u.o === o ? S.armerLong(u) : 'no'; },
  tirLong(S, o, id, x, z, cible) { const u = S.units.get(id); if (!u || u.o !== o || !nombre(x) || !nombre(z)) return 'no'; const e = Number.isInteger(cible) && cible ? S.get(cible) : null; if (e && (!S.foe(e.o, o) || estNavire(e) || (e.u && UD(e).cls === 'air'))) return 'no'; return S.tirLong(u, clamp(x, 1, S.n - 1), clamp(z, 1, S.n - 1), e); },
});
