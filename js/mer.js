/* European Empire — mer : ports, navires, pêche, commerce et transport. Aucune dépendance à l'affichage. */
'use strict';
const MER_MIN = 38; // plus petite étendue d'eau, en cases, qui mérite un port
const estNavire = (u) => !!u.u && UNITS[u.t].cls === 'nav';

Object.assign(World.prototype, {
  /* eau navigable : assez loin des rives pour que la coque ne touche pas */
  eaux(seed) {
    const n = this.n, W = this.water, N = (this.nav = new Uint8Array(n * n)); this.nzdirty = true;
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let ok = 1; for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) if (!W[(j + b) * n + i + a]) { ok = 0; break; } N[j * n + i] = ok; }
    const F = this.fleuve; if (F) for (let k = 0; k < F.length; k++) if (F[k]) N[k] = 1; // un fleuve étroit se remonte d'un bout à l'autre
    // bancs de poissons : tirés à part, après tout le reste, pour que les cartes et les anciennes parties ne changent pas
    const rng = new Rng(seed ^ 0x3f15a7), Z = this.nzones(), cases = []; for (let k = 0; k < N.length; k++) if (N[k] && !(F && F[k]) && this.ntaille[Z[k]] >= MER_MIN) cases.push(k);
    const dense = this.o.v >= 18, ecart = dense ? 3 : 4, but = dense ? Math.min(Math.round(n * 0.9), Math.round(cases.length / 13)) : Math.min(46, Math.round(cases.length / 26)), pris = []; for (let t = 0; t < but * 12 && pris.length < but; t++) { const k = cases[Math.floor(rng.next() * cases.length)], i = k % n, j = (k / n) | 0; if (this.resAt[k] || pris.some((p) => Math.abs(p[0] - i) + Math.abs(p[1] - j) < ecart)) continue; pris.push([i, j]); this.addRes('fish', i, j); }
  },
  nzones() {
    if (!this.nzdirty && this.nzone) return this.nzone; const n = this.n, N = n * n, z = this.nzone || (this.nzone = new Int32Array(N)), q = World.scratch(n).heapK; z.fill(0); this.nzdirty = false; this.ntaille = [0]; let c = 0;
    for (let s = 0; s < N; s++) { if (z[s] || !this.nav[s] || this.wall[s]) continue; c++; let len = 0, m = 0; q[len++] = s; z[s] = c; while (len) { const k = q[--len]; m++; for (let d = 0; d < 4; d++) { const e = k + DX[d] + DZ[d] * n; if (z[e] || !this.nav[e] || this.wall[e]) continue; z[e] = c; q[len++] = e; } } this.ntaille[c] = m; }
    return z;
  },
  nzoneAt(x, z) { const Z = this.nzones(), n = this.n, i = clamp(Math.floor(x), 0, n - 1), j = clamp(Math.floor(z), 0, n - 1); let v = Z[j * n + i]; for (let d = 0; d < 8 && !v; d++) if (this.inside(i + DX[d], j + DZ[d])) v = Z[(j + DZ[d]) * n + i + DX[d]]; return v; },
  /* case la plus proche qui convient, en élargissant autour du point */
  proche(x, z, R, ok) { const n = this.n, ci = Math.floor(x), cj = Math.floor(z); let best = null, bd = 1e9; for (let r = 0; r <= R; r++) { if (best && r > bd + 1) break; for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !this.inside(i, j) || !ok(j * n + i)) continue; const d = MM.hypot(i + 0.5 - x, j + 0.5 - z); if (d < bd) { bd = d; best = [i + 0.5, j + 0.5]; } } } return best; },
  versEau(x, z, zone, R = 26) { const Z = this.nzones(); return this.proche(x, z, R, (k) => (zone ? Z[k] === zone : Z[k] > 0)); },
  versTerre(x, z, zone, R = 26) { const Z = this.zones(); return this.proche(x, z, R, (k) => (zone ? Z[k] === zone : Z[k] > 0)); },
  /* sens du port : 0 eau vers +z, 1 vers +x, 2 vers -z, 3 vers -x ; -1 si la rive ne convient pas */
  quai(i, j, s) {
    const n = this.n, W = this.water, w = (a, b) => (this.inside(a, b) ? W[b * n + a] : 1); let best = -1, bs = 0, Z = null;
    for (let r = 0; r < 4; r++) {
      let f = 0, b = 0; for (let q = 0; q < s; q++) { const c = r === 0 ? [i + q, j + s - 1, i + q, j] : r === 1 ? [i + s - 1, j + q, i, j + q] : r === 2 ? [i + q, j, i + q, j + s - 1] : [i, j + q, i + s - 1, j + q]; f += w(c[0], c[1]); b += w(c[2], c[3]) ? 0 : 1; }
      if (f < s - 1 || b < s - 1 || f + b <= bs) continue; Z = Z || this.nzones(); let mer = false;
      for (let e = 1; e <= 2 && !mer; e++) for (let q = 0; q < s && !mer; q++) { const c = r === 0 ? [i + q, j + s - 1 + e] : r === 1 ? [i + s - 1 + e, j + q] : r === 2 ? [i + q, j - e] : [i - e, j + q]; if (this.inside(c[0], c[1]) && this.ntaille[Z[c[1] * n + c[0]]] >= MER_MIN) mer = true; }
      if (mer) { bs = f + b; best = r; }
    }
    return best;
  },
});

Object.assign(Sim.prototype, {
  alt(e) { return Math.max(0, this.world.height(e.x, e.z)); },
  libre(u, x, z) { if (!estNavire(u)) return this.free(x, z, u.o); const i = Math.floor(x), j = Math.floor(z), w = this.world, k = j * w.n + i; return w.inside(i, j) && !!w.nav[k] && !w.wall[k]; },
  portOk(o, i, j, vue) { // une rive, sans gisement ni autre bâtiment, et de l'eau devant
    const w = this.world, s = BUILDINGS.port.size, n = w.n; let terre = 0, lo = 99, hi = -99;
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) { const x = i + a, z = j + b; if (x < 1 || z < 1 || x >= n - 1 || z >= n - 1) return false; const k = z * n + x; if (w.fleuve && w.fleuve[k]) return false; if (w.occ[k] || w.resAt[k] || (w.solid[k] && !w.water[k])) return false; if (vue && !this.vis[k]) return false; if (!w.water[k]) { terre++; const h = w.height(x + 0.5, z + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    if (terre < s || hi > 1.15) return false; return w.quai(i, j, s) >= 0;
  },
  placeMer(b, x, z, pris) { // place libre sur l'eau autour du port
    const w = this.world, n = w.n, Z = w.nzones(); let best = null, bd = 1e9; for (let r = 1; r < 8 && !(best && r > 4); r++) for (let i = b.i - r; i < b.i + b.s + r; i++) for (let j = b.j - r; j < b.j + b.s + r; j++) { if (i >= b.i - r + 1 && i < b.i + b.s + r - 1 && j >= b.j - r + 1 && j < b.j + b.s + r - 1) continue; if (!w.inside(i, j) || w.ntaille[Z[j * n + i]] < 12) continue; let d = MM.hypot(i + 0.5 - x, j + 0.5 - z); this.near(i + 0.5, j + 0.5, 1.6, (u) => { if (estNavire(u) && MM.hypot(u.x - i - 0.5, u.z - j - 0.5) < 1.6) d += 6; }); if (pris) for (const c of pris) if (MM.hypot(c[0] - i - 0.5, c[1] - j - 0.5) < 1.6) d += 6; if (d < bd) { bd = d; best = [i + 0.5, j + 0.5]; } } return best;
  },
  cap(u, rect, reach) { // route sur l'eau ; vers la terre, on vise l'eau la plus proche
    const w = this.world, n = w.n, Z = w.nzones(), zone = w.nzoneAt(u.x, u.z); let ok = false; for (let j = Math.max(0, rect[1] - reach); j <= Math.min(n - 1, rect[3] + reach) && !ok; j++) for (let i = Math.max(0, rect[0] - reach); i <= Math.min(n - 1, rect[2] + reach); i++) if (Z[j * n + i] === zone) { ok = true; break; }
    if (!ok) { const c = zone ? w.versEau((rect[0] + rect[2] + 1) / 2, (rect[1] + rect[3] + 1) / 2, zone) : null; if (!c) { u.path = []; u.path.ok = false; u.pi = 0; return false; } const i = Math.floor(c[0]), j = Math.floor(c[1]); rect = [i, j, i, j]; reach = 0; }
    if (this.file) return this.demandeMer(u, rect, reach, ok);
    u.path = w.path(u.x, u.z, rect, reach, u.o, this.own, false, true); u.pi = 0; u.path.ok = u.path.ok && ok; return u.path.ok;
  },
  accoste(u, b, st) { if (this.dist(u, b) < 2.2) { u.path = null; return true; } u.act = 0; if (!u.path) this.cap(u, [b.i, b.j, b.i + b.s - 1, b.j + b.s - 1], 1); if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; } return false; },
  ports(o, zone, fini = true, type = 'port') { const L = []; for (const b of this.blds.values()) if (b.t === type && b.o === o && (b.p >= 1 || !fini) && (!zone || this.zonePort(b) === zone)) L.push(b); return L; },
  zonePort(b) { const w = this.world, n = w.n, Z = w.nzones(); let v = 0; for (let j = b.j - 2; j < b.j + b.s + 2; j++) for (let i = b.i - 2; i < b.i + b.s + 2; i++) if (w.inside(i, j)) { const z = Z[j * n + i]; if (z && w.ntaille[z] > (w.ntaille[v] || 0)) v = z; } return v; },
  portPres(u, o = u.o) { let best = null, bd = 1e9; for (const b of this.ports(o, this.world.nzoneAt(u.x, u.z))) { const d = this.dist(u, b); if (d < bd) { bd = d; best = b; } } return best; },
  /* ---------- pêche ---------- */
  bancPres(u, x, z, max = 40) { const w = this.world, Z = w.nzones(), zu = w.nzoneAt(u.x, u.z); let best = null, bd = max; const pris = {}; for (const q of this.units.values()) if (q !== u && q.t === 'pecheur' && q.ord.k === 'gather' && q.ord.id) pris[q.ord.id] = (pris[q.ord.id] || 0) + 1; for (const r of w.res) { if (!r || r.kind !== 'fish' || r.amt < 5 || u.bad === r.id || Z[Math.floor(r.z) * w.n + Math.floor(r.x)] !== zu) continue; const d = MM.hypot(r.x - x, r.z - z) + (pris[r.id] || 0) * 6; if (d < bd) { bd = d; best = r; } } return best; },
  pecher(u, o, st) {
    const p = this.players[u.o]; if (u.ret) { const b = this.blds.get(u.dropId)?.p >= 1 ? this.blds.get(u.dropId) : this.portPres(u); if (!b) { this.set(u, { k: 'idle' }); return; } u.dropId = b.id; if (this.accoste(u, b, st)) { this.deposit(u); u.ret = 0; u.dropId = 0; u.path = null; u.fail = 0; if (o.fin) this.done(u); } else if (u.fail > 6) { u.fail = 0; u.dropId = 0; } return; }
    const cale = 30 + p.era * 4; let r = this.world.res[o.id]; if (!r || r.kind !== 'fish' || r.amt < 1 || u.fail > 3) { if (r && u.fail > 3) u.bad = r.id; const h = this.portPres(u) || u, f = this.bancPres(u, r ? r.x : h.x, r ? r.z : h.z); u.fail = 0; u.path = null; if (!f) { if (u.carry > 0) { u.ret = 1; o.fin = 1; } else this.done(u); return; } o.id = f.id; o.kind = 'fish'; r = f; }
    if (u.carry >= cale) { u.ret = 1; u.path = null; return; } const q = MM.hypot(r.x - u.x, r.z - u.z);
    if (q < 1.5 || (q < 2 && u.act)) { u.path = null; this.face(u, r); u.act = 1; u.fail = 0; const a = Math.min(r.amt, RESNODES.fish.rate * p.mods.g_food * TICK); this.take(u, 'food', a); r.amt -= a; if (r.amt < 1) { this.world.removeRes(r); this.ev.push({ k: 'deplete', r }); } u.sfx = (u.sfx || 0) - TICK; if (u.sfx <= 0) { u.sfx = 1.6; this.ev.push({ k: 'work', r: 'fish', x: r.x, z: r.z, o: u.o }); } return; }
    u.act = 0; if (!u.path) { const a = Math.floor(r.x), b = Math.floor(r.z); if (!this.cap(u, [a, b, a, b], 0) && !u.path.length) { u.fail = 9; return; } } if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; }
  },
  /* ---------- commerce : va-et-vient entre deux ports ---------- */
  escaleOk(u, b, home) { return !!b && b.t === 'port' && b.p >= 1 && b !== home && !this.foe(b.o, u.o) && this.zonePort(b) === this.world.nzoneAt(u.x, u.z) && (b.o !== u.o || (home && MM.hypot(b.x - home.x, b.z - home.z) > 12)); },
  gainEscale(home, b, o) { return Math.round(MM.hypot(b.x - home.x, b.z - home.z) * 0.42 * (b.o === o ? 0.5 : 1) * MM.pow(1.08, this.players[o].era)); },
  meilleureEscale(u, home) { let best = null, bs = 0; for (const b of this.blds.values()) if (this.escaleOk(u, b, home)) { const v = this.gainEscale(home, b, u.o); if (v > bs) { bs = v; best = b; } } return best; },
  negoce(u, o, st) {
    let home = this.blds.get(o.home); if (!home || home.o !== u.o || home.p < 1) { home = this.portPres(u); if (!home) { this.done(u); return; } o.home = home.id; }
    if (u.ret) { if (this.accoste(u, home, st)) { this.deposit(u); u.ret = 0; u.path = null; u.fail = 0; } else if (u.fail > 8) { u.fail = 0; o.home = 0; } return; }
    let b = this.blds.get(o.id); if (!this.escaleOk(u, b, home)) { b = this.meilleureEscale(u, home); u.path = null; if (!b) { if (u.carry > 0) u.ret = 1; else this.done(u); return; } o.id = b.id; }
    if (this.accoste(u, b, st)) { u.quai = (u.quai || 0) + TICK; if (u.quai < 1.5) return; u.quai = 0; const v = this.gainEscale(home, b, u.o); u.ct = 'gold'; u.carry = v; if (b.o !== u.o) this.players[b.o].gold += v * 0.25; u.ret = 1; u.path = null; u.fail = 0; } else if (u.fail > 8) this.done(u);
  },
  /* ---------- transport de troupes ---------- */
  charge(v) { let n = 0; for (const c of v.cg || []) n += UD(c).pop || 1; return n; },
  embarque(u, o, st) {
    const v = this.units.get(o.id); if (!v || v.o !== u.o || this.charge(v) + (UD(u).pop || 1) > placesDe(v)) { this.done(u); return; } u.act = 0; if (v.t === 'cargo') return this.monterRampe(u, v, o, st);
    if (MM.hypot(v.x - u.x, v.z - u.z) < (estNavire(v) ? 3.7 : 2.1)) { u.ord = { k: 'idle' }; u.next = null; u.path = null; u.carry = 0; (v.cg = v.cg || []).push(u); this.units.delete(u.id); this.ev.push({ k: 'bord', o: u.o, x: u.x, z: u.z, v: v.t }); return; }
    if (!u.path) this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); if (this.step(u, st.speed)) { u.att = (u.att || 0) + TICK; if (u.att > 45) { u.att = 0; this.done(u); } }
  },
  debarque(u, o, st) {
    if (!u.cg || !u.cg.length) { this.done(u); return; } u.act = 0; if (!u.path) this.cap(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); if (!this.step(u, st.speed)) return;
    const w = this.world, prises = new Set(), reste = []; for (const c of u.cg) { const s = w.proche(o.x, o.z, 9, (k) => !prises.has(k) && !!w.pass(k, u.o, this.own) && MM.hypot((k % w.n) + 0.5 - u.x, ((k / w.n) | 0) + 0.5 - u.z) < 5.5); if (!s) { reste.push(c); continue; } prises.add(Math.floor(s[1]) * w.n + Math.floor(s[0])); c.x = c.px = s[0]; c.z = c.pz = s[1]; c.ord = { k: 'idle' }; c.path = null; c.stuck = 0; this.units.set(c.id, c); }
    if (reste.length < u.cg.length) this.ev.push({ k: 'terre', o: u.o, x: u.x, z: u.z }); else this.ev.push({ k: 'pasterre', o: u.o, x: u.x, z: u.z }); u.cg = reste; this.done(u);
  },
  /* ordres donnés à un groupe qui contient des navires ; renvoie vrai si tout est traité */
  ordreMer(us, ord, queue) {
    const w = this.world, N = us.filter(estNavire), T = us.filter((u) => !estNavire(u)); if (!N.length && ord.k !== 'embarque') return false;
    for (const v of N) if (UNITS[v.t].nb) { if (ord.k === 'atk') this.mission(v, { k: 'atk', id: ord.id }); else if (v.ord.ap) v.ms = null; }
    if (ord.k === 'embarque') { const v = this.units.get(ord.id); if (!v || !T.length) return true; if (!estNavire(v)) { this.monter(T, v, queue); return true; } const a = T.reduce((p, q) => (MM.hypot(q.x - v.x, q.z - v.z) < MM.hypot(p.x - v.x, p.z - v.z) ? q : p)), zone = w.zoneAt(a.x, a.z); let bord = w.versTerre(v.x, v.z, zone, 6), mer = null; if (!bord || MM.hypot(bord[0] - v.x, bord[1] - v.z) > 3.2) { mer = w.versEau(a.x, a.z, w.nzoneAt(v.x, v.z)); if (!mer) return true; bord = w.versTerre(mer[0], mer[1], zone, 8); if (!bord) return true; this.give(v, { k: 'move', x: mer[0], z: mer[1] }); } let c = this.charge(v); T.forEach((u) => { const q = UD(u).pop || 1; if (!this.monteur(u, v) || c + q > placesDe(v)) return; c += q; this.give(u, { k: 'embarque', id: v.id, x: bord[0], z: bord[1] }, queue); }); return true; }
    if (T.length) this.order(T.map((u) => u.id), ord, queue);
    if (ord.k === 'move' || ord.k === 'amove') {
      const k = Math.floor(clamp(ord.z, 0, w.n - 1)) * w.n + Math.floor(clamp(ord.x, 0, w.n - 1)), terre = !w.water[k], plein = N.filter((u) => u.cg && u.cg.length && terre); plein.forEach((u) => this.give(u, { k: 'debarque', x: ord.x, z: ord.z }, queue));
      const R = N.filter((u) => !plein.includes(u)), col = Math.ceil(Math.sqrt(R.length)), pris = new Set(); R.forEach((u, q) => { const zone = w.nzoneAt(u.x, u.z), lx = ((q % col) - (col - 1) / 2) * 2.1, lz = (Math.floor(q / col) - (Math.ceil(R.length / col) - 1) / 2) * 2.4; let c = R.length > 1 ? w.proche(ord.x + lx, ord.z + lz, 26, (m) => !pris.has(m) && w.nzones()[m] === zone) : w.versEau(ord.x, ord.z, zone); if (!c) return; pris.add(Math.floor(c[1]) * w.n + Math.floor(c[0])); if (R.length === 1 && this.libre(u, ord.x, ord.z)) c = [ord.x, ord.z]; this.give(u, { k: UNITS[u.t].atk ? ord.k : 'move', x: c[0], z: c[1] }, queue); });
    } else if (ord.k === 'gather') N.filter((u) => u.t === 'pecheur').forEach((u) => this.give(u, { ...ord }, queue));
    else if (ord.k === 'negoce') N.filter((u) => u.t === 'marchand').forEach((u) => { const h = this.portPres(u); this.give(u, { k: 'negoce', id: ord.id, home: h ? h.id : 0 }, queue); });
    else if (ord.k === 'atk') N.filter((u) => UNITS[u.t].atk).forEach((u) => this.give(u, { ...ord }, queue)); else if (ord.k === 'idle') N.forEach((u) => this.give(u, { k: 'idle' }));
    return true;
  },
  lance(b, u) { // premier ordre d'un navire qui sort du port
    if (u.t === 'pecheur') { const r = this.world.res[b.rr]; if (r && r.kind === 'fish') return this.set(u, { k: 'gather', id: r.id, kind: 'fish' }); if (b.rx === undefined) { const f = this.bancPres(u, b.x, b.z); if (f) this.set(u, { k: 'gather', id: f.id, kind: 'fish' }); return; } }
    if (u.t === 'marchand' && b.rx === undefined) { if (this.meilleureEscale(u, b)) this.set(u, { k: 'negoce', id: 0, home: b.id }); return; }
    if (b.rx !== undefined) this.order([u.id], { k: 'amove', x: b.rx, z: b.rz });
  },
  tickPoissons() { for (const r of this.world.res) if (r && r.kind === 'fish' && r.amt > 0 && r.amt < RESNODES.fish.amt) r.amt += 0.04; },
});

/* adversaire ordinateur : un port quand la rive est proche, puis pêche, commerce et escorte */
function aiMer(S, p, U, B, work, home, wips, erect, spare) {
  const A = p.a, w = S.world; if (A.rive === undefined || (S.t > (A.riveT || 0) && !B.some((b) => b.t === 'port'))) { A.riveT = S.t + 45; A.rive = aiRive(S, p, home); }
  const P = B.filter((b) => b.t === 'port' && b.p >= 1), navs = U.filter(estNavire), n = {}; for (const u of navs) n[u.t] = (n[u.t] || 0) + 1; for (const b of B) if (b.p >= 1 && estPort(b.t)) for (const q of b.q) if (q.k === 'u') n[q.id] = (n[q.id] || 0) + 1;
  if (A.rive && !B.some((b) => b.t === 'port') && work.length >= 15 * Math.min(1, DIFF[S.o.diff].workers[7] / 38) && wips < 3 && S.can(p, S.cost(p, 'b', 'port')) && S.t > (A.riveB || 0)) { A.riveB = S.t + 12; let us = work.filter((u) => u.ord.k !== 'build' && !u.ret).sort((a, b) => MM.hypot(a.x - A.rive[0], a.z - A.rive[1]) - MM.hypot(b.x - A.rive[0], b.z - A.rive[1])).slice(0, 2); if (us.length) { const back = us.map((u) => (u.ord.k === 'gather' || u.ord.k === 'farm' ? u.ord : null)), b = S.place(p.i, 'port', A.rive[0], A.rive[1], us.map((u) => u.id)); if (b && b.id) us.forEach((u, i) => { u.ord.back = back[i]; }); else A.rive = undefined; } }
  if (S.o.v >= V_GARNISON && P.length && p.era > 0 && !B.some((b) => b.t === 'portmil') && work.length >= 18 * Math.min(1, DIFF[S.o.diff].workers[7] / 38) && wips < 3 && S.t > (A.riveM || 0) && spare(S.cost(p, 'b', 'portmil'))) { // port militaire, sur la même eau que le port civil
    A.riveM = S.t + 40; const v = aiRive(S, p, home); if (v) { const us = work.filter((u) => u.ord.k !== 'build' && !u.ret).sort((a, b) => MM.hypot(a.x - v[0], a.z - v[1]) - MM.hypot(b.x - v[0], b.z - v[1])).slice(0, 2), back = us.map((u) => (u.ord.k === 'gather' || u.ord.k === 'farm' ? u.ord : null)), c = us.length && S.place(p.i, 'portmil', v[0], v[1], us.map((u) => u.id)); if (c && c.id) us.forEach((u, i) => { u.ord.back = back[i]; }); }
  }
  if (!P.length) return; const b = P[0], bm = S.o.v >= V_GARNISON ? B.find((q) => q.t === 'portmil' && q.p >= 1) : b, zone = S.zonePort(b); let bancs = 0; const Z = w.nzones(); for (const r of w.res) if (r && r.kind === 'fish' && r.amt > 60 && Z[Math.floor(r.z) * w.n + Math.floor(r.x)] === zone) bancs++;
  const veut = (t, k) => { const b = UNITS[t].from === 'portmil' ? bm : P[0]; if (!b || A.expT !== undefined) return false; if ((n[t] || 0) >= k || b.q.length > 1 || UNITS[t].era > p.era) return false; if (!spare(S.cost(p, 'u', t))) return false; return S.train(b, t) === 'ok'; };
  const voisins = S.players.filter((q) => q.i !== p.i && q.alive && S.ports(q.i, zone).length), ennemis = voisins.filter((q) => S.foe(q.i, p.i)), amis = voisins.length - ennemis.length, faux = { u: 1, o: p.i, x: b.x, z: b.z };
  veut('pecheur', Math.min(4, Math.ceil(bancs / 2))); if (amis) veut('marchand', Math.min(3, p.era)); if (voisins.length || p.era > 2) { veut('galere', [0, 1, 2, 2, 3, 3, 4, 4][p.era] + (ennemis.length ? 1 : 0)); if (p.era > 6) veut('sousmarin', ennemis.length ? 2 : 1); if (ennemis.length || p.era > 4) veut('vaisseau', [0, 0, 0, 1, 1, 2, 2, 3][p.era]); }
  if (S.o.v >= 17 && p.era > 6 && bm) aiPont(S, p, navs, bm);
  if (S.o.v >= 18) for (const u of navs) if (UNITS[u.t].sm && !u.pl) S.plonge(u, 1);
  for (const u of navs) if (u.ord.k === 'idle') { if (u.t === 'pecheur' && S.bancPres(u, u.x, u.z)) S.give(u, { k: 'gather', id: 0, kind: 'fish' }); else if (u.t === 'marchand' && S.meilleureEscale(u, b)) S.give(u, { k: 'negoce', id: 0, home: b.id }); }
  const G = navs.filter((u) => UNITS[u.t].atk && u.ord.k === 'idle'); if (DIFF[S.o.diff].attaque && G.length >= 2 && S.t > (A.flotte || 0) && !S.enPaix()) { let c = null, bd = 1e9; for (const e of S.blds.values()) { if (!S.foe(e.o, p.i) || BUILDINGS[e.t].wall || BUILDINGS[e.t].flat) continue; const q = w.versEau(e.x, e.z, zone, 7); if (!q) continue; const d = MM.hypot(e.x - b.x, e.z - b.z) - (e.t === 'port' || (S.revu && e.t === 'portmil') ? 30 : 0); if (d < bd) { bd = d; c = q; } } if (c) { S.order(G.map((u) => u.id), { k: 'amove', x: c[0], z: c[1] }); A.flotte = S.t + Math.max(110, DIFF[S.o.diff].rythme); } }
  if (p.alarm && S.t - p.alarm < 5 && G.length) { const q = w.versEau(p.ax, p.az, zone, 7); if (q) S.order(G.map((u) => u.id), { k: 'amove', x: q[0], z: q[1] }); }
}
function aiRive(S, p, home) { // meilleure rive autour de la capitale : proche, et sur une grande étendue d'eau
  const w = S.world, s = BUILDINGS.port.size, n = w.n, Z = w.zones(), zh = w.zoneAt(home.x, home.z + (home.s || 2) / 2 + 0.6), R = 38; let best = null, bs = 1e9; for (let j = Math.max(1, Math.floor(home.z - R)); j < Math.min(n - s, home.z + R); j++) for (let i = Math.max(1, Math.floor(home.x - R)); i < Math.min(n - s, home.x + R); i++) {
    const d = MM.hypot(i + s / 2 - home.x, j + s / 2 - home.z); if (d > R || d < 5 || d - 12 >= bs) continue; let e = 0; for (const k of [j * n + i, j * n + i + s - 1, (j + s - 1) * n + i, (j + s - 1) * n + i + s - 1]) e += w.water[k]; if (e < 1 || e > 3 || !S.canPlace('port', p.i, i, j)) continue;
    let ok = false; for (let q = -1; q <= s && !ok; q++) for (const k of [(j - 1) * n + i + q, (j + s) * n + i + q, (j + q) * n + i - 1, (j + q) * n + i + s]) if (Z[k] === zh) ok = true; if (!ok) continue; const t = w.ntaille[S.zonePort({ i, j, s })]; if (S.o.v >= 6 && !(t >= 200)) continue; const v = d - Math.min(12, t / 60); if (v < bs) { bs = v; best = [i, j]; } }
  return best;
}
/* ce rival a-t-il un bâtiment que cette troupe peut rejoindre à pied ? */
function aiAtteint(S, u, q) { if (UD(u).cls === 'air') return true; for (const b of S.blds.values()) if (b.o === q.i && !BUILDINGS[b.t].wall && S.world.reachable(u.x, u.z, [b.i, b.j, b.i + b.s - 1, b.j + b.s - 1], 1)) return true; return false; }
/* expédition par la mer : 'attend' tant que les navires se construisent, 'parti' quand les troupes montent à bord, rien si elle est impossible */
function aiEmbarque(S, p, us, home, foes) {
  const A = p.a, w = S.world, P = S.ports(p.i, 0, true, UNITS.transport.from), T = us.filter((u) => UD(u).cls !== 'air'); if (A.exp || !P.length || p.era < 1 || !T.length) return '';
  const b = P[0], zone = S.zonePort(b); let but = null, bd = 1e9;
  for (const e of S.blds.values()) { if (!foes.some((q) => q.i === e.o) || BUILDINGS[e.t].wall || BUILDINGS[e.t].flat) continue; const d = MM.hypot(e.x - home.x, e.z - home.z) - (e.t === 'halle' ? 8 : 0); if (d >= bd) continue; const m = w.versEau(e.x, e.z, zone, 22), zt = w.zoneAt(e.x, e.z + e.s / 2 + 0.6), r = m && zt && w.versTerre(m[0], m[1], zt, 5); if (r) { bd = d; but = r; } }
  if (!but) return ''; let pop = 0; for (const u of T) pop += UD(u).pop || 1;
  const V = [...S.units.values()].filter((v) => v.o === p.i && v.t === 'transport' && v.ord.k === 'idle' && !(v.cg && v.cg.length)), pl = UF('transport', p.era, p.f).places, veut = Math.min(3, Math.ceil(pop / pl)); if (A.expT === undefined) A.expT = S.t;
  if (V.length < veut && (!V.length || S.t - A.expT < 90)) { if (V.length + b.q.filter((q) => q.id === 'transport').length < veut && S.train(b, 'transport') === 'ok') b.q.unshift(b.q.pop()); /* les transports passent avant le reste */ return 'attend'; }
  A.expT = undefined; let i = 0; const pris = []; for (const v of V.slice(0, veut)) { let c = 0; const L = []; while (i < T.length && c + (UD(T[i]).pop || 1) <= pl) { c += UD(T[i]).pop || 1; L.push(T[i++].id); } if (L.length) { S.order(L, { k: 'embarque', id: v.id }); pris.push(v.id); } }
  A.exp = { v: pris, t: S.t, st: 0, x: but[0], z: but[1], b: b.id }; return 'parti';
}
function aiTraversee(S, p) { // suit l'expédition en cours
  const A = p.a, X = A.exp; if (A.expT !== undefined && S.t - A.expT > 150) A.expT = undefined; if (!X) return; const V = X.v.map((i) => S.units.get(i)).filter((v) => v && v.o === p.i); if (!V.length) { A.exp = null; return; }
  if (X.st === 0) { let monte = false; for (const u of S.units.values()) if (u.o === p.i && u.ord.k === 'embarque' && X.v.includes(u.ord.id)) { monte = true; break; } if (monte && S.t - X.t < 60) return; for (const u of S.units.values()) if (u.o === p.i && u.ord.k === 'embarque' && X.v.includes(u.ord.id)) S.give(u, { k: 'idle' }); for (const v of V) if (v.cg && v.cg.length) S.order([v.id], { k: 'move', x: X.x, z: X.z }); X.st = 1; X.t = S.t; return; }
  const plein = V.filter((v) => v.cg && v.cg.length); if (plein.length && S.t - X.t < 300) { for (const v of plein) if (v.ord.k === 'idle') S.order([v.id], { k: 'move', x: X.x, z: X.z }); return; }
  const b = S.blds.get(X.b), c = b && S.placeMer(b, b.x, b.z); if (c) S.order(V.map((v) => v.id), { k: 'move', x: c[0], z: c[1] }); A.exp = null;
}
