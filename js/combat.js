/* European Empire — combats réalistes (parties v >= V_COMBAT ; les plus anciennes gardent leurs règles).
   Chaque arme a un effet propre sur chaque genre de cible : une balle n'arrête pas un char, un missile antichar si.
   Seules les armes prévues pour cela touchent ce qui vole. La force des ordinateurs suit la difficulté.
   À charger après sim, moderne, bases, evolutions, campagne et energie, avant ai. */
'use strict';
const V_COMBAT = 27;
/* dégâts = attaque de l'unité × coefficient, puis l'armure se retranche. Cibles, dans l'ordre :
   pied    à pied            cheval  à cheval, moto        leger   véhicule sans blindage     blinde  char
   siege   engin de siège, canon tracté        nef     navire en bois       acier   navire en acier, sous-marin
   hutte   bâtiment des deux premiers âges     bat     bâtiment             fort    tour, donjon, muraille, porte
   avion   avion en vol      helico  hélicoptère, drone, dirigeable (0 : hors d'atteinte) */
const CIBLES = ['pied', 'cheval', 'leger', 'blinde', 'siege', 'nef', 'acier', 'hutte', 'bat', 'fort', 'avion', 'helico'];
const ARMES = {
  lame:       [1, 1, 0.35, 0.04, 1.4, 1, 0.05, 1.4, 0.9, 0.35, 0, 0],
  charge:     [1.15, 1, 0.35, 0.04, 1.8, 1, 0.05, 1, 0.55, 0.2, 0, 0],
  pique:      [0.95, 3.6, 0.35, 0.04, 1, 1, 0.05, 0.9, 0.5, 0.2, 0, 0],
  javeline:   [1.1, 1.1, 0.1, 0.01, 0.6, 0.8, 0.02, 0.5, 0.25, 0.08, 0, 0],
  fleche:     [1.25, 1.1, 0.1, 0.01, 0.5, 0.8, 0.02, 0.5, 0.25, 0.08, 0, 0],
  feu:        [1.5, 1.5, 0.8, 0.1, 1.8, 2.2, 0.2, 2.2, 0.9, 0.25, 0, 0],
  balle:      [1.1, 1.2, 0.45, 0.04, 0.7, 0.4, 0.05, 0.6, 0.28, 0.07, 0, 0],
  precision:  [4.5, 4.5, 1.2, 0.06, 2, 0.6, 0.05, 0.6, 0.28, 0.07, 0, 0],
  mitraille:  [2.6, 2.8, 1.3, 0.08, 1.2, 0.8, 0.12, 1, 0.4, 0.1, 0, 1.4],
  debord:     [1.5, 1.6, 1.4, 0.15, 1.2, 0.8, 0.12, 1, 0.45, 0.12, 0, 1],
  grenade:    [1.3, 2.4, 1.3, 0.5, 2.5, 1.2, 0.3, 1.6, 1.1, 0.45, 0, 0],
  antichar:   [1.5, 3, 9, 7.5, 5, 4, 2.4, 5, 3.6, 2.2, 0, 0],
  portable:   [1.5, 3, 9, 7.5, 5, 4, 2.4, 5, 3.6, 2.2, 0, 4],
  char:       [2, 2.5, 4.2, 3.2, 3.5, 2.6, 1.2, 4, 2.8, 1.7, 0, 0],
  belier:     [1, 1, 1, 1, 1, 1, 0.5, 10, 9, 9, 0, 0],
  mortier:    [1, 1, 1, 1, 1, 1, 0.5, 11, 9, 7, 0, 0],
  pierre:     [1, 1, 1.2, 0.5, 1.4, 1.3, 0.3, 2.2, 1.6, 1.2, 0, 0],
  canon:      [1.3, 1.4, 1.6, 0.5, 1.8, 1.8, 0.5, 2.6, 1.9, 1.4, 0, 0],
  obus:       [1.6, 1.7, 2.2, 0.9, 2.2, 2.4, 1, 3, 2.2, 1.6, 0, 0],
  siege:      [1, 1, 1, 1, 1, 1, 1, 3.4, 3.4, 4, 0, 0],
  solsol:     [1, 1, 1, 1, 1, 1, 1, 5, 4.6, 4.6, 0, 0],
  bordee:     [1, 1.1, 1.2, 0.4, 1.5, 1.6, 0.4, 2, 1.4, 0.9, 0, 0],
  marine:     [1.4, 1.6, 2.2, 1.1, 2, 3, 1.5, 2.6, 1.9, 1.3, 1, 1.2],
  antinavire: [1.4, 1.6, 2.6, 1.6, 2.2, 4, 2.6, 3, 2.2, 1.6, 3, 3],
  torpille:   [0, 0, 0, 0, 0, 5, 3.2, 0, 0, 0, 0, 0],
  croisiere:  [1.4, 1.6, 3, 2.4, 3, 3, 1.6, 3.4, 2.6, 2, 0, 0],
  bombe:      [1.4, 1.6, 1.9, 0.7, 2, 2.2, 0.8, 3.6, 2.8, 1.5, 0, 0],
  helico:     [1.3, 1.6, 4.5, 3.2, 4, 3, 1.4, 2.6, 1.9, 1.2, 0, 2.5],
  drone:      [1.8, 2, 4.5, 3.5, 3.5, 2.4, 0.9, 1.8, 1.3, 0.7, 0, 0],
  chasse:     [1.5, 1.7, 4, 3.4, 4, 4, 2.4, 3.2, 2.5, 1.7, 4.4, 4.8],
  antiair:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3.9, 3.9],
  dcafixe:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.4, 2.6],
  dca:        [1.4, 1.5, 1.6, 0.5, 1.5, 1, 0.4, 1, 0.5, 0.2, 1.7, 2],
  batterie:   [1.4, 1.6, 2.6, 2, 2, 2, 1, 1.4, 0.8, 0.4, 3.4, 3.6],
};
const _coef = {}; for (const a in ARMES) { const c = (_coef[a] = {}); CIBLES.forEach((k, i) => { c[k] = ARMES[a][i]; }); c.moyen = Math.round(Math.sqrt(c.leger * c.blinde) * 100) / 100; } // moyen : transport de troupes ou automobile blindés
const DEFENSE_AIR = ['tour', 'donjon', 'campement']; // bâtiments qui tirent sur ce qui vole, à partir de l'ère moderne

const _arme = new WeakMap(), _cible = new WeakMap(); // une définition d'unité (UD) : toujours la même arme
function armeUnite(d) {
  if (d.arme) return d.arme; let a = _arme.get(d); if (a) return a; const t = d.id, p = d.proj;
  if (d.cls === 'air') a = t === 'aeronef' ? (p === 'bomb' ? 'bombe' : 'helico') : t === 'drone' ? 'drone' : 'chasse';
  else if (d.cls === 'nav') a = d.sm ? 'torpille' : p === 'arrow' ? 'fleche' : p === 'feu' ? 'feu' : p === 'rock' ? 'pierre' : p === 'rocket' ? 'antinavire' : d.eng ? 'marine' : 'bordee';
  else if (d.ciel) a = 'antiair';
  else if (d.cls === 'siege') a = t === 'belier' ? (p ? 'mortier' : 'belier') : t === 'trebuchet' ? (d.eng ? 'solsol' : 'siege') : p === 'rock' ? 'pierre' : t === 'mangonneau' && d.m && /^canon/.test(d.m) ? 'canon' : 'obus';
  else if (!p) a = t === 'lancier' || (d.bonus && d.bonus.cav >= 2) ? 'pique' : d.cls === 'cav' ? 'charge' : 'lame';
  else if (p === 'shell') a = 'char'; else if (p === 'rocket') a = d.m === 'missile' ? 'portable' : 'antichar';
  else if (p === 'bullet') a = t === 'blinde' || t === 'cuirassier' && d.eng || t === 'eclaireur' ? 'debord' : t === 'archer' && d.rate < 1 ? 'mitraille' : t === 'javelinier' && /^sniper/.test(d.m) ? 'precision' : 'balle';
  else a = t === 'lancier' ? 'grenade' : p === 'arrow' ? 'fleche' : 'javeline';
  _arme.set(d, a); return a;
}
const armeBat = (b, era) => (b.t === 'solair' ? (era > 6 ? 'antiair' : 'dcafixe') : DEFENSE_AIR.includes(b.t) && era > 5 ? (era > 6 ? 'batterie' : 'dca') : era < 4 ? 'fleche' : era > 6 ? 'debord' : 'balle');
function armeDe(S, u, pj) { // pj : ce qui est tiré ; un sous-marin a deux armes
  if (!u.u) return armeBat(u, S.players[u.o].era); const d = UD(u); return d.mis && pj !== 'torpille' ? 'croisiere' : armeUnite(d);
}
function cibleUnite(d) {
  let c = _cible.get(d); if (c) return c; const t = d.id;
  if (d.cls === 'air') c = d.avion && t !== 'drone' ? 'avion' : 'helico';
  else if (d.cls === 'nav') c = d.eng || d.sm || d.nb ? 'acier' : 'nef';
  else if (d.cls === 'cav') c = d.proj === 'shell' ? 'blinde' : t === 'blinde' || (t === 'cuirassier' && d.eng) ? 'moyen' : d.m === 'jeep' ? 'leger' : 'cheval';
  else if (d.cls === 'siege') c = d.eng ? 'leger' : 'siege'; else c = d.eng ? 'leger' : 'pied';
  _cible.set(d, c); return c;
}
function cibleDe(S, e) {
  if (!e.u) { const D = BUILDINGS[e.t]; return e.t === 'palissade' || S.players[e.o].era < 2 ? 'hutte' : D.wall || D.gate || e.t === 'tour' || e.t === 'donjon' ? 'fort' : 'bat'; }
  const d = UD(e), c = d.cls === 'air' && e.sol ? 'leger' : cibleUnite(d); return S.armes2 ? cible2(e, c) : c; // un avion posé pour charger est à la portée de tous
}

/* force des ordinateurs face à un joueur : coups qu'ils portent, coups qu'ils reçoivent. Entre ordinateurs, rien ne change. */
const FORCE = { tresfacile: [0.45, 1.7], facile: [0.65, 1.4], normal: [0.85, 1.15], difficile: [1, 1], tresdifficile: [1.12, 0.92], extreme: [1.25, 0.82] };
{
  const mots = { tresfacile: 'Les rivaux n’attaquent jamais et se battent très mal', facile: 'Les rivaux n’attaquent jamais les premiers et se battent mal', normal: 'Attaques de temps en temps, rivaux un peu moins forts au combat', difficile: 'À armes égales, attaques fréquentes', tresdifficile: 'Attaques précoces, rivaux aguerris et ressources offertes', extreme: 'Attaques sans répit, rivaux redoutables, récolte rivale +70 %' };
  for (const k in mots) DIFF[k].desc = mots[k];
  const P = Sim.prototype, avant = {}; for (const k of ['damage', 'fire', 'horsAtteinte', 'train']) avant[k] = P[k];
  Object.defineProperty(P, 'reel', { get() { return this.o.v >= V_COMBAT; } });
  Object.assign(P, {
    machine(i) { return i >= 0 && !this.hum.includes(i) && !this.o.fair && this.players[i].ai; },
    rapport(a, b) { // a frappe b
      if (a < 0 || a === b) return 1; const F = (this.armes2 ? FORCE2 : FORCE)[this.o.diff]; if (!F) return 1; const x = this.machine(a), y = this.machine(b); return x === y ? 1 : x ? F[0] : F[1];
    },
    horsAtteinte(u, d, e) {
      if (!this.reel || !e.u || UD(e).cls !== 'air') return avant.horsAtteinte.call(this, u, d, e);
      if (e.gar && this.abrite(e)) return true; if (d.onlyBld) return true; if (e.sol) return !!d.ciel || !!d.sm; const a = d.sm ? 'torpille' : armeDe(this, u); return !coefDe(this, a, cibleDe(this, e));
    },
    tirVain(b, e) { return this.reel && !coefDe(this, armeBat(b, this.players[b.o].era), cibleDe(this, e)); }, // une tour ne gaspille pas ses tirs
    fire(u, e, st, d) { avant.fire.call(this, u, e, st, d); if (!this.reel) return; const s = this.shots[this.shots.length - 1]; if (this.armes4 && u.u && u.t === 'belier') s.T = Math.max(1, MM.hypot(e.x - u.x, e.z - u.z) / 12); /* un obus de mortier monte et retombe : on peut lui échapper en bougeant */ s.bonus = { arme: armeDe(this, u, s.k), ...(d.bonus && d.id === 'javelinier' && d.bonus.arch ? { arch: 1 } : null) }; },
    damage(src, e, atk, ranged, cls, bonus) {
      if (!this.reel) return avant.damage.call(this, src, e, atk, ranged, cls, bonus);
      if (!e || e.hp <= 0 || (e.u && !this.units.has(e.id))) return; /* descendu dans une mine ou monté à bord pendant ce pas : à l'abri */ const a = (bonus && bonus.arme) || (src && src.t ? armeDe(this, src) : 'lame'), c = cibleDe(this, e); let m = coefDe(this, a, c); if (!m) return; const D = e.u ? UD(e) : null; if (this.armes2 && src && src.t === 'vaisseau' && a !== 'croisiere') m *= GRAND_NAVIRE; if (this.armes2 && src && !src.u && c === 'nef') m = Math.max(m, 0.8); // depuis une tour : traits lourds, puis canons
      if (D && D.cls === 'arch') { if (a === 'charge') m *= 1.3; else if (bonus && bonus.arch && a !== 'precision') m *= 1.9; } // la cavalerie bouscule les tireurs ; le javelinier et l'arquebusier les visent
      if (a === 'balle' && this.armes3 && c === 'pied' && D.cls !== 'arch' && src && src.u && UD(src).cls === 'arch') m *= 1.25; // arquebusiers, carabiniers et tirailleurs : la même balle que les fusiliers
      if (src && this.alt(src) > this.alt(e) + 0.6 && !(src.u && UD(src).cls === 'air')) m *= 1.2;
      let q = atk * m; if (D) { const s = this.stats(e), R = this.armes2 ? armure2(D, s) : s.arm; q = Math.max(q * 0.2, q - (ranged ? R[1] : R[0])); } else if (e.p < 1) q *= 1.5;
      const by = src ? src.o : -1; q *= this.rapport(by, e.o); e.hp -= q; e.hitT = this.t;
      if (e.hp <= 0) { if (by >= 0 && by !== e.o) this.players[by].st.kills++; this.kill(e, src); return; }
      if (by !== e.o) { const p = this.players[e.o]; if (this.t - (p.alarm || -99) > 12 && by >= 0) this.ev.push({ k: 'alarm', o: e.o, x: e.x, z: e.z }); p.alarm = this.t; p.ax = e.x; p.az = e.z; if (by >= 0) p.foe = by; }
      if (!e.u || !src || !src.u) return;
      if (e.ord.k === 'idle' && by !== e.o && D.atk && D.cls !== 'work' && !D.onlyBld && !this.horsAtteinte(e, D, src)) this.set(e, { k: 'atk', id: src.id, auto: 1, hx: e.x, hz: e.z });
      if (D.cls === 'work' && e.ord.k !== 'atk' && e.ord.k !== 'move' && this.players[e.o].ai) { const h = this.nearestDrop(e, 'food'); if (h) { const s2 = this.freeSpot(h, h.x * 2 - src.x, h.z * 2 - src.z), back = e.ord; this.set(e, { k: 'move', x: s2[0], z: s2[1] }); if (back.k !== 'idle') e.next = [back]; } }
    },
    /* un ordinateur répond à la cavalerie par des piques et aux chars par des antichars */
    train(b, k) {
      const p = this.players[b.o]; if (this.reel && p.ai && (k === 'garde' || k === 'epeiste') && b.t === 'armes' && FORCE[this.o.diff][0] > 0.6) {
        let n = 0, m = 0; for (const u of this.units.values()) { if (u.o === b.o) { if (u.t === 'lancier') m++; } else if (this.foe(u.o, b.o)) { const c = cibleDe(this, u); if (p.era > 5 ? c === 'blinde' || c === 'moyen' : c === 'cheval') n++; } }
        if (n > 2 && m < n * 0.7 && this.can(p, this.cost(p, 'u', 'lancier'))) k = 'lancier';
      } return avant.train.call(this, b, k);
    },
  });
}
/* ce que l'interface dit de l'arme d'une troupe */
const DIT_CIBLE = { pied: 'l’infanterie', cheval: 'la cavalerie', leger: 'les véhicules', blinde: 'les chars', siege: 'les engins de siège', nef: 'les navires', acier: 'les navires', hutte: 'les bâtiments', bat: 'les bâtiments', fort: 'les fortifications' };
const FORT_CONTRE = { lame: ['siege'], charge: ['siege'], pique: ['cheval'], javeline: [], fleche: ['pied'], feu: ['nef', 'bat'], balle: ['pied'], precision: ['pied'], mitraille: ['pied', 'cheval'], debord: ['pied', 'leger'], grenade: ['cheval', 'siege'], antichar: ['blinde', 'leger'], portable: ['blinde', 'leger'], char: ['leger', 'blinde'], belier: ['bat', 'fort'], mortier: ['bat', 'fort'], pierre: ['bat', 'siege'], canon: ['bat', 'siege'], obus: ['pied', 'bat'], siege: ['bat', 'fort'], solsol: ['bat', 'fort'], bordee: ['nef', 'bat'], marine: ['acier'], antinavire: ['acier'], torpille: ['acier'], croisiere: ['bat', 'leger'], bombe: ['bat'], helico: ['leger', 'blinde'], drone: ['leger', 'blinde'], chasse: ['bat', 'blinde'], antiair: [], roquettes: ['pied', 'bat'], mortierleger: ['pied', 'siege'], lourd: ['bat', 'pied'] };
function texteArme(S, e) { // « fort contre… », et ce que l'arme peut toucher dans le ciel
  if (!S.reel || (e.u && !UD(e).atk) || (!e.u && !BUILDINGS[e.t].atk)) return ''; const a = armeDe(S, e, 'torpille'), c = (S.armes4 ? _coef4 : S.armes3 ? _coef3 : S.armes2 ? _coef2 : _coef)[a], L = (S.armes3 && a === 'mortier' ? ['pied', 'bat'] : FORT_CONTRE[a] || []).map((k) => DIT_CIBLE[k]), P = S.players[S.human];
  const ciel = (P ? P.era : 7) < 6 && !c.avion && !c.helico ? '' : c.avion ? ', touche tout ce qui vole' : c.helico ? ', touche hélicoptères et drones' : ', sans effet sur ce qui vole';
  return (L.length ? ', fort contre ' + L.join(' et ') : '') + (e.u && UD(e).cls === 'nav' && !c.avion ? '' : ciel);
}
