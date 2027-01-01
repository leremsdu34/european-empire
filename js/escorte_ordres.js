/* European Empire — protéger, se ranger, attaquer ensemble : ordres du joueur. À charger après ordres. */
'use strict';
Object.assign(ORDRES, {
  proteger(S, o, ids, id, rt, file) { // id : unité ou bâtiment ; sinon rt : route commerciale
    const us = miens(S, o, ids), e = Number.isInteger(id) && id ? S.get(id) : null, r = !e && Number.isInteger(rt) ? (S.accords || []).find((q) => q.id === rt) : null; return e || r ? S.escorter(us, e, r, !!file) : 0;
  },
  former2(S, o, ids, f) { // choisir une formation ; les troupes au repos la prennent aussitôt
    if (!Object.hasOwn(FORMATIONS, f)) return 'no'; const us = miens(S, o, ids).filter((u) => gardien(u) && !estNavire(u)); if (!us.length) return 'no'; for (const u of us) u.fo = f; const q = us.filter((u) => u.ord.k === 'idle' || u.ord.k === 'heal'); if (q.length < 2 || q.length * 2 < us.length) return 'ok';
    const n = q.length, a = MM.atan2(q.reduce((t, u) => t + MM.sin(u.dir), 0), q.reduce((t, u) => t + MM.cos(u.dir), 0)); let x = q.reduce((t, u) => t + u.x, 0) / n, z = q.reduce((t, u) => t + u.z, 0) / n; if (!S.free(x, z, o)) { x = q[0].x; z = q[0].z; } if (q.some((u) => MM.hypot(u.x - x, u.z - z) > 18)) return 'ok'; S.ranger2(q, 'move', x, z, a, f); return 'ok'; // trop éparpillées : elles la prendront en marche
  },
  placer(S, o, ids, x, z, a, assaut, file) { // se ranger à un endroit, face à une direction
    if (!nombre(x) || !nombre(z) || !nombre(a)) return 0; x = clamp(x, 0.5, S.n - 0.5); z = clamp(z, 0.5, S.n - 0.5); const L = miens(S, o, ids).filter(gardien), T = L.filter((u) => !estNavire(u)), N = L.filter(estNavire), k = assaut ? 'amove' : 'move';
    if (T.length) S.ranger2(T, k, x, z, a, S.formeDe(T) || 'ligne', !!file); if (N.length) S.order(N.map((u) => u.id), { k, x, z }, !!file); return L.length;
  },
  assaillir(S, o, ids, x, z, id) { // se rassembler avant la cible, puis attaquer tous ensemble
    if (!nombre(x) || !nombre(z)) return 'no'; const e = Number.isInteger(id) && id ? S.get(id) : null; if (e && !S.foe(e.o, o)) return 'no'; x = clamp(e ? e.x : x, 0.5, S.n - 0.5); z = clamp(e ? e.z : z, 0.5, S.n - 0.5); const us = miens(S, o, ids).filter(gardien); return us.length ? S.assaut(us, x, z, e) : 'no';
  },
});
