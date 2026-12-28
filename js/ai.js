/* European Empire — adversaire ordinateur. Mêmes règles que le joueur ; seule sa vitesse de récolte dépend de la difficulté. */
'use strict';
function aiThink(S, p) {
  const D = DIFF[S.o.diff], W = S.world, me = p.i, A = (p.a = p.a || { wave: D.wave, next: D.first, spot: {} });
  const U = [], B = []; for (const u of S.units.values()) if (u.o === me) U.push(u); for (const b of S.blds.values()) if (b.o === me) B.push(b);
  const work = U.filter((u) => u.t === 'colon'), army = U.filter((u) => UNITS[u.t].cls !== 'work' && u.t !== 'eclaireur' && !estNavire(u) && !UNITS[u.t].pont && !UNITS[u.t].camp && u.ord.k !== 'converti'), by = {}, wip = {};
  for (const b of B) { if (b.p >= 1) by[b.t] = (by[b.t] || 0) + 1; else wip[b.t] = (wip[b.t] || 0) + 1; }
  const all = (t) => (by[t] || 0) + (wip[t] || 0), hall = B.find((b) => b.t === 'halle' && b.p >= 1), home = hall || B[0] || { x: U[0]?.x || 5, z: U[0]?.z || 5, i: 5, j: 5, s: 2 };
  const amp = ampleur(S), target = Math.round(D.workers[p.era] * (1 + (amp - 1) * [0, 0.08, 0.16, 0.24, 0.3, 0.32, 0.34, 0.35][p.era])), nextEra = ERAS[p.era + 1] && { cost: S.cost(p, 'era', p.era + 1) }, saving = nextEra && !p.aging && work.length >= target * 0.8 && S.eraReady(p), ec = { ...(saving ? nextEra.cost : {}) };
  const POP_MAX = S.popMax(), reste = ecoReste(S), wk = Math.min(1, D.workers[7] / 38); // wk : un petit peuple bâtit et cherche avec moins de bras
  if (vicOn(S.o, 'richesse') && p.era >= 3 && p.gold > 600) ec.gold = (ec.gold || 0) + p.gold * 0.8; // la richesse se garde
  const spare = (c) => { for (const k in c) if (p[k] - (ec[k] || 0) < c[k]) return false; return true; };
  // --- formation des villageois, passage d'ère
  if (hall) {
    if (nextEra && saving && S.can(p, nextEra.cost)) S.advance(hall);
    for (const h of B) if (h.t === 'halle' && h.p >= 1 && h.q.length < 1 && work.length < target) S.train(h, 'colon');
  }
  const hold = p.cap < POP_MAX && p.cap - p.pop < 3 ? 35 : 0;
  // --- répartition du travail
  const jobs = { food: 0, wood: 0, gold: 0, stone: 0 }, idle = [], build = [];
  for (const u of work) { const o = u.ord; if (o.k === 'gather') jobs[o.id && W.res[o.id] ? RESNODES[W.res[o.id].kind].res : 'wood']++; else if (o.k === 'farm') jobs.food++; else if (o.k === 'build') build.push(u); else if (o.k === 'idle') idle.push(u); }
  const mix = [[0.62, 0.38, 0, 0], [0.46, 0.34, 0.16, 0.04], [0.43, 0.3, 0.19, 0.08], [0.41, 0.26, 0.23, 0.1], [0.42, 0.24, 0.26, 0.08], [0.41, 0.23, 0.28, 0.08], [0.41, 0.22, 0.3, 0.07], [0.42, 0.22, 0.3, 0.06]][p.era].slice();
  { let t = 0; RES.forEach((r, i) => { mix[i] *= clamp(420 / (p[r] - (ec[r] || 0) * 0.5 + 180), 0.12, 2); t += mix[i]; }); for (let i = 0; i < 4; i++) mix[i] /= t; } // on récolte ce qui manque
  const tot = Math.max(1, work.length), need = () => { let b = 'food', bs = -9; RES.forEach((r, i) => { const s = mix[i] - jobs[r] / tot; if (s > bs) { bs = s; b = r; } }); return b; };
  const farmFree = () => B.find((b) => b.t === 'champ' && b.p >= 1 && !(S.units.get(b.w)?.ord.k === 'farm' && S.units.get(b.w)?.ord.id === b.id));
  const assign = (u, r) => {
    if (r === 'food') { const f = farmFree(); if (f) { f.w = u.id; S.give(u, { k: 'farm', id: f.id }); jobs.food++; return true; } }
    const n = r === 'food' && S.t < (A.clos || 0) ? null : S.findRes(r === 'food' ? 'food' : r === 'wood' ? 'tree' : r, home.x, home.z, r === 'food' ? 15 : 34); if (n) { const c = r === 'wood' ? S.findRes('tree', u.x, u.z, 12) || n : n; S.give(u, { k: 'gather', id: c.id, kind: c.kind }); jobs[r]++; return true; }
    if (r === 'food' && all('champ') < 18 * (1 + (amp - 1) * 0.35) && p.wood >= 45 + hold) { const b = aiPlace(S, p, 'champ', aiFarmHub(B, home), [u.id]); if (b) { jobs.food++; return true; } } return false;
  };
  // baies murées par un bâtiment ou un relief : les cueilleurs restent les mains vides, on passe aux champs
  const cue = work.filter((u) => u.ord.k === 'gather' && u.ord.id && W.res[u.ord.id] && RESNODES[W.res[u.ord.id].kind].res === 'food'), vide = cue.filter((u) => u.carry < 0.5 && !u.ret).length;
  if (vide < 2 || vide < cue.length * 0.6) A.ft = S.t; else if (S.t - (A.ft || 0) > 30) { A.ft = S.t; A.clos = S.t + 150; }
  if (S.t < (A.clos || 0)) for (const u of cue) if (u.carry < 0.5 && p.wood >= 45) { if (assign(u, 'food')) jobs.food--; break; }
  for (const u of idle) { const r = need(); if (!assign(u, r)) for (const q of ['wood', 'gold', 'food']) if (q !== r && assign(u, q)) break; }
  A.bal = (A.bal || 0) + 1; if (A.bal % 8 === 0 && !idle.length) { const r = need(), over = RES.slice().sort((a, b) => jobs[b] / tot - mix[RES.indexOf(b)] - (jobs[a] / tot - mix[RES.indexOf(a)]))[0]; if (r !== over && jobs[over] / tot - mix[RES.indexOf(over)] > 0.08) { const u = work.find((w) => (w.ord.k === 'gather' && w.ord.id && RESNODES[W.res[w.ord.id].kind].res === over || (over === 'food' && w.ord.k === 'farm')) && !w.ret && w.carry < 2); if (u) assign(u, r); } }
  // --- bâtiments
  const builder = (x, z) => { let best = null, bd = 1e9; for (const u of work) { if (u.ord.k === 'build' || u.ret) continue; const d = MM.hypot(u.x - x, u.z - z); if (d < bd) { bd = d; best = u; } } return best; };
  const erect = (t, at, k = 1) => { if ((A.blk = A.blk || {})[t] > S.t || !S.can(p, S.cost(p, 'b', t))) return false; const us = []; for (let q = 0; q < k; q++) { const u = builder(at.x, at.z); if (!u) break; us.push(u); u.ret = 1; } us.forEach((u) => { u.ret = 0; }); if (!us.length) return false; const back = us.map((u) => (u.ord.k === 'gather' || u.ord.k === 'farm' ? u.ord : null)); const b = aiPlace(S, p, t, at, us.map((u) => u.id)); if (b) us.forEach((u, i) => { u.ord.back = back[i]; }); else { A.blk[t] = S.t + 4; A.miss = (A.miss || 0) + 1; } return b; };
  for (const b of B) if (b.p < 1 && !BUILDINGS[b.t].mer && !work.some((u) => u.ord.k === 'build' && u.ord.id === b.id)) { const u = builder(b.x, b.z); if (u) { const o = u.ord; S.give(u, { k: 'build', id: b.id, back: o.k === 'gather' || o.k === 'farm' ? o : null }); } }
  const wips = Object.values(wip).reduce((a, b) => a + b, 0);
  if (p.cap < POP_MAX && p.cap - p.pop < 3 + Math.min(p.era, 4) * 2 + (by.armes || 0) * (amp > 1.5 ? 2 : 1) && (wip.chaumiere || 0) < (amp > 1.5 ? 2 : 1)) erect('chaumiere', home);
  if (!hall && !all('halle') && wips < 3) erect('halle', home, 4);
  const camp = (t, kind, res, minJobs) => { if (jobs[res] < minJobs || wip[t] || all(t) >= 2 + Math.min(p.era, 3) || p.wood < 70 + hold) return; const us = work.filter((u) => u.ord.k === 'gather' && u.ord.id && W.res[u.ord.id].kind === kind); if (!us.length) return; const r = W.res[us[0].ord.id], d = S.nearestDrop(r, res); const q = d ? S.dist(r, d) : 99; if (q > (t === 'scierie' ? 5 : 4)) erect(t, { x: r.x, z: r.z, tight: 1 }); };
  if (!by.scierie || jobs.wood > 3) camp('scierie', 'tree', 'wood', 2); if (p.wood > 100) { camp('grenier', 'berry', 'food', 3); camp('comptoir', 'gold', 'gold', 1); camp('comptoir', 'stone', 'stone', 1); }
  const farms = Math.max(0, Math.ceil(tot * mix[0]) - 4 * (S.findRes('food', home.x, home.z, 13) ? 1 : 0)); if (work.length > 9 * wk && all('champ') < Math.min(farms, Math.round(20 * (1 + (amp - 1) * 0.35))) && (wip.champ || 0) < (p.wood > 300 ? 2 : 1) && p.wood > 50 + hold + (all('armes') || work.length < 14 * wk ? 0 : 100)) erect('champ', aiFarmHub(B, home));
  const want = [['armes', 0, 9, 1], ['comptoir', 0, 11, 1], ['tir', 1, 0, 1], ['forge', 1, 18, 1], ['haras', 1, 18, 1], ['marche', 1, 20, 1], ['tour', 1, 22, 1], ['siege', 2, 0, 1], ['sanctuaire', 2, 20, 1], ['armes', 3, 0, 2], ['donjon', 3, 22, 1], ['tir', 3, 26, 2], ['haras', 4, 26, 2], ['halle', 3, 26, 2], ['tour', 4, 28, 3], ['aerodrome', 6, 0, 1], ['siege', 5, 30, 2], ['grandcairn', 6, 32, 1]]; if (S.o.v >= V_CAMP) want.splice(9, 0, ['hopital', 5, 24, 1]); if (amp > 1.5) want.push(['armes', 3, 34, 3], ['tir', 4, 38, 3], ['haras', 4, 42, 3], ['armes', 5, 48, 4]);
  if (wips < 2 + (p.era > 1)) for (const [t, e, w, n] of want) if (p.era >= e && (t !== 'grandcairn' || vicOn(S.o, 'merveille')) && work.length >= w * wk && all(t) < n) { if (S.can(p, S.cost(p, 'b', t))) { if (A.blk?.[t] > S.t) continue; const f = S.players.filter((q) => q.i !== me && q.alive)[0], s = f ? W.starts[f.i] : home; const v = MM.hypot(s.x - home.x, s.z - home.z) || 1, mil = BUILDINGS[t].mil || t === 'tour' ? 7 : -5; erect(t, { x: home.x + ((s.x - home.x) / v) * mil, z: home.z + ((s.z - home.z) / v) * mil }, t === 'donjon' || t === 'halle' ? 5 : 2); if (A.blk[t] > S.t) continue; } if (p.wood < 500) break; }
  aiCles(S, p, B, work, home, wips);
  aiMer(S, p, U, B, work, home, wips, erect, spare);
  // --- armée
  const maxArmy = Math.min(POP_MAX - target - 4, Math.ceil([7, 16, 26, 36, 44, 52, 60, 64][p.era] * D.armee * amp)), _u = 0;
  const kc = S.o.v >= 8 && p.era > 6 && B.some((b) => b.t === 'siege' && b.p >= 1) ? aiCiel(S, p, army, B) : null, ck = kc && S.cost(p, 'u', kc), garde = (c) => !ck || army.length < 8 || !['gold', 'petrole'].some((k) => c[k] && p[k] - c[k] < (ck[k] || 0)); // or et pétrole mis de côté pour la défense contre les airs
  if (A.expT === undefined && army.length < (reste < 300 && !threatNear(S, p) ? Math.min(8, maxArmy) : maxArmy) && work.length > 8 * wk) for (const b of B) { if (b.p < 1 || b.q.length > 1) continue; let list = Object.keys(UNITS).filter((k) => formable(S.o, k, b.t, p.era) && !UNITS[k].camp && UNITS[k].era <= p.era && UNITS[k].cls !== 'work' && UNITS[k].cls !== 'nav' && k !== 'eclaireur' && !UNITS[k].places && !UNITS[k].ciel && (k !== 'artillerie' || S.o.v >= 8) && (UF(k, p.era, p.f).atk || UNITS[k].heal)); if (!list.length) continue; if (b.t === 'armes' && p.era > 0 && S.rng.next() < 0.7) list = p.era > 1 && S.rng.next() < 0.5 ? ['garde'] : ['epeiste']; if (b.t === 'tir' && p.era > 0 && S.rng.next() < 0.8) list = ['archer']; if ((b.t === 'sanctuaire' || b.t === 'hopital') && army.filter((u) => (b.t === 'hopital' ? u.t === 'medecin' : u.t === 'guerisseuse' || u.t === 'pretre')).length > 2) continue; if (b.t === 'aerodrome' && army.filter((u) => UD(u).cls === 'air').length > (p.era > 6 ? 6 : 4)) continue; if (b.t === 'siege' && kc) { if (spare(ck) && aiCiel(S, p, army, B) === kc) S.train(b, kc); continue; } if (b.t === 'siege' && army.filter((u) => UD(u).cls === 'siege' && !UNITS[u.t].ciel && !UNITS[u.t].radar).length > 5) continue; const k = S.rng.pick(list), ct = S.cost(p, 'u', k); if (spare(ct) && garde(ct)) S.train(b, k); }
  if (S.o.v >= 18 && p.era > 6 && work.length > 11 * wk) { const M = U.filter((u) => u.t === 'abatteuse'), b = B.find((q) => q.t === 'scierie' && q.p >= 1 && !q.q.length); if (b && M.length < 2 && !B.some((q) => q.q.some((z) => z.id === 'abatteuse')) && spare(S.cost(p, 'u', 'abatteuse'))) S.train(b, 'abatteuse'); for (const u of M) if (u.ord.k === 'idle') { const r = S.findRes('tree', u.x, u.z, 40, u); if (r) S.give(u, { k: 'gather', id: r.id, kind: 'tree' }); } }
  aiCampagne(S, p, U, B, army, spare);
  if (S.rng.next() < 0.25) for (const b of B) { if (b.p < 1 || b.q.length) continue; const t = Object.keys(TECHS).filter((k) => TECHS[k].at === b.t && S.techState(p, k) === 'ok'); if (t.length && work.length > 11 * wk) { const k = S.rng.pick(t), c = S.cost(p, 'tech', k); if (spare(c) && p.food > (c.food || 0) + 80 && S.research(b, k) === 'ok') break; } }
  if (by.marche) { for (const r of ['food', 'wood', 'stone']) if (p[r] > 900 + (nextEra ? nextEra.cost[r] || 0 : 0) && reste > 300) S.trade(me, r, false); if (p.gold > 700) for (const r of ['food', 'wood']) if (p[r] < 100) S.trade(me, r, true); }
  // --- défense
  const threat = p.alarm && S.t - p.alarm < 6 && MM.hypot(p.ax - home.x, p.az - home.z) < 22;
  if (threat) { const ids = army.filter((u) => !u.sub && u.ord.k !== 'atk' && MM.hypot(u.x - home.x, u.z - home.z) < 30).map((u) => u.id); if (ids.length) S.order(ids, { k: 'amove', x: p.ax, z: p.az }); if (army.length < 3 && S.t - (A.mil || -99) > 20) { A.mil = S.t; work.filter((u) => MM.hypot(u.x - p.ax, u.z - p.az) < 7).slice(0, 6).forEach((u) => { let e = null; S.near(u.x, u.z, 6, (q) => { if (S.foe(q.o, me)) e = q; }); if (e) { const back = u.ord; S.give(u, { k: 'atk', id: e.id }); u.next = [back]; } }); } }
  // --- éclaireur : fait le tour des cairns
  for (const s of U) if (s.t === 'eclaireur' && s.ord.k === 'idle') { const T = MAPS[S.o.map].europe ? S.cairns.filter((q) => W.zoneAt(q.x, q.z) === W.zoneAt(s.x, s.z)) : S.cairns, c = T.filter((q) => q.o !== me); if (!T.length) continue; const k = c.length ? S.rng.pick(c) : S.rng.pick(T); S.order([s.id], { k: 'move', x: k.x + 1, z: k.z + 1 }); if (k.o !== me) s.scan = 7; }
  // --- attaque
  const ready = army.filter((u) => u.ord.k === 'idle' || u.ord.k === 'heal'), foes = S.players.filter((q) => q.alive && S.foe(q.i, me)); if (S.t > A.next && ready.length >= A.wave * 0.9 && !(foes.length && S.t - (p.warT || 0) < 400)) dipSeekWar(S, p); if (!foes.length) { const far = army.filter((u) => u.ord.k === 'idle' && MM.hypot(u.x - home.x, u.z - home.z) > 24 && !S.cairns.some((c) => MM.hypot(c.x - u.x, c.z - u.z) < 4)); if (far.length) S.order(far.map((u) => u.id), { k: 'move', x: home.x, z: home.z + 5 }); }
  const mers = !!MAPS[S.o.map].europe; // des rivaux vivent de l'autre côté de l'eau
  const strike = (us) => { const foes = S.players.filter((q) => q.alive && S.foe(q.i, me) && (!mers || aiAtteint(S, us[0], q))); if (!foes.length) return false; const foe = foes.reduce((a, b) => (MM.hypot(W.starts[b.i].x - home.x, W.starts[b.i].z - home.z) < MM.hypot(W.starts[a.i].x - home.x, W.starts[a.i].z - home.z) ? b : a)), riche = reste < 900 && foes.length > 1 ? ecoOrdre(S).find((i) => foes.some((q) => q.i === i)) : foe.i; let best = null, bd = 1e9; const c = us[0]; for (const b of S.blds.values()) { if (b.o !== riche || BUILDINGS[b.t].wall || BUILDINGS[b.t].flat || BUILDINGS[b.t].mer) continue; const d = MM.hypot(b.x - c.x, b.z - c.z) - (b.t === 'grandcairn' ? 60 : b.t === 'halle' && vicOn(S.o, 'guerre') ? 14 : 0); if (d < bd) { bd = d; best = b; } } if (!best) for (const u of S.units.values()) if (u.o === riche) best = u; if (best) S.order(us.map((u) => u.id), { k: 'amove', x: best.x, z: best.z + (best.s ? best.s / 2 + 0.6 : 0) }); return !!best; };
  if (mers) aiTraversee(S, p);
  const out = army.filter((u) => MM.hypot(u.x - home.x, u.z - home.z) > 24), rest = out.filter((u) => u.ord.k === 'idle' || u.ord.k === 'heal'); if (mers && rest.length) { const zh = W.zoneAt(home.x, home.z + (home.s || 2) / 2 + 0.6); for (const u of rest.slice()) if (W.zoneAt(u.x, u.z) !== zh) { strike([u]); rest.splice(rest.indexOf(u), 1); } } // troupes débarquées : elles se battent sur place
  if (rest.length && foes.length) { if (out.length >= 4 && D.attaque) strike(rest); else if (out.length < 3 || !D.attaque) S.order(rest.map((u) => u.id), { k: 'move', x: home.x, z: home.z + 5 }); }
  if (D.attaque && foes.length && S.t > A.next && ready.length >= A.wave) { const k = ready.filter((u) => u.t !== 'guerisseuse' || ready.length > 6); if (!strike(k) && mers) { const r = aiEmbarque(S, p, k, home, foes); if (r !== 'parti') { A.next = S.t + (r ? 4 : 40); return; } } A.next = S.t + D.rythme; A.wave = Math.min(A.wave * 1.3 + 1, D.vague * (1 + (amp - 1) * 0.7)); S.ev.push({ k: 'march', o: me }); }
  else if (S.t > 150 && ready.length >= 4 && S.t > (A.cairn || 0)) { const zr = mers ? W.zoneAt(ready[0].x, ready[0].z) : 0, c = S.cairns.filter((q) => (q.o < 0 || S.foe(q.o, me)) && (!mers || W.zoneAt(q.x, q.z) === zr)).sort((a, b) => MM.hypot(a.x - home.x, a.z - home.z) - MM.hypot(b.x - home.x, b.z - home.z))[0]; A.cairn = S.t + 60; if (c) S.order(ready.filter((u) => UD(u).cls !== 'siege').slice(0, 3).map((u) => u.id), { k: 'amove', x: c.x + 1.2, z: c.z + 1.2 }); }
}
const threatNear = (S, p) => p.alarm && S.t - p.alarm < 40; // victoire par l'économie : à la fin, on ne lève plus de troupes que si l'on est attaqué
function aiFarmHub(B, home) { const g = B.filter((b) => (b.t === 'grenier' || b.t === 'halle') && b.p >= 1); let best = home, bs = 1e9; for (const h of g) { const n = B.filter((b) => b.t === 'champ' && MM.hypot(b.x - h.x, b.z - h.z) < 6).length; if (n < bs) { bs = n; best = h; } } return { x: best.x, z: best.z, tight: 1, farm: 1 }; }
function aiPlace(S, p, t, at, ids) {
  const s = BUILDINGS[t].size, w = S.world, gap = at.tight ? 0 : 1, qui = ids && S.units.get(ids[0]); let best = null, bs = 1e9; const R = at.tight ? 9 : 14 + Math.min(12, p.a?.miss || 0);
  for (let q = 0; q < 220; q++) {
    const a = S.rng.range(0, 6.283), r = S.rng.range(at.farm ? 3 : at.tight ? 1.5 : 3, R), i = Math.round(at.x + MM.cos(a) * r - s / 2), j = Math.round(at.z + MM.sin(a) * r - s / 2); if (r >= bs || !S.canPlace(t, p.i, i, j) || (qui && !w.reachable(qui.x, qui.z, [i, j, i + s - 1, j + s - 1], 1))) continue; // jamais de chantier sur l'autre rive
    let ok = true; for (let x = i - 1; x <= i + s && ok; x++) for (let z = j - 1; z <= j + s; z++) if (x < i || z < j || x === i + s || z === j + s) { const k = z * w.n + x, b = S.blds.get(w.occ[k]); if ((gap && (w.occ[k] || (w.resAt[k] && w.res[w.resAt[k]].kind !== 'tree'))) || (b && !gap && !(at.farm && (b.t === 'champ' || b.t === 'grenier' || b.t === 'halle')))) { ok = false; break; } }
    if (!ok) continue; bs = r; best = [i, j];
  }
  if (!best) return null; const b = S.place(p.i, t, best[0], best[1], ids); return b && typeof b === 'object' ? b : null;
}
/* défense contre les airs : des missiles selon les engins volants des ennemis en guerre, puis un radar pour les guider (parties v >= 8) */
function aiCiel(S, p, army, B) {
  let n = 0; for (const u of S.units.values()) if (UD(u).cls === 'air' && S.foe(u.o, p.i)) n++; if (!n) return null;
  const c = (t) => army.filter((u) => u.t === t).length + B.reduce((s, b) => s + b.q.filter((q) => q.k === 'u' && q.id === t).length, 0), m = c('sam');
  return m < (S.reel ? Math.min(6, Math.ceil(n / 2)) : Math.min(4, Math.ceil(n / 3))) ? 'sam' : m > 1 && !c('radar') ? 'radar' : null;
}
