/* European Empire — routes commerciales, suite : ordres du joueur et empreinte de la partie. À charger après ordres et etat. */
'use strict';
Object.assign(ORDRES, {
  proposerRoute(S, o, a, d, sauf) { // tout ce qui vient d'un autre appareil est remis dans les clous
    const p = S.players[a]; if (!S.routesOk || S.o.essai || !p || a === o || !p.alive || !S.players[o].alive || !d || typeof d !== 'object') return; const R = resRoute(S, o, a); if (!R.includes(d.gr) || !R.includes(d.tr) || d.gr === d.tr || !Object.hasOwn(TRANSPORTS, d.tp) || !RYTHMES.includes(d.ry) || !DUREES.includes(d.du)) return;
    const n = (v) => clamp(Math.round((nombre(v) ? v : 100) / 25) * 25, 25, 500), c = { gr: d.gr, give: n(d.give), tr: d.tr, take: n(d.take), tp: d.tp, ry: d.ry, du: d.du }, v = Number.isInteger(sauf) && routesDe(S, o).find((q) => q.id === sauf && (q.a === a || q.b === a));
    const r = dipRoute(S, o, a, c, v ? v.id : 0); if (S.o.hum) S.ev.push({ k: 'dit', a: o, de: a, r }); return r;
  },
  /* soldats contre une route : c, un convoi à prendre en chasse, sinon le point x, z à couper */
  attaquerRoute(S, o, ids, id, c, x, z) {
    const r = (S.accords || []).find((q) => q.id === id); if (!r || refusRaid(S, o, r)) return 0; const v = c && r.cv.find((q) => q.id === c), mer = r.tp === 'mer'; if (r.tp === 'air') { const A = v ? miens(S, o, ids).filter((u) => intercepteur(S, u)) : []; for (const u of A) S.give(u, { k: 'chasse', r: id, c }); return A.length; } if ( (!v && (r.mort || !r.P || !routeSol(r) || !nombre(x) || !nombre(z)))) return 0; const q = v ? null : surRoute(r.P, x, z);
    let L = miens(S, o, ids).filter((u) => UD(u).atk && UD(u).cls !== 'work' && UD(u).cls !== 'air' && estNavire(u) === mer && !u.gar); if (raidEnPaix(S, o, r)) L = L.slice(0, RAID.max); for (const u of L) S.give(u, v ? { k: 'raid', r: id, c } : { k: 'sabote', r: id, x: q.x, z: q.z }); return L.length;
  },
  reparerRoute(S, o, ids, id, b) { // ids vide : les villageois les plus proches
    const r = routesDe(S, o).find((q) => q.id === id); if (!r || !S.raidsOk || !r.br || !r.br.length) return 0; if (!Array.isArray(ids) || !ids.length) return S.envoieReparer(o, r, 3); const v = r.br.find((q) => q.id === b) || coupure(r) || r.br[0], L = miens(S, o, ids).filter((u) => u.t === 'colon'); for (const u of L) S.give(u, { k: 'refait', r: id, b: v.id }); return L.length;
  },
  reglerPeage(S, o, a, b, t) { return S.pistesOk && !S.o.essai && Number.isInteger(a) && Number.isInteger(b) && PEAGE.taux.includes(t) ? S.posePeage(o, Math.min(a, b), Math.max(a, b), t) : 'no'; }, // t : part prélevée, en %
  payerPeage(S, o, de, a, b, oui) { // o paie, ou fait passer ses convois en force
    const g = (S.peages || []).find((q) => q.o === de && q.a === a && q.b === b); if (!g || (o !== a && o !== b)) return 'no'; g.non = g.non.filter((i) => i !== o); if (!oui) g.non.push(o); S.ev.push({ k: 'route', f: 'peage', q: oui ? 'paie' : 'refuse', g, par: o }); return 'ok';
  },
  rompreRoute(S, o, id) { const r = routesDe(S, o).find((q) => q.id === id); if (!r) return 'no'; const b = r.a === o ? r.b : r.a; addOp(S, b, o, r.fin ? -10 : -5); S.finRoute(r, 'rompue', o); return 'ok'; },
});
{ const f = empreinte; empreinte = function (S) { let h = f(S); for (const r of S.accords || []) { h = Math.imul(h ^ r.id, 16777619); h = Math.imul(h ^ (r.n * 8 + r.cv.length), 16777619); for (const b of r.br || []) h = Math.imul(h ^ (b.id + Math.round(b.n * 100)), 16777619); for (const c of r.cv) { h = Math.imul(h ^ Math.round(c.s * 1000), 16777619); if (c.pv !== undefined) h = Math.imul(h ^ Math.round(c.pv * 100), 16777619); } } for (const q of S.pistes || []) h = Math.imul(h ^ (q.P ? q.P.length + Math.round(q.P[q.P.length >> 1][0] * 8) : 1), 16777619); for (const g of S.peages || []) h = Math.imul(h ^ (g.o * 4096 + g.a * 256 + g.b * 16 + g.t + g.n * 65536 + g.non.length), 16777619); return h >>> 0; }; }
