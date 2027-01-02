/* European Empire — l'université et ses savoirs (parties v >= V_UNIV, sauf le terrain d'essai).
   Quatre branches, un savoir par époque depuis l'Antiquité. Chaque savoir se cherche à l'université et permet ensuite de bâtir, de former ou de développer d'autres éléments.
   Rien de ce qui est exigé pour changer d'époque n'en dépend. Un savoir d'une époque passée coûte moitié moins ; qui commence tard a déjà ceux des époques d'avant.
   À charger après toutes les règles qui ajoutent bâtiments, unités et recherches, avant ai. */
'use strict';
const V_UNIV = 52, ERE_UNIV = 2; // l'université se bâtit dès l'Antiquité
const BRANCHES = { batir: 'Bâtir', produire: 'Produire', combattre: 'Combattre', decouvrir: 'Découvrir' };
Object.assign(BUILDINGS, {
  universite: { name: 'Université', size: 3, era: ERE_UNIV, v: V_UNIV, cost: { wood: 130, stone: 40 }, time: 30, hp: 1200, los: 6, h: 3, desc: 'On y développe les savoirs, qui permettent ensuite de bâtir, de former et de développer d’autres éléments.' },
});
BNAME.universite = ['École', 'École', 'Académie', 'Université', 'Université', 'Université', 'Université', 'Campus universitaire'];
{
  const N = {
    france: { 2: 'École des druides', 3: 'La Sorbonne', 4: 'Collège royal', 5: 'École polytechnique', 6: 'École polytechnique', 7: 'Campus universitaire' }, angleterre: { 2: 'École des druides', 3: 'Université d’Oxford', 4: 'Université de Cambridge', 5: 'University College' },
    italie: { 2: 'Athénée', 3: 'Université de Bologne', 4: 'Université de Padoue', 5: 'École normale de Pise', 7: 'Politecnico' }, allemagne: { 2: 'Assemblée des anciens', 3: 'Université de Heidelberg', 4: 'Université de Wittemberg', 5: 'Université de Berlin', 6: 'Université de Berlin' },
    espagne: { 2: 'École ibère', 3: 'Université de Salamanque', 4: 'Université d’Alcalá', 5: 'Université de Madrid', 6: 'Université de Madrid' }, grece: { 2: 'Académie de Platon', 3: 'École de la Magnaure', 4: 'École de Mistra', 5: 'Université d’Athènes', 6: 'Université d’Athènes' },
    autriche: { 2: 'Assemblée des anciens', 3: 'Université de Vienne', 4: 'Université de Vienne', 5: 'Université de Vienne', 6: 'Université de Vienne' }, russie: { 2: 'Assemblée des anciens', 3: 'École de Novgorod', 4: 'Académie de Moscou', 5: 'Université de Moscou', 6: 'Université de Moscou', 7: 'Université Lomonossov' },
  };
  for (const f in N) (BNPEUPLE[f] = BNPEUPLE[f] || {}).universite = N[f];
}
/* ce que chaque savoir permet : b bâtiment, u unité, t recherche. Une recherche qui en demande une autre n'a pas besoin d'être répétée ici, ni une unité dont le bâtiment est déjà cité. */
const SAVOIRS = {};
{
  const prix = { 2: [60, 20, 18], 3: [80, 40, 20], 4: [100, 60, 22], 5: [130, 90, 24], 6: [160, 120, 26], 7: [190, 160, 28] }, dernier = {};
  const sv = (id, br, era, name, desc, ouvre, fx = []) => { const [f, g, T] = prix[era]; TECHS[id] = { name, at: 'universite', era, req: dernier[br] || '', cost: { food: f, gold: g }, time: T, neuf: 1, sav: br, fx, desc }; SAVOIRS[id] = ouvre; dernier[br] = id; };
  sv('sv_geometrie', 'batir', 2, 'Géométrie', 'Mesurer la terre, tracer droit, élever des murs solides. Bâtiments : +5 % de vie.', { b: ['muraille'] }, [['bldHp', 1.05, 'mul']]);
  sv('sv_voute', 'batir', 3, 'Art de la voûte', 'La pierre taillée porte plus haut et plus lourd.', { b: ['donjon'], t: ['machicoulis'] });
  sv('sv_perspective', 'batir', 4, 'Génie des ingénieurs', 'Plans cotés, bastions et galeries étayées. Tous les bâtiments : +8 % de vie.', { t: ['galeries'] }, [['bldHp', 1.08, 'mul']]);
  sv('sv_thermo', 'batir', 5, 'Thermodynamique', 'La chaleur devient mouvement, le fer devient charpente.', { b: ['grandcairn'], t: ['vapeur', 'sciecirculaire'] });
  sv('sv_electro', 'batir', 6, 'Électromagnétisme', 'Moteurs, ondes et radio.', { b: ['radarfixe'], t: ['electricite'] });
  sv('sv_nucleaire', 'batir', 7, 'Physique nucléaire', 'L’atome et la lumière donnent du courant.', { b: ['solaire', 'mineuranium'], t: ['ev_beton'] });
  sv('sv_agronomie', 'produire', 2, 'Agronomie', 'Observer les sols, les saisons et l’eau.', { t: ['irrigation', 'scies'] });
  sv('sv_moulins', 'produire', 3, 'Mécanique des moulins', 'Engrenages et arbres à cames remplacent les bras.', { b: ['moulin'], t: ['assolement', 'moulinscie'] });
  sv('sv_botanique', 'produire', 4, 'Botanique', 'Jardins de plantes et cultures du Nouveau Monde.', { t: ['nouveaux', 'lamefine'] });
  sv('sv_mecanisation', 'produire', 5, 'Mécanisation', 'Des machines aux champs et au fond des mines.', { t: ['moissonneuse', 'foragemine'] });
  sv('sv_moteur', 'produire', 6, 'Moteur à explosion', 'Une force légère, qui se transporte partout.', { t: ['tracteur', 'tronconneuse'] });
  sv('sv_robotique', 'produire', 7, 'Robotique', 'Des machines qui règlent seules leur travail.', { u: ['abatteuse'], t: ['serres', 'abatteuse', 'ev_robots', 'ev_carriere', 'ev_logistique'] });
  sv('sv_siege', 'combattre', 2, 'Art du siège', 'Leviers, cordes tordues et contrepoids.', { b: ['siege'] });
  sv('sv_metallurgie', 'combattre', 3, 'Métallurgie', 'Hauts fourneaux et acier trempé.', { u: ['cuirassier'], t: ['lames2', 'traits2', 'mailles2'] });
  sv('sv_balistique', 'combattre', 4, 'Balistique', 'Calculer la course d’un boulet. Tireurs et défenses : +1 d’attaque.', { t: ['veterans'] }, [['pierce', 1, 'add']]);
  sv('sv_acier', 'combattre', 5, 'Sidérurgie', 'L’acier en grande quantité, à bas prix.', { t: ['lames3', 'mailles3'] });
  sv('sv_aero', 'combattre', 6, 'Aérodynamique', 'Comprendre l’air pour voler, et pour viser ce qui vole.', { b: ['aerodrome', 'solair'] });
  sv('sv_electronique', 'combattre', 7, 'Électronique de combat', 'Capteurs, guidage et liaisons chiffrées. Permet d’acheter des missiles de croisière et à longue portée.', { u: ['drone', 'lanceur'], t: ['ev_nuit', 'ev_visee', 'ev_tirchar', 'ev_guide', 'ev_missile'] });
  sv('sv_medecine', 'decouvrir', 2, 'Médecine et philosophie', 'Observer les malades, raisonner sur les causes.', { b: ['sanctuaire'] });
  sv('sv_traductions', 'decouvrir', 3, 'Traductions savantes', 'Les textes grecs et arabes : remèdes, astres et boussole.', { u: ['vaisseau'], t: ['onguents'] });
  sv('sv_imprimerie', 'decouvrir', 4, 'Imprimerie', 'Les livres circulent, tout s’apprend plus vite. Toutes les recherches coûtent 15 % de moins.', {}, [['techCost', 0.85, 'mul']]);
  sv('sv_microbes', 'decouvrir', 5, 'Microbiologie', 'Microbes, vaccins et mains propres.', { b: ['hopital'] });
  sv('sv_chirurgie', 'decouvrir', 6, 'Chirurgie de guerre', 'Soigner au plus près du front.', { u: ['hopitalmobile'], t: ['ev_urgence'] });
  sv('sv_informatique', 'decouvrir', 7, 'Informatique et espace', 'Calculateurs, satellites et navigation sous les mers.', { u: ['sousmarin', 'porteavions'], t: ['satellite', 'ev_radarmer'] });
}
const VERROU_MISSILE = 'sv_electronique'; // acheter un missile de croisière (armes.js) ; celui que le navire porte en sortant du port reste offert
/* VERROU['b:donjon'] = savoir demandé ; un élément retiré du jeu est simplement ignoré */
const VERROU = {}; for (const id in SAVOIRS) for (const k in SAVOIRS[id]) { const D = { b: BUILDINGS, u: UNITS, t: TECHS }[k]; SAVOIRS[id][k] = SAVOIRS[id][k].filter((x) => D[x]); for (const x of SAVOIRS[id][k]) VERROU[k + ':' + x] = id; }
COURANT.universite = 1; // un campus consomme de l'électricité
ACQUIS.splice(5, 0, ['universite', 9]); // qui commence après l'Antiquité l'a déjà
{
  const P = Sim.prototype, { techState, place, train, cost, armer } = P;
  Object.defineProperty(P, 'univ', { get() { return this.o.v >= V_UNIV && !this.o.essai; } });
  Object.assign(P, {
    verrou(p, k, id) { if (!this.univ) return ''; const s = VERROU[k + ':' + id]; return s && p.tech[s] !== 2 ? s : ''; }, // le savoir qui manque encore à ce peuple, ou rien
    techState(p, id) { if (TECHS[id].sav && !this.univ) return 'hidden'; const s = techState.call(this, p, id); return s === 'ok' && this.verrou(p, 't', id) ? 'savoir' : s; },
    place(o, t, i, j, ids) { return (t === 'universite' && !this.univ) || this.verrou(this.players[o], 'b', t) ? null : place.call(this, o, t, i, j, ids); },
    train(b, id) { return this.verrou(this.players[b.o], 'u', id) ? 'no' : train.call(this, b, id); },
    sansMissile(p) { return this.univ && p.tech[VERROU_MISSILE] !== 2; },
    armer(u) { return this.sansMissile(this.players[u.o]) ? 'no' : armer.call(this, u); },
    cost(p, kind, id) { const c = cost.call(this, p, kind, id); if (kind === 'tech' && TECHS[id].sav && !this.commun && p.era > TECHS[id].era) for (const k in c) c[k] = Math.round(c[k] / 2); return c; },
  });
}
/* ---------- ordinateur : un savoir à la fois, le plus ancien d'abord ---------- */
function aiSavoirs(S, p, B, spare) {
  if (!S.univ || p.era < ERE_UNIV) return; for (const b of B) {
    if (b.t !== 'universite' || b.p < 1 || b.q.length) continue; const L = Object.keys(SAVOIRS).filter((k) => S.techState(p, k) === 'ok').sort((x, y) => TECHS[x].era - TECHS[y].era); if (!L.length) return;
    const e = TECHS[L[0]].era, k = S.rng.pick(L.filter((x) => TECHS[x].era === e)), c = S.cost(p, 'tech', k); if (spare(c) || Object.keys(c).every((r) => p[r] >= c[r] * 1.6)) S.research(b, k);
  }
}
