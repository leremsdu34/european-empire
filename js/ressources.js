/* European Empire — ressources des derniers âges : fer et charbon (ère industrielle), pétrole (ère moderne), puis l'électricité, une jauge (époque contemporaine).
   De la pierre à la Renaissance, seules comptent les quatre ressources normales. Chaque nouvelle ressource se développe à l'époque d'avant et paie le passage ;
   le marché en vend, pour que personne ne reste bloqué. Ici aussi : les améliorations de la ferme et de la scierie, une par âge.
   Actif dans les parties v >= 5 ; les plus anciennes gardent leurs règles. Aucun calcul ne dépend de l'appareil. */
'use strict';
const CLES = ['fer', 'charbon', 'petrole'], TOUTES = RES.concat(CLES);
const CLE_FIN = { fer: 7, charbon: 5, petrole: 7 }; // dernière époque où elle sert
const PASSAGE = { 5: { fer: 60, charbon: 80 }, 6: { petrole: 100 } }; // s'ajoute au coût du passage
const MINE = { fer: 'minefer', charbon: 'houillere', petrole: 'derrick' };
Object.assign(RES_NAME, { fer: 'Fer', charbon: 'Charbon', petrole: 'Pétrole' });
const DU = { fer: 'de fer', charbon: 'de charbon', petrole: 'de pétrole' };
const DEBIT = 0.8, DEBIT_GROS = 1.6, DEBIT_VIEUX = 0.25; // par seconde ; une mine dépassée vend sa production contre de l'or
Object.assign(BUILDINGS, {
  minefer: { name: 'Mine de fer', size: 2, era: 4, cost: { wood: 120, stone: 30 }, time: 24, hp: 800, los: 5, h: 2.0, cle: 'fer', desc: 'Sur un gisement de fer. Produit du fer toute seule, pour passer à l’ère industrielle et fondre les canons.' },
  houillere: { name: 'Houillère', size: 2, era: 4, cost: { wood: 140, stone: 40 }, time: 26, hp: 900, los: 5, h: 3.0, cle: 'charbon', desc: 'Sur un gisement de charbon. Produit du charbon, pour passer à l’ère industrielle et lancer la vapeur.' },
  derrick: { name: 'Derrick', size: 2, era: 5, cost: { wood: 120, stone: 60, gold: 60 }, time: 28, hp: 900, los: 6, h: 3.6, cle: 'petrole', desc: 'Sur un gisement de pétrole. Produit du pétrole, pour passer à l’ère moderne et construire les engins à moteur.' },
  centrale: { name: 'Centrale électrique', size: 3, era: 6, cost: { wood: 150, stone: 120, gold: 100 }, time: 40, hp: 1500, los: 6, h: 3.6, desc: 'Alimente 12 bâtiments. Il en faut une pour passer à l’époque contemporaine.' },
});
/* neuf : absent des parties plus anciennes */
const fe = (name, era, req, cost, time, champ, k, t) => ({ name, at: 'grenier', era, req, cost, time, neuf: 1, fx: [['farmFood', champ, 'add'], ['g_food', k, 'mul']], desc: t + ' Champs : +' + champ + ' vivres, récolte +' + Math.round((k - 1) * 100) + ' %.' });
const sc = (name, era, req, cost, time, k, t) => ({ name, at: 'scierie', era, req, cost, time, neuf: 1, fx: [['g_wood', k, 'mul']], desc: t + ' Coupe du bois +' + Math.round((k - 1) * 100) + ' %.' });
Object.assign(TECHS, {
  irrigation: fe('Irrigation', 2, 'charrue', { food: 120, wood: 120 }, 30, 80, 1.08, 'Des canaux arrosent les champs.'),
  nouveaux: fe('Maïs', 4, 'assolement', { food: 200, gold: 120 }, 40, 120, 1.08, 'Maïs et pomme de terre arrivent d’Amérique.'),
  moissonneuse: fe('Moissonneuse', 5, 'nouveaux', { food: 200, wood: 150, fer: 60 }, 45, 140, 1.1, 'Une machine tirée par des chevaux coupe le blé.'),
  tracteur: fe('Tracteur', 6, 'moissonneuse', { food: 250, gold: 200, petrole: 60 }, 50, 180, 1.12, 'Le moteur remplace le cheval, avec des engrais.'),
  serres: fe('Serres', 7, 'tracteur', { gold: 350, petrole: 60 }, 55, 220, 1.12, 'Chaleur et arrosage réglés par l’électricité.'),
  moulinscie: sc('Moulin à scie', 3, 'scies', { food: 180, wood: 150 }, 40, 1.1, 'La rivière fait marcher la scie.'),
  lamefine: sc('Scie multiple', 4, 'moulinscie', { food: 220, gold: 100 }, 42, 1.1, 'Plusieurs planches d’un seul passage.'),
  sciecirculaire: sc('Scie à vapeur', 5, 'lamefine', { food: 200, wood: 150, charbon: 60 }, 45, 1.12, 'La vapeur entraîne une lame ronde.'),
  tronconneuse: sc('Tronçonneuse', 6, 'sciecirculaire', { food: 200, gold: 180, petrole: 40 }, 48, 1.12, 'Un moteur dans les mains de chaque bûcheron.'),
  abatteuse: sc('Coupe mécanisée', 7, 'tronconneuse', { gold: 320, petrole: 60 }, 52, 1.12, 'Une machine abat, ébranche et coupe.'),
});
BNAME.champ = ['Potager', 'Champ', 'Champ irrigué', 'Champ', 'Champ', 'Champ', 'Ferme mécanisée', 'Ferme moderne'];
/* L'électricité de chaque pays à l'époque contemporaine : nucléaire, ou ce qu'il emploie vraiment à la place. */
for (const [f, n] of Object.entries({ france: 'Centrale nucléaire', angleterre: 'Centrale nucléaire', allemagne: 'Centrale nucléaire', espagne: 'Centrale nucléaire', russie: 'Centrale nucléaire', italie: 'Centrale géothermique', grece: 'Centrale à lignite', autriche: 'Centrale hydroélectrique' })) (BNPEUPLE[f] = BNPEUPLE[f] || {}).centrale = { ...(f === 'autriche' ? { 6: n } : {}), 7: n };
/* Ce que paie chaque engin, par époque : le prix total ne change pas, la ressource remplace des vivres, du bois puis de l'or. L'infanterie n'en demande jamais. */
const p6 = (a, b) => ({ 6: ['petrole', a], 7: ['petrole', b] }), p7 = (n) => ({ 7: ['petrole', n] });
const CLE_UNITE = {
  cavalier: p6(40, 40), cuirassier: { 5: ['fer', 25], ...p6(50, 50) }, belier: { 5: ['fer', 20], 6: ['fer', 25], 7: ['fer', 25] }, mangonneau: { 5: ['fer', 30], 6: ['fer', 30], 7: ['petrole', 40] }, trebuchet: { 5: ['fer', 40], ...p6(40, 40) }, aeronef: p6(40, 60),
  marchand: p6(20, 25), transport: p6(20, 25), galere: { 5: ['charbon', 25], ...p6(35, 40) }, vaisseau: { 5: ['charbon', 45], ...p6(60, 70) }, chasseur: p7(80), drone: p7(15), cargo: p7(60), blinde: p7(30), sousmarin: p7(70), porteavions: p7(150), radar: p7(40), sam: p7(60), lanceur: p7(90), artillerie: p7(60),
};
function payeCle(c, t, era, f) { // c : coût ordinaire, modifié sur place
  const e = Math.max(era, UNITS[t].era), q0 = CLE_UNITE[t] && CLE_UNITE[t][e]; if (!q0 || (t === 'drone' && !UF(t, e, f).atk)) return c;
  let r = q0[1]; for (const g of ['food', 'wood', 'gold']) { const q = Math.min(r, c[g] || 0); if (q) { c[g] -= q; r -= q; if (!c[g]) delete c[g]; } } c[q0[0]] = q0[1]; return c;
}
const cleUtile = (p, k) => p.era <= CLE_FIN[k] && p.era >= BUILDINGS[MINE[k]].era; // peut-on la produire et s'en servir ?
const clesDe = (S, p) => (S.cles ? CLES.filter((k) => cleUtile(p, k)) : []);
const clesProchaines = (S, p) => Object.keys((S.cles && PASSAGE[p.era + 1]) || {});

/* ---------- gisements ---------- */
World.prototype.gisements = function () { // un petit gisement de chaque sorte près de chaque camp, de gros au loin, à se disputer
  const n = this.n, rng = new Rng((this.o.seed ^ 0x2f6e2b1) >>> 0), S = this.sites = []; this.siteAt = new Int16Array(n * n);
  const zones = this.starts.map((s) => this.zoneAt(s.x, s.z + 3)); // sur la carte d'Europe, tous les camps ne sont pas sur la même terre
  const bon = (i, j, ecart, zs) => {
    if (i < 3 || j < 3 || i > n - 5 || j > n - 5) return false; let lo = 99, hi = -99;
    for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) { const k = (j + b) * n + i + a, dans = a >= 0 && a < 2 && b >= 0 && b < 2; if (this.water[k] || (dans && (this.solid[k] || this.resAt[k]))) return false; if (dans) { const h = this.height(i + a + 0.5, j + b + 0.5); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    if (hi - lo > 0.8 || !zs.includes(this.zoneAt(i + 1, j + 1))) return false;
    for (const c of this.cairns) if (MM.hypot(c.x - i - 1, c.z - j - 1) < 4.5) return false;
    for (const s of this.starts) if (MM.hypot(s.x - i - 1, s.z - j - 1) < 7) return false;
    for (const s of S) if (MM.hypot(s.x - i - 1, s.z - j - 1) < ecart) return false; return true;
  };
  const pose = (cle, i, j, gros) => { S.push({ cle, i, j, x: i + 1, z: j + 1, gros }); for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) this.siteAt[(j + b) * n + i + a] = S.length; };
  this.starts.forEach((s, w) => { const a0 = rng.range(0, 6.283); CLES.forEach((cle, q) => {
    let best = null, bs = 1e9; const but = 10.5 + q * 1.8; for (let t = 0; t < 700; t++) { const a = t < 350 ? a0 + q * 2.094 + rng.range(-0.75, 0.75) : rng.range(0, 6.283), r = rng.range(7, t < 350 ? 19 : 30), i = Math.round(s.x + MM.cos(a) * r - 1), j = Math.round(s.z + MM.sin(a) * r - 1), d = Math.abs(r - but) + (t < 350 ? 0 : 3); if (d >= bs || !bon(i, j, 3.2, [zones[w]])) continue; bs = d; best = [i, j]; }
    if (best) pose(cle, best[0], best[1], 0); }); });
  const loin = (x, z) => { let d = 1e9; for (const s of this.starts) d = Math.min(d, MM.hypot(x - s.x, z - s.z)); return d; }, N = Math.max(2, Math.round(this.starts.length * 0.75));
  for (let q = 0; q < N; q++) for (const cle of CLES) { let best = null, bs = -1; for (let t = 0; t < 160; t++) { const i = rng.int(4, n - 6), j = rng.int(4, n - 6), d = loin(i + 1, j + 1); if (d < 17 || d <= bs - 6 || !bon(i, j, 5, zones)) continue; const v = d + rng.range(0, 6); if (v > bs) { bs = v; best = [i, j]; } } if (best) pose(cle, best[0], best[1], 1); }
  if (this.profonds && this.o.v >= V_ENERGIE) this.profonds(); // energie.js
};
World.prototype.siteEn = function (i, j) { return this.siteAt && this.inside(i, j) ? this.sites[this.siteAt[j * this.n + i] - 1] || null : null; };

/* ---------- règles ---------- */
Object.assign(Sim.prototype, {
  siteDe(b) { return this.world.siteEn(b.i, b.j); },
  posable(t, i, j) { const D = BUILDINGS[t], s = this.world.siteEn(i, j); if (!this.cles) return !D.cle && t !== 'centrale'; if (D.cle) return !!s && s.cle === D.cle && s.i === i && s.j === j; if (!this.world.sites.length) return true; for (let a = 0; a < D.size; a++) for (let b = 0; b < D.size; b++) if (this.world.siteEn(i + a, j + b)) return false; return true; },
  debit(b) { const p = this.players[b.o], k = BUILDINGS[b.t].cle, s = this.siteDe(b); return (p.era > CLE_FIN[k] ? DEBIT_VIEUX : DEBIT) * (s && s.gros ? DEBIT_GROS / DEBIT : 1) * p.mods.eco; }, // par seconde
  courant(o) { let use = 0, prod = 0; const e = this.players[o].era; for (const b of this.blds.values()) if (b.o === o && b.p >= 1) { if (b.t === 'centrale') prod += 12; else if (b.t === 'halle') prod += 4; if (e >= 7 && COURANT[b.t]) use++; } return [use, prod]; },
  tickCles() { // une fois par seconde
    if (!this.cles) return; for (const p of this.players) if (p.era >= 6) p.el = this.courant(p.i);
    for (const b of this.blds.values()) { if (!BUILDINGS[b.t].cle || b.p < 1) continue; const p = this.players[b.o], v = this.debit(b), k = this.produit(b); if (k === 'gold' && BUILDINGS[b.t].cle !== 'gold') p.gold += v; else { p[k] += v; p.st.gathered += v; } }
  },
  sansCourant(p) { return !!p.el && p.el[0] > p.el[1]; },
  solde(p) { if (this.cles) for (const k of CLES) if (p.era > CLE_FIN[k] && p[k] > 0) { p.gold += p[k] * 0.5; p[k] = 0; } }, // une clé dépassée se vend à moitié prix
  manque(p) { const n = p.era + 1, e = ERAS[n]; if (!e) return ''; if (this.eraTypes(p) < e.need) return 'Bâtis d’abord ' + e.need + (e.need > 1 ? ' types de bâtiments' : ' bâtiment') + ' (hors logements, champs' + (this.cles && p.era > 3 ? ', murs et mines)' : ' et murs)'); if (this.cles && n === 7 && !this.count(p.i, 'centrale')) return 'Bâtis d’abord une centrale électrique'; return ''; },
});
const ACQUIS_MER = ['port']; // ports offerts à qui commence tard, au bord de l'eau
const COURANT = { halle: 1, armes: 1, tir: 1, haras: 1, siege: 1, aerodrome: 1, port: 1, forge: 1, marche: 1, sanctuaire: 1 };

/* ---------- ordinateur ---------- */
function aiCles(S, p, B, work, home, wips) {
  if (!S.cles || !work.length) return; const me = p.i, suite = clesProchaines(S, p), besoin = clesDe(S, p).map((k) => [k, k === 'petrole' && p.era > 5 ? 2 : 1]);
  const equipe = (x, z, k) => work.filter((u) => u.ord.k !== 'build').sort((a, b) => MM.hypot(a.x - x, a.z - z) - MM.hypot(b.x - x, b.z - z) || a.id - b.id).slice(0, k), envoie = (us, b) => us.forEach((u) => { const o = u.ord; S.give(u, { k: 'build', id: b.id, back: o.k === 'gather' || o.k === 'farm' ? o : null }); });
  for (const [k, q] of besoin) {
    const t = MINE[k], n = B.filter((b) => b.t === t).length;
    if (n < q && wips < 4 && work.length >= Math.min(8, DIFF[S.o.diff].workers[p.era]) && S.can(p, S.cost(p, 'b', t))) {
      let best = null, bd = n ? 34 : 60; for (const s of S.world.sites) { if (S.sorte(s, me) !== k) continue; const d = MM.hypot(s.x - home.x, s.z - home.z); if (d >= bd || !S.canPlace(t, me, s.i, s.j)) continue; let sur = true; for (const e of S.blds.values()) if (e.o !== me && MM.hypot(e.x - s.x, e.z - s.z) < 10) { sur = false; break; } if (sur) { bd = d; best = s; } }
      if (best) { const us = equipe(best.x, best.z, 2), b = us.length && S.place(me, t, best.i, best.j, null); if (b && b.id) { envoie(us, b); wips++; } }
    }
    const s1 = suite.includes(k), faut = s1 ? PASSAGE[p.era + 1][k] : 40; if (p[k] < faut && p.gold > (s1 && !n ? 180 : 650) && S.count(me, 'marche')) S.trade(me, k, true);
  }
  if (S.petr) return aiEnergie(S, p, B, work, home, wips, equipe, envoie);
  if (p.era >= 6) { const el = S.courant(me), n = B.filter((b) => b.t === 'centrale'); if (!n.length) for (const g of ['stone', 'wood']) if (p[g] < 150 && p.gold > 260 && S.count(me, 'marche')) S.trade(me, g, true); if (!n.some((b) => b.p < 1) && (!n.length || el[0] > el[1]) && S.can(p, S.cost(p, 'b', 'centrale'))) { const us = equipe(home.x, home.z, 3); if (us.length) { const b = aiPlace(S, p, 'centrale', home, us.map((u) => u.id)); if (b) envoie(us, b); } } }
}
/* ---------- départ à une époque avancée (parties v >= 7) ----------
   Tout ce qui vient des âges d'avant est acquis, pour chaque peuple : recherches, ateliers, casernes, mines. Il ne reste à développer que ce qui est propre à l'époque de départ. */
const ACQUIS = [['grenier', 5], ['scierie', 5, 'tree'], ['comptoir', 5, 'gold'], ['champ', 5, 'grenier'], ['champ', 5, 'grenier'], ['centrale', 9], ['raffinerie', 11], ['roue', 9], ['moulin', 9], ['aerodrome', 10], ['marche', 7], ['forge', 7], ['armes', 8], ['tir', 8], ['haras', 8], ['sanctuaire', 7], ['siege', 9], ['donjon', 10], ['tour', 9]]; // bâtiment, distance souhaitée, ce qu'il cherche ; jamais la merveille ni les murs
Object.assign(Sim.prototype, {
  apprend(p) { const e0 = this.o.era || 0; for (const k in TECHS) { const t = TECHS[k]; if (t.era < e0 && !(t.neuf && !this.cles) && !(t.petr && !this.petr) && !(t.prof && !this.prof) && !(t.sav && !this.univ)) { p.tech[k] = 2; this.applyFx(p, t.fx); } } },
  acquis(p) {
    const e0 = this.o.era || 0, w = this.world, n = w.n, i0 = p.i, h = [...this.blds.values()].find((b) => b.o === i0 && b.t === 'halle'); if (!e0 || !h) return;
    const mien = [...this.units.values()].filter((u) => u.o === i0);
    const libre = (t, i, j) => { // une case vide tout autour, hors de la place d'armes, sur la même rive
      const s = BUILDINGS[t].size, x = i + s / 2, z = j + s / 2; if (!this.canPlace(t, i0, i, j)) return false; if (z > h.z && Math.abs(x - h.x) < s / 2 + 2 && z < h.z + 6 + s / 2) return false;
      for (let b = j - 1; b <= j + s; b++) for (let a = i - 1; a <= i + s; a++) { if (!w.inside(a, b)) return false; const k = b * n + a; if (w.occ[k] || w.resAt[k] || w.water[k] || (w.siteAt && w.siteAt[k])) return false; }
      for (const u of mien) if (u.x > i - 0.6 && u.x < i + s + 0.6 && u.z > j - 0.6 && u.z < j + s + 0.6) return false; return w.reachable(h.x, h.z + h.s / 2 + 0.6, [i, j, i + s - 1, j + s - 1], 1);
    };
    const pose = (t, d, but) => {
      let c = h, r0 = d; if (but === 'grenier') { c = [...this.blds.values()].find((b) => b.o === i0 && b.t === 'grenier') || h; r0 = 3; } else if (but) { let m = 18; for (const r of w.res) if (r && r.kind === but && r.amt > 0) { const q = MM.hypot(r.x - h.x, r.z - h.z); if (q > 5 && q < m) { m = q; c = r; r0 = 2; } } }
      const s = BUILDINGS[t].size; for (const R of [16, 26]) { let best = null, bs = 1e9; if (R > 16) { c = h; r0 = d; } for (let j = Math.floor(c.z - R); j < c.z + R; j++) for (let i = Math.floor(c.x - R); i < c.x + R; i++) { const q = MM.hypot(i + s / 2 - c.x, j + s / 2 - c.z), v = Math.abs(q - r0) + 0.15 * MM.hypot(i + s / 2 - h.x, j + s / 2 - h.z); if (q > R || v >= bs || !libre(t, i, j)) continue; bs = v; best = [i, j]; } if (best) return this.addBuilding(t, i0, best[0], best[1], true); } return null;
    };
    if (this.cles) for (const k of CLES) { const t = MINE[k]; if (BUILDINGS[t].era >= e0 || CLE_FIN[k] < e0) continue; let s = null, m = 1e9; for (const q of w.sites) { const v = MM.hypot(q.x - h.x, q.z - h.z); if (q.cle === k && !q.gros && v < m && this.canPlace(t, i0, q.i, q.j)) { m = v; s = q; } } if (s && m < 32) this.addBuilding(t, i0, s.i, s.j, true); }
    for (const [t, d, but] of ACQUIS) if ((BUILDINGS[t].era < e0 || BUILDINGS[t].acquis === e0) && !(BUILDINGS[t].v > (this.o.v || 0)) && (t !== 'centrale' || this.cles) && (t !== 'universite' || this.univ)) pose(t, d, but);
    for (let q = 0; q < Math.min(4, 1 + (e0 >> 1)); q++) pose('chaumiere', 8);
    for (const t of this.o.v >= V_GARNISON ? ACQUIS_MER : ['port']) { if (BUILDINGS[t].era && BUILDINGS[t].era >= e0) continue; const v = aiRive(this, p, h); if (v && w.ntaille[this.zonePort({ i: v[0], j: v[1], s: BUILDINGS.port.size })] > 250 && MM.hypot(v[0] - h.x, v[1] - h.z) < (t === 'port' ? 24 : 34)) this.addBuilding(t, i0, v[0], v[1], true); }
    if (this.cles && e0 >= 6) p.el = this.courant(i0);
  },
});
