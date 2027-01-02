/* European Empire — ordres des joueurs. Tout ce qu'un joueur fait à la partie passe ici, avec le numéro du joueur qui ordonne :
   seul, l'ordre s'exécute aussitôt ; en ligne, il part chez tous les joueurs et s'exécute partout au même instant (reseau.js).
   Un ordre reçu n'est pas fiable : chacun vérifie que l'objet appartient bien à celui qui ordonne. */
'use strict';
const nombre = (v) => typeof v === 'number' && isFinite(v);
const DEPART = { move: 1, amove: 1, atk: 1 };
const BUTS = { move: 1, amove: 1, gather: 1, build: 1, drop: 1, atk: 1, embarque: 1, negoce: 1, depose: 1 };
const ORDRES = {
  /* unités */
  aller(S, o, ids, ord, file) {
    const q = miens(S, o, ids).map((u) => u.id); if (!q.length || !ord || !BUTS[ord.k]) return; const c = { k: ord.k };
    if (ord.k === 'move' || ord.k === 'amove' || ord.k === 'depose') { if (!nombre(ord.x) || !nombre(ord.z)) return; c.x = clamp(ord.x, 0.5, S.n - 0.5); c.z = clamp(ord.z, 0.5, S.n - 0.5); } else { if (!Number.isInteger(ord.id)) return; c.id = ord.id; if (ord.k === 'gather') { const r = S.world.res[ord.id]; if (!r) return; c.kind = r.kind; } }
    if (ord.k === 'atk') { const e = S.get(c.id); if (!e || !S.hostile(o, e)) return; } S.order(q, c, !!file);
  },
  escarmouche(S, o, ids, id) { return Array.isArray(ids) && Number.isInteger(id) ? S.escarmouche(o, miens(S, o, ids).map((u) => u.id), id) : 0; }, // heurts.js
  halte(S, o, ids) { miens(S, o, ids).forEach((u) => { u.ms = null; S.give(u, { k: 'idle' }); }); },
  /* porte-avions : envoyer les avions vers un ennemi ou un lieu, les rappeler */
  envoler(S, o, ids, x, z, id) { if (!nombre(x) || !nombre(z)) return; const e = id && S.get(id), ms = e && S.foe(e.o, o) ? { k: 'atk', id: e.id } : { k: 'zone', x: clamp(x, 1, S.n - 1), z: clamp(z, 1, S.n - 1) }; miens(S, o, ids).forEach((v) => { if (UNITS[v.t].nb) S.mission(v, { ...ms }); }); },
  plonger(S, o, ids, oui) { if (S.o.v >= 18) miens(S, o, ids).forEach((u) => S.plonge(u, !!oui)); },
  deployer(S, o, ids) { if (S.o.v >= V_CAMP) miens(S, o, ids).forEach((u) => S.deploie(u)); },
  replier(S, o, ids, oui) { if (S.o.v >= V_CAMP && Array.isArray(ids)) ids.map((i) => mien(S, o, i)).filter(Boolean).forEach((b) => S.replie(b, !!oui)); },
  rappeler(S, o, ids) { miens(S, o, ids).forEach((v) => { if (UNITS[v.t].nb || S.capPont(v)) S.rappel(v); }); },
  /* bases aériennes (bases.js) : envoyer des appareils du bord, en fabriquer un, faire rentrer des appareils dans un aérodrome ou sur un navire */
  lancer(S, o, id, ids, ord) { const v = S.units.get(id); if (!v || v.o !== o || !S.capPont(v) || !Array.isArray(ids) || !ord || !DEPART[ord.k]) return 0; if (ord.k === 'atk') { const e = S.get(ord.id); return e && S.foe(e.o, o) ? S.lancer(v, ids.slice(0, 20), { k: 'atk', id: e.id }) : 0; } if (!nombre(ord.x) || !nombre(ord.z)) return 0; return S.lancer(v, ids.slice(0, 20), { k: ord.k, x: clamp(ord.x, 1, S.n - 1), z: clamp(ord.z, 1, S.n - 1) }); },
  armer(S, o, id) { const u = S.units.get(id); return u && u.o === o ? S.armer(u) : 'no'; }, // un missile de croisière de plus à bord (armes.js)
  croisiere(S, o, ids, x, z, id) { if (!nombre(x) || !nombre(z)) return 0; x = clamp(x, 1, S.n - 1); z = clamp(z, 1, S.n - 1); const e = Number.isInteger(id) && id ? S.get(id) : null; if (e && !S.foe(e.o, o)) return 0; let n = 0; for (const u of miens(S, o, ids)) if (S.croisiere(u, x, z, e) === 'ok') n++; return n; },
  charger(S, o, id, x, z) { const v = S.units.get(id); return v && v.o === o && v.t === 'cargo' && S.o.v >= V_CROIS && nombre(x) && nombre(z) ? S.charger(v, clamp(x, 1, S.n - 1), clamp(z, 1, S.n - 1)) : -1; },
  fabriquer(S, o, id, t) { const v = S.units.get(id); return v && v.o === o ? S.fabriquer(v, t) : 'no'; },
  ranger(S, o, ids, id) { const e = S.get(id); return e && e.o === o && estBase(S, e) ? S.ranger(miens(S, o, ids), e) : 0; },
  cultiver(S, o, ids, id) { const b = S.blds.get(id), q = miens(S, o, ids).filter((u) => u.t === 'colon'); if (!q.length || !b || b.o !== o || b.t !== 'champ') return; if (S.fermes) return S.envoieChamp(q, b); S.give(q[0], { k: 'farm', id }); b.w = q[0].id; q.slice(1).forEach((u) => S.give(u, { k: 'farm', id: 0 })); },
  /* bâtiments */
  batir(S, o, t, cells, who, file) { // renvoie le nombre de chantiers ouverts
    if (!BUILDINGS[t] || !Array.isArray(cells)) return 0; if (t === 'plateforme' && S.offMer) return S.monterPlateformes(o, cells.slice(0, 40), miens(S, o, who)); const q = miens(S, o, who).filter((u) => u.t === 'colon').map((u) => u.id); let n = 0;
    for (const c of cells.slice(0, 40)) { if (!Array.isArray(c) || !Number.isInteger(c[0]) || !Number.isInteger(c[1])) continue; const b = S.place(o, t, c[0], c[1], null); if (b && b.id) { if (q.length && !BUILDINGS[t].mer) S.order(q, { k: 'build', id: b.id }, n > 0 || !!file); n++; } else if (b === 'res') break; } return n;
  },
  former(S, o, id, t, lot) { const b = mien(S, o, id); if (!b || !formable(S.o, t, b.t, S.players[o].era)) return 'no'; if (lot) S.enLot = 1; const r = S.train(b, t); delete S.enLot; return r; }, // lot : commandé avec « Par 5 » coché
  decouvrir(S, o, id, t) { const b = mien(S, o, id); return b && TECHS[t] && TECHS[t].at === b.t ? S.research(b, t) : 'no'; },
  /* énergie : prospecter un lieu, moderniser un bâtiment */
  prospecter(S, o, ids, x, z) { // le plus proche y va seul, les autres gardent leur travail
    if (!S.petr || S.players[o].era < 5 || !nombre(x) || !nombre(z)) return 'no'; x = clamp(x, 1, S.n - 1); z = clamp(z, 1, S.n - 1); const w = S.world, eau = !!w.water[Math.floor(z) * S.n + Math.floor(x)], L = miens(S, o, ids).filter((u) => (eau ? (S.large ? u.t === 'navpetrole' : estNavire(u) && S.players[o].era >= 6) : u.t === 'colon')), d = (u) => MM.hypot(u.x - x, u.z - z); if (!L.length) return 'no';
    const u = L.reduce((a, b) => (d(b) < d(a) ? b : a)), q = u.ord.k === 'prospecte' ? u.ord.back : u.ord; S.give(u, { k: 'prospecte', x, z, back: q && (q.k === 'gather' || q.k === 'farm' || q.k === 'negoce') ? q : null }); return 'ok';
  },
  monterMer(S, o, ids, id) { const b = mien(S, o, id), L = miens(S, o, ids).filter((u) => u.t === 'navpetrole'); if (!S.offMer || !b || b.t !== 'plateforme' || b.p >= 1 || !L.length) return 'no'; for (const u of L) { u.next = null; S.set(u, { k: 'monte', id }); } return 'ok'; }, // un pétrolier reprend un chantier en mer
  chercher(S, o, ids) { if (!S.large) return 'no'; let n = 0; for (const u of miens(S, o, ids)) if (u.t === 'navpetrole') { u.next = null; if (S.cherche(u)) n++; } return n ? 'ok' : 'no'; }, // pétroliers : sonder la mer tout seuls
  /* fermes : rattacher ou retirer des villageois */
  affecter(S, o, id, n) { const b = mien(S, o, id); return b && S.fermes && b.t === 'champ' && b.p >= 1 && Number.isInteger(n) && S.appelleChamp(b, clamp(n, 1, PLACES_CHAMP)) ? 'ok' : 'no'; },
  detacher(S, o, id, n) { const b = mien(S, o, id); return b && S.fermes && b.t === 'champ' && Number.isInteger(n) && S.detache(b, clamp(n, 1, PLACES_CHAMP)) ? 'ok' : 'no'; },
  /* mines à garnison */
  garnir(S, o, ids, id) { const b = mien(S, o, id); if (b && S.garnison(b)) S.envoieMine(miens(S, o, ids).filter((u) => u.t === 'colon'), b); },
  appeler(S, o, id, n) { const b = mien(S, o, id); return b && Number.isInteger(n) && S.appelle(b, clamp(n, 1, PLACES_MINE)) ? 'ok' : 'no'; },
  sortir(S, o, id, n) { const b = mien(S, o, id); return b && b.gar && Number.isInteger(n) && S.sortir(b, clamp(n, 1, PLACES_MINE)) ? 'ok' : 'no'; },
  moderniser(S, o, id) { const b = mien(S, o, id); return b ? S.moderniser(b) : 'no'; },
  epoque(S, o, id) { const b = mien(S, o, id); return b && b.t === 'halle' ? S.advance(b) : 'no'; },
  annuler(S, o, id, i) { const b = mien(S, o, id), v = S.units.get(id); if (v && v.o === o && v.fq && v.fq[i]) { S.pay(S.players[o], v.fq[i].c, -1); S.solde(S.players[o]); v.fq.splice(i, 1); return; } if (b && Number.isInteger(i)) S.cancel(b, i); },
  echanger(S, o, r, achat, n) { return ['food', 'wood', 'stone'].includes(r) || (S.cles && CLES.includes(r) && cleUtile(S.players[o], r)) ? S.marchander(o, r, !!achat, n) : 'no'; },
  raser(S, o, id) { const e = S.get(id); if (e && e.o === o) S.demolish(id); },
  rallier(S, o, ids, x, z, res, champ) { if (!Array.isArray(ids) || !nombre(x) || !nombre(z)) return; for (const i of ids) { const b = mien(S, o, i); if (b) { b.rx = clamp(x, 0.5, S.n - 0.5); b.rz = clamp(z, 0.5, S.n - 0.5); b.rr = S.world.res[res] ? res : 0; b.rf = S.blds.get(champ)?.o === o ? champ : 0; } } },
  /* diplomatie */
  proposer(S, o, a, genre, d) { const p = S.players[a]; if (!p || a === o || !p.alive || !S.players[o].alive) return; const q = d && typeof d === 'object' ? d : {}, n = (v) => clamp(Math.round(nombre(v) ? v : 100), 25, 500), c = { res: q.res, gr: q.gr, tr: q.tr, amt: n(q.amt), give: n(q.give), take: n(q.take), gold: q.gold ? 1 : 0, vs: q.vs };
    const val = (r) => RES.includes(r) || (S.cles && CLES.includes(r) && cleUtile(p, r) && cleUtile(S.players[o], r)); if ((genre === 'gift' && !val(c.res)) || (genre === 'trade' && (!val(c.gr) || !val(c.tr) || c.gr === c.tr)) || (genre === 'join' && (!S.players[c.vs] || c.vs === o || c.vs === a))) return;
    const r = dipPropose(S, o, a, genre, c); if (S.o.hum && r) S.ev.push({ k: 'dit', a: o, de: a, r }); return r; },
  repondre(S, o, id, oui) { const m = S.inbox.find((q) => q.id === id && (q.to ?? S.human) === o); if (!m) return ''; const t = dipAnswer(S, m, !!oui); if (S.o.hum) S.ev.push({ k: 'dit', a: o, de: m.from, r: { ok: true, text: t } }); return t; },
};
function miens(S, o, ids) { return Array.isArray(ids) ? ids.map((i) => S.units.get(i)).filter((u) => u && u.o === o) : []; }
function mien(S, o, id) { const b = S.blds.get(id); return b && b.o === o ? b : null; }
