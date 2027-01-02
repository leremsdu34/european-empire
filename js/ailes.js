/* European Empire — missions permanentes des appareils (parties v >= V_BASES) : elles durent jusqu'au prochain ordre du joueur.
   u.mo = { k : 'chasse', x, z, a, fixe } : poursuit tout appareil ennemi repéré. En guerre il reste en vol autour de son poste (x, z ; sinon son navire) ;
     en paix il attend au sol, sauf si le joueur lui a donné un poste (fixe) ;
   u.mo = { k : 'ronde', x, z, a } : tourne autour d'un lieu et attaque ce qui s'y montre, le ciel d'abord. Abîmé, l'appareil rentre se faire réparer puis repart.
   Carburant : un chasseur en vol depuis trop longtemps (u.ec, secondes) rentre faire le plein (u.rav) puis revient sur zone ; sans mission, u.rv retient le lieu.
   Un porte-avions envoyé à l'attaque par un joueur : u.mo = { k : 'ronde', fin : 1 }, ses avions reviennent tant qu'il reste une cible autour.
   Ordres d'unité : 'ciel' { id } et 'ronde' { x, z, a, id }. L'ordre 'chasse' (commerce_ciel.js) ne vise qu'un avion-cargo.
   Aucune partie ne change tant que personne ne donne ces ordres : pas de règle v à tester ici. À charger après commerce_ciel, avant ordres. */
'use strict';
const AILE = { rayon: 7, zone: 11, laisse: 17, abime: 0.35, remis: 0.7, neuf: 0.95, oubli: 6, vol: 100, plein: 10 }; // cercle suivi ; zone surveillée ; poursuite au plus ; part de vie pour rentrer, pour repartir en alerte, pour reprendre la ronde ; secondes avant d'oublier un appareil perdu de vue ; autonomie sur zone et durée du plein, en secondes
const chasseCiel = (S, u) => { const d = UD(u); return d.cls === 'air' && !!d.atk && !d.onlyBld && (coefDe(S, armeDe(S, u), 'avion') > 0 || coefDe(S, armeDe(S, u), 'helico') > 0); }; // chasseurs, avions embarqués, hélicoptères
const faitRonde = (u) => UD(u).cls === 'air' && !UNITS[u.t].places;
const _reperes = new WeakMap(); // mémoire d'un seul pas, hors de l'état de la partie
{
  const P = Sim.prototype, { give, tickUnit, tickPont19, lancer, rappel } = P;
  Object.assign(P, {
    give(u, ord, queue) { if (u.mo && ord.k !== 'atk') delete u.mo; if (u.rv) delete u.rv; return give.call(this, u, ord, queue); }, // tout ordre direct met fin à la mission, sauf une attaque : il la reprend ensuite
    enGuerre(o) { return this.players.some((p) => p.alive && this.foe(p.i, o)); },
    assoiffe(u) { // doit-il aller faire le plein ? l'autonomie compte le trajet, et chacun part à son tour
      if (u.t !== 'chasseur') return false; if (u.rav) { if (u.ec > 0) return true; delete u.rav; } if (!(u.ec > AILE.vol)) return false;
      const b = this.refuge(u); if (!b) return false; const m = u.mo, c = m && m.x !== undefined ? m : u, max = AILE.vol + (u.id % 4) * 12 + (2 * MM.hypot(b.x - c.x, b.z - c.z)) / this.stats(u).speed; if (u.ec < max || (u.ec < max + 30 && (u.ord.id || u.ord.k === 'chasse'))) return false; u.rav = 1; return true; // il finit d'abord son combat
    },
    kerosene(u) { // chasseurs des joueurs, avec ou sans mission
      if (u.gar) { if (!u.ph && u.ec > 0) u.ec = Math.max(0, u.ec - (TICK * AILE.vol * 1.6) / AILE.plein); } else u.ec = (u.ec || 0) + TICK; if (u.mo || (this.tickN + u.id) % 10) return;
      if (u.gar) { if (!u.ph && u.rv && u.ord.k === 'idle' && !this.assoiffe(u) && u.hp > this.maxHp(u) * AILE.remis) { const q = u.rv; delete u.rv; this.set(u, { k: 'amove', x: q.x, z: q.z }); } return; }
      if (u.ord.k === 'idle' && this.assoiffe(u)) { const q = { x: u.x, z: u.z }; if (this.rentre(u)) u.rv = q; }
    },
    poste(u, v) { const m = u.mo; if (m.x !== undefined) return m; v = v || this.refuge(u); return v && !v.gar ? v : u; }, // le lieu qu'un chasseur surveille entre deux poursuites
    lancer(v, ids, ord) { for (const j of v.pont || []) if (j.mo && ids.includes(j.id)) delete j.mo; return lancer.call(this, v, ids, ord); },
    rappel(v) { for (const j of v.pont || []) if (j.mo) delete j.mo; return rappel.call(this, v); },
    repere(o, x, z) { // vu par ce joueur ou un allié ; sans lire la carte explorée, qui n'appartient qu'à un écran
      if (this.players[o].mods.sat) return true; const ami = (q) => q === o || this.rel[q][o] === 2;
      for (const b of this.blds.values()) if (ami(b.o) && MM.hypot(b.x - x, b.z - z) <= (b.p >= 1 ? BUILDINGS[b.t].los : 2) + b.s / 2) return true;
      for (const u of this.units.values()) if (ami(u.o) && MM.hypot(u.x - x, u.z - z) <= UD(u).los) return true; return false;
    },
    cielEnnemi(o) { // tout ce qui vole chez l'ennemi et que ce joueur voit : [{ x, z, e } ou { x, z, r, c }]
      let m = _reperes.get(this); if (!m || m.n !== this.tickN) _reperes.set(this, (m = { n: this.tickN, l: {} })); if (m.l[o]) return m.l[o]; const L = (m.l[o] = []);
      for (const e of this.units.values()) if (e.o !== o && e.hp > 0 && UD(e).cls === 'air' && this.vise(o, e) && !this.abrite(e) && this.repere(o, e.x, e.z)) L.push({ x: e.x, z: e.z, e });
      if (this.cielOk) for (const r of this.accords || []) if (r.tp === 'air' && r.cv.length && !refusRaid(this, o, r)) for (const c of r.cv) { const s = volConvoi(c, this.t); if (c.out || altConvoi(c, s) < CIEL.haut) continue; const [x, z] = posConvoi(c, s); if (this.repere(o, x, z)) L.push({ x, z, r, c }); } return L;
    },
    poursuivants(o) { const N = {}; for (const u of this.units.values()) if (u.o === o && u.mo) { const k = u.ord.k === 'ciel' ? u.ord.id : u.ord.k === 'chasse' ? 'c' + u.ord.c : 0; if (k) N[k] = (N[k] || 0) + 1; } return N; },
    proie(u, N, v) { // la plus proche, en se partageant les cibles ; v : navire dont il ne doit pas trop s'éloigner
      const d = UD(u); let b = null, bs = 1e9; for (const q of this.cielEnnemi(u.o)) { if (q.e ? q.e.hp <= 0 || this.horsAtteinte(u, d, q.e) : !intercepteur(this, u)) continue; if (v && MM.hypot(q.x - v.x, q.z - v.z) > this.rayonPont()) continue; const s = MM.hypot(q.x - u.x, q.z - u.z) + 9 * (N[q.e ? q.e.id : 'c' + q.c.id] || 0) + (q.e ? 0 : 15); if (s < bs) { bs = s; b = q; } } return b;
    },
    refuge(u) { const v = u.base && this.units.get(u.base); return v && this.admet(v, u) ? v : this.baseProche(u, 1e9); },
    rentre(u) { // vrai s'il a où aller
      if (u.gar) { if (u.ord.k !== 'idle' && u.ord.k !== 'gare') this.set(u, { k: 'idle' }); return true; } const b = this.refuge(u); if (!b) return false; const k = b.u ? 'apponte' : 'gare'; if (u.ord.k !== k) this.set(u, b.u ? { k } : { k, id: b.id }); return true;
    },
    veille(u) { // choisit l'ordre du moment ; les combats demandés par ailleurs et les retours à bord vont à leur terme
      const m = u.mo; if (u.ord.k === 'atk' && u.ord.auto) this.set(u, { k: 'idle' }); if (m.fin && u.ord.k === 'atk') { const e = this.get(u.ord.id); if (e) { m.x = e.x; m.z = e.z; } } const o = u.ord, k = o.k; if (u.chute || (k !== 'idle' && k !== 'gare' && k !== 'ciel' && k !== 'ronde' && k !== 'amove') || ((this.tickN + u.id) % 10 && (k !== 'idle' || u.gar))) return;
      const f = u.hp / this.maxHp(u), dedans = u.gar || k === 'gare'; if (f < (dedans ? (m.k === 'ronde' ? AILE.neuf : AILE.remis) : AILE.abime) && this.rentre(u)) return; if (this.assoiffe(u) && this.rentre(u)) return;
      if (m.k === 'ronde') { if (k !== 'ronde') this.set(u, { k: 'ronde', x: m.x, z: m.z, a: m.a, id: 0 }); return; }
      if (k === 'ciel' && o.id) { const e = this.units.get(o.id); if (e && e.hp > 0 && this.vise(u.o, e) && !this.horsAtteinte(u, UD(u), e)) { if (this.cielEnnemi(u.o).some((q) => q.e === e)) o.vu = this.t; if (this.t - o.vu < AILE.oubli) return; } }
      const q = this.proie(u, this.poursuivants(u.o), UNITS[u.t].pont && this.units.get(u.base));
      if (q) { if (u.gar && !u.ph) this.alerteCiel(u); this.set(u, q.e ? { k: 'ciel', id: q.e.id, vu: this.t } : { k: 'chasse', r: q.r.id, c: q.c.id }); return; }
      if (!m.fixe && !this.enGuerre(u.o) && this.rentre(u)) return; if (k !== 'ciel' || o.id) this.set(u, { k: 'ciel', id: 0 }); // en guerre, à son poste ou sans base, il reste en vol
    },
    alerteCiel(u) { const p = this.players[u.o]; if (this.t < (p.alC || 0)) return; p.alC = this.t + 25; this.ev.push({ k: 'alerteciel', o: u.o, x: u.x, z: u.z }); },
    tickUnit(u) {
      if (u.t === 'chasseur' && !this.players[u.o].ai && this.o.v >= V_BASES && u.hp > 0) this.kerosene(u); if (u.mo && u.hp > 0) this.veille(u); tickUnit.call(this, u); const k = u.ord.k; if ((k !== 'ciel' && k !== 'ronde') || u.hp <= 0 || u.gar || u.chute || !this.units.has(u.id)) return;
      const o = u.ord, d = UD(u), st = this.stats(u); if (k === 'ciel') { const e = o.id && this.units.get(o.id); if (!e || this.engage(u, e, st, d)) { if (o.id) u.path = null; o.id = 0; if (u.mo) this.cercle(u, this.poste(u), u.mo, st); else this.set(u, { k: 'idle' }); } return; } this.tourneRonde(u, o, st, d);
    },
    intrus(u, o, d, ciel) { // ce qui s'est aventuré dans la zone de ronde
      let b = null, bs = 1e9; const voit = (x, z) => MM.hypot(x - u.x, z - u.z) <= d.los || this.repere(u.o, x, z);
      this.near(o.x, o.z, AILE.zone, (e) => { const air = UD(e).cls === 'air'; if ((ciel && !air) || e.hp <= 0 || !this.vise(u.o, e) || this.horsAtteinte(u, d, e) || MM.hypot(e.x - o.x, e.z - o.z) > AILE.zone) return; const s = MM.hypot(e.x - u.x, e.z - u.z) + (air ? 0 : 30); if (s < bs && voit(e.x, e.z)) { bs = s; b = e; } });
      if (!b && !ciel) for (const e of this.blds.values()) { const D = BUILDINGS[e.t]; if (D.wall || D.gate || !this.vise(u.o, e) || MM.hypot(e.x - o.x, e.z - o.z) > AILE.zone) continue; const s = this.dist(u, e) - (D.atk && e.p >= 1 ? 3 : 0); if (s < bs && (u.mo && u.mo.fin || voit(e.x, e.z))) { bs = s; b = e; } } return b; // un bâtiment attaqué reste connu
    },
    tourneRonde(u, o, st, d) {
      if (d.atk && (this.tickN + u.id) % 10 === 0) { const e = o.id && this.get(o.id), air = e && e.u && UD(e).cls === 'air'; if (!air) { const q = this.intrus(u, o, d, !!e); if (q && q !== e) { o.id = q.id; u.path = null; u.repath = 0; } } }
      if (o.id) { const e = this.get(o.id); if (e && MM.hypot(e.x - o.x, e.z - o.z) < AILE.laisse && !this.engage(u, e, st, d)) return; o.id = 0; u.path = null; }
      if (u.mo && u.mo.fin && (this.tickN + u.id) % 10 === 0 && MM.hypot(u.x - o.x, u.z - o.z) < AILE.rayon + 2 && !this.intrus(u, o, d, false)) { delete u.mo; if (!this.rentre(u)) this.set(u, { k: 'idle' }); return; } // plus rien à attaquer
      this.cercle(u, o, o, st); if (u.mo) u.mo.a = o.a;
    },
    cercle(u, c, q, st) { // tourne autour de c ; q.a : angle du prochain point
      u.act = 0; if (q.a === undefined) q.a = 0; const x = clamp(c.x + MM.sin(q.a) * AILE.rayon, 1.5, this.n - 1.5), z = clamp(c.z + MM.cos(q.a) * AILE.rayon, 1.5, this.n - 1.5); if (MM.hypot(x - u.x, z - u.z) < 1.2) { q.a += 0.7; if (q.a > Math.PI * 2) q.a -= Math.PI * 2; u.mv = 1; return; }
      u.path = [[x, z]]; u.path.ok = true; u.pi = 0; this.step(u, st.speed * 0.8);
    },
    offensive(v, ids, m) { // avions envoyés par un joueur : ils se relaient sur la zone tant qu'il y reste une cible
      const e = m.k === 'atk' ? this.get(m.id) : m; if (e) for (const j of v.pont || []) if (UNITS[j.t].pont && (!ids || ids.includes(j.id))) j.mo = { k: 'ronde', x: e.x, z: e.z, a: (j.pl || 0) * 1.57, ...(m.k === 'atk' ? { fin: 1 } : null) };
    },
    tickPont19(v) { // à bord : ceux qui sont de service décollent d'eux-mêmes
      if (v.ms && v.pont && !this.players[v.o].ai) this.offensive(v, null, v.ms);
      if (v.pont && (this.tickN + v.id) % 20 === 0 && v.pont.some((j) => j.mo)) { const Q = v.lq || (v.lq = []), N = this.poursuivants(v.o); for (const j of v.pont) { if (!j.mo || !this.pret(j) || Q.some((q) => q.id === j.id)) continue; if (j.ci) continue; j.x = v.x; j.z = v.z; if (j.mo.fin && !this.intrus(j, j.mo, UD(j), false)) { delete j.mo; continue; } let q = j.mo; if (q.k === 'chasse') q = this.proie(j, N, v) || (q.fixe || this.enGuerre(v.o) ? { x: q.x ?? v.x, z: q.z ?? v.z } : null); if (!q || MM.hypot(q.x - v.x, q.z - v.z) > this.rayonPont()) continue; if (q.e || q.c) { const k = q.e ? q.e.id : 'c' + q.c.id; N[k] = (N[k] || 0) + 1; this.alerteCiel(j); } Q.push({ id: j.id, ord: { k: 'amove', x: q.x, z: q.z } }); } }
      return tickPont19.call(this, v);
    },
    missionner(o, ids, k, x, z) { // k : 'chasse' (x, z : poste facultatif), 'ronde' ou '' pour y mettre fin ; renvoie le nombre d'appareils concernés
      if (!(this.o.v >= V_BASES)) return 0; const E = new Set(ids), L = []; for (const u of this.units.values()) { if (u.o !== o) continue; if (E.has(u.id)) L.push([u, null]); for (const j of u.pont || []) if (E.has(j.id)) L.push([j, u]); }
      const T = L.filter(([u, v]) => (k === 'chasse' ? chasseCiel(this, u) : faitRonde(u)) && !(k === 'ronde' && (v || (UNITS[u.t].pont && this.units.get(u.base))) && MM.hypot((v || this.units.get(u.base)).x - x, (v || this.units.get(u.base)).z - z) > this.rayonPont()));
      T.forEach(([u, v], i) => {
        if (!k) { if (!u.mo) return; delete u.mo; if (!v && ['ciel', 'ronde', 'chasse', 'gare'].includes(u.ord.k) && !this.rentre(u)) this.set(u, { k: 'idle' }); return; }
        const a = (i * Math.PI * 2) / T.length, s = v || (UNITS[u.t].pont && this.units.get(u.base)); u.mo = { k, a }; if (k === 'ronde') Object.assign(u.mo, { x, z });
        else if (x !== undefined) { const D = s ? MM.hypot(x - s.x, z - s.z) : 0, f = s ? Math.min(1, (this.rayonPont() * 0.9) / (D || 1)) : 1; Object.assign(u.mo, { x: s ? s.x + (x - s.x) * f : x, z: s ? s.z + (z - s.z) * f : z, fixe: 1 }); } // un avion embarqué ne s'éloigne pas trop de son navire
        else if (!s) Object.assign(u.mo, { x: u.x, z: u.z }); if (!v) { u.next = null; this.set(u, { k: 'idle' }); }
      }); return T.length;
    },
  });
}
