/* European Empire — secours aux blessés (parties v >= V_SOINS ; une partie solo plus ancienne, à partir de V_TERRE, le reçoit quand on la reprend : o.ss).
   L'hôpital de campagne déployé soigne tout seul, dans une zone deux fois plus large, les soldats et aussi les véhicules ; il forme médecins et ambulances.
   L'ambulance va chercher les blessés autour de son poste, soigne tous ceux qui l'entourent, puis revient. À charger après garnison, avant combat et ai. */
'use strict';
Object.assign(UNITS, {
  ambulance: { name: 'Ambulance', cls: 'heal', era: 5, v: V_SOINS, cost: { wood: 60, gold: 90 }, time: 20, hp: 130, atk: 0, heal: 6, rate: 1.2, range: 4, arm: [1, 2], speed: 3.1, los: 9, pop: 1, from: 'hopital', secours: 16, soin: [5, 4],
    desc: 'Va seule chercher les blessés jusqu’à 16 cases de son poste, soigne tous ceux qui sont à moins de 5 cases, même en roulant, puis revient. Sans arme.', pays: { france: { 5: 'Ambulance volante', 6: 'Ambulance automobile' } } },
});
FORMS.ambulance = { 5: { name: 'Ambulance à cheval', m: 'ambul5', attele: 1 }, 6: { name: 'Ambulance automobile', m: 'ambul6', attele: 0, eng: 1, speed: 3.6, arm: [2, 2] }, 7: { m: 'ambul7', arm: [4, 4] } };
CLE_UNITE.ambulance = p6(15, 20);
{
  const A = { _: ['Ambulance blindée', 'amb_boxer'], france: ['Griffon sanitaire', 'amb_griffon'], angleterre: ['Land Rover ambulance', 'amb_land', { speed: 4.1, arm: [2, 2] }], italie: ['Orso ambulance', 'amb_orso'], allemagne: ['Boxer sanitaire', 'amb_boxer'], espagne: ['VAMTAC ambulance', 'amb_vamtac', { speed: 3.9 }], grece: ['Humvee ambulance', 'amb_humvee', { speed: 4, arm: [3, 2] }], autriche: ['Dingo 2 sanitaire', 'amb_dingo'], russie: ['UAZ-452 sanitaire', 'amb_uaz', { speed: 4.1, arm: [2, 2] }] };
  for (const f in A) (ARSENAL[f] = ARSENAL[f] || {}).ambulance = A[f];
  const T = BUILDINGS.tentes, H = BUILDINGS.hopital, M = UNITS.hopitalmobile, avant = [T.soin, T.desc, H.desc, M.desc], neuf = [[18, 8], 'Soigne sans rien faire toutes tes troupes à 18 cases à la ronde, soldats et véhicules. Forme des médecins et des ambulances.', 'Forme les médecins, les ambulances et les hôpitaux de campagne. Soigne lentement tes troupes proches.', 'Hôpital de campagne qui suit l’armée. Déploie-le près du front : il soigne toutes tes troupes à 18 cases et forme médecins et ambulances, puis il se replie et repart.'], sou = CORPS_TERRE.sou;
  SUR_REGIME.push((_, a) => {
    const k = a > 6, L = k ? neuf : avant; [T.soin, T.desc, H.desc, M.desc] = L; T.vehicules = k ? 0.5 : 0; if (k) T.aussi = ['medecin', 'ambulance']; else delete T.aussi;
    for (const l of [sou, ARMEE_TERRE]) { const i = l.indexOf('ambulance'); if (k && i < 0) l.splice(l.indexOf('medecin') + 1, 0, 'ambulance'); else if (!k && i >= 0) l.splice(i, 1); }
    if (k && BUILDINGS.campement.blindes && !BUILDINGS.campement.blindes.includes('ambulance')) BUILDINGS.campement.blindes.push('ambulance');
  });
}
{
  const P = Sim.prototype, tickUnit = P.tickUnit, terrestre = (e) => { const c = UD(e).cls; return c !== 'air' && c !== 'nav'; };
  P.blesse = function (u, r) { // le blessé le plus utile à rejoindre autour du poste (x, z) de l'ambulance : très touché, et pas trop loin d'elle
    const o = u.ord, x = o.hx ?? u.x, z = o.hz ?? u.z, w = this.world, zo = w.zoneAt(u.x, u.z); let best = null, bs = 99;
    this.near(x, z, r, (e) => { if (!e.u || e.o !== u.o || e === u || e.hp <= 0 || !organique(e)) return; const q = e.hp / this.maxHp(e); if (q > 0.92 || MM.hypot(e.x - x, e.z - z) > r) return; const s = q + MM.hypot(e.x - u.x, e.z - u.z) / 30 + (e.id === u.sub ? -0.15 : 0); if (s < bs && w.zoneAt(e.x, e.z) === zo) { bs = s; best = e; } }); return best;
  };
  P.soigneAutour = function (e, r, h, veh) { // tous ceux de son camp à moins de r cases ; veh : part du soin reçue par les véhicules
    this.near(e.x, e.z, r, (q) => { if (!q.u || q.o !== e.o || q === e || q.hp <= 0 || !terrestre(q)) return; const g = organique(q) ? h : h * veh; if (!g) return; const mx = this.maxHp(q); if (q.hp < mx && MM.hypot(q.x - e.x, q.z - e.z) <= r) { q.hp = Math.min(mx, q.hp + g); this.ev.push({ k: 'soigne', x: q.x, z: q.z, o: q.o }); } });
  };
  P.tickUnit = function (u) {
    const K = UNITS[u.t]; if (!K.secours || u.hp <= 0) return tickUnit.call(this, u);
    if (!(u.chute > this.t) && (this.tickN + u.id) % 20 === 0) this.soigneAutour(u, K.soin[0], UD(u).heal * K.soin[1] / K.heal * this.players[u.o].mods.heal, 0);
    const o = u.ord; if (o.k !== 'heal' || o.id || u.chute > this.t) return tickUnit.call(this, u);
    u.px = u.x; u.pz = u.z; u.mv = 0; if (u.cd > 0) u.cd -= TICK; u.scan -= TICK; if (u.scan <= 0) { u.scan = 0.8; const b = this.blesse(u, K.secours); if ((b ? b.id : 0) !== u.sub) { u.path = null; u.repath = 0; } u.sub = b ? b.id : 0; }
    const h = this.units.get(u.sub), st = this.stats(u); if (h && this.healing(u, h, st, UD(u))) return; u.act = 0; u.sub = 0;
    if (o.hx !== undefined && MM.hypot(u.x - o.hx, u.z - o.hz) > 2.5 && !(u.rentre > this.t)) { u.rentre = this.t + 12; this.set(u, { k: 'move', x: o.hx, z: o.hz }); } // plus personne à soigner : retour au poste
  };
  { const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_SOINS && S.o.v >= V_TERRE) { S.o.ss = 1; regime(S.o); } return S; }; } // sauvegardes solo
}
