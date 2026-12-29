/* European Empire — pétrole et électricité à développer.
   Pétrole : les gisements sont cachés ; on les trouve en prospectant. Des recherches améliorent les forages, et une plateforme exploite ceux de la mer.
   Énergie : deux lignées de bâtiments qui changent avec les époques, de la roue à eau à la centrale nucléaire et du moulin à vent à l'éolienne.
   Actif dans les parties v >= 21 ; les plus anciennes gardent leurs règles. À charger après sim, ressources, mer, moderne et evolutions, avant ai. */
'use strict';
const V_ENERGIE = 23; // numéro de règle des parties qui ont tout ceci
const pet = (name, at, era, req, cost, time, fx, desc) => ({ name, at, era, req, cost, time, neuf: 1, petr: 1, fx, desc });
Object.assign(TECHS, {
  bitume: pet('Bitume', 'port', 2, '', { food: 80, wood: 60 }, 25, [['navVie', 1.05, 'mul']], 'Un pétrole épais qui affleure rend les coques étanches. Navires : +5 % de vie.'),
  prospection: pet('Prospection', 'comptoir', 5, '', { food: 120, gold: 80 }, 30, [['gis', 1, 'add']], 'Des géologues lisent les roches. Montre les gisements de pétrole de ton pays ; chaque sondage porte plus loin.'),
  sismique: pet('Sondage sismique', 'comptoir', 6, 'prospection', { food: 180, gold: 140 }, 40, [['gis', 1, 'add']], 'On écoute l’écho d’une secousse dans le sol. Montre tous les gisements à terre, et un nouveau, profond, près de ta ville.'),
  imagerie: pet('Imagerie en 3D', 'comptoir', 7, 'sismique', { gold: 260 }, 45, [['gisMer', 1, 'add']], 'Satellites et calculs dessinent le sous-sol. Montre tous les gisements en mer.'),
  balancier: pet('Pompe à balancier', 'derrick', 6, '', { gold: 120, fer: 50 }, 35, [['puits', 1.5, 'mul']], 'Elle tire le pétrole quand il ne jaillit plus seul. Tous tes forages à terre : +50 %.'),
  injection: pet('Injection d’eau', 'derrick', 7, 'balancier', { gold: 280, petrole: 40 }, 45, [['forage', 1.25, 'mul']], 'L’eau pousse le pétrole vers les puits. Forages à terre et en mer : +25 %.'),
  oleoduc: pet('Oléoduc', 'raffinerie', 6, '', { gold: 160, fer: 60 }, 40, [['forage', 1.15, 'mul']], 'Un tuyau relie les puits à la ville. Production de pétrole +15 %.'),
  petrolier: pet('Pétrolier géant', 'port', 7, '', { gold: 240, petrole: 40 }, 45, [['tanker', 1, 'add']], 'Il apporte 30 pétrole par minute tant que tu gardes un port, même sans gisement.'),
});
const MODS_ENERGIE = { gis: 0, gisMer: 0, puits: 1, forage: 1, tanker: 0 };
Object.assign(BUILDINGS, {
  raffinerie: { name: 'Raffinerie', size: 3, era: 5, cost: { wood: 120, stone: 100, gold: 100 }, time: 36, hp: 1200, los: 5, h: 2.6, desc: 'Sépare le pétrole brut en essence et en goudron. Production de pétrole +15 %. Une seule suffit.' },
  plateforme: { name: 'Plateforme en mer', size: 3, era: 7, cost: { stone: 100, gold: 320, fer: 80 }, time: 45, hp: 1600, los: 8, h: 4.2, cle: 'petrole', mer: 1, desc: 'Sur un gisement en mer relié à l’un de tes ports, qui la remorque et la monte seul. 120 pétrole par minute, à protéger des navires et des avions.' },
  roue: { name: 'Roue à eau', size: 3, era: 2, cost: { wood: 120, stone: 40 }, time: 30, hp: 1300, los: 5, h: 3.4, desc: '' },
  moulin: { name: 'Moulin à vent', size: 2, era: 3, cost: { wood: 140, stone: 20 }, time: 28, hp: 1000, los: 6, h: 3.6, desc: '' },
  solaire: { name: 'Panneaux solaires', size: 2, era: 7, cost: { gold: 110 }, time: 16, hp: 450, los: 3, h: 0.9, desc: 'Silencieux et sans combustible. Alimente 4 bâtiments.' },
});
/* étape par époque : nom, coût à neuf, vivres par minute, bâtiments alimentés, explication */
const ETAPES = {
  roue: {
    2: ['Roue à eau', { wood: 120, stone: 40 }, 30, 0, 'Le courant tourne la meule, comme chez les Romains.'],
    3: ['Moulin à eau', { wood: 130, stone: 60 }, 45, 0, 'Une grande roue et des engrenages : le meunier moud pour tout le bourg.'],
    4: ['Moulin de manufacture', { wood: 140, stone: 90 }, 60, 0, 'Deux roues entraînent meules, soufflets et marteaux.'],
    5: ['Turbine hydraulique', { wood: 100, stone: 80, fer: 40 }, 80, 0, 'Plus petite et plus forte que la roue, elle annonce l’électricité.'],
    6: ['Centrale à charbon', { wood: 150, stone: 120, gold: 100 }, 0, 12, 'La vapeur fait tourner une turbine et un générateur.'],
    7: ['Centrale nucléaire', { stone: 300, gold: 350 }, 0, 24, 'La plus puissante des centrales.'],
  },
  moulin: {
    3: ['Moulin à vent', { wood: 140, stone: 20 }, 40, 0, 'Tout le corps du moulin pivote pour faire face au vent.'],
    4: ['Moulin-tour', { wood: 100, stone: 100 }, 55, 0, 'Une tour de pierre : seul le toit tourne avec le vent.'],
    5: ['Éolienne de pompage', { wood: 110, fer: 40 }, 75, 0, 'Une roue à pales sur un pylône tire l’eau pour les champs.'],
    6: ['Aérogénérateur', { gold: 110, fer: 40 }, 0, 4, 'Les premières pales reliées à un générateur.'],
    7: ['Éolienne', { gold: 150, fer: 40 }, 0, 7, 'Trois grandes pales au sommet d’un mât d’acier.'],
  },
};
const NOMS_ROUE = { italie: 'Centrale géothermique', grece: 'Centrale à lignite', autriche: 'Centrale hydroélectrique' }; // pays sans centrale nucléaire en service
for (const t in ETAPES) { const L = (BNAME[t] = []), k = Object.keys(ETAPES[t]); for (let e = 0; e < 8; e++) L.push((ETAPES[t][e] || ETAPES[t][k[0]])[0]); }
for (const f in NOMS_ROUE) BNPEUPLE[f].roue = { ...(f === 'autriche' ? { 6: NOMS_ROUE[f] } : {}), 7: NOMS_ROUE[f] };
BNAME.derrick = [0, 0, 0, 0, 0, 'Derrick', 'Derrick', 'Puits de pétrole'].map((x) => x || 'Derrick');
const MOULINS_MAX = 4, GAIN_SITE = 1.5, REMISE = 0.7; // moulins par sorte avant l'électricité ; au bord de l'eau ou au vent ; moderniser coûte moins que bâtir
const etapeDe = (t, era) => { let e = Math.min(era, 7); while (e > 0 && !ETAPES[t][e]) e--; return e; };
const DUREE_SONDE = 7, PORTEE_SONDE = 11;

/* ---------- gisements cachés et gisements en mer ---------- */
World.prototype.profonds = function () { // tirés à part : les autres gisements ne bougent pas
  const n = this.n, S = this.sites, rng = new Rng((this.o.seed ^ 0x51c7a3d) >>> 0), W = this.water;
  const pose = (i, j, s, x) => { S.push({ cle: 'petrole', i, j, x: i + s / 2, z: j + s / 2, gros: 0, ...x }); for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) this.siteAt[(j + b) * n + i + a] = S.length; };
  const loin = (i, j, e) => { for (const s of S) if (MM.hypot(s.x - i - 1, s.z - j - 1) < e) return false; for (const s of this.starts) if (MM.hypot(s.x - i - 1, s.z - j - 1) < 7) return false; for (const c of this.cairns) if (MM.hypot(c.x - i - 1, c.z - j - 1) < 4.5) return false; return true; };
  this.starts.forEach((s, w) => { // un gisement profond par pays, que seul le sondage sismique révèle
    const zone = this.zoneAt(s.x, s.z + 3); let best = null, bs = 1e9; for (let t = 0; t < 500; t++) {
      const a = rng.range(0, 6.283), r = rng.range(8, 30), i = Math.round(s.x + MM.cos(a) * r - 1), j = Math.round(s.z + MM.sin(a) * r - 1), d = Math.abs(r - 15); if (d >= bs || i < 3 || j < 3 || i > n - 5 || j > n - 5 || !loin(i, j, 3.2) || this.zoneAt(i + 1, j + 1) !== zone) continue;
      let ok = true, lo = 99, hi = -99; for (let b = -1; b < 3 && ok; b++) for (let c = -1; c < 3; c++) { const k = (j + b) * n + i + c, dans = b >= 0 && b < 2 && c >= 0 && c < 2; if (W[k] || (dans && (this.solid[k] || this.resAt[k]))) { ok = false; break; } if (dans) { const h = this.height(i + c + 0.5, j + b + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      if (ok && hi - lo <= 0.8) { bs = d; best = [i, j]; }
    } if (best) pose(best[0], best[1], 2, { fond: w + 1 });
  });
  const Z = this.nzones(), F = this.fleuve, large = (i, j) => { if (i < 4 || j < 4 || i > n - 8 || j > n - 8) return false; const z = Z[j * n + i]; if (!z || this.ntaille[z] < 180) return false; for (let b = -2; b < 5; b++) for (let a = -2; a < 5; a++) { const k = (j + b) * n + i + a; if (Z[k] !== z || (F && F[k])) return false; if (a >= 0 && a < 3 && b >= 0 && b < 3 && this.resAt[k]) return false; } return true; };
  const mer = (essais, note) => { let best = null, bs = 1e9; for (let t = 0; t < essais; t++) { const i = rng.int(4, n - 8), j = rng.int(4, n - 8), v = note(i + 1.5, j + 1.5); if (v >= bs || !large(i, j) || !loin(i, j, 9)) continue; bs = v; best = [i, j]; } if (best) pose(best[0], best[1], 3, { mer: 1 }); };
  for (const s of this.starts) mer(900, (x, z) => { const d = MM.hypot(x - s.x, z - s.z); return d > 60 ? 1e9 : Math.abs(d - 22); });
  for (let q = 0; q < Math.ceil(this.starts.length / 2); q++) mer(120, () => rng.next());
  if (this.filons) this.filons(); S.forEach((s, k) => { s.n = k; });
};

/* ---------- règles ---------- */
Object.defineProperty(Sim.prototype, 'petr', { get() { return !!this.cles && this.o.v >= V_ENERGIE; } });
{
  const P = Sim.prototype, avant = {}; for (const k of ['techState', 'applyFx', 'canPlace', 'cost', 'place', 'addBuilding', 'debit', 'courant', 'tickCles', 'manque', 'updateVis', 'build', 'sansCourant', 'horsAtteinte']) avant[k] = P[k];
  const RECENTS = { raffinerie: 1, plateforme: 1, roue: 1, moulin: 1, solaire: 1 };
  Object.assign(P, {
    techState(p, id) { return TECHS[id].petr && !this.petr ? 'hidden' : avant.techState.call(this, p, id); },
    applyFx(p, fx) { for (const [k] of fx) if (MODS_ENERGIE[k] !== undefined && p.mods[k] === undefined) p.mods[k] = MODS_ENERGIE[k]; avant.applyFx.call(this, p, fx); if (fx.some(([k]) => k === 'gis' || k === 'gisMer')) this.connait(p); },
    /* ---- gisements découverts : liste p.gis, propre à chaque joueur ---- */
    connu(s, o = this.human) { return !this.petr || s.cle !== 'petrole' || o < 0 || (this.players[o].gis || []).includes(s.n); },
    trouve(p, L) { const g = (p.gis = p.gis || []); let n = 0; for (const s of L) if (!g.includes(s.n)) { g.push(s.n); n++; } if (n && p.i === this.human) this.updateVis(); return n; },
    connait(p) { // ce que les recherches montrent
      if (!this.petr) return; const m = p.mods, d = this.world.starts[p.i], R = 32; const L = this.world.sites.filter((s) => s.cle === 'petrole' && (s.mer ? m.gisMer > 0 && !this.large : s.fond ? m.gis > 1 && s.fond === p.i + 1 : m.gis > 1 || (m.gis > 0 && MM.hypot(s.x - d.x, s.z - d.z) < R))), n = this.trouve(p, L); if (n && this.t > 0) this.ev.push({ k: 'gisements', o: p.i, n });
    },
    porteeSonde(p) { return PORTEE_SONDE + ((p.mods.gis || 0) > 0 ? 6 : 0); },
    sonde(p, x, z, mer) { // un sondage : trouve ce qui est proche, sinon indique une direction
      const R = this.porteeSonde(p, mer), L = this.world.sites.filter((s) => s.cle === 'petrole' && !s.fond && !!s.mer === !!mer && !(p.gis || []).includes(s.n)), D = L.map((s) => [MM.hypot(s.x - x, s.z - z), s]).sort((a, b) => a[0] - b[0] || a[1].n - b[1].n), ici = D.filter((q) => q[0] <= R), e = { k: 'sonde', o: p.i, x, z, R, mer: mer ? 1 : 0, n: this.trouve(p, ici.map((q) => q[1])) };
      if (ici.length) { e.gx = ici[0][1].x; e.gz = ici[0][1].z; } else if (D.length && D[0][0] < 80) { e.d = D[0][0]; e.dx = D[0][1].x - x; e.dz = D[0][1].z - z; } this.ev.push(e); return e;
    },
    prospecte(u, o, st) {
      const p = this.players[u.o], mer = estNavire(u); u.sfx = (u.sfx || 0) - TICK;
      if (!o.la) { u.act = 0; if (MM.hypot(u.x - o.x, u.z - o.z) < (mer ? 1.6 : 0.8)) o.la = 1; else { if (!u.path) this.goto(u, [Math.floor(o.x), Math.floor(o.z), Math.floor(o.x), Math.floor(o.z)], 0); if (this.step(u, st.speed)) o.la = 1; else return; } }
      u.path = null; u.act = 1; o.s = (o.s || 0) + TICK; if (u.sfx <= 0) { u.sfx = 0.9; this.ev.push({ k: 'work', r: mer ? 'fish' : 'stone', x: u.x, z: u.z, o: u.o, e: p.era }); }
      if (o.s < DUREE_SONDE) return; u.act = 0; this.sonde(p, u.x, u.z, mer); if (o.back) this.set(u, o.back); else this.done(u);
    },
    /* ---- plateformes en mer ---- */
    plateformeOk(o, i, j) {
      const w = this.world, s = w.siteEn(i, j); if (!s || !s.mer || s.i !== i || s.j !== j || !this.connu(s, o)) return false; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (w.occ[(j + b) * w.n + i + a]) return false;
      for (const u of this.units.values()) if (estNavire(u) && u.x > i - 0.7 && u.x < i + 3.7 && u.z > j - 0.7 && u.z < j + 3.7) return false; return this.ports(o, w.nzoneAt(s.x, s.z)).length > 0;
    },
    canPlace(t, o, i, j, vue) {
      if (!this.petr) return RECENTS[t] ? false : avant.canPlace.call(this, t, o, i, j, vue); if (t === 'centrale') return false; if (t === 'plateforme') return this.plateformeOk(o, i, j);
      if (t === 'derrick') { const s = this.world.siteEn(i, j); if (!s || s.mer || !this.connu(s, o)) return false; } return avant.canPlace.call(this, t, o, i, j, vue);
    },
    horsAtteinte(u, d, e) { return (!e.u && !!BUILDINGS[e.t].mer && !!u.u && !estNavire(u) && d.cls !== 'air' && d.range < 3) || avant.horsAtteinte.call(this, u, d, e); },
    build(u, o, st) { const b = this.blds.get(o.id); if (b && BUILDINGS[b.t].mer) { if (o.back) this.set(u, o.back); else this.done(u); return; } return avant.build.call(this, u, o, st); },
    /* ---- lignées de l'énergie : b.niv, l'étape du bâtiment ---- */
    trop(o, t) { return !!ETAPES[t] && this.players[o].era < 6 && this.count(o, t, false) >= MOULINS_MAX; },
    cost(p, kind, id) { if (kind === 'b' && ETAPES[id]) return { ...ETAPES[id][Math.max(etapeDe(id, p.era), BUILDINGS[id].era)][1] }; return avant.cost.call(this, p, kind, id); },
    place(o, t, i, j, ids) { return RECENTS[t] && (!this.petr || this.trop(o, t) || (t === 'raffinerie' && this.count(o, t, false))) ? null : avant.place.call(this, o, t, i, j, ids); },
    addBuilding(t, o, i, j, done) {
      const b = avant.addBuilding.call(this, t, o, i, j, done); if (!ETAPES[t]) return b; const e0 = this.o.era || 0, e = this.players[o].era; b.niv = etapeDe(t, this.t > 0 ? e : Math.max(BUILDINGS[t].era, e0 - 1)); // au départ d'une époque avancée, l'étape de cette époque reste à développer
      if (this.bienPlace(t, i, j)) b.bon = 1; return b;
    },
    bienPlace(t, i, j) { // la roue au bord de l'eau, le moulin au vent : sur une hauteur ou face à la mer
      const w = this.world, s = BUILDINGS[t].size, r = t === 'roue' ? 2 : 4; if (t === 'moulin' && w.height(i + s / 2, j + s / 2) > 1.5) return true; for (let b = j - r; b < j + s + r; b++) for (let a = i - r; a < i + s + r; a++) if (w.inside(a, b) && w.water[b * w.n + a]) return true; return false;
    },
    vivresMin(b) { const E = ETAPES[b.t] && ETAPES[b.t][b.niv]; return E ? E[2] * (b.bon ? GAIN_SITE : 1) * this.players[b.o].mods.eco : 0; },
    fournit(b) { if (b.t === 'solaire') return 4; const E = ETAPES[b.t] && ETAPES[b.t][b.niv]; return E && E[3] ? E[3] + (b.bon && b.t === 'moulin' ? 2 : 0) : 0; },
    suite(b) { if (!ETAPES[b.t]) return 0; const e = etapeDe(b.t, this.players[b.o].era); return e > b.niv ? e : 0; },
    coutSuite(b) { const c = {}, q = ETAPES[b.t][this.suite(b)][1]; for (const k in q) c[k] = Math.round((q[k] * REMISE) / 10) * 10; return c; },
    moderniser(b) { const e = this.petr && this.suite(b), p = this.players[b.o]; if (!e || b.p < 1 || b.q.length) return 'no'; const c = this.coutSuite(b); if (!this.can(p, c)) return 'res'; this.pay(p, c); b.q.push({ k: 'mod', id: 'mod', e, t: 0, T: 25, c }); return 'ok'; },
    modernise(b, q) { b.niv = q.e; const p = this.players[b.o]; if (p.era >= 6) p.el = this.courant(b.o); this.ev.push({ k: 'etape', o: b.o, id: b.id, t: b.t, e: q.e, x: b.x, z: b.z }); },
    /* ---- production ---- */
    rendement(b) { const p = this.players[b.o], m = p.mods, s = this.siteDe(b), mer = b.t === 'plateforme'; return (mer ? 2 : s && s.gros ? DEBIT_GROS : DEBIT) * (mer ? 1 : m.puits ?? 1) * (m.forage ?? 1) * (this.count(b.o, 'raffinerie') ? 1.15 : 1) * m.eco; },
    debit(b) { return this.petr && BUILDINGS[b.t].cle === 'petrole' ? this.rendement(b) : avant.debit.call(this, b); },
    courant(o) { const r = avant.courant.call(this, o); if (this.petr) for (const b of this.blds.values()) if (b.o === o && b.p >= 1) r[1] += this.fournit(b); return r; },
    tickCles() {
      avant.tickCles.call(this); if (!this.petr) return;
      for (const b of this.blds.values()) {
        const p = this.players[b.o]; if (b.p >= 1 && b.niv) { const v = this.vivresMin(b) / 60; if (v) { p.food += v; p.st.gathered += v; } } if (!BUILDINGS[b.t].mer) continue; const mx = this.maxHp(b);
        if (b.p < 1) { if (!this.enChantier(b)) continue; b.p = Math.min(1, b.p + 1 / BUILDINGS[b.t].time); b.hp = Math.min(mx, b.hp + (mx * 0.96) / BUILDINGS[b.t].time); if (b.p >= 0.999) { b.hp = Math.max(b.hp, mx * 0.99); this.finished(b); this.ev.push({ k: 'built', o: b.o, t: b.t, id: b.id, x: b.x, z: b.z }); } } else if (b.hp < mx && this.t - (b.hitT ?? -99) > 20) b.hp = Math.min(mx, b.hp + 4);
      }
      for (const p of this.players) if (p.alive && p.mods.tanker && this.count(p.i, 'port')) { p.petrole += 0.5; p.st.gathered += 0.5; }
    },
    manque(p) { const r = avant.manque.call(this, p); if (!this.petr || p.era !== 6 || !r.includes('centrale')) return r; for (const b of this.blds.values()) if (b.o === p.i && b.p >= 1 && b.t === 'roue' && b.niv >= 6) return ''; return this.count(p.i, 'roue') ? 'Modernise d’abord ta roue à eau en centrale électrique' : 'Bâtis d’abord une centrale électrique'; },
    updateVis() { avant.updateVis.call(this); if (!this.petr || this.human < 0) return; const g = this.players[this.human].gis; if (g) for (const k of g) { const s = this.world.sites[k], n = this.n, r = s.mer ? 3 : 2; for (let b = -2; b < r + 2; b++) for (let a = -2; a < r + 2; a++) if (this.world.inside(s.i + a, s.j + b)) { const q = (s.j + b) * n + s.i + a; if (!this.vis[q]) this.vis[q] = 1; } } },
  });
}

/* ---------- ordinateur ---------- */
function aiEnergie(S, p, B, work, home, wips, equipe, envoie) {
  aiMines(S, p, B, work, home, wips, equipe, envoie); const me = p.i, A = p.a, spare = (c, k = 1.3) => { for (const r in c) if (p[r] < c[r] * k) return false; return true; }, N = (t) => B.filter((b) => b.t === t).length, assez = work.length >= Math.min(10, DIFF[S.o.diff].workers[p.era] * 0.6);
  // pétrole : la recherche si elle est à portée, sinon un villageois part sonder le pays
  if (p.era >= 5) {
    const libre = S.world.sites.some((s) => S.sorte(s, me) === 'petrole' && !s.mer && S.connu(s, me) && MM.hypot(s.x - home.x, s.z - home.z) < 60 && !S.world.occ[s.j * S.n + s.i]);
    if (!N('derrick') && !libre) { const c = B.find((b) => b.t === 'comptoir' && b.p >= 1 && !b.q.length); if (!(c && S.techState(p, 'prospection') === 'ok' && S.research(c, 'prospection') === 'ok') && p.tech.prospection !== 1 && S.t > (A.sonde || 0) && !work.some((u) => u.ord.k === 'prospecte')) { const k = (A.sondes = (A.sondes || 0) + 1), a = k * 2.4 + me, r = 10 + (k % 3) * 5, x = clamp(home.x + MM.cos(a) * r, 3, S.n - 3), z = clamp(home.z + MM.sin(a) * r, 3, S.n - 3); if (S.free(x, z, me)) { const u = equipe(x, z, 1)[0]; if (u) { const o = u.ord; S.give(u, { k: 'prospecte', x, z, back: o.k === 'gather' || o.k === 'farm' ? o : null }); A.sonde = S.t + 6; } } } }
    if (N('derrick') && !N('raffinerie') && wips < 3 && assez && spare(S.cost(p, 'b', 'raffinerie'), 1.5)) { const us = equipe(home.x, home.z, 2), b = us.length && aiPlace(S, p, 'raffinerie', home, us.map((u) => u.id)); if (b) { envoie(us, b); wips++; } }
    if (!S.offMer && p.era > 6 && wips < 4 && spare(S.cost(p, 'b', 'plateforme'), 1.2) && N('plateforme') < 2 && N('port')) for (const s of S.world.sites) if (s.mer && S.canPlace('plateforme', me, s.i, s.j)) { S.place(me, 'plateforme', s.i, s.j, null); wips++; break; }
  }
  // énergie : une roue, un moulin, puis assez de courant
  const el = p.era >= 6 ? S.courant(me) : [0, 0], plante = B.filter((b) => b.t === 'roue'), presse = p.era >= 6 && !plante.some((b) => b.niv >= 6), manque = p.era >= 7 && el[0] > el[1];
  if (presse) for (const g of ['stone', 'wood']) if (p[g] < 160 && p.gold > 260 && S.count(me, 'marche')) S.trade(me, g, true);
  for (const b of B) if (ETAPES[b.t] && b.p >= 1 && !b.q.length && S.suite(b)) { const c = S.coutSuite(b); if (S.can(p, c) && ((presse && b.t === 'roue') || manque || spare(c, 2.2)) && S.moderniser(b) === 'ok') break; }
  const chantier = B.some((b) => (ETAPES[b.t] || b.t === 'solaire') && (b.p < 1 || b.q.length)); if (chantier || !assez || S.t < (A.enB || 0)) return;
  const veut = (presse && !plante.length) || (manque && plante.length < 2) ? 'roue' : manque ? 'moulin' : p.era >= 2 && !plante.length ? 'roue' : p.era >= 3 && !N('moulin') ? 'moulin' : '';
  if (!veut || (!presse && !manque && wips > 1)) return; const c = S.cost(p, 'b', veut); if (!S.can(p, c) || (!presse && !manque && !spare(c, 1.8))) return; A.enB = S.t + 5; const us = equipe(home.x, home.z, presse ? 3 : 2); if (!us.length) return; const b = aiPlace(S, p, veut, home, us.map((u) => u.id)); if (b) envoie(us, b);
}
