/* European Empire — état exact d'une partie : ce qu'il faut pour la reprendre ailleurs au même instant et la poursuivre à l'identique.
   La sauvegarde ordinaire (Sim.save) oublie les chemins en cours ; ici rien ne manque, sauf ce qui n'appartient qu'à un écran (carte explorée, sons). */
'use strict';
const HORS_ETAT = new Set(['o', 'human', 'hum', 'world', 'n', 'rng', 'units', 'blds', 'ev', 'vis', 'own', 'grid', 'dirty', 'met']);
function figer(S) {
  const s = {}, { human, empty, ...o } = S.o; for (const k in S) if (!HORS_ETAT.has(k) && typeof S[k] !== 'function') s[k] = S[k];
  const u = [...S.units.values()].map((e) => (e.path ? { ...e, path: e.path.slice(), pok: e.path.ok ? 1 : 0 } : e)), b = [...S.blds.values()].map(({ seen, ...e }) => e);
  return { o, s, g: S.rng.s, u, b, r: S.world.res.slice(1).map((r) => (r.hx === undefined ? r.amt : r)) };
}
function degeler(d, human) { // d vient d'être lu : il devient la partie, sans copie
  const S = new Sim({ ...d.o, human, empty: true }), w = S.world; for (const k in d.s) if (!HORS_ETAT.has(k) && typeof S[k] !== 'function') S[k] = d.s[k]; S.rng.s = d.g;
  d.r.forEach((v, i) => { const r = w.res[i + 1]; if (typeof v === 'object') Object.assign(r, v); else if (v <= 0) w.removeRes(r); else r.amt = v; });
  for (const b of d.b) { S.blds.set(b.id, b); S.stamp(b, true); } for (const u of d.u) { if (u.path) { u.path.ok = !!u.pok; delete u.pok; } S.units.set(u.id, u); } return S;
}
/* empreinte : deux appareils qui calculent la même partie trouvent le même nombre */
const EMP = new Float64Array(1), EMP32 = new Uint32Array(EMP.buffer);
function empreinte(S) {
  let h = 2166136261; const f = (v) => { EMP[0] = v + 0; h = Math.imul(h ^ EMP32[0], 16777619); h = Math.imul(h ^ EMP32[1], 16777619); h ^= h >>> 15; };
  f(S.tickN); f(S.rng.s); f(S.nextId); for (const p of S.players) { for (const r of S.cles ? TOUTES : RES) f(p[r]); f(p.pop); f(p.cap); f(p.era); f(p.alive ? 1 : 0); f(p.ai ? 1 : 0); for (const v of p.op) f(v); } for (const l of S.rel) for (const v of l) f(v); for (const h of S.heurts || []) { f(h.p * 64 + h.q); f(h.fin); f(h.us.length); } for (const p of S.players) for (const v of p.ten || []) f(v);
  for (const u of S.units.values()) { f(u.id); f(u.x); f(u.z); f(u.hp); f(u.carry); f(u.o); } for (const b of S.blds.values()) { f(b.id); f(b.hp); f(b.p); f(b.q.length); f(b.i * 1000 + b.j); } return h >>> 0;
}
