/* Valombre — simulation : unités, bâtiments, économie, combat, victoire. */
'use strict';
const TICK = 0.05;
const ECART = { inf: [1.0, 0.8, 0.62], arch: [1.05, 0.85, 0.72], heal: [0.8, 0.7, 0.6], cav: [1.35, 1.05, 0.85, 0.7], siege: [1.3, 1.05, 0.95], work: [0.5, 0.45, 0.45] }; // distance entre deux escouades : à l'arrêt, en marche, au combat
function ecart(u) { const d = UD(u); if (AMPLE) return ecartAmple(u, d); return d.avion ? (u.t === 'drone' ? 1.6 : 2.3) : d.eng ? 1.5 : ECART[d.cls]?.[u.t === 'eclaireur' ? 3 : u.act ? 2 : u.mv ? 1 : 0] || 0.55; }
const V_CASE = 56; // seules les unités commandées avec « Par 5 » coché (champ l) sortent ensemble ; les autres se forment une à une
const V_LOT = 46, REJOINT = 2; // le lot sort en entier après le temps d'une seule unité ; une unité ne rejoint un lot déjà commencé que dans ses deux premières secondes
const LOT = 5, CASES = 8; // file de production : unités identiques regroupées par 5 sur une case, 8 cases par bâtiment
function lots(q) { // les cases d'une file : place de la première unité et nombre d'unités
  const r = []; q.forEach((x, i) => { const a = r[r.length - 1], y = q[i - 1]; if (a && x.k === 'u' && y.k === 'u' && x.id === y.id && x.g === y.g && a.n < LOT) a.n++; else r.push({ i, n: 1 }); }); return r;
}
class Sim {
  constructor(o) { regime(o); // o : {n,map,seed,diff,factions:[…],human:0}
    this.o = o; this.cles = o.v >= 5; o.players = o.factions.length; this.human = o.human ?? 0; this.hum = o.hum || (this.human >= 0 ? [this.human] : []); // hum : tous les joueurs humains ; human : celui de cet appareil, qui ne change rien au déroulement
    this.world = new World(o); this.n = this.world.n; this.rng = new Rng(o.seed ^ 0x5bd1e995);
    this.t = 0; this.tickN = 0; this.nextId = 1; this.units = new Map(); this.blds = new Map(); this.shots = []; this.ev = []; this.over = null;
    this.players = o.factions.map((f, i) => this.makePlayer(f, i)); this.players.forEach((p) => this.don(p)); if (o.noms) o.noms.forEach((t, i) => { this.players[i].nj = t; });
    this.heurts = []; dipInit(this); // heurts.js
    this.vis = new Uint8Array(this.n * this.n);
    this.cairns = this.world.cairns.map((c) => ({ x: c.x, z: c.z, o: -1, by: -1, cap: 0 }));
    this.own = (id, owner) => { const b = this.blds.get(id); return !!b && b.o === owner; };
    this.world.breakable = (id, owner) => { const b = this.blds.get(id); return !!b && this.foe(b.o, owner); };
    this.grid = new Map(); if (o.v >= 9) { this.file = []; this.routes = []; this.echecs = {}; this.effort = 0; } // js/foule.js
    if (!o.empty) this.players.forEach((p, i) => { if (o.v >= 7) this.apprend(p);
      const s = this.world.starts[i], h = this.addBuilding('halle', i, s.x - 2, s.z - 2, true);
      for (let k = 0; k < (o.era ? 8 : 4); k++) this.addUnit('colon', i, s.x - 1.5 + (k % 4), s.z + 2.6 + (k >> 2));
      this.addUnit('eclaireur', i, s.x + 2.8, s.z + 2.6); h.rx = s.x; h.rz = s.z + 3.2;
    });
    if (!o.empty && o.v >= 7) this.players.forEach((p) => this.acquis(p));
    const fog = regle(o, 'fog'); if (fog && this.human >= 0) { if (fog === 2) for (const i of this.hum) this.players[i].mods.sat = 1; this.vis.fill(1); }
    this.updateVis(); if (this.cles && this.human >= 0) { const s = this.world.starts[this.human]; for (const q of this.world.sites) if (!q.gros && (!this.petr || q.cle !== 'petrole') && MM.hypot(q.x - s.x, q.z - s.z) < 32) for (let b = -2; b < 4; b++) for (let a = -2; a < 4; a++) { const k = (q.j + b) * this.n + q.i + a; if (this.world.inside(q.i + a, q.j + b) && !this.vis[k]) this.vis[k] = 1; } } // les gisements du pays sont connus
  }
  popMax() { return popMaxDe(this.o, this.players.length); } // js/foule.js
  estHumain(i) { return this.hum.includes(i); }
  enPaix() { return this.t < regle(this.o, 'paix') * 60; }
  foe(a, b) { return a !== b && this.rel[a][b] === 0; }
  hostile(o, e) { return this.foe(e.o, o) || (this.heurts.length > 0 && this.heurte(o, e)); } // o peut-il frapper e ? (guerre ou escarmouche, heurts.js)
  vise(o, e) { return this.foe(e.o, o) || (this.heurts.length > 0 && this.heurte(o, e, true)); } // o le vise-t-il de lui-même ?
  heurte() { return false; }
  tickHeurts() {}
  makePlayer(f, i) {
    const m = { carry: 10, workSpeed: 1, workAtk: 0, workHp: 0, farmFood: 0, g_food: 1, g_wood: 1, g_gold: 1, g_stone: 1, melee: 0, pierce: 0, armor: 0, rangeArch: 0, infHp: 1, cavHp: 1, cavSpeed: 1, bldHp: 1, bldAtk: 0, heal: 1, train: 1, sat: 0, techCost: 1, houseCost: 1, tax: 1, eco: 1 };
    for (const k in FACTIONS[f].mods) m[k] = FACTIONS[f].mods[k];
    if (!this.estHumain(i) && !this.o.fair) m.eco = DIFF[this.o.diff].eco;
    const dep = regle(this.o, 'dep'), e0 = this.o.era || 0, st = e0 * 160; for (const g of RES) m['g_' + g] *= MM.pow(1.07, e0); return { i, f, era: e0, food: (220 + st) * dep, wood: (220 + st * 1.4) * dep, gold: (100 + st) * dep, stone: (100 + st * 0.8) * dep, pop: 0, cap: 0, mods: m, tech: {}, price: { food: 100, wood: 100, stone: 130 }, alive: true, ai: !this.estHumain(i) || !!this.o.fair, st: { kills: 0, lost: 0, gathered: 0 }, wonder: 0, ...(this.cles ? { price: { food: 100, wood: 100, stone: 130, fer: 120, charbon: 130, petrole: 150 }, ...Object.fromEntries(CLES.map((k) => [k, e0 >= 5 && e0 <= CLE_FIN[k] && (k !== 'petrole' || e0 > 5) ? 120 * dep : 0])) } : {}) };
  }
  don(p) { const d = DIFF[this.o.diff].don; if (d && p.ai && !this.o.fair) for (const r of RES) p[r] += d; } // niveaux élevés : ressources offertes aux ordinateurs
  /* ---------- état ---------- */
  save() {
    const u = [...this.units.values()].map((e) => { const c = { ...e }; delete c.path; delete c.req; return c; });
    return { v: 1, o: this.o, t: this.t, tickN: this.tickN, nextId: this.nextId, rs: this.rng.s, players: this.players, units: u, blds: [...this.blds.values()], res: this.world.res.slice(1).map((r) => (r.kind === 'deer' ? [r.amt, +r.x.toFixed(2), +r.z.toFixed(2), r.dead ? 1 : 0] : Math.round(r.amt * 10) / 10)), cairns: this.cairns, rel: this.rel, heurts: this.heurts, inbox: this.inbox, vis: rle(this.vis) };
  }
  static load(d) {
    const s = new Sim({ ...d.o, empty: true }); const w = s.world;
    d.res.forEach((v, i) => { const r = w.res[i + 1]; if (Array.isArray(v)) { r.amt = v[0]; r.x = v[1]; r.z = v[2]; r.dead = !!v[3]; } else if (v <= 0) w.removeRes(r); else r.amt = v; });
    s.t = d.t; s.tickN = d.tickN; s.nextId = d.nextId; s.rng.s = d.rs; s.players = d.players; s.cairns = d.cairns; s.rel = d.rel; s.heurts = d.heurts || []; s.inbox = d.inbox;
    d.blds.forEach((b) => { s.blds.set(b.id, b); s.stamp(b, true); }); d.units.forEach((u) => { u.path = null; s.units.set(u.id, u); });
    unrle(d.vis, s.vis); s.updateVis(); return s;
  }
  /* ---------- création ---------- */
  addUnit(t, o, x, z) {
    const era = this.players[o].era, fa = this.players[o].f, d = UF(t, era, fa), u = { id: this.nextId++, u: 1, t, o, e: era, f: fa, x, z, px: x, pz: z, dir: this.rng.range(0, 6.28), hp: 0, ord: { k: 'idle' }, path: null, cd: 0, scan: this.rng.next(), carry: 0, ct: null, act: 0, stuck: 0 };
    u.hp = this.maxHp(u); this.units.set(u.id, u); this.players[o].pop += d.pop ?? 1; return u;
  }
  addBuilding(t, o, i, j, done) {
    const d = BUILDINGS[t], b = { id: this.nextId++, t, o, i, j, s: d.size, x: i + d.size / 2, z: j + d.size / 2, hp: 1, p: done ? 1 : 0, q: [], cd: 0 };
    b.hp = done ? this.maxHp(b) : Math.max(1, this.maxHp(b) * 0.05); if (d.food) b.food = d.food + this.players[o].mods.farmFood;
    this.blds.set(b.id, b); this.stamp(b, true);
    if (!d.flat) for (const u of this.units.values()) if (u.x > i - 0.1 && u.x < i + b.s + 0.1 && u.z > j - 0.1 && u.z < j + b.s + 0.1 && !(d.gate && u.o === o)) { const f = this.freeSpot(b, u.x, u.z); u.x = f[0]; u.z = f[1]; u.path = null; }
    if (done) this.finished(b); return b;
  }
  stamp(b, on) { const d = BUILDINGS[b.t], w = this.world; for (let j = 0; j < b.s; j++) for (let i = 0; i < b.s; i++) { const k = (b.j + j) * w.n + b.i + i; w.occ[k] = on ? b.id : 0; w.wall[k] = on && !d.flat ? (d.gate ? 2 : 1) : 0; } this.dirty = true; w.zdirty = w.nzdirty = true; }
  finished(b) { b.p = 1; const d = BUILDINGS[b.t]; this.players[b.o].cap += placesLogis(this, b); }
  maxHp(e) {
    const m = this.players[e.o].mods; if (!e.u) return Math.round(BUILDINGS[e.t].hp * m.bldHp * (1 + this.players[e.o].era * 0.13));
    const d = UD(e); let h = d.hp; if (d.cls === 'inf') h *= m.infHp; if (d.cls === 'cav') h *= m.cavHp; if (d.cls === 'work') h += m.workHp; return Math.round(h);
  }
  stats(e) {
    const m = this.players[e.o].mods;
    if (!e.u) { const d = BUILDINGS[e.t]; const k = MM.pow(1.19, Math.max(0, this.players[e.o].era - d.era)); return { atk: (d.atk || 0) * k + (d.atk ? m.bldAtk + m.pierce : 0), range: (d.range || 0) * (AMPLE ? ALLONGE[this.players[e.o].era] : 1) + (d.atk ? m.rangeArch * 0.5 : 0), arm: [1, 8 + this.players[e.o].era] }; }
    const d = UD(e), r = !!d.proj && d.cls !== 'siege', mil = d.cls !== 'work' && d.cls !== 'siege';
    return { atk: d.atk + (d.cls === 'work' ? m.workAtk : d.cls === 'siege' ? 0 : r ? m.pierce : m.melee), range: d.range * (e.rd ? 1.25 : 1) + (d.cls === 'arch' && r ? m.rangeArch : 0), arm: [d.arm[0] + (mil ? m.armor : 0), d.arm[1] + (mil ? m.armor : 0)], speed: d.speed * (d.cls === 'work' ? m.workSpeed : d.cls === 'cav' ? m.cavSpeed : 1) };
  }
  get(id) { return this.units.get(id) || this.blds.get(id); }
  /* ---------- coûts ---------- */
  cost(p, kind, id) { const c = { ...(kind === 'u' ? UF(id, Math.max(p.era, UNITS[id].era), p.f) : kind === 'b' ? BUILDINGS[id] : kind === 'era' ? ERAS[id] : TECHS[id]).cost }; if (kind === 'b' && id === 'chaumiere') c.wood = Math.round(c.wood * p.mods.houseCost); if (kind === 'tech' && p.mods.techCost !== 1) for (const k in c) c[k] = Math.round(c[k] * p.mods.techCost); if (this.cles) { if (kind === 'era') Object.assign(c, PASSAGE[id]); if (kind === 'tech') for (const k of CLES) if (c[k] && p.era > CLE_FIN[k]) { c.gold = (c.gold || 0) + c[k]; delete c[k]; } if (kind === 'u') payeCle(c, id, p.era, p.f); } return c; }
  can(p, c) { for (const k in c) if (p[k] < c[k]) return false; return true; }
  pay(p, c, s = 1) { for (const k in c) p[k] -= c[k] * s; }
  count(o, t, done = true) { let n = 0; for (const b of this.blds.values()) if (b.o === o && b.t === t && (!done || b.p >= 1)) n++; return n; }
  eraTypes(p) { const seen = new Set(); for (const b of this.blds.values()) if (b.o === p.i && b.p >= 1 && !BUILDINGS[b.t].wall && !BUILDINGS[b.t].gate && !['halle', 'chaumiere', 'champ'].includes(b.t) && !BUILDINGS[b.t].cle && b.t !== 'centrale') seen.add(b.t); return seen.size; }
  eraReady(p) { const e = ERAS[p.era + 1]; return !!e && !this.manque(p); }
  canPlace(t, o, i, j, vue) { // vue : refuser ce que le joueur de cet appareil n'a pas exploré
    const d = BUILDINGS[t], w = this.world, s = d.size; let lo = 99, hi = -99; if (!this.posable(t, i, j)) return false; const port = estPort(t); if (port && !this.portOk(o, i, j, vue)) return false;
    if (d.gate && w.inside(i, j)) { const b = this.blds.get(w.occ[j * w.n + i]); if (b && b.o === o && BUILDINGS[b.t].wall) return true; }
    if (!port) for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) { const x = i + a, z = j + b; if (x < 1 || z < 1 || x >= w.n - 1 || z >= w.n - 1) return false; const k = z * w.n + x; if (w.solid[k] || w.occ[k] || (w.fleuve && w.fleuve[k])) return false; if (vue && !this.vis[k]) return false; const h = w.height(x + 0.5, z + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > 1.1) return false;
    for (const c of this.cairns) if (c.x > i - 1.6 && c.x < i + s + 1.6 && c.z > j - 1.6 && c.z < j + s + 1.6) return false;
    for (const u of this.units.values()) if (u.o !== o && u.x > i && u.x < i + s && u.z > j && u.z < j + s) return false;
    return true;
  }
  /* ---------- commandes ---------- */
  place(o, t, i, j, ids) {
    const p = this.players[o], c = this.cost(p, 'b', t), d = BUILDINGS[t]; if (p.era < d.era || (t === 'halle' && p.era < d.reqEra && this.count(o, 'halle', false))) return null; if (!this.can(p, c)) return 'res'; if (!this.canPlace(t, o, i, j)) return 'spot';
    if (d.gate) { const w = this.blds.get(this.world.occ[j * this.n + i]); if (w) { this.stamp(w, false); this.blds.delete(w.id); this.ev.push({ k: 'gone', id: w.id }); } }
    this.pay(p, c); const b = this.addBuilding(t, o, i, j); this.ev.push({ k: 'place', x: b.x, z: b.z, o });
    if (ids && ids.length) this.order(ids, { k: 'build', id: b.id }); return b;
  }
  order(ids, ord, queue) {
    const us = ids.map((i) => this.units.get(i)).filter(Boolean); if (!us.length || this.ordreMer(us, ord, queue)) return; if (this.o.v >= 12 && us.length > 1 && (ord.k === 'move' || ord.k === 'amove') && this.lignes(us, ord, queue)) return;
    if (ord.k === 'move' || ord.k === 'amove') { // formation en carré autour du point visé
      const col = Math.ceil(Math.sqrt(us.length)), cx = us.reduce((a, u) => a + u.x, 0) / us.length, cz = us.reduce((a, u) => a + u.z, 0) / us.length, a = MM.atan2(ord.x - cx, ord.z - cz), cav = us.some((u) => ['cav', 'siege'].includes(UD(u).cls)), sp = us.every((u) => u.t === 'colon') ? 0.7 : cav ? 1.4 : 1.15;
      us.sort((p, q) => UNITS[p.t].range - UNITS[q.t].range);
      us.forEach((u, k) => { const r = Math.floor(k / col), c = (k % col) - (Math.min(col, us.length - r * col) - 1) / 2, lx = c * sp, lz = -r * sp; let x = ord.x + lx * MM.cos(a) + lz * MM.sin(a), z = ord.z - lx * MM.sin(a) + lz * MM.cos(a); if (us.length === 1) { x = ord.x; z = ord.z; } x = clamp(x, 0.5, this.n - 0.5); z = clamp(z, 0.5, this.n - 0.5); if (!this.free(x, z, u.o) && UD(u).cls !== 'air') { x = ord.x; z = ord.z; } if (this.largue(u, { k: ord.k, x, z }, queue)) return; this.give(u, us.length > 1 ? { k: ord.k, x, z, a } : { k: ord.k, x, z }, queue); });
    } else us.forEach((u) => this.give(u, { ...ord }, queue));
  }
  give(u, ord, queue) { if (queue && u.ord.k !== 'idle') { (u.next = u.next || []).push(ord); return; } u.next = null; this.set(u, ord); }
  set(u, ord) { u.ord = ord; u.path = null; u.sub = 0; u.stuck = 0; u.fail = 0; u.act = 0; u.repath = 0; }
  done(u) { if (u.next && u.next.length) this.set(u, u.next.shift()); else this.set(u, { k: 'idle' }); }
  get lotEntier() { return this.o.v >= V_LOT || !!this.o.lo; } // o.lo : partie solo plus ancienne reprise
  get lotCoche() { return this.o.v >= V_CASE || !!this.o.lc; }
  resteLot(b, id, lot) { // places dans le dernier lot de la file pour ce type ; les ordinateurs forment leurs unités une à une, comme avant
    const c = lots(b.q), d = c[c.length - 1], z = d && b.q[d.i]; if (!z || z.k !== 'u' || z.id !== id || (this.lotCoche && !z.l !== !lot)) return 0; return this.lotEntier && (this.players[b.o].ai || !z.g || ((lot || !this.lotCoche) && !d.i && z.t > REJOINT)) ? 0 : LOT - d.n;
  }
  placesFile(b, id, lot = this.enLot) { // combien d'unités de ce type la file accepte encore
    if (!(this.o.v >= 16)) return Math.max(0, CASES - b.q.length); return Math.max(0, CASES - lots(b.q).length) * LOT + this.resteLot(b, id, lot);
  }
  train(b, id) { const p = this.players[b.o], c = this.cost(p, 'u', id); if (b.p < 1 || !this.placesFile(b, id) || p.era < UNITS[id].era) return 'no'; if (!this.can(p, c)) return 'res'; this.pay(p, c); const z = b.q[b.q.length - 1], g = !z ? 1 : this.resteLot(b, id, this.enLot) ? z.g : (z.g || 0) + 1, e = { k: 'u', id, t: 0, T: UF(id, p.era, p.f).time, c, g }; if (this.enLot && this.lotCoche) e.l = 1; b.q.push(e); return 'ok'; }
  techState(p, id) { const t = TECHS[id]; if (t.neuf && !this.cles) return 'hidden'; if (p.tech[id] === 2) return 'done'; if (p.tech[id] === 1) return 'busy'; if (t.req && p.tech[t.req] !== 2) return 'hidden'; if (p.era < t.era) return 'era'; return 'ok'; }
  research(b, id) { const p = this.players[b.o]; if (b.p < 1 || this.techState(p, id) !== 'ok') return 'no'; const c = this.cost(p, 'tech', id); if (!this.can(p, c)) return 'res'; this.pay(p, c); p.tech[id] = 1; b.q.push({ k: 'tech', id, t: 0, T: TECHS[id].time, c }); return 'ok'; }
  advance(b) { const p = this.players[b.o], e = p.era + 1; if (b.p < 1 || !ERAS[e] || p.aging || !this.eraReady(p)) return 'no'; const c = this.cost(p, 'era', e); if (!this.can(p, c)) return 'res'; this.pay(p, c); p.aging = 1; b.q.push({ k: 'era', id: e, t: 0, T: ERAS[e].time, c }); return 'ok'; }
  cancel(b, ix) { const q = b.q[ix]; if (!q) return; const p = this.players[b.o]; this.pay(p, q.c || this.cost(p, q.k, q.id), -1); this.solde(p); if (q.k === 'tech') p.tech[q.id] = 0; if (q.k === 'era') p.aging = 0; b.q.splice(ix, 1); }
  trade(o, res, buy) { const p = this.players[o], pr = p.price[res], tax = 0.3 * p.mods.tax; if (!this.count(o, 'marche')) return 'no'; if (buy) { const c = Math.round(pr * (1 + tax)); if (p.gold < c) return 'res'; p.gold -= c; p[res] += 100; p.price[res] = Math.min(300, pr + 4); } else { if (p[res] < 100) return 'res'; p[res] -= 100; p.gold += Math.round(pr * (1 - tax)); p.price[res] = Math.max(20, pr - 4); } return 'ok'; }
  demolish(id) { const e = this.get(id); if (e) { if (!e.u && e.p < 1) this.pay(this.players[e.o], this.cost(this.players[e.o], 'b', e.t), -0.75); this.kill(e, null); } }
  /* ---------- géométrie ---------- */
  free(x, z, o) { const i = Math.floor(x), j = Math.floor(z), w = this.world; return w.inside(i, j) && !!w.pass(j * w.n + i, o, this.own); }
  dist(u, e) { if (e.u) return MM.hypot(u.x - e.x, u.z - e.z) - 0.55; const dx = Math.max(e.i - u.x, 0, u.x - e.i - e.s), dz = Math.max(e.j - u.z, 0, u.z - e.j - e.s); return MM.hypot(dx, dz) - 0.25; }
  freeSpot(b, tx, tz, pris) { let best = null, bd = 1e9; for (let r = 1; r < 6 && !best; r++) for (let i = b.i - r; i < b.i + b.s + r; i++) for (let j = b.j - r; j < b.j + b.s + r; j++) { if (i >= b.i - r + 1 && i < b.i + b.s + r - 1 && j >= b.j - r + 1 && j < b.j + b.s + r - 1) continue; if (!this.free(i + 0.5, j + 0.5, b.o) || (pris && pris.some((c) => c[0] === i + 0.5 && c[1] === j + 0.5))) continue; const d = MM.hypot(i + 0.5 - tx, j + 0.5 - tz); if (d < bd) { bd = d; best = [i + 0.5, j + 0.5]; } } return best || [b.x, b.z]; }
  near(x, z, r, fn) { const g = this.grid, a0 = Math.floor((x - r) / 4), a1 = Math.floor((x + r) / 4), b0 = Math.floor((z - r) / 4), b1 = Math.floor((z + r) / 4); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const c = g.get(a * 1000 + b); if (c) for (const u of c) fn(u); } }
  findEnemy(u, r, d, st = u.u ? this.stats(u) : d) {
    let best = null, bs = 1e9; const only = d.onlyBld, mer = estNavire(u), R = this.portee(u, st, d);
    if (!only) this.near(u.x, u.z, r, (e) => { if (!this.vise(u.o, e) || e.hp <= 0 || (UD(e).cls === 'air' && st.range < 2) || this.horsAtteinte(u, d, e)) return; const q = MM.hypot(e.x - u.x, e.z - u.z); if (q > r || (d.min && q - 0.55 < d.min)) return; if (u.u && estNavire(e) !== mer && UD(u).cls !== 'air' && UD(e).cls !== 'air' && (st.range < 2 || q > R) || (R > st.range && estNavire(e) && q > st.range + 1.5)) return; const s = q - (d.bonus && d.bonus[UD(e).cls] ? 1.5 : 0) + (UD(e).cls === 'work' ? 1 : 0); if (s < bs) { bs = s; best = e; } });
    if (!best && u.u && !d.ciel) for (const b of this.blds.values()) { if (!this.vise(u.o, b)) continue; const q = this.dist(u, b); if (q > r || (mer && q > R) || (d.min && q < d.min)) continue; const D = BUILDINGS[b.t], s = q + (D.wall ? 5 : 0) + (D.flat ? 4 : 0) - (D.atk && b.p >= 1 ? 1.5 : 0); if (s < bs) { bs = s; best = b; } }
    return best;
  }
  findRes(kind, x, z, max = 14, u) {
    let best = null, bd = max; const w = this.world, n = w.n, res = w.res, Z = w.zones(), zu = u ? w.zoneAt(u.x, u.z) : w.zoneAt(x, z);
    // seulement les cases à portée, puis les biches, qui bougent ; à distance égale, le plus ancien l'emporte
    const voir = (r) => { if (r.amt <= 0 || (kind === 'food' ? r.kind !== 'berry' && r.kind !== 'deer' : r.kind !== kind)) return; const d = Math.abs(r.x - x) + Math.abs(r.z - z); if (d > bd * 1.42) return; const q = MM.hypot(r.x - x, r.z - z) + (r.n || 0) * 0.5; if (q > bd || (q === bd && (!best || r.id > best.id))) return; if (u && u.bad === r.id) return; if (r.kind !== 'deer') { const a = Math.floor(r.x), b = Math.floor(r.z); let ok = false; for (let k = 0; k < 8 && !ok; k++) { const m = (b + DZ[k]) * n + a + DX[k]; if (w.inside(a + DX[k], b + DZ[k]) && Z[m] === zu) ok = true; } if (!ok) return; } bd = q; best = r; };
    const R = Math.ceil(max) + 1, ci = Math.floor(x), cj = Math.floor(z), A = w.resAt; for (let j = Math.max(0, cj - R); j <= Math.min(n - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(n - 1, ci + R); i++) { const e = A[j * n + i]; if (e) voir(res[e]); }
    if (kind === 'food') { if (w.nbiches !== res.length) { w.nbiches = res.length; w.biches = res.filter((r) => r && r.kind === 'deer'); } for (const r of w.biches) voir(r); }
    return best;
  }
  nearestDrop(u, res) { let best = null, bd = 1e9; for (const b of this.blds.values()) { const D = BUILDINGS[b.t]; if (b.o !== u.o || b.p < 1 || !D.drop || !D.drop.includes(res)) continue; const d = this.dist(u, b); if (d < bd) { bd = d; best = b; } } return best; }
  /* ---------- déplacement ---------- */
  goto(u, rect, reach, breach) { if (UD(u).cls === 'air') { u.path = [[(rect[0] + rect[2] + 1) / 2, (rect[1] + rect[3] + 1) / 2]]; u.path.ok = true; u.pi = 0; return true; } if (estNavire(u)) return this.cap(u, rect, reach); { const w = this.world, a = (rect[0] + rect[2]) >> 1, b = (rect[1] + rect[3]) >> 1; if (reach < 1 && w.inside(a, b) && w.water[b * w.n + a] && w.solid[b * w.n + a]) { const c = w.versTerre(a + 0.5, b + 0.5, w.zoneAt(u.x, u.z), 20); if (c) { const i = Math.floor(c[0]), j = Math.floor(c[1]); u.path = w.path(u.x, u.z, [i, j, i, j], 0, u.o, this.own, breach); u.pi = 0; u.path.ok = false; if (u.req) u.req = null; return false; } } } if (this.file) return this.demande(u, rect, reach, breach); u.path = this.world.path(u.x, u.z, rect, reach, u.o, this.own, breach); u.pi = 0; return u.path.ok; }
  gotoEnt(u, e, breach) { return e.u ? this.goto(u, [Math.floor(e.x), Math.floor(e.z), Math.floor(e.x), Math.floor(e.z)], 0, breach) : this.goto(u, [e.i, e.j, e.i + e.s - 1, e.j + e.s - 1], 1, breach); }
  step(u, sp) { // avance le long du chemin ; vrai si arrivé
    const P = u.path; if (P && u.req) return false; if (!P || u.pi >= P.length) return true;
    const w = P[u.pi], dx = w[0] - u.x, dz = w[1] - u.z, d = MM.hypot(dx, dz), m = sp * TICK, last = u.pi === P.length - 1;
    if (d < (last ? 0.12 : 0.3) + m) { u.pi++; if (last) return true; return false; }
    u.dir = turn(u.dir, MM.atan2(dx, dz), estNavire(u) ? 0.12 : 0.45); this.shift(u, (dx / d) * m, (dz / d) * m); u.mv = 1;
    const moved = MM.hypot(u.x - u.px, u.z - u.pz); if (moved < m * 0.3) { u.stuck += TICK; if (u.stuck > 0.9) { u.stuck = 0; u.fail = (u.fail || 0) + 1; u.path = null; return u.fail > 4; } } else u.stuck = Math.max(0, u.stuck - TICK * 0.5);
    return false;
  }
  shift(u, dx, dz) { if (UD(u).cls === 'air') { u.x = clamp(u.x + dx, 1, this.n - 1); u.z = clamp(u.z + dz, 1, this.n - 1); return; } const cur = this.libre(u, u.x, u.z); if (!cur || this.libre(u, u.x + dx, u.z + dz)) { u.x += dx; u.z += dz; } else if (this.libre(u, u.x + dx, u.z)) u.x += dx; else if (this.libre(u, u.x, u.z + dz)) u.z += dz; u.x = clamp(u.x, 0.3, this.n - 0.3); u.z = clamp(u.z, 0.3, this.n - 0.3); }
  face(u, e) { let a = MM.atan2(e.x - u.x, e.z - u.z); if (estNavire(u)) { if (UD(u).flanc) { const g = a + Math.PI / 2, h = a - Math.PI / 2; a = MM.cos(g - u.dir) > MM.cos(h - u.dir) ? g : h; } u.dir = turn(u.dir, a, 0.1); return; } u.dir = turn(u.dir, a, 0.35); }
  /* ---------- combat ---------- */
  damage(src, e, atk, ranged, cls, bonus) {
    if (!e || e.hp <= 0) return; const s = this.stats(e); let m = bonus ? (e.u ? bonus[UD(e).cls] : bonus.bld) || 1 : 1;
    if (src && this.alt(src) > this.alt(e) + 0.6) m *= 1.2;
    let d = atk * m - (cls === 'siege' && !e.u ? 1 : ranged ? s.arm[1] : s.arm[0]); d = Math.max(1, d); if (!e.u && e.p < 1) d *= 1.5;
    e.hp -= d; e.hitT = this.t; const by = src ? src.o : -1;
    if (e.hp <= 0) { if (by >= 0 && by !== e.o) this.players[by].st.kills++; this.kill(e, src); return; }
    if (by !== e.o) { const p = this.players[e.o]; if (this.t - (p.alarm || -99) > 12 && by >= 0) this.ev.push({ k: 'alarm', o: e.o, x: e.x, z: e.z }); p.alarm = this.t; p.ax = e.x; p.az = e.z; if (by >= 0) p.foe = by; }
    if (e.u && src && src.u && e.ord.k === 'idle' && src.o !== e.o) { const D = UD(e); if (D.atk && D.cls !== 'work' && !D.onlyBld) this.set(e, { k: 'atk', id: src.id, auto: 1, hx: e.x, hz: e.z }); }
    if (e.u && UD(e).cls === 'work' && src && src.u && e.ord.k !== 'atk' && e.ord.k !== 'move' && this.players[e.o].ai) { const h = this.nearestDrop(e, 'food'); if (h) { const s2 = this.freeSpot(h, h.x * 2 - src.x, h.z * 2 - src.z), back = e.ord; this.set(e, { k: 'move', x: s2[0], z: s2[1] }); if (back.k !== 'idle') e.next = [back]; } }
  }
  kill(e, src) {
    e.hp = 0; const p = this.players[e.o];
    if (e.u) { this.units.delete(e.id); p.pop -= UD(e).pop ?? 1; p.st.lost++; if (e.pont) { p.st.lost += e.pont.length; for (const j of e.pont) p.pop -= UD(j).pop ?? 1; } for (const c of e.cg || []) { p.pop -= UD(c).pop || 1; p.st.lost++; } this.ev.push({ k: 'die', e }); }
    else { this.blds.delete(e.id); this.stamp(e, false); if (e.p >= 1) p.cap -= placesLogis(this, e); e.q.forEach((q) => { if (q.k === 'era') p.aging = 0; if (q.k === 'tech') p.tech[q.id] = 0; }); this.ev.push({ k: 'raze', e }); }
  }
  fire(u, e, st, d) { const L = MM.hypot(e.x - u.x, e.z - u.z), pj = u.u ? (d.mis ? (estNavire(e) ? d.proj : d.mis < 9 ? 'shell' : 'rocket') : d.sm && (!e.u || UD(e).cls === 'air') ? 'rocket' : d.proj) : ['pebble', 'arrow', 'arrow', 'arrow', 'bullet', 'bullet', 'bullet', 'rocket'][this.players[u.o].era], v = { rock: 8, jav: 11, bomb: 5, bullet: 40, shell: 19, rocket: 14, pebble: 13, torpille: 5.5 }[pj] || 14; this.shots.push({ id: this.nextId++, k: pj, x: u.x, z: u.z, y: u.u ? (d.cls === 'air' ? 3 : pj === 'torpille' || u.pl ? 0 : d.cls === 'cav' || d.cls === 'nav' ? 0.8 : 0.6) : BUILDINGS[u.t].h * 0.85, tx: e.x, tz: e.z, tid: e.id, sid: u.id, so: u.o, sx: u.x, sz: u.z, t: 0, T: Math.max(pj === 'bullet' ? 0.06 : pj === 'bomb' ? 0.6 : 0.15, L / v), atk: st.atk, cls: d.cls || 'bld', bonus: d.bonus, splash: d.splash || 0 }); this.ev.push({ k: 'shoot', p: pj, x: u.x, z: u.z, tx: e.x, tz: e.z, y: u.u ? (d.cls === 'air' ? 2.6 : d.cls === 'cav' || d.cls === 'siege' ? 0.65 : 0.58) : BUILDINGS[u.t].h * 0.85, big: d.cls === 'siege' || !!d.eng || (d.cls === 'nav' && pj !== 'arrow'), id: u.id, fl: d.flanc ? 1 : 0 }); }
  strike(u, e, st, d) { // u à portée de e
    this.face(u, e); u.act = 1; if (u.cd > 0) return; u.cd = d.rate; u.swing = this.t; if (u.mun) u.mun--; if (d.sm) u.tir = this.t;
    if (d.proj) this.fire(u, e, st, d); else { this.damage(u, e, st.atk, false, d.cls, d.bonus); this.ev.push({ k: 'hit', x: e.x, z: e.z, b: !e.u }); }
  }
  engage(u, e, st, d) { // poursuit et frappe ; vrai si la cible n'est plus valable
    if (!e || e.hp <= 0 || !d.atk || !this.hostile(u.o, e) || this.horsAtteinte(u, d, e) || (d.onlyBld && e.u) || (e.u && st.range < 2 && (UD(e).cls === 'air' || (estNavire(e) && !estNavire(u))))) return true;
    const q = this.dist(u, e), R = d.mis && !estNavire(e) ? this.portee(u, st, d) : st.range; if (d.min && q < d.min) return this.recule(u, e, d, q); if (q <= R + (u.act ? (AMPLE && st.range > 2 ? 0.7 : 0.25) : 0)) { u.path = null; u.mv = 0; this.strike(u, e, st, d); return false; }
    u.act = 0; u.repath = (u.repath || 0) - TICK;
    if (!u.path || u.repath <= 0) { u.repath = e.u ? 0.6 : 3; const ok = this.tient(u, e) || this.gotoEnt(u, e, true); if (!ok && q > R + 2 && u.path.length === 0) return true; }
    if (this.breach(u, st, d)) return false;
    if (this.step(u, st.speed) && (u.fail > 4 || (d.cls !== 'air' && estNavire(u) !== estNavire(e) && (!e.u || UD(e).cls !== 'air') && (estNavire(u) || e.u)))) return true; return false;
  }
  recule(u, e, d, q) { // trop près pour ce tir : sur ordre du joueur, la pièce s'écarte puis tire ; d'elle-même, elle change de cible
    const o = u.ord; if (o.k !== 'atk' || o.auto || u.rec > this.t) return true; u.rec = this.t + 12; const L = MM.hypot(u.x - e.x, u.z - e.z) || 1, k = d.min - q + 1.2, c = (v) => clamp(v, 1.5, this.n - 1.5);
    const x = c(u.x + ((u.x - e.x) / L) * k), z = c(u.z + ((u.z - e.z) / L) * k); u.next = [{ k: 'atk', id: e.id }, ...(u.next || [])]; this.set(u, { k: 'move', x, z }); return false;
  }
  breach(u, st, d) { // un mur ennemi barre la route : on l'abat
    const P = u.path; if (d.cls === 'air' || d.cls === 'nav' || d.ciel || !P || u.pi >= P.length) return false; const a = P[u.pi], L = MM.hypot(a[0] - u.x, a[1] - u.z); if (!L) return false;
    const x = u.x + ((a[0] - u.x) / L) * Math.min(L, 0.8), z = u.z + ((a[1] - u.z) / L) * Math.min(L, 0.8), b = this.blds.get(this.world.occ[Math.floor(z) * this.n + Math.floor(x)]);
    if (b && this.foe(b.o, u.o) && !BUILDINGS[b.t].flat) { u.mv = 0; this.strike(u, b, st, { ...d, splash: 0 }); return true; } return false;
  }
  /* ---------- boucle ---------- */
  tick() {
    MM = this.o.v >= 3 ? EXACT : Math; regime(this.o); this.t += TICK; this.tickN++; const g = this.grid; g.clear();
    for (const u of this.units.values()) { const k = Math.floor(u.x / 4) * 1000 + Math.floor(u.z / 4); let c = g.get(k); if (!c) g.set(k, (c = [])); c.push(u); }
    if (this.file) this.chemins();
    for (const u of this.units.values()) this.tickUnit(u);
    for (const c of g.values()) { c.r = []; c.s = []; for (const u of c) { const v = UD(u).cls; c.r.push(ecart(u)); c.s.push(estNavire(u) ? 1 : v === 'air' ? 2 : 0); } } // relevé une fois par pas : écart voulu, et milieu (terre, mer, air)
    for (const u of this.units.values()) this.separate(u);
    for (const b of this.blds.values()) this.tickBuilding(b);
    if (this.tickN % 10 === 0) { this.sonar(); this.guide(); } this.tickShots(); if (this.tickN % 5 === 0) { this.tickDeer(); this.tickCairns(0.25); }
    if (this.tickN % 8 === 0) this.updateVis();
    if (this.tickN % 20 === 0) { this.tickCles(); this.tickHeurts(); this.checkEnd(); }
    for (const p of this.players) if (p.ai && p.alive && this.over === null) { p.aiT = (p.aiT ?? 1 + p.i * 0.3) - TICK; if (p.aiT <= 0) { p.aiT = DIFF[this.o.diff].think * 0.5; aiThink(this, p); p.dipT = (p.dipT || 0) - 1; if (p.dipT <= 0) { p.dipT = Math.round(8 / p.aiT); if (!p.garde) dipThink(this, p); } } }
  }
  separate(u) {
    if (u.sol || u.gar) return; if (u.act && u.ord.k !== 'atk' && u.ord.k !== 'amove') return; let dx = 0, dz = 0; const mer = estNavire(u), vol = UD(u).cls === 'air', R0 = mer ? (u.ord.k === 'idle' ? 2.6 : 1.7) : ecart(u);
    const g = this.grid, r = Math.max(1.3, R0), sorte = mer ? 1 : vol ? 2 : 0, a0 = Math.floor((u.x - r) / 4), a1 = Math.floor((u.x + r) / 4), b0 = Math.floor((u.z - r) / 4), b1 = Math.floor((u.z + r) / 4);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const c = g.get(a * 1000 + b); if (!c) continue; for (let q = 0; q < c.length; q++) {
      if (c.s[q] !== sorte) continue; const e = c[q], R = mer ? R0 : (R0 + c.r[q]) / 2, x = u.x - e.x, z = u.z - e.z; if (x >= R || -x >= R || z >= R || -z >= R || e === u || e.gar) continue; const d = MM.hypot(x, z); if (d >= R) continue;
      if (d < 0.01) { const w = (u.id * 2.4) % 6.28; dx += MM.cos(w) * 0.3; dz += MM.sin(w) * 0.3; continue; } const f = (R - d) / R; dx += (x / d) * f; dz += (z / d) * f; } }
    const L = MM.hypot(dx, dz); if (L < 0.04) return; const s = Math.min(L, 1) * (u.mv ? 1.1 : 1.6) * TICK * (u.act ? (AMPLE && UD(u).proj ? 0.7 : 0.35) : 1); this.shift(u, (dx / L) * s, (dz / L) * s);
  }
  tickUnit(u) {
    if (u.hp <= 0) return; u.px = u.x; u.pz = u.z; u.mv = 0; if (u.cd > 0) u.cd -= TICK; if (u.chute) { if (this.t < u.chute) return; u.chute = 0; } // en parachute
    if (this.o.v >= V_BASES) { if (this.tickBases(u)) return; } else if (UNITS[u.t].nb) this.tickPont(u); else if (UNITS[u.t].pont && this.tickVol(u)) return; // porte-avions et avions embarqués (moderne.js)
    const d = UD(u), st = this.stats(u), o = u.ord; if (u.t === 'cargo') this.tickCargo(u, st);
    switch (o.k === 'amove' && !d.atk && !d.heal ? 'move' : o.k) {
      case 'idle': {
        u.act = 0; u.scan -= TICK; if (u.scan > 0 || d.cls === 'work' || (!d.atk && !d.heal)) break; u.scan = 0.5;
        if (d.heal) { this.set(u, { k: 'heal', hx: u.x, hz: u.z }); break; }
        const e = this.findEnemy(u, Math.max(st.range + 1.5, d.los * 0.85, d.mis || 0), d); if (e && (e.u || d.onlyBld || !this.players[u.o].ai)) this.set(u, { k: 'atk', id: e.id, auto: 1, hx: u.x, hz: u.z }); break;
      }
      case 'move': { u.act = 0; if (!u.path) { this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); if (u.path.ok) { if (u.path.length) u.path[u.path.length - 1] = [o.x, o.z]; else u.path.push([o.x, o.z]); } } if (this.step(u, st.speed)) { if (o.a !== undefined) u.dir = o.a; this.done(u); } break; }
      case 'amove': {
        if (d.heal) { u.scan -= TICK; if (u.scan <= 0) { u.scan = 0.6; u.sub = this.findHurt(u, 6)?.id || 0; } const h = this.units.get(u.sub); if (h && this.healing(u, h, st, d)) break; u.sub = 0; }
        else {
          if (u.sub) { const e = this.get(u.sub); u.scan -= TICK; if (this.engage(u, e, st, d)) { u.sub = 0; u.path = null; u.act = 0; u.scan = 0; } else { if (u.scan <= 0 && e && !e.u && !u.act) { u.scan = 0.7; const f = this.findEnemy(u, d.los, d); if (f && f.u) u.sub = f.id; } break; } }
          u.scan -= TICK; if (u.scan <= 0) { u.scan = 0.4; const e = this.findEnemy(u, d.los * 0.95, d); if (e) { u.sub = e.id; u.path = null; u.repath = 0; break; } }
        }
        u.act = 0; if (!u.path) { this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0, true); } if (d.atk && this.breach(u, st, d)) break; if (this.step(u, o.v ? Math.min(o.v, st.speed) : st.speed)) { if (o.v && o.a !== undefined) u.dir = o.a; this.done(u); } break;
      }
      case 'atk': {
        const e = this.get(o.id); if (o.auto && MM.hypot(u.x - o.hx, u.z - o.hz) > d.los + 5) { this.set(u, { k: 'move', x: o.hx, z: o.hz }); break; }
        if (this.engage(u, e, st, d)) { const f = this.findEnemy(u, d.los, d); if (f && d.cls !== 'work') { this.set(u, { k: 'atk', id: f.id, auto: 1, hx: o.hx ?? u.x, hz: o.hz ?? u.z }); } else if (o.auto && MM.hypot(u.x - o.hx, u.z - o.hz) > 2) this.set(u, { k: 'move', x: o.hx, z: o.hz }); else this.done(u); } break;
      }
      case 'heal': { u.scan -= TICK; if (u.scan <= 0) { u.scan = 0.8; u.sub = (this.units.get(o.id) || this.findHurt(u, 7) || {}).id || 0; } const h = this.units.get(u.sub); if (!h || !this.healing(u, h, st, d)) { u.act = 0; u.sub = 0; if (o.id) this.done(u); } break; }
      case 'gather': if (d.cls === 'nav') this.pecher(u, o, st); else this.gather(u, o, st); break;
      case 'negoce': this.negoce(u, o, st); break;
      case 'embarque': this.embarque(u, o, st); break;
      case 'debarque': this.debarque(u, o, st); break;
      case 'pose': this.sePoser(u, o, st); break;
      case 'apponte': if (this.o.v >= V_BASES) this.apponter(u, o, st); break;
      case 'depose': this.deposer(u, o, st); break;
      case 'farm': this.farm(u, o, st); break;
      case 'build': this.build(u, o, st); break;
      case 'prospecte': this.prospecte(u, o, st); break; case 'monte': this.monteMer(u, o, st); break;
      case 'garnir': this.garnir(u, o, st); break;
      case 'drop': { const b = this.blds.get(o.id); if (!b || !u.carry) { this.done(u); break; } if (this.approach(u, b, st)) { this.deposit(u); this.done(u); } break; }
    }
  }
  findHurt(u, r) { let best = null, bs = 1; this.near(u.x, u.z, r, (e) => { if (e.o !== u.o || e === u || UD(e).cls === 'siege' || (this.revu && !organique(e))) return; const q = e.hp / this.maxHp(e); if (q < bs - 0.01 && MM.hypot(e.x - u.x, e.z - u.z) < r) { bs = q; best = e; } }); return best; }
  healing(u, h, st, d) { const mx = this.maxHp(h); if (h.hp <= 0 || h.hp >= mx) return false; if (MM.hypot(h.x - u.x, h.z - u.z) <= d.range) { this.face(u, h); u.act = 1; u.path = null; if (u.cd <= 0) { u.cd = d.rate; h.hp = Math.min(mx, h.hp + d.heal * this.players[u.o].mods.heal); this.ev.push({ k: 'heal', x: h.x, z: h.z }); } return true; } u.act = 0; u.repath = (u.repath || 0) - TICK; if (!u.path || u.repath <= 0) { u.repath = 0.7; this.gotoEnt(u, h); } this.step(u, st.speed); return true; }
  approach(u, e, st) { if (this.dist(u, e) < 0.75) { u.path = null; this.face(u, e); return true; } u.act = 0; if (!u.path) { this.gotoEnt(u, e); if (!u.path.ok && u.path.length === 0) { u.fail = 9; return false; } } if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; } return false; }
  deposit(u) { const p = this.players[u.o]; if (u.carry > 0) { const v = u.carry * p.mods.eco; p[u.ct] += v; p.st.gathered += v; if (u.o === this.human) this.ev.push({ k: 'deposit', x: u.x, z: u.z, r: u.ct, v: Math.round(v) }); } u.carry = 0; }
  returning(u, st) { const b = this.blds.get(u.dropId) && this.blds.get(u.dropId).p >= 1 ? this.blds.get(u.dropId) : this.nearestDrop(u, u.ct); if (!b) { this.set(u, { k: 'idle' }); return; } u.dropId = b.id; if (this.approach(u, b, st)) { this.deposit(u); u.ret = 0; u.dropId = 0; u.path = null; u.fail = 0; } else if (u.fail > 6) { u.fail = 0; u.dropId = 0; } }
  take(u, res, amt) { if (u.ct !== res) { u.ct = res; u.carry = 0; } u.carry += amt; }
  gather(u, o, st) {
    const p = this.players[u.o], mac = UD(u).coupe, cap = p.mods.carry * (mac || 1); if (u.ret) return this.returning(u, st);
    let r = this.world.res[o.id]; if (mac && (r ? r.kind : o.kind) !== 'tree') { this.done(u); return; } if (!r || r.amt <= 0 || u.fail > 3) { if (r && u.fail > 3) u.bad = r.id; const f = this.findRes(o.kind === 'berry' || o.kind === 'deer' ? 'food' : o.kind, r ? r.x : u.x, r ? r.z : u.z, mac ? 24 : 13, u); u.fail = 0; u.path = null; if (!f) { if (u.carry > 0) { u.ret = 1; o.id = 0; if (o.last) { u.ret = 0; const b = this.nearestDrop(u, u.ct); this.set(u, b ? { k: 'drop', id: b.id } : { k: 'idle' }); } o.last = 1; return; } this.done(u); return; } o.id = f.id; o.kind = f.kind; r = f; }
    if (u.carry >= cap && u.ct === RESNODES[r.kind].res) { u.ret = 1; u.path = null; return; }
    const R = RESNODES[r.kind], q = MM.hypot(r.x - u.x, r.z - u.z);
    if (r.kind === 'deer' && !r.dead) { if (q < 3.2) { this.face(u, r); u.act = 1; u.path = null; if (u.cd <= 0) { u.cd = 1.2; r.dead = true; this.shots.push({ id: this.nextId++, k: 'jav', x: u.x, z: u.z, y: 0.7, tx: r.x, tz: r.z, tid: 0, sid: u.id, so: u.o, sx: u.x, sz: u.z, t: 0, T: 0.3, atk: 0, cls: '', splash: 0 }); } return; } u.repath = (u.repath || 0) - TICK; if (!u.path || u.repath <= 0) { u.repath = 1; this.goto(u, [Math.floor(r.x), Math.floor(r.z), Math.floor(r.x), Math.floor(r.z)], 0); } if (this.step(u, st.speed)) u.path = null; return; }
    if (q < (mac ? 1.8 : 1.25) || (q < (mac ? 2.2 : 1.6) && u.act)) { u.path = null; this.face(u, r); u.act = 1; u.fail = 0; const a = Math.min(r.amt, R.rate * p.mods['g_' + R.res] * (mac || 1) * TICK); this.take(u, R.res, a); r.amt -= a; if (r.amt <= 0) { this.world.removeRes(r); this.ev.push({ k: 'deplete', r }); } u.sfx = (u.sfx || 0) - TICK; if (u.sfx <= 0) { u.sfx = 0.9; this.ev.push({ k: 'work', r: r.kind, x: r.x, z: r.z, o: u.o, e: p.era, m: mac ? 1 : 0 }); } return; }
    u.act = 0; if (!u.path) { const a = Math.floor(r.x), b = Math.floor(r.z); this.goto(u, [a, b, a, b], r.kind === 'deer' ? 0 : 1); if (!u.path.ok) { u.fail = 9; if (!u.path.length) return; } }
    if (this.step(u, st.speed)) { u.path = null; u.fail = (u.fail || 0) + 1; }
  }
  farm(u, o, st) {
    const p = this.players[u.o]; if (u.ret) return this.returning(u, st);
    let b = this.blds.get(o.id); if (!b || b.p < 1 || (b.w && b.w !== u.id && this.units.get(b.w)?.ord.id === b.id && this.units.get(b.w)?.ord.k === 'farm')) { b = null; let bd = 15; for (const f of this.blds.values()) if (f.t === 'champ' && f.o === u.o && f.p >= 1) { const w = this.units.get(f.w); if (w && w !== u && w.ord.k === 'farm' && w.ord.id === f.id) continue; const q = MM.hypot(f.x - u.x, f.z - u.z); if (q < bd) { bd = q; b = f; } } if (!b) { this.set(u, { k: 'gather', id: 0, kind: 'berry' }); return; } o.id = b.id; }
    b.w = u.id; if (u.carry >= p.mods.carry && u.ct === 'food') { u.ret = 1; u.path = null; return; }
    if (!o.gx || (u.act && this.rng.next() < 0.006)) { o.gx = b.i + this.rng.range(0.5, 2.5); o.gz = b.j + this.rng.range(0.5, 2.5); u.path = null; u.act = 0; }
    if (MM.hypot(o.gx - u.x, o.gz - u.z) < 0.35) { u.act = 1; u.path = null; if (b.food <= 0) { const c = Math.round(BUILDINGS.champ.cost.wood * 0.8); if (p.wood < c) { u.act = 0; return; } p.wood -= c; b.food = BUILDINGS.champ.food + p.mods.farmFood; } const a = Math.min(b.food, FARM_RATE * p.mods.g_food * TICK); this.take(u, 'food', a); b.food -= a; return; }
    u.act = 0; if (!u.path) { this.goto(u, [Math.floor(o.gx), Math.floor(o.gz), Math.floor(o.gx), Math.floor(o.gz)], 0); u.path.push([o.gx, o.gz]); } if (this.step(u, st.speed)) { u.path = null; o.gx = u.x; o.gz = u.z; if (this.dist(u, b) > 0.5) o.gx = 0; }
  }
  build(u, o, st) {
    const b = this.blds.get(o.id); if (!b || b.o !== u.o) { this.afterBuild(u, o); return; } const D = BUILDINGS[b.t], mx = this.maxHp(b);
    if (b.p >= 1 && b.hp >= mx) { this.afterBuild(u, o, b); return; }
    if (!this.approach(u, b, st)) { if (u.fail > 5) this.done(u); return; }
    u.act = 1; u.fail = 0; u.sfx = (u.sfx || 0) - TICK; if (u.sfx <= 0) { u.sfx = 0.8; this.ev.push({ k: 'hammer', x: b.x, z: b.z, o: u.o }); }
    let k = 1; // les bâtisseurs supplémentaires aident un peu moins
    if (b.bt === this.tickN) { b.bn++; k = 1 / (1 + b.bn * 0.5); } else { b.bt = this.tickN; b.bn = 0; }
    if (b.p < 1) { const a = (TICK / D.time) * k; b.p += a; b.hp = Math.min(mx, b.hp + a * mx * 0.96); if (b.p >= 1) { b.hp = Math.max(b.hp, mx * 0.99); this.finished(b); this.ev.push({ k: 'built', o: b.o, t: b.t, id: b.id, x: b.x, z: b.z }); } }
    else { const p = this.players[u.o], a = 18 * TICK * k, w = (a / mx) * 60; if (p.wood < w) return; p.wood -= w; b.hp = Math.min(mx, b.hp + a); }
  }
  afterBuild(u, o, b) {
    if (u.next && u.next.length) return this.done(u);
    let f = null, bd = 9; for (const c of this.blds.values()) if (c.o === u.o && c.p < 1 && !BUILDINGS[c.t].mer) { const q = MM.hypot(c.x - u.x, c.z - u.z); if (q < bd) { bd = q; f = c; } } if (f) return this.set(u, { k: 'build', id: f.id });
    if (b) { if (b.t === 'champ') { const w = this.units.get(b.w); if (!w || w === u || w.ord.id !== b.id) { b.w = u.id; return this.set(u, { k: 'farm', id: b.id }); } } const D = BUILDINGS[b.t]; if (D.drop && b.t !== 'halle') { let best = null, q = 99; for (const k of D.drop[0] === 'food' ? ['food'] : D.drop[0] === 'wood' ? ['tree'] : ['gold', 'stone']) { const r = this.findRes(k, b.x, b.z, 10); if (r) { const e = MM.hypot(r.x - b.x, r.z - b.z); if (e < q) { q = e; best = r; } } } if (best) return this.set(u, { k: 'gather', id: best.id, kind: best.kind }); } }
    if (o.back) return this.set(u, o.back); this.done(u);
  }
  tickBuilding(b) {
    if (b.p < 1) return; const D = BUILDINGS[b.t], p = this.players[b.o]; if (this.o.v >= V_BASES && b.t === 'aerodrome' && !b.dot) this.dotation(b);
    if (D.atk) { b.cd -= TICK; if (b.cd <= 0) { const st = this.stats(b); b.cd = 0.4; let best = null, bd = st.range + b.s / 2; this.near(b.x, b.z, bd, (e) => { if (!this.vise(b.o, e) || e.hp <= 0 || this.cachee(e, b.o) || this.abrite(e) || (this.tirVain && this.tirVain(b, e))) return; const q = MM.hypot(e.x - b.x, e.z - b.z); if (q < bd) { bd = q; best = e; } }); if (best) { b.cd = D.rate; this.fire(b, best, st, D); } } }
    if (b.t === 'grandcairn' && p.alive) { p.wonder = (p.wonder || 0) + TICK; }
    const pris = []; while (this.tickFile(b, D, p, pris)); // un lot entier sort dans le même pas
  }
  tickFile(b, D, p, pris) { // vrai tant que le lot commencé a encore une unité prête
    const q = b.q[0]; if (!q) return false;
    if (q.k === 'u') { const need = UNITS[q.id].pop || 1; if (p.pop + need > Math.min(p.cap, this.popMax())) { b.block = 1; if (q.t < q.T) q.t = Math.min(q.T, q.t + TICK); return false; } b.block = 0; }
    q.t += TICK * (p.mods.eco > 1 ? 1.1 : 1) * (q.k === 'u' ? p.mods.train : 1) * (this.sansCourant(p) ? 0.5 : 1); if (q.t < q.T) return false; b.q.shift();
    const s2 = b.q[0], suite = this.lotEntier && (q.l || !this.lotCoche) && q.k === 'u' && !!s2 && s2.k === 'u' && !!q.g && s2.g === q.g && s2.id === q.id; if (suite) s2.t = s2.T;
    if (q.k === 'u') {
      const mer = UNITS[q.id].cls === 'nav', s = (mer && this.placeMer(b, b.rx ?? b.x, b.rz ?? b.z, pris)) || this.freeSpot(b, b.rx ?? b.x, b.rz ?? b.z + 9, pris), u = this.addUnit(q.id, b.o, s[0], s[1]); if (this.lotEntier) pris.push(s); this.ev.push({ k: 'trained', o: b.o, t: q.id, x: s[0], z: s[1], id: u.id }); if (this.o.v >= V_BASES && b.t === 'aerodrome') this.garer(u, b);
      if (mer) this.lance(b, u); else if (UD(u).coupe) { const q = this.world.res[b.rr], r = q && q.kind === 'tree' ? q : this.findRes('tree', b.rx ?? b.x, b.rz ?? b.z, 26, u); if (r) this.set(u, { k: 'gather', id: r.id, kind: 'tree' }); else if (b.rx !== undefined) this.set(u, { k: 'move', x: b.rx, z: b.rz }); } else if (b.rr && u.t === 'colon') { const r = this.world.res[b.rr]; if (r) this.set(u, { k: 'gather', id: r.id, kind: r.kind }); } else if (b.rf && u.t === 'colon' && this.blds.get(b.rf)) this.set(u, { k: 'farm', id: b.rf }); else if (b.rx !== undefined) this.set(u, { k: u.t === 'colon' ? 'move' : 'amove', x: b.rx, z: b.rz });
    } else if (q.k === 'tech') { p.tech[q.id] = 2; this.applyFx(p, TECHS[q.id].fx); this.ev.push({ k: 'tech', o: b.o, id: q.id }); }
    else if (q.k === 'mod') this.modernise(b, q);
    else { this.promote(p, q.id); this.don(p); p.aging = 0; this.ev.push({ k: 'era', o: b.o, e: q.id, x: b.x, z: b.z }); }
    return suite;
  }
  confie(i, oui) { // en ligne : l'ordinateur garde le peuple d'un joueur parti, sans engager de guerre en son nom, puis le lui rend
    const p = this.players[i], D = DIFF[this.o.diff]; if (!p || p.ai === !!oui) return; p.ai = !!oui; p.garde = oui ? 1 : 0; if (oui) p.a = { wave: D.wave, next: Math.max(D.first, this.t + D.rythme), spot: {} };
  }
  setDiff(d) { if (!DIFF[d]) return; this.o.diff = d; if (!this.o.fair) for (const p of this.players) if (p.ai) p.mods.eco = DIFF[d].eco; for (const p of this.players) if (p.a) { p.a.wave = DIFF[d].wave; p.a.next = Math.max(DIFF[d].first, Math.min(p.a.next, this.t + DIFF[d].rythme)); } }
  promote(p, era) { // tout le peuple se modernise : on garde les proportions de vie
    const mine = [...this.units.values(), ...this.blds.values()].filter((e) => e.o === p.i), k = mine.map((e) => e.hp / this.maxHp(e)), logis = () => mine.reduce((a, e) => a + (!e.u && e.p >= 1 ? placesLogis(this, e) : 0), 0), l0 = logis(); p.era = era; p.cap += logis() - l0; for (const g of ['food', 'wood', 'gold', 'stone']) p.mods['g_' + g] *= 1.07; this.solde(p);
    mine.forEach((e, i) => { if (e.u) { e.e = era; if (e.ord.k === 'heal') e.sub = 0; for (const c of e.cg || []) { const q = c.hp / this.maxHp(c); c.e = era; c.hp = q * this.maxHp(c); } } e.hp = k[i] * this.maxHp(e); }); this.dirty = true;
  }
  applyFx(p, fx) { const mine = [...this.units.values(), ...this.blds.values()].filter((e) => e.o === p.i), r = mine.map((e) => e.hp / this.maxHp(e)); for (const [k, v, op] of fx) p.mods[k] = op === 'mul' ? p.mods[k] * v : p.mods[k] + v; mine.forEach((e, i) => { e.hp = r[i] * this.maxHp(e); }); }
  tickShots() {
    for (const s of this.shots) { s.t += TICK; const e = s.tid ? this.get(s.tid) : null; if (e && e.u && (!s.splash || UD(e).cls === 'air')) { s.tx = e.x; s.tz = e.z; } if (s.t < s.T) continue; s.dead = true; const src = this.get(s.sid) || { o: s.so, x: s.sx, z: s.sz };
      if (s.splash) { this.ev.push({ k: 'boom', x: s.tx, z: s.tz }); const hit = []; this.near(s.tx, s.tz, s.splash + 0.5, (u) => { if (this.vise(s.so, u) && MM.hypot(u.x - s.tx, u.z - s.tz) < s.splash) hit.push(u); }); hit.forEach((u) => this.damage(src, u, s.atk * this.souffle(s, u), true, 'siege', s.bonus)); const b = this.blds.get(this.world.occ[Math.floor(s.tz) * this.n + Math.floor(s.tx)]); if (b && (this.revu ? this.hostile(s.so, b) : this.foe(b.o, s.so))) this.damage(src, b, s.atk, true, 'siege', s.bonus); }
      else if (e && this.hostile(s.so, e)) { if (s.k === 'shell' || s.k === 'rocket' || s.k === 'torpille') this.ev.push({ k: 'boom', x: s.tx, z: s.tz, s: 0.5 }); this.damage(src, e, s.atk, true, s.cls, s.bonus); this.ev.push({ k: 'arrowhit', x: s.tx, z: s.tz }); } }
    this.shots = this.shots.filter((s) => !s.dead);
  }
  tickDeer() { this.tickPoissons(); for (const r of this.world.res) { if (!r || r.kind !== 'deer' || r.dead || r.amt <= 0) continue; r.px = r.x; r.pz = r.z; if (r.gx === undefined) { if (this.rng.next() < 0.02) { const x = r.hx + this.rng.range(-3, 3), z = r.hz + this.rng.range(-3, 3); if (this.free(x, z, -1)) { r.gx = x; r.gz = z; } } continue; } const dx = r.gx - r.x, dz = r.gz - r.z, d = MM.hypot(dx, dz), m = 0.8 * 0.25; if (d < m || !this.free(r.x + (dx / d) * m, r.z + (dz / d) * m, -1)) { r.gx = undefined; continue; } r.x += (dx / d) * m; r.z += (dz / d) * m; r.dir = MM.atan2(dx, dz); } }
  tickCairns(dt) {
    for (const c of this.cairns) { const n = this.players.map(() => 0); this.near(c.x, c.z, 3.2, (u) => { const k = UD(u).cls; if (k !== 'work' && k !== 'nav' && !UNITS[u.t].avion && MM.hypot(u.x - c.x, u.z - c.z) < 3.2) n[u.o]++; }); const who = n.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      if (who.length === 1 && who[0] !== c.o && (c.o < 0 || this.foe(c.o, who[0]))) { if (c.by !== who[0]) { c.by = who[0]; c.cap = 0; } c.cap += dt / 6; if (c.cap >= 1) { const old = c.o; c.o = who[0]; c.cap = 0; c.by = -1; this.ev.push({ k: 'cairn', o: c.o, old, x: c.x, z: c.z }); } } else if (who.length !== 1) c.cap = Math.max(0, c.cap - dt / 8);
      if (c.o >= 0) this.players[c.o].gold += 0.55 * dt; }
  }
  updateVis() { const v = this.vis, n = this.n; if (this.human < 0) return; if (this.players[this.human].mods.sat) { v.fill(2); for (const b of this.blds.values()) b.seen = 1; return; } for (let i = 0; i < v.length; i++) if (v[i] === 2) v[i] = 1; const see = (x, z, r) => { const r2 = r * r, i0 = Math.max(0, Math.floor(x - r)), i1 = Math.min(n - 1, Math.floor(x + r)), j0 = Math.max(0, Math.floor(z - r)), j1 = Math.min(n - 1, Math.floor(z + r)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = i + 0.5 - x, b = j + 0.5 - z; if (a * a + b * b <= r2) v[j * n + i] = 2; } };
    for (const u of this.units.values()) if (this.rel[u.o][this.human] === 2) see(u.x, u.z, UD(u).los); for (const b of this.blds.values()) if (this.rel[b.o][this.human] === 2) see(b.x, b.z, (b.p >= 1 ? BUILDINGS[b.t].los : 2) + b.s / 2); for (const c of this.cairns) if (c.o === this.human) see(c.x, c.z, 6);
    for (const b of this.blds.values()) if (!b.seen && b.o !== this.human && v[Math.floor(b.z) * n + Math.floor(b.x)] === 2) b.seen = 1; }
  sees(x, z) { return this.vis[clamp(Math.floor(z), 0, this.n - 1) * this.n + clamp(Math.floor(x), 0, this.n - 1)] === 2; }
  checkEnd() {
    if (this.over !== null) return; for (const p of this.players) { if (!p.alive) continue; let ok = false; for (const b of this.blds.values()) if (b.o === p.i && !BUILDINGS[b.t].wall && !BUILDINGS[b.t].gate && !BUILDINGS[b.t].flat && !BUILDINGS[b.t].mer) { ok = true; break; } if (!ok && ![...this.units.values()].some((u) => u.o === p.i && (u.t === 'colon' || (u.cg && u.cg.some((c) => c.t === 'colon'))))) { p.alive = false; this.ev.push({ k: 'out', o: p.i }); for (const u of [...this.units.values()]) if (u.o === p.i) this.kill(u, null); }
      if (vicOn(this.o, 'guerre') && p.alive && this.t > 5 && !this.count(p.i, 'halle')) { p.alive = false; this.ev.push({ k: 'out', o: p.i, chute: 1 }); for (const u of [...this.units.values()]) if (u.o === p.i) this.kill(u, null); }
      if (vicOn(this.o, 'richesse') && p.alive) { const m = regle(this.o, 'or'); if (p.gold >= m) { if (!p.rich) this.ev.push({ k: 'rich', o: p.i }); p.rich = (p.rich || 0) + 1; if (p.rich >= OR_TENIR) return this.end(p.i, 'richesse'); } else { if (p.rich) this.ev.push({ k: 'rich', o: p.i, perdu: 1 }); p.rich = 0; } }
      if (p.wonder > 0 && !this.count(p.i, 'grandcairn')) p.wonder = 0; if (vicOn(this.o, 'merveille') && p.wonder >= regle(this.o, 'merv') * 60) return this.end(p.i, 'cairn'); }
    const a = this.players.filter((p) => p.alive), H = this.hum.filter((i) => this.players[i].alive); if (this.hum.length && !H.length) return this.end(a[0] ? a[0].i : -1, 'conquest'); if (a.length === 1) this.end(a[0].i, 'conquest'); else if (regle(this.o, 'allies') && H.length && a.length < this.players.length && a.every((x) => a.every((y) => this.rel[x.i][y.i] === 2))) this.end(H[0], 'alliance');
    ecoTick(this); this.inbox = this.inbox.filter((m) => this.t - m.t < 90);
  }
  end(w, how) { this.over = w; this.how = how; this.ev.push({ k: 'end', w, how }); }
}
function turn(a, b, k) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
function rle(a) { const o = []; let i = 0; while (i < a.length) { let j = i; const v = a[i] ? 1 : 0; while (j < a.length && (a[j] ? 1 : 0) === v) j++; o.push(j - i); if (!i && v) o.unshift(0); i = j; } return o; }
function unrle(o, a) { let i = 0, v = 0; for (const c of o) { a.fill(v, i, i + c); i += c; v = 1 - v; } }
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_LOT) S.o.lo = 1; if (S && S.o.v < V_CASE) S.o.lc = 1; return S; }; } // sauvegardes solo
