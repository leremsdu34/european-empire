/* European Empire — religieux, hôpitaux et bases mobiles (parties v >= 20 ; les plus anciennes gardent leurs règles).
   Le lieu de culte reste religieux à toutes les époques et forme aussi des prêtres. L'hôpital apparaît à côté, à l'ère industrielle, avec ses médecins.
   La base militaire et l'hôpital de campagne roulent, se déploient en camp, puis se replient avec la même santé. À charger après evolutions, avant ai. */
'use strict';
const V_CAMP = 20;
Object.assign(UNITS, {
  pretre: { name: 'Prêtre', cls: 'heal', era: 2, v: V_CAMP, cost: { gold: 110 }, time: 26, hp: 38, atk: 0, heal: 2.5, rate: 1.2, range: 4, arm: [0, 0], speed: 1.7, los: 8, from: 'sanctuaire', foi: 6, desc: 'Soigne un peu. Touche un soldat ou un villageois ennemi : il le convertit et le fait passer dans ton camp. Sans effet sur les engins, les navires et les bâtiments.',
    pays: { france: { 2: 'Druide', 3: 'Prêtre', 6: 'Aumônier' }, angleterre: { 2: 'Druide', 3: 'Prêtre', 4: 'Prêtre anglican', 6: 'Aumônier' }, italie: { 2: 'Flamine', 3: 'Prêtre', 6: 'Aumônier' }, allemagne: { 2: 'Prêtre du bois sacré', 3: 'Prêtre', 4: 'Pasteur', 6: 'Aumônier' }, espagne: { 2: 'Prêtre ibère', 3: 'Prêtre', 6: 'Aumônier' }, grece: { 2: 'Prêtre du temple', 3: 'Pope' }, autriche: { 2: 'Druide', 3: 'Prêtre', 6: 'Aumônier' }, russie: { 2: 'Volkhv', 3: 'Pope' } } },
  medecin: { name: 'Médecin', cls: 'heal', era: 5, v: V_CAMP, cost: { food: 40, gold: 80 }, time: 18, hp: 70, atk: 0, heal: 9, rate: 1.2, range: 4, arm: [0, 1], speed: 1.9, los: 8, from: 'hopital', desc: 'Soigne vite les soldats et les villageois blessés alentour.' },
  hopitalmobile: { name: 'Hôpital mobile', cls: 'siege', era: 6, v: V_CAMP, cost: { wood: 80, gold: 140 }, time: 30, hp: 260, atk: 0, rate: 2, range: 0, arm: [3, 2], speed: 2.5, los: 8, pop: 2, eng: 1, camp: 'tentes', from: 'hopital', desc: 'Hôpital de campagne qui suit l’armée. Déploie-le près du front : ses tentes soignent tous tes soldats à 9 cases, puis il se replie et repart.' },
  basemobile: { name: 'Base mobile', cls: 'siege', era: 7, v: V_CAMP, cost: { wood: 150, gold: 280 }, time: 45, hp: 420, atk: 0, rate: 2, range: 0, arm: [5, 4], speed: 2.1, los: 12, pop: 3, eng: 1, camp: 'campement', from: 'siege', desc: 'Base militaire sur roues. Déploie-la où tu veux : elle devient un camp qui forme des soldats, voit loin et se défend. Replie-la pour avancer avec l’armée.' },
});
Object.assign(FORMS, { pretre: { 2: { m: 'pretre2' }, 3: { m: 'pretre3' }, 5: { m: 'pretre5' }, 6: { m: 'aumonier' } }, medecin: { 5: { m: 'medecin' } }, hopitalmobile: { 6: { m: 'hopmobile6' }, 7: { m: 'hopmobile7' } }, basemobile: { 7: { m: 'basemobile' } } });
Object.assign(BUILDINGS, {
  hopital: { name: 'Hôpital', size: 3, era: 5, v: V_CAMP, cost: { wood: 140, stone: 120, gold: 60 }, time: 36, hp: 1300, los: 6, h: 3.4, soin: [7, 2.5], desc: 'Forme les médecins et les hôpitaux de campagne mobiles. Soigne lentement tes troupes proches.' },
  campement: { name: 'Base déployée', size: 3, era: 7, v: V_CAMP, mobile: 'basemobile', cost: { wood: 150, gold: 280 }, time: 45, hp: 1500, los: 17, atk: 9, range: 8, rate: 1.3, h: 1.7, aussi: ['epeiste', 'archer', 'lancier'], desc: 'Forme des soldats sur place.' },
  tentes: { name: 'Hôpital déployé', size: 3, era: 6, v: V_CAMP, mobile: 'hopitalmobile', cost: { wood: 80, gold: 140 }, time: 30, hp: 800, los: 9, h: 1.3, soin: [9, 6], desc: 'Soigne tes troupes à 9 cases.' },
});
CLE_UNITE.hopitalmobile = p6(20, 30); CLE_UNITE.basemobile = p7(70); COURANT.hopital = 1;
/* noms et règles qui diffèrent d'une partie ancienne à une nouvelle : échangés quand la partie change (regime, data.js) */
{
  const HOP = { france: { 5: 'Hôtel-Dieu', 6: 'Hôpital', 7: 'Hôpital' }, angleterre: { 5: 'Hôpital royal' }, italie: { 5: 'Ospedale' }, allemagne: { 5: 'Hôpital de la Charité' }, espagne: { 5: 'Hospital real' }, grece: { 5: 'Hôpital néoclassique' }, autriche: { 5: 'Hôpital général' }, russie: { 5: 'Hôpital impérial' } };
  for (const f in HOP) (BNPEUPLE[f] = BNPEUPLE[f] || {}).hopital = HOP[f];
  const noms = {}, soins = [FORMS.guerisseuse, { 2: { m: 'guerisseuse' }, 5: { name: 'Sœur soignante', m: 'soeur' } }], temple = { name: 'Sanctuaire', desc: BUILDINGS.sanctuaire.desc };
  for (const f in BNPEUPLE) { const a = BNPEUPLE[f].sanctuaire; if (!a) continue; const n = a[4] || a[3] || 'Église'; noms[f] = [a, { ...a, 5: n, 6: n, 7: n }]; }
  const B0 = BNAME.sanctuaire, B1 = B0.map((n, e) => (e > 4 ? 'Église' : n));
  SUR_REGIME.push((neuf) => {
    const k = neuf ? 1 : 0; FORMS.guerisseuse = soins[k]; BNAME.sanctuaire = k ? B1 : B0; for (const f in noms) BNPEUPLE[f].sanctuaire = noms[f][k];
    BUILDINGS.sanctuaire.desc = k ? 'Forme les guérisseuses et les prêtres, qui convertissent l’ennemi.' : temple.desc; TECHS.ev_urgence.at = k ? 'hopital' : 'sanctuaire'; if (k) delete COURANT.sanctuaire; else COURANT.sanctuaire = 1;
  });
}
ACQUIS.push(['hopital', 8]);
/* ce qu'un prêtre peut convertir : des gens, pas des machines */
const convertible = (e) => { if (!e || !e.u || e.hp <= 0) return false; const d = UD(e); return !d.eng && !d.foi && ['inf', 'arch', 'cav', 'work', 'heal'].includes(d.cls) && !(e.t === 'eclaireur' && e.e > 5); };
const organique = (e) => { const d = UD(e); return !d.eng && ['inf', 'arch', 'cav', 'work', 'heal'].includes(d.cls); };
const T_CAMP = 3; // secondes pour déployer ou replier
{
  const P = Sim.prototype, place = P.place, train = P.train, tickUnit = P.tickUnit, tickBuilding = P.tickBuilding, order = P.order;
  P.place = function (o, t, i, j, ids) { const d = BUILDINGS[t]; return d.mobile || d.v > (this.o.v || 0) ? null : place.call(this, o, t, i, j, ids); };
  P.train = function (b, id) { return (UNITS[id].v > (this.o.v || 0) && !(UNITS[id].v === V_SOINS && aSoins(this.o))) || b.repli ? 'no' : train.call(this, b, id); };
  P.order = function (ids, ord, queue) { // un véhicule en cours de déploiement qui reçoit un ordre y renonce ; attaquer, pour un prêtre, c'est convertir
    if (this.o.v >= V_CAMP && ord.k === 'atk') { const pr = ids.filter((i) => { const u = this.units.get(i); return u && UNITS[u.t].foi; }); if (pr.length) { if (convertible(this.get(ord.id))) for (const i of pr) this.give(this.units.get(i), { k: 'converti', id: ord.id }, queue); ids = ids.filter((i) => !pr.includes(i)); if (!ids.length) return; } }
    return order.call(this, ids, ord, queue);
  };
  /* ---------- déployer, replier ---------- */
  P.placeCamp = function (u) { // la place la plus proche du véhicule où le camp tient
    const t = UNITS[u.t].camp, s = BUILDINGS[t].size; let best = null, bd = 99; const a = Math.round(u.x - s / 2), b = Math.round(u.z - s / 2);
    for (let q = -10; q <= 10; q++) for (let r = -10; r <= 10; r++) { const d = MM.hypot(a + q + s / 2 - u.x, b + r + s / 2 - u.z); if (d < bd && d <= 11 && this.canPlace(t, u.o, a + q, b + r)) { bd = d; best = [a + q, b + r]; } } return best;
  };
  P.deploie = function (u) { if (!(this.o.v >= V_CAMP) || !UNITS[u.t].camp || u.ord.k === 'deploie') return; const c = this.placeCamp(u); if (!c) { this.ev.push({ k: 'pascamp', o: u.o, x: u.x, z: u.z }); return; }
    const s = BUILDINGS[UNITS[u.t].camp].size / 2, x = c[0] + s, z = c[1] + s; if (MM.hypot(x - u.x, z - u.z) > 2.5) { this.give(u, { k: 'move', x, z }); u.next = [{ k: 'deploie', t: T_CAMP }]; } else this.give(u, { k: 'deploie', t: T_CAMP }); // trop serré ici : il roule d'abord jusqu'à la place libre
    this.ev.push({ k: 'touche', x: u.x, z: u.z }); };
  P.installe = function (u) {
    const c = this.placeCamp(u); if (!c) { this.done(u); this.ev.push({ k: 'pascamp', o: u.o, x: u.x, z: u.z }); return; } const k = u.hp / this.maxHp(u), p = this.players[u.o];
    this.units.delete(u.id); p.pop -= UD(u).pop; const b = this.addBuilding(UNITS[u.t].camp, u.o, c[0], c[1], true); b.hp = Math.max(1, k * this.maxHp(b)); this.ev.push({ k: 'bascule', o: u.o, de: u.id, a: b.id, t: b.t, x: b.x, z: b.z, camp: 1 });
  };
  P.replie = function (b, oui) {
    if (!(this.o.v >= V_CAMP) || !BUILDINGS[b.t].mobile || b.p < 1) return; if (!oui) { b.repli = 0; return; } if (b.repli) return;
    while (b.q.length) { const n = b.q.length; this.cancel(b, n - 1); if (b.q.length >= n) break; } b.repli = T_CAMP; this.ev.push({ k: 'touche', x: b.x, z: b.z });
  };
  P.demonte = function (b) {
    const k = b.hp / this.maxHp(b), t = BUILDINGS[b.t].mobile; this.stamp(b, false); this.blds.delete(b.id); const u = this.addUnit(t, b.o, b.x, b.z); u.hp = Math.max(1, k * this.maxHp(u)); u.dir = 0; if (b.rx !== undefined) this.set(u, { k: 'move', x: b.rx, z: b.rz });
    this.ev.push({ k: 'gone', id: b.id }, { k: 'bascule', o: b.o, de: b.id, a: u.id, t, x: u.x, z: u.z });
  };
  /* ---------- pas ---------- */
  P.tickUnit = function (u) {
    const k = u.ord.k; if (k !== 'converti' && k !== 'deploie') { if (u.cv) u.cv = 0; return tickUnit.call(this, u); } if (u.hp <= 0) return; u.px = u.x; u.pz = u.z; u.mv = 0; if (u.cd > 0) u.cd -= TICK;
    if (k === 'deploie') { u.act = 0; if ((u.ord.t -= TICK) <= 0) this.installe(u); return; }
    const e = this.units.get(u.ord.id), D = UD(u), st = this.stats(u); u.act = 0; if (!convertible(e) || !this.foe(e.o, u.o)) { u.cv = 0; this.done(u); return; }
    if (MM.hypot(e.x - u.x, e.z - u.z) > D.foi) { u.cv = 0; u.repath = (u.repath || 0) - TICK; if (!u.path || u.repath <= 0) { u.repath = 0.7; this.gotoEnt(u, e); } if (this.step(u, st.speed) && u.fail > 4) this.done(u); return; }
    u.path = null; this.face(u, e); if (u.foi > this.t) return; u.act = 1; u.cv = (u.cv || 0) + TICK; if (Math.floor(u.cv / 0.9) !== Math.floor((u.cv - TICK) / 0.9)) this.ev.push({ k: 'foi', x: e.x, z: e.z });
    if (u.cv >= 3 + 4 * (e.hp / this.maxHp(e))) { u.cv = 0; u.foi = this.t + 22; this.convertit(u, e); this.done(u); } // plus la troupe est affaiblie, plus vite elle cède
  };
  P.convertit = function (u, e) {
    const de = e.o, k = e.hp / this.maxHp(e), n = UD(e).pop ?? 1; this.players[de].pop -= n; this.players[de].st.lost++; this.players[u.o].pop += n; e.o = u.o; e.e = Math.max(e.e, this.players[u.o].era); e.hp = Math.max(1, k * this.maxHp(e)); e.next = null; this.set(e, { k: 'idle' }); e.ret = 0; e.dropId = 0; this.ev.push({ k: 'convertit', o: u.o, de, id: e.id, x: e.x, z: e.z });
  };
  P.tickBuilding = function (b) {
    if (!(this.o.v >= V_CAMP) || b.p < 1) return tickBuilding.call(this, b); const D = BUILDINGS[b.t];
    if (b.repli) { b.repli -= TICK; if (b.repli <= 0) { this.demonte(b); return; } }
    if (D.soin && D.vehicules && (this.tickN + b.id) % 20 === 0) this.soigneAutour(b, D.soin[0], D.soin[1] * this.players[b.o].mods.heal, D.vehicules); // secours.js
    else if (D.soin && (this.tickN + b.id) % 20 === 0) { const [r, h] = D.soin, m = this.players[b.o].mods.heal * (b.t === 'hopital' && this.sansCourant(this.players[b.o]) ? 0.5 : 1); this.near(b.x, b.z, r, (e) => { if (!e.u || e.o !== b.o || e.hp <= 0 || !organique(e)) return; const mx = this.maxHp(e); if (e.hp < mx && MM.hypot(e.x - b.x, e.z - b.z) <= r) { e.hp = Math.min(mx, e.hp + h * m); this.ev.push({ k: 'soigne', x: e.x, z: e.z }); } }); }
    return tickBuilding.call(this, b);
  };
}
/* ---------- ordinateur ---------- : ses prêtres convertissent, son hôpital mobile suit l'armée et se déploie près des blessés */
function aiCampagne(S, p, U, B, army, spare) {
  if (!(S.o.v >= V_CAMP) || p.era < 2) return;
  for (const u of army) if (UNITS[u.t].foi && u.ord.k !== 'converti' && !(u.foi > S.t)) { let e = null, m = 9; S.near(u.x, u.z, m, (q) => { if (!q.u || !S.foe(q.o, p.i) || !convertible(q) || q.t === 'colon' || S.cachee(q, p.i)) return; const d = MM.hypot(q.x - u.x, q.z - u.z); if (d < m) { m = d; e = q; } }); if (e) S.give(u, { k: 'converti', id: e.id }); }
  if (p.era < 6) return; const h = B.find((b) => b.t === 'hopital' && b.p >= 1), V = U.filter((u) => u.t === 'hopitalmobile'), T = B.filter((b) => b.t === 'tentes'); if (!h) return;
  if (!V.length && !T.length && army.length > 12 && !h.q.length && spare(S.cost(p, 'u', 'hopitalmobile'))) S.train(h, 'hopitalmobile');
  const bl = army.filter((u) => organique(u) && u.hp < S.maxHp(u) * 0.75); const autour = (c, r) => bl.filter((u) => MM.hypot(u.x - c.x, u.z - c.z) < r).length;
  for (const u of V) if (u.ord.k === 'idle' && bl.length > 2) { const c = bl[0]; if (autour(u, 9) > 2) S.deploie(u); else S.give(u, { k: 'move', x: c.x, z: c.z }); }
  for (const b of T) if (!b.repli && !autour(b, 10) && (b.vide = (b.vide || 0) + 1) > 12) { b.vide = 0; S.replie(b, true); } else if (autour(b, 10)) b.vide = 0;
}
