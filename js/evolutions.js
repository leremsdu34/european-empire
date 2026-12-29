/* European Empire — évolutions de l'époque contemporaine : ce qui reste à rechercher quand on y arrive, ou quand on y commence la partie.
   Chaque bâtiment militaire a deux ou trois paliers, dans l'ordre. Une évolution ne touche que la famille formée par ce bâtiment.
   Actif dans les parties v >= 18 ; les plus anciennes gardent leurs règles. À charger après sim, ressources et moderne. */
'use strict';
const V_REVUE = 43; // première option de partie où les navires du port militaire profitent des savoirs navals, où les tirs à zone d'effet touchent les bâtiments dans une escarmouche et où l'on ne soigne que des êtres vivants ; o.sx : partie solo plus ancienne reprise
const FAMILLE = { armes: 'inf', tir: 'inf', haras: 'bli', siege: 'art', aerodrome: 'air', port: 'nav' }; // bâtiment qui forme l'unité : famille
const familleDe = (t, revu) => (t === 'avionpont' ? 'air' : FAMILLE[UNITS[t].from] || (revu && UNITS[t].from === 'portmil' ? 'nav' : ''));
Object.defineProperty(Sim.prototype, 'revu', { get() { return this.o.v >= V_REVUE || !!this.o.sx; } });
{ const f = Sim.load; Sim.load = function (...a) { const S = f.apply(this, a); if (S && S.o.v < V_REVUE) S.o.sx = 1; return S; }; } // sauvegardes solo
/* effets par famille : famille + Atk, Vie, Vit multiplient ; + Por, Arm ajoutent */
const evo = (name, at, req, cost, time, fx, desc) => ({ name, at, era: 7, req, cost, time, evol: 1, neuf: 1, fx: fx.map(([k, v]) => [k, v, /Por|Arm|^armor$|^melee$|^pierce$|^bldAtk$|^carry$/.test(k) ? 'add' : 'mul']), desc });
Object.assign(TECHS, {
  ev_gilet: evo('Gilets en kevlar', 'armes', '', { food: 300, gold: 180 }, 40, [['infVie', 1.15], ['infArm', 1]], 'Fantassins et tireurs : +15 % de vie, +1 d’armure.'),
  ev_nuit: evo('Vision nocturne', 'armes', 'ev_gilet', { food: 300, gold: 260 }, 50, [['infPor', 0.8]], 'Fantassins et tireurs : portée +0,8.'),
  ev_connecte: evo('Fantassin connecté', 'armes', 'ev_nuit', { food: 350, gold: 360 }, 60, [['infAtk', 1.15], ['infVit', 1.08]], 'Fantassins et tireurs : +15 % d’attaque, +8 % de vitesse.'),
  ev_visee: evo('Visée électronique', 'tir', '', { food: 250, gold: 220 }, 45, [['infAtk', 1.12]], 'Fantassins et tireurs : +12 % d’attaque.'),
  ev_reactif: evo('Blindage réactif', 'haras', '', { food: 250, gold: 260, petrole: 40 }, 45, [['bliArm', 2]], 'Chars et transports blindés : +2 d’armure.'),
  ev_tirchar: evo('Conduite de tir numérique', 'haras', 'ev_reactif', { food: 250, gold: 340, petrole: 50 }, 55, [['bliAtk', 1.12], ['bliPor', 0.7]], 'Chars et transports blindés : +12 % d’attaque, portée +0,7.'),
  ev_bouclier: evo('Protection active', 'haras', 'ev_tirchar', { food: 300, gold: 440, petrole: 60 }, 65, [['bliVie', 1.2]], 'Elle abat les missiles en vol. Chars et transports blindés : +20 % de vie.'),
  ev_guide: evo('Munitions guidées', 'siege', '', { wood: 200, gold: 300 }, 50, [['artAtk', 1.15]], 'Artillerie et missiles : +15 % d’attaque.'),
  ev_porte: evo('Obus à longue portée', 'siege', 'ev_guide', { wood: 200, gold: 400, petrole: 60 }, 60, [['artPor', 1.5]], 'Artillerie et missiles : portée +1,5.'),
  ev_missile: evo('Missiles à longue portée', 'aerodrome', '', { gold: 340, petrole: 60 }, 50, [['airPor', 1]], 'Avions, drones et hélicoptères : portée +1.'),
  ev_leurres: evo('Leurres et brouillage', 'aerodrome', 'ev_missile', { gold: 400, petrole: 60 }, 55, [['airVie', 1.18]], 'Avions, drones et hélicoptères : +18 % de vie.'),
  ev_furtif: evo('Furtivité', 'aerodrome', 'ev_leurres', { gold: 520, petrole: 90 }, 70, [['airArm', 2], ['airVit', 1.08]], 'Avions, drones et hélicoptères : +2 d’armure, +8 % de vitesse.'),
  ev_radarmer: evo('Radar de combat', 'port', '', { wood: 200, gold: 300 }, 50, [['navPor', 1]], 'Navires armés et sous-marins : portée +1.'),
  ev_coque: evo('Coque renforcée', 'port', 'ev_radarmer', { wood: 250, gold: 360, fer: 80 }, 55, [['navVie', 1.18]], 'Tous les navires : +18 % de vie.'),
  ev_propulsion: evo('Propulsion électrique', 'port', 'ev_coque', { gold: 420, petrole: 70 }, 60, [['navVit', 1.12]], 'Tous les navires : +12 % de vitesse.'),
  ev_composite: evo('Composites', 'forge', '', { food: 300, gold: 320 }, 60, [['armor', 1]], 'Troupes, engins volants et navires : +1 d’armure.'),
  ev_robots: evo('Usines robotisées', 'forge', 'ev_composite', { food: 300, gold: 420 }, 70, [['train', 1.2]], 'Formation des unités +20 %.'),
  ev_carriere: evo('Engins de carrière', 'comptoir', '', { gold: 260, petrole: 60 }, 45, [['g_gold', 1.15], ['g_stone', 1.15]], 'Or et pierre +15 %.'),
  ev_logistique: evo('Logistique moderne', 'halle', '', { food: 300, gold: 150 }, 45, [['carry', 5], ['workSpeed', 1.1]], 'Villageois : +5 de charge, +10 % de vitesse.'),
  ev_urgence: evo('Médecine d’urgence', 'sanctuaire', '', { gold: 260 }, 45, [['heal', 1.4]], 'Soins +40 %.'),
  ev_beton: evo('Béton précontraint', 'donjon', '', { stone: 300, gold: 200 }, 55, [['bldHp', 1.2], ['bldAtk', 6]], 'Bâtiments : +20 % de vie. Défenses : +6 d’attaque.'),
});
Object.defineProperty(Sim.prototype, 'evol', { get() { return !!this.cles && this.o.v >= 18; } });
{
  const P = Sim.prototype, etat = P.techState, stats = P.stats, vie = P.maxHp, effet = P.applyFx, NEUTRE = { Atk: 1, Vie: 1, Vit: 1, Por: 0, Arm: 0 }, r1 = (v) => Math.round(v * 10) / 10;
  P.techState = function (p, id) { return TECHS[id].evol && !this.evol ? 'hidden' : etat.call(this, p, id); };
  P.applyFx = function (p, fx) { for (const [k] of fx) if (p.mods[k] === undefined) p.mods[k] = NEUTRE[k.slice(3)]; return effet.call(this, p, fx); };
  P.maxHp = function (e) { const h = vie.call(this, e); if (!e.u || !this.evol) return h; const v = this.players[e.o].mods[familleDe(e.t, this.revu) + 'Vie']; return v ? Math.round(h * v) : h; };
  P.stats = function (e) {
    const s = stats.call(this, e); if (!e.u || !this.evol) return s; const m = this.players[e.o].mods, f = familleDe(e.t, this.revu); if (!f) return s;
    if (m[f + 'Atk'] && s.atk) s.atk = r1(s.atk * m[f + 'Atk']); if (m[f + 'Por'] && s.atk && UNITS[e.t].range >= 0 && s.range >= 2.5) s.range += m[f + 'Por'];
    if (m[f + 'Arm']) s.arm = s.arm.map((a) => a + m[f + 'Arm']); if (m[f + 'Vit']) s.speed *= m[f + 'Vit']; return s;
  };
}
