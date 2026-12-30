/* European Empire — routes commerciales, suite : ordres du joueur et empreinte de la partie. À charger après ordres et etat. */
'use strict';
Object.assign(ORDRES, {
  proposerRoute(S, o, a, d, sauf) { // tout ce qui vient d'un autre appareil est remis dans les clous
    const p = S.players[a]; if (!S.routesOk || S.o.essai || !p || a === o || !p.alive || !S.players[o].alive || !d || typeof d !== 'object') return; const R = resRoute(S, o, a); if (!R.includes(d.gr) || !R.includes(d.tr) || d.gr === d.tr || !Object.hasOwn(TRANSPORTS, d.tp) || !RYTHMES.includes(d.ry) || !DUREES.includes(d.du)) return;
    const n = (v) => clamp(Math.round((nombre(v) ? v : 100) / 25) * 25, 25, 500), c = { gr: d.gr, give: n(d.give), tr: d.tr, take: n(d.take), tp: d.tp, ry: d.ry, du: d.du }, v = Number.isInteger(sauf) && routesDe(S, o).find((q) => q.id === sauf && (q.a === a || q.b === a));
    const r = dipRoute(S, o, a, c, v ? v.id : 0); if (S.o.hum) S.ev.push({ k: 'dit', a: o, de: a, r }); return r;
  },
  rompreRoute(S, o, id) { const r = routesDe(S, o).find((q) => q.id === id); if (!r) return 'no'; const b = r.a === o ? r.b : r.a; addOp(S, b, o, r.fin ? -10 : -5); S.finRoute(r, 'rompue', o); return 'ok'; },
});
{ const f = empreinte; empreinte = function (S) { let h = f(S); for (const r of S.accords || []) { h = Math.imul(h ^ r.id, 16777619); h = Math.imul(h ^ (r.n * 8 + r.cv.length), 16777619); for (const c of r.cv) h = Math.imul(h ^ Math.round(c.s * 1000), 16777619); } return h >>> 0; }; }
